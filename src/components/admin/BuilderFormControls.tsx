"use client";

import { useEffect, useMemo, useState, type CSSProperties } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, Copy, Plus, Save, Trash2 } from "lucide-react";
import type { FormField } from "@/lib/forms";
import styles from "./BuilderFormControls.module.css";
import BuilderRichTextEditor from "@/components/admin/BuilderRichTextEditor";
import BuilderColorPicker from "@/components/admin/BuilderColorPicker";

type FormOption = { id: string; title: string; slug: string; status?: string };
type GlobalColorOption = { id: string; name: string; value: string };
type GlobalFontOption = { id: string; name: string; family: string; weight?: string; size?: string; lineHeight?: string };
type FormRecord = {
  id: string;
  title: string;
  slug: string;
  description?: string | null;
  fields: unknown;
  settings?: unknown;
  styles?: unknown;
  status?: string;
};
type EditableField = FormField & { optionsText: string };
type Props = {
  formId: string;
  forms: FormOption[];
  formsLoaded: boolean;
  formsError: string;
  globalColors: GlobalColorOption[];
  globalFonts: GlobalFontOption[];
  activeTab: "content" | "style" | "advanced" | "layout";
  onFormChange: (id: string) => void;
  onPreviewChange: (formId: string, draft: { title: string; description: string; slug: string; fields: FormField[]; settings: unknown; styles: unknown }) => void;
  onSaved: () => void;
};

const FIELD_TYPES = [
  { label: "Text", value: "text" },
  { label: "Email", value: "email" },
  { label: "Textarea", value: "paragraph" },
  { label: "URL", value: "url" },
  { label: "Tel", value: "telephone" },
  { label: "Radio", value: "radio" },
  { label: "Select", value: "dropdown" },
  { label: "Checkbox", value: "checkbox" },
  { label: "Acceptance", value: "consent" },
  { label: "Number", value: "number" },
  { label: "Date", value: "date" },
  { label: "Time", value: "time" },
  { label: "File Upload", value: "file" },
  { label: "Password", value: "password" },
  { label: "HTML", value: "html" },
  { label: "Hidden", value: "hidden" },
  { label: "Step", value: "page-break" },
  { label: "reCAPTCHA", value: "recaptcha" },
  { label: "reCAPTCHA V3", value: "recaptcha_v3" },
  { label: "Honeypot", value: "honeypot" },
] as const;

const WIDTHS = [
  { label: "100%", value: 12 },
  { label: "75%", value: 9 },
  { label: "66%", value: 8 },
  { label: "50%", value: 6 },
  { label: "33%", value: 4 },
  { label: "25%", value: 3 },
];

const LABEL_VISIBILITY_UNSUPPORTED_TYPES = new Set(["hidden", "html", "divider", "page-break", "recaptcha", "recaptcha_v3", "honeypot"]);

const DEFAULT_STYLES: Record<string, unknown> = {
  formBackground: "transparent",
  formMaxWidth: "100%",
  formPadding: "0px",
  formBorderStyle: "none",
  formBorderWidth: "1px",
  formBorderColor: "#e2e8f0",
  formBorderRadius: "8px",
  formBoxShadow: "none",
  columnsGap: "16px",
  rowsGap: "18px",
  labelColor: "#19283a",
  labelFontFamily: "inherit",
  labelFontSize: "14px",
  labelFontWeight: "600",
  labelLineHeight: "1.4",
  labelLetterSpacing: "0px",
  labelTextTransform: "none",
  labelSpacing: "7px",
  fieldTextColor: "#19283a",
  fieldPlaceholderColor: "#98a2b3",
  fieldBackground: "#ffffff",
  fieldBorderStyle: "solid",
  fieldBorderWidth: "1px",
  fieldBorderColor: "#ccd5e0",
  fieldBorderRadius: "7px",
  fieldPadding: "11px 12px",
  fieldFocusColor: "#3984e8",
  fieldFontFamily: "inherit",
  fieldFontSize: "14px",
  fieldLineHeight: "1.4",
  fieldLetterSpacing: "0px",
  buttonTextColor: "#ffffff",
  buttonBackground: "#0c2f55",
  buttonHoverTextColor: "#ffffff",
  buttonHoverBackground: "#3984e8",
  buttonBorderStyle: "none",
  buttonBorderWidth: "1px",
  buttonBorderColor: "#0c2f55",
  buttonBorderRadius: "7px",
  buttonPadding: "12px 22px",
  buttonFontFamily: "inherit",
  buttonFontSize: "14px",
  buttonFontWeight: "700",
  buttonLineHeight: "1.4",
  buttonLetterSpacing: "0px",
  buttonTextTransform: "none",
  buttonWidth: "auto",
  buttonTopGap: "24px",
  buttonAlignment: "left",
  successMessageColor: "#067647",
  errorMessageColor: "#b42318",
  messageFontSize: "14px",
  htmlColor: "#344054",
  htmlFontFamily: "inherit",
  htmlFontSize: "14px",
  htmlLineHeight: "1.6",
  htmlSpacing: "8px",
  stepColor: "#667085",
  stepActiveColor: "#0c2f55",
  stepProgressBackground: "#e4e7ec",
  stepProgressHeight: "6px",
};

const controlStyle: CSSProperties = {
  width: "100%",
  minWidth: 0,
  minHeight: 36,
  boxSizing: "border-box",
  padding: "8px 10px",
  border: "1px solid #d0d5dd",
  borderRadius: 6,
  background: "#fff",
  color: "#344054",
  font: "inherit",
  fontSize: 12,
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function asRecord(value: unknown): Record<string, unknown> {
  return isRecord(value) ? value : {};
}

function stepCountForControls(fields: FormField[]): number {
  return Math.max(1, fields.filter((field) => field.type === "page-break").length + 1);
}

function newId() {
  const random = globalThis.crypto?.randomUUID?.() || `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  return `field_${random}`;
}

function parseFields(value: unknown): EditableField[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((raw): EditableField[] => {
    if (!isRecord(raw) || typeof raw.id !== "string" || typeof raw.type !== "string") return [];
    const options = Array.isArray(raw.options)
      ? raw.options.filter((item): item is string => typeof item === "string")
      : [];
    return [{
      ...(raw as unknown as FormField),
      id: raw.id,
      label: typeof raw.label === "string" ? raw.label : "New Field",
      showLabel: raw.showLabel !== false,
      type: raw.type,
      required: raw.required === true,
      placeholder: typeof raw.placeholder === "string" ? raw.placeholder : "",
      options,
      defaultValue: raw.type === "password" ? "" : typeof raw.defaultValue === "string" ? raw.defaultValue : "",
      columnWidth: WIDTHS.some((item) => item.value === Number(raw.columnWidth)) ? Number(raw.columnWidth) : 12,
      columnWidthTablet: WIDTHS.some((item) => item.value === Number(raw.columnWidthTablet)) ? Number(raw.columnWidthTablet) : undefined,
      columnWidthMobile: WIDTHS.some((item) => item.value === Number(raw.columnWidthMobile)) ? Number(raw.columnWidthMobile) : undefined,
      siteKey: typeof raw.siteKey === "string" ? raw.siteKey : "",
      minimumScore: typeof raw.minimumScore === "number" ? raw.minimumScore : 0.5,
      rows: typeof raw.rows === "number" ? raw.rows : 4,
      acceptanceText: typeof raw.acceptanceText === "string" ? raw.acceptanceText : "I agree to the terms and conditions.",
      allowedFileTypes: typeof raw.allowedFileTypes === "string" ? raw.allowedFileTypes : ".pdf,.jpg,.png,.csv",
      maxFileSize: typeof raw.maxFileSize === "number" ? raw.maxFileSize : 10,
      multiple: raw.multiple === true,
      helpText: typeof raw.helpText === "string" ? raw.helpText : "",
      cssClass: typeof raw.cssClass === "string" ? raw.cssClass : "",
      optionsText: options.join("\n"),
    }];
  });
}

function buildSavedLayout(fields: EditableField[]) {
  const rows: Array<{ id: string; columns: Array<{ id: string; width: number; fieldIds: string[] }> }> = [];
  let columns: Array<{ id: string; width: number; fieldIds: string[] }> = [];
  let used = 0;
  const flush = () => {
    if (columns.length) rows.push({ id: newId(), columns });
    columns = [];
    used = 0;
  };

  for (const field of fields) {
    // Hidden fields participate in submission data but must not occupy a visible grid cell.
    if (["hidden", "honeypot", "recaptcha", "recaptcha_v3"].includes(field.type)) continue;
    const width = WIDTHS.some((item) => item.value === Number(field.columnWidth)) ? Number(field.columnWidth) : 12;
    if (used + width > 12) flush();
    columns.push({ id: newId(), width, fieldIds: [field.id] });
    used += width;
    if (used === 12) flush();
  }
  flush();
  return { version: 1, rows };
}

function TextField({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
}: {
  label: string;
  value: unknown;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
}) {
  return (
    <label className={styles.control}>
      <span>{label}</span>
      <input style={controlStyle} type={type} value={String(value ?? "")} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}

function SelectField({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: unknown;
  onChange: (value: string) => void;
  options: Array<{ label: string; value: string }>;
}) {
  return (
    <label className={styles.control}>
      <span>{label}</span>
      <select style={controlStyle} value={String(value ?? "")} onChange={(event) => onChange(event.target.value)}>
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    </label>
  );
}

function ColorField({
  label,
  value,
  onChange,
  globalColors,
}: {
  label: string;
  value: unknown;
  onChange: (value: string) => void;
  globalColors: GlobalColorOption[];
}) {
  const color = String(value || "#ffffff");
  const tokenId = color.match(/^var\(--builder-color-([a-zA-Z0-9_-]+)\)$/)?.[1] || "";
  const resolvedColor = globalColors.find((item) => item.id === tokenId)?.value || color;
  return (
    <div className={styles.colorControl}>
      <span>{label}</span>
      {globalColors.length ? (
        <select
          className={styles.tokenSelect}
          aria-label={`${label} global color`}
          value={tokenId}
          onChange={(event) => {
            const token = globalColors.find((item) => item.id === event.target.value);
            if (token) onChange(`var(--builder-color-${token.id})`);
            else if (!event.target.value) onChange("#ffffff");
          }}
        >
          <option value="">Custom color</option>
          {globalColors.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      ) : null}
      <BuilderColorPicker label={label} value={resolvedColor} onChange={onChange} />
    </div>
  );
}

function FontField({
  label,
  value,
  onChange,
  globalFonts,
}: {
  label: string;
  value: unknown;
  onChange: (value: string) => void;
  globalFonts: GlobalFontOption[];
}) {
  const family = String(value || "inherit");
  const tokenId = family.match(/^var\(--builder-font-([a-zA-Z0-9_-]+)\)$/)?.[1] || "";
  return (
    <div className={styles.fontControl}>
      <label className={styles.control}>
        <span>{label}</span>
        <input style={controlStyle} value={family} onChange={(event) => onChange(event.target.value)} />
      </label>
      {globalFonts.length ? (
        <label className={styles.control}>
          <span>Global Font</span>
          <select style={controlStyle} value={tokenId} onChange={(event) => {
            const token = globalFonts.find((item) => item.id === event.target.value);
            onChange(token ? `var(--builder-font-${token.id})` : "inherit");
          }}>
            <option value="">Custom / Inherit</option>
            {globalFonts.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </label>
      ) : null}
    </div>
  );
}

export default function BuilderFormControls({
  formId,
  forms,
  formsLoaded,
  formsError,
  globalColors,
  globalFonts,
  activeTab,
  onFormChange,
  onPreviewChange,
  onSaved,
}: Props) {
  const [form, setForm] = useState<FormRecord | null>(null);
  const [fields, setFields] = useState<EditableField[]>([]);
  const [settings, setSettings] = useState<Record<string, unknown>>({});
  const [formStyles, setFormStyles] = useState<Record<string, unknown>>(DEFAULT_STYLES);
  const [selectedFieldId, setSelectedFieldId] = useState<string | null>(null);
  const [draggingFieldId, setDraggingFieldId] = useState<string | null>(null);
  const [fieldTab, setFieldTab] = useState<"content" | "advanced">("content");
  const [newFieldType, setNewFieldType] = useState<string>("text");
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!formId) return;

    let active = true;

    const loadForm = async () => {
      await Promise.resolve();
      if (!active) return;
      setLoading(true);
      setError("");
      setNotice("");
      try {
        const response = await fetch(`/api/admin/forms/${encodeURIComponent(formId)}`, { cache: "no-store" })
        const result = await response.json() as { success?: boolean; message?: string; form?: FormRecord };
        if (!response.ok || !result.success || !result.form) {
          throw new Error(result.message || "Unable to load the selected form.");
        }
        if (!active) return;
        const loaded = result.form;
        const nextFields = parseFields(loaded.fields);
        setForm(loaded);
        setFields(nextFields);
        setSettings(asRecord(loaded.settings));
        setFormStyles({ ...DEFAULT_STYLES, ...asRecord(loaded.styles) });
        setSelectedFieldId(nextFields[0]?.id || null);
      } catch (caught: unknown) {
        if (active) setError(caught instanceof Error ? caught.message : "Unable to load form.");
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadForm();
    return () => { active = false; };
  }, [formId]);

  const selectedField = useMemo(
    () => fields.find((field) => field.id === selectedFieldId) || null,
    [fields, selectedFieldId],
  );
  const previewFields = useMemo(
    () => fields.map(({ optionsText, ...field }) => ({
      ...field,
      options: optionsText.split("\n").map((item) => item.trim()).filter(Boolean),
    })),
    [fields],
  );
  useEffect(() => {
    if (!form?.id) return;
    onPreviewChange(form.id, {
      title: form.title,
      description: form.description || "",
      slug: form.slug,
      fields: previewFields,
      settings: { ...settings, layout: buildSavedLayout(fields) },
      styles: formStyles,
    });
  }, [form, fields, previewFields, settings, formStyles, onPreviewChange]);
  const messages = asRecord(settings.formMessages);
  const notifications = asRecord(settings.notifications);
  const advanced = asRecord(settings.advanced);
  const emailFields = fields.filter((field) => field.type === "email");
  const emailFieldOptions = [
    { label: "Choose email field", value: "" },
    ...emailFields.map((field) => ({ label: field.label || field.id, value: field.id })),
  ];

  function patchField(id: string, patch: Partial<EditableField>) {
    setFields((current) => current.map((field) => field.id === id ? { ...field, ...patch } : field));
  }

  function addField() {
    const type = newFieldType;
    const label = FIELD_TYPES.find((item) => item.value === type)?.label || "New Field";
    const field: EditableField = {
      id: newId(),
      label,
      showLabel: true,
      type,
      required: false,
      placeholder: "",
      options: [],
      optionsText: ["dropdown", "multi-select", "radio", "checkbox"].includes(type) ? "Option 1\nOption 2" : "",
      siteKey: "",
      minimumScore: 0.5,
      defaultValue: "",
      columnWidth: 12,
      rows: 4,
      acceptanceText: "I agree to the terms and conditions.",
      allowedFileTypes: ".pdf,.jpg,.png,.csv",
      maxFileSize: 10,
      multiple: false,
      helpText: "",
      cssClass: "",
    };
    setFields((current) => [...current, field]);
    setSelectedFieldId(field.id);
    setFieldTab("content");
  }

  function moveField(index: number, direction: -1 | 1) {
    setFields((current) => {
      const next = [...current];
      const target = index + direction;
      if (target < 0 || target >= next.length) return current;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  function reorderField(draggedId: string, targetId: string) {
    setFields((current) => {
      const from = current.findIndex((field) => field.id === draggedId);
      const to = current.findIndex((field) => field.id === targetId);
      if (from < 0 || to < 0 || from === to) return current;
      const next = [...current];
      const [dragged] = next.splice(from, 1);
      const targetIndex = next.findIndex((field) => field.id === targetId);
      next.splice(targetIndex < 0 ? next.length : targetIndex, 0, dragged);
      return next;
    });
    setSelectedFieldId(draggedId);
    setDraggingFieldId(null);
  }

  function duplicateField(id: string) {
    const index = fields.findIndex((field) => field.id === id);
    if (index < 0) return;
    const copy: EditableField = {
      ...fields[index],
      id: newId(),
      options: [...(fields[index].options || [])],
      optionsText: fields[index].optionsText,
    };
    setFields((current) => {
      const next = [...current];
      next.splice(index + 1, 0, copy);
      return next;
    });
    setSelectedFieldId(copy.id);
  }

  function removeField(id: string) {
    const index = fields.findIndex((field) => field.id === id);
    setFields((current) => current.filter((field) => field.id !== id));
    if (selectedFieldId === id) setSelectedFieldId(fields[index + 1]?.id || fields[index - 1]?.id || null);
  }

  function patchSettings(key: string, value: unknown) {
    setSettings((current) => ({ ...current, [key]: value }));
  }

  function patchMessages(key: string, value: string) {
    setSettings((current) => ({ ...current, formMessages: { ...asRecord(current.formMessages), [key]: value } }));
  }

  function patchNotifications(patch: Record<string, unknown>) {
    setSettings((current) => ({
      ...current,
      notifications: {
        enabled: false,
        toMode: "static",
        ccMode: "static",
        ...asRecord(current.notifications),
        ...patch,
      },
    }));
  }

  function patchStyle(key: string, value: string) {
    setFormStyles((current) => ({ ...current, [key]: value }));
  }

  function patchButtonSize(value: string) {
    const presets: Record<string, { padding: string; fontSize: string }> = {
      xs: { padding: "7px 12px", fontSize: "12px" },
      sm: { padding: "9px 16px", fontSize: "13px" },
      md: { padding: "12px 22px", fontSize: "14px" },
      lg: { padding: "14px 26px", fontSize: "16px" },
      xl: { padding: "17px 32px", fontSize: "18px" },
    };
    const preset = presets[value] || presets.md;
    patchSettings("buttonSize", value);
    setFormStyles((current) => ({
      ...current,
      buttonPadding: preset.padding,
      buttonFontSize: preset.fontSize,
    }));
  }

  async function createForm() {
    setCreating(true);
    setError("");
    try {
      const title = "New Form";
      const slug = `new-form-${Date.now()}`;
      const response = await fetch("/api/admin/forms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          slug,
          description: "",
          fields: [],
          settings: {
            showLabels: true,
            showRequiredMark: true,
            displayTitle: false,
            displayDescription: false,
            honeypotEnabled: true,
            notifications: { enabled: false, toMode: "static", ccMode: "static" },
            formMessages: {
              submitButtonText: "Submit",
              successMessage: "Thank you. Your response has been received.",
              errorMessage: "Unable to submit the form. Please try again.",
            },
          },
          styles: DEFAULT_STYLES,
          status: "DRAFT",
        }),
      });
      const result = await response.json() as { success?: boolean; message?: string; form?: FormRecord };
      if (!response.ok || !result.success || !result.form) throw new Error(result.message || "Unable to create form.");
      setNotice("New draft form created. Add fields and save it here.");
      onFormChange(result.form.id);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to create form.");
    } finally {
      setCreating(false);
    }
  }

  async function save() {
    if (!form) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const cleanFields = fields.map(({ optionsText, ...field }) => ({
        ...field,
        options: optionsText.split("\n").map((item) => item.trim()).filter(Boolean),
      }));
      const nextSettings = { ...settings, layout: buildSavedLayout(fields) };
      const response = await fetch(`/api/admin/forms/${encodeURIComponent(form.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: form.title,
          slug: form.slug,
          description: form.description || "",
          fields: cleanFields,
          settings: nextSettings,
          styles: formStyles,
          status: form.status || "DRAFT",
        }),
      });
      const result = await response.json() as { success?: boolean; message?: string; form?: FormRecord };
      if (!response.ok || !result.success) throw new Error(result.message || "Unable to save form settings.");
      if (result.form) setForm(result.form);
      setSettings(nextSettings);
      setNotice("Form fields, layout and design saved.");
      onSaved();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to save form.");
    } finally {
      setSaving(false);
    }
  }

  const optionType = selectedField ? ["dropdown", "multi-select", "radio", "checkbox"].includes(selectedField.type) : false;
  const fieldOptions = [
    ...FIELD_TYPES,
    ...(selectedField && !FIELD_TYPES.some((item) => item.value === selectedField.type)
      ? [{ label: `Legacy: ${selectedField.type}`, value: selectedField.type }]
      : []),
  ];

  return (
    <section className={styles.root}>
      {!formId ? (
        <div className={styles.emptyState}>
          <strong>Create a form directly in Builder</strong>
          <p>Add any fields, arrange their order and widths, then design the form background, inputs and submit button without leaving this editor.</p>
          <button type="button" className={styles.saveButton} onClick={() => void createForm()} disabled={creating || !formsLoaded}>
            <Plus size={14} /> {creating ? "Creating Form…" : "Create New Form"}
          </button>
          <SelectField
            label="Or edit an existing form"
            value=""
            onChange={onFormChange}
            options={[{ label: "Choose form", value: "" }, ...forms.map((item) => ({ label: `${item.title} (${item.status || "DRAFT"})`, value: item.id }))]}
          />
          {!formsLoaded ? <small>Loading forms…</small> : null}
          {formsError ? <p className={styles.error}>{formsError}</p> : null}
          <Link href="/admin/forms">Open Forms &amp; Submissions</Link>
        </div>
      ) : loading ? (
        <p className={styles.muted}>Loading form fields and design…</p>
      ) : error && !form ? (
        <p className={styles.error}>{error}</p>
      ) : !form ? (
        <p className={styles.muted}>Selected form could not be loaded.</p>
      ) : (
        <>
          <div className={styles.formSummary}>
            <div><strong>{form.title}</strong><small>/{form.slug} · {fields.length} field(s)</small></div>
            <span>{form.status || "DRAFT"}</span>
          </div>

          {activeTab === "content" ? (
            <>
              <div className={styles.settingsSection}>
                <strong>Form Details</strong>
                <div className={styles.controlGrid}>
                  <TextField label="Form Name" value={form.title} onChange={(value) => setForm((current) => current ? { ...current, title: value } : current)} />
                  <TextField label="Form Slug" value={form.slug} onChange={(value) => setForm((current) => current ? { ...current, slug: value.toLowerCase().replace(/[^a-z0-9-]/g, "-") } : current)} />
                  <label className={`${styles.control} ${styles.fullWidth}`}>
                    <span>Description</span>
                    <BuilderRichTextEditor value={form.description || ""} onChange={(value) => setForm((current) => current ? { ...current, description: value } : current)} height={220} minHeight={180} enableDynamicContent={false} />
                  </label>
                  <SelectField label="Status" value={form.status || "DRAFT"} onChange={(value) => setForm((current) => current ? { ...current, status: value } : current)} options={[{ label: "Draft", value: "DRAFT" }, { label: "Published", value: "PUBLISHED" }, { label: "Archived", value: "ARCHIVED" }]} />
                </div>
              </div>

              <div className={styles.sectionHeading}>
                <div><strong>Form Fields</strong><small>Add, edit, duplicate, delete and reorder fields. Set each field width.</small></div>
                <button type="button" onClick={addField}><Plus size={14} /> Add Field</button>
              </div>
              <div className={styles.controlGrid}>
                <SelectField label="New Field Type" value={newFieldType} onChange={setNewFieldType} options={[...FIELD_TYPES]} />
                <button type="button" className={styles.saveButton} style={{ alignSelf: "end" }} onClick={addField}><Plus size={14} /> Add Selected Field</button>
              </div>
              <div className={styles.fieldList}>
                {fields.map((field, index) => (
                  <div
                    className={`${styles.fieldRow} ${selectedFieldId === field.id ? styles.fieldRowActive : ""}`}
                    key={field.id}
                    draggable
                    onDragStart={(event) => {
                      event.dataTransfer.effectAllowed = "move";
                      event.dataTransfer.setData("text/plain", field.id);
                      setDraggingFieldId(field.id);
                    }}
                    onDragOver={(event) => event.preventDefault()}
                    onDrop={(event) => {
                      event.preventDefault();
                      const draggedId = event.dataTransfer.getData("text/plain") || draggingFieldId;
                      if (draggedId && draggedId !== field.id) reorderField(draggedId, field.id);
                    }}
                    onDragEnd={() => setDraggingFieldId(null)}
                    style={{ opacity: draggingFieldId === field.id ? 0.45 : 1, cursor: "grab" }}
                  >
                    <button type="button" className={styles.fieldSelect} onClick={() => setSelectedFieldId(field.id)}>
                      <span className={styles.dragGrip}>⠿</span>
                      <span className={styles.fieldRowLabel}>{field.label || "New Field"}</span>
                      <small>{FIELD_TYPES.find((item) => item.value === field.type)?.label || `Legacy: ${field.type}`}</small>
                    </button>
                    <div className={styles.fieldActions}>
                      <button type="button" title="Move up" aria-label="Move up" disabled={index === 0} onClick={() => moveField(index, -1)}><ArrowUp size={13} /></button>
                      <button type="button" title="Move down" aria-label="Move down" disabled={index === fields.length - 1} onClick={() => moveField(index, 1)}><ArrowDown size={13} /></button>
                      <button type="button" title="Duplicate" aria-label="Duplicate field" onClick={() => duplicateField(field.id)}><Copy size={13} /></button>
                      <button type="button" title="Delete" aria-label="Delete field" onClick={() => removeField(field.id)}><Trash2 size={13} /></button>
                    </div>
                  </div>
                ))}
                {!fields.length ? <p className={styles.muted}>No fields yet. Add your first field.</p> : null}
              </div>

              {selectedField ? (
                <div className={styles.fieldEditor}>
                  <div className={styles.subTabs}>
                    <button type="button" className={fieldTab === "content" ? styles.subTabActive : ""} onClick={() => setFieldTab("content")}>Content</button>
                    <button type="button" className={fieldTab === "advanced" ? styles.subTabActive : ""} onClick={() => setFieldTab("advanced")}>Advanced</button>
                  </div>
                  {fieldTab === "content" ? (
                    <div className={styles.controlGrid}>
                      <SelectField label="Type" value={selectedField.type} onChange={(value) => patchField(selectedField.id, { type: value })} options={fieldOptions} />
                      <TextField label="Label" value={selectedField.label} onChange={(value) => patchField(selectedField.id, { label: value })} />
                       {!LABEL_VISIBILITY_UNSUPPORTED_TYPES.has(selectedField.type) ? (
                         <label className={styles.checkControl}>
                           <input
                             type="checkbox"
                             checked={selectedField.showLabel !== false}
                             onChange={(event) => patchField(selectedField.id, { showLabel: event.target.checked })}
                           />
                           <span>Show Label</span>
                         </label>
                       ) : null}
                      <TextField label="Placeholder" value={selectedField.placeholder} onChange={(value) => patchField(selectedField.id, { placeholder: value })} />
                      <SelectField label="Column Width" value={String(selectedField.columnWidth || 12)} onChange={(value) => patchField(selectedField.id, { columnWidth: Number(value) })} options={WIDTHS.map((item) => ({ label: item.label, value: String(item.value) }))} />
                      <SelectField label="Tablet Column Width" value={String(selectedField.columnWidthTablet ?? "inherit")} onChange={(value) => patchField(selectedField.id, { columnWidthTablet: value === "inherit" ? undefined : Number(value) })} options={[{ label: "Inherit Desktop", value: "inherit" }, ...WIDTHS.map((item) => ({ label: item.label, value: String(item.value) }))]} />
                      <SelectField label="Mobile Column Width" value={String(selectedField.columnWidthMobile ?? 12)} onChange={(value) => patchField(selectedField.id, { columnWidthMobile: Number(value) })} options={WIDTHS.map((item) => ({ label: item.label, value: String(item.value) }))} />
                      {selectedField.type !== "password" ? <TextField label="Default Value" value={selectedField.defaultValue || ""} onChange={(value) => patchField(selectedField.id, { defaultValue: value })} /> : <p className={`${styles.muted} ${styles.fullWidth}`}>Password values are checked during submission but never stored in the submissions database.</p>}
                      {selectedField.type === "paragraph" ? <TextField label="Rows" type="number" value={selectedField.rows || 4} onChange={(value) => patchField(selectedField.id, { rows: Math.max(2, Math.min(20, Number(value) || 4)) })} /> : null}
                      {optionType ? <label className={`${styles.control} ${styles.fullWidth}`}><span>Options (one per line)</span><textarea style={{ ...controlStyle, minHeight: 90 }} value={selectedField.optionsText} onChange={(event) => patchField(selectedField.id, { optionsText: event.target.value })} /></label> : null}
                      {selectedField.type === "dropdown" || selectedField.type === "multi-select" || selectedField.type === "file" ? <label className={styles.checkControl}><input type="checkbox" checked={selectedField.multiple === true || selectedField.type === "multi-select"} onChange={(event) => patchField(selectedField.id, { multiple: event.target.checked })} disabled={selectedField.type === "multi-select"} /><span>{selectedField.type === "file" ? "Allow multiple files" : "Allow multiple selections"}</span></label> : null}
                      {selectedField.type === "number" ? <><TextField label="Minimum" type="number" value={selectedField.min ?? ""} onChange={(value) => patchField(selectedField.id, { min: value === "" ? undefined : Number(value) })} /><TextField label="Maximum" type="number" value={selectedField.max ?? ""} onChange={(value) => patchField(selectedField.id, { max: value === "" ? undefined : Number(value) })} /></> : null}
                      {selectedField.type === "consent" ? <label className={`${styles.control} ${styles.fullWidth}`}><span>Acceptance Text</span><textarea style={{ ...controlStyle, minHeight: 70 }} value={selectedField.acceptanceText || selectedField.label} onChange={(event) => patchField(selectedField.id, { acceptanceText: event.target.value })} /></label> : null}
                      {selectedField.type === "html" ? <label className={`${styles.control} ${styles.fullWidth}`}><span>HTML Content (sanitized before display)</span><textarea style={{ ...controlStyle, minHeight: 120, fontFamily: "monospace" }} value={selectedField.content || ""} onChange={(event) => patchField(selectedField.id, { content: event.target.value })} /></label> : null}
                      {selectedField.type === "file" ? <><TextField label="Allowed file types" value={selectedField.allowedFileTypes || ".pdf,.jpg,.png,.csv"} onChange={(value) => patchField(selectedField.id, { allowedFileTypes: value })} /><TextField label="Maximum size (MB)" type="number" value={selectedField.maxFileSize || 10} onChange={(value) => patchField(selectedField.id, { maxFileSize: Math.max(1, Math.min(10, Number(value) || 10)) })} /></> : null}
                      {selectedField.type === "recaptcha" || selectedField.type === "recaptcha_v3" ? <>
                        <TextField label="Google reCAPTCHA Site Key" value={selectedField.siteKey || ""} onChange={(value) => patchField(selectedField.id, { siteKey: value.trim() })} />
                        {selectedField.type === "recaptcha_v3" ? <SelectField label="Minimum Score" value={String(selectedField.minimumScore ?? 0.5)} onChange={(value) => patchField(selectedField.id, { minimumScore: Number(value) })} options={[{ label: "0.3 – More permissive", value: "0.3" }, { label: "0.5 – Balanced", value: "0.5" }, { label: "0.7 – Stricter", value: "0.7" }, { label: "0.9 – Strictest", value: "0.9" }]} /> : null}
                        <p className={`${styles.muted} ${styles.fullWidth}`}>Configure the matching secret as RECAPTCHA_SECRET_KEY on the server. The secret is never stored in the form.</p>
                      </> : null}
                      {selectedField.type === "honeypot" ? <p className={`${styles.muted} ${styles.fullWidth}`}>This anti-spam field is hidden on the public form. Bots that fill the hidden website field are rejected.</p> : null}
                      {!["recaptcha", "recaptcha_v3", "honeypot", "html", "page-break"].includes(selectedField.type) ? <label className={styles.checkControl}><input type="checkbox" checked={selectedField.required === true} onChange={(event) => patchField(selectedField.id, { required: event.target.checked })} /><span>Required</span></label> : null}
                    </div>
                  ) : (
                    <div className={styles.controlGrid}>
                      <TextField label="Field ID" value={selectedField.id} onChange={(value) => {
                        const nextId = value.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 100);
                        if (!nextId || fields.some((field) => field.id === nextId && field.id !== selectedField.id)) return;
                        const previousId = selectedField.id;
                        patchField(previousId, { id: nextId });
                        setSettings((current) => {
                          const currentNotifications = asRecord(current.notifications);
                          return {
                            ...current,
                            notifications: {
                              ...currentNotifications,
                              toFieldId: currentNotifications.toFieldId === previousId ? nextId : currentNotifications.toFieldId,
                              ccFieldId: currentNotifications.ccFieldId === previousId ? nextId : currentNotifications.ccFieldId,
                              replyToFieldId: currentNotifications.replyToFieldId === previousId ? nextId : currentNotifications.replyToFieldId,
                            },
                          };
                        });
                        setSelectedFieldId(nextId);
                      }} />
                      <TextField label="Help Text" value={selectedField.helpText || ""} onChange={(value) => patchField(selectedField.id, { helpText: value })} />
                      <TextField label="CSS Class" value={selectedField.cssClass || ""} onChange={(value) => patchField(selectedField.id, { cssClass: value })} />
                    </div>
                  )}
                </div>
              ) : null}

              <div className={styles.settingsSection}>
                <strong>Buttons</strong>
                <div className={styles.controlGrid}>
                  <TextField label="Submit Button Text" value={messages.submitButtonText || "Submit"} onChange={(value) => patchMessages("submitButtonText", value)} />
                  <SelectField label="Button Size" value={String(settings.buttonSize || "md")} onChange={patchButtonSize} options={[{ label: "Extra Small", value: "xs" }, { label: "Small", value: "sm" }, { label: "Medium", value: "md" }, { label: "Large", value: "lg" }, { label: "Extra Large", value: "xl" }]} />
                  <SelectField label="Button Column Width" value={String(settings.buttonColumnWidth || "100%")} onChange={(value) => patchSettings("buttonColumnWidth", value)} options={["25%", "33%", "50%", "66%", "75%", "100%"].map((value) => ({ label: value, value }))} />
                  <SelectField label="Button Alignment" value={String(settings.buttonAlignment || formStyles.buttonAlignment || "left")} onChange={(value) => patchSettings("buttonAlignment", value)} options={[{ label: "Left", value: "left" }, { label: "Center", value: "center" }, { label: "Right", value: "right" }]} />
                  {stepCountForControls(fields) > 1 ? <>
                    <TextField label="Previous Button Text" value={messages.previousButtonText || "Previous"} onChange={(value) => patchMessages("previousButtonText", value)} />
                    <TextField label="Next Button Text" value={messages.nextButtonText || "Next"} onChange={(value) => patchMessages("nextButtonText", value)} />
                  </> : null}
                </div>
              </div>
              <div className={styles.settingsSection}>
                <strong>Submit Messages &amp; Redirect</strong>
                <div className={styles.controlGrid}>
                  <TextField label="Success Message" value={messages.successMessage || "Thank you. Your response has been received."} onChange={(value) => patchMessages("successMessage", value)} />
                  <TextField label="Error Message" value={messages.errorMessage || "Unable to submit the form. Please try again."} onChange={(value) => patchMessages("errorMessage", value)} />
                  <TextField label="Redirect URL (optional)" value={messages.redirectUrl || ""} onChange={(value) => patchMessages("redirectUrl", value)} placeholder="/thank-you" />
                </div>
              </div>

              <div className={styles.settingsSection}>
                <strong>Steps &amp; Navigation</strong>
                <div className={styles.controlGrid}>
                  <SelectField label="Step Indicator" value={settings.stepIndicatorType || "none"} onChange={(value) => patchSettings("stepIndicatorType", value)} options={[{ label: "None", value: "none" }, { label: "Number", value: "number" }, { label: "Step Name", value: "text" }, { label: "Progress Bar", value: "progress" }]} />
                </div>
              </div>

              <div className={styles.settingsSection}>
                <strong>Actions After Submit</strong>
                <label className={styles.checkControl}><input type="checkbox" checked={notifications.enabled === true} onChange={(event) => patchNotifications({ enabled: event.target.checked })} /><span>Send email notification</span></label>
                {notifications.enabled === true ? (
                  <div className={styles.controlGrid}>
                    <TextField label="Verified From Email" value={notifications.fromEmail || ""} onChange={(value) => patchNotifications({ fromEmail: value })} />
                    <SelectField label="To Recipient Source" value={notifications.toMode || "static"} onChange={(value) => patchNotifications({ toMode: value })} options={[{ label: "Fixed email addresses", value: "static" }, { label: "Email field in this form", value: "dynamic" }]} />
                    {notifications.toMode === "dynamic" ? (
                      <SelectField label="To Email Field" value={notifications.toFieldId || ""} onChange={(value) => patchNotifications({ toFieldId: value })} options={emailFieldOptions} />
                    ) : (
                      <TextField label="To email addresses" value={notifications.toEmails || ""} onChange={(value) => patchNotifications({ toMode: "static", toEmails: value })} placeholder="sales@example.com, team@example.com" />
                    )}
                    <SelectField label="CC Recipient Source" value={notifications.ccMode || "static"} onChange={(value) => patchNotifications({ ccMode: value })} options={[{ label: "Fixed email addresses", value: "static" }, { label: "Email field in this form", value: "dynamic" }]} />
                    {notifications.ccMode === "dynamic" ? (
                      <SelectField label="CC Email Field" value={notifications.ccFieldId || ""} onChange={(value) => patchNotifications({ ccFieldId: value })} options={emailFieldOptions} />
                    ) : (
                      <TextField label="CC email addresses" value={notifications.ccEmails || ""} onChange={(value) => patchNotifications({ ccMode: "static", ccEmails: value })} placeholder="copy@example.com" />
                    )}
                    <SelectField label="Reply-To Email Field" value={notifications.replyToFieldId || ""} onChange={(value) => patchNotifications({ replyToFieldId: value })} options={emailFieldOptions} />
                    {!emailFields.length ? <p className={styles.muted}>Add an Email field to use dynamic recipients or Reply-To.</p> : null}
                  </div>
                ) : null}
                <small>Submissions are stored in Forms &amp; Leads. Email delivery requires the project SMTP environment variables.</small>
              </div>
            </>
          ) : activeTab === "style" ? (
            <div className={styles.styleGroups}>
              <div className={styles.settingsSection}><strong>Form Container</strong><div className={styles.controlGrid}>
                <ColorField label="Background (use transparent for none)" value={formStyles.formBackground} onChange={(value) => patchStyle("formBackground", value)} globalColors={globalColors} />
                <TextField label="Form Max Width" value={formStyles.formMaxWidth} onChange={(value) => patchStyle("formMaxWidth", value)} />
                <TextField label="Padding" value={formStyles.formPadding} onChange={(value) => patchStyle("formPadding", value)} />
                <SelectField label="Border Type" value={formStyles.formBorderStyle} onChange={(value) => patchStyle("formBorderStyle", value)} options={["none", "solid", "dashed", "dotted", "double"].map((value) => ({ label: value, value }))} />
                <TextField label="Border Width" value={formStyles.formBorderWidth} onChange={(value) => patchStyle("formBorderWidth", value)} />
                <ColorField label="Border Color" value={formStyles.formBorderColor} onChange={(value) => patchStyle("formBorderColor", value)} globalColors={globalColors} />
                <TextField label="Border Radius" value={formStyles.formBorderRadius} onChange={(value) => patchStyle("formBorderRadius", value)} />
                <TextField label="Box Shadow" value={formStyles.formBoxShadow} onChange={(value) => patchStyle("formBoxShadow", value)} />
                <TextField label="Columns Gap" value={formStyles.columnsGap} onChange={(value) => patchStyle("columnsGap", value)} />
                <TextField label="Rows Gap" value={formStyles.rowsGap} onChange={(value) => patchStyle("rowsGap", value)} />
              </div></div>
              <div className={styles.settingsSection}><strong>Label Typography</strong><div className={styles.controlGrid}>
                <ColorField label="Text Color" value={formStyles.labelColor} onChange={(value) => patchStyle("labelColor", value)} globalColors={globalColors} />
                <FontField label="Font Family" value={formStyles.labelFontFamily} onChange={(value) => patchStyle("labelFontFamily", value)} globalFonts={globalFonts} />
                <TextField label="Font Size" value={formStyles.labelFontSize} onChange={(value) => patchStyle("labelFontSize", value)} />
                <TextField label="Font Weight" value={formStyles.labelFontWeight} onChange={(value) => patchStyle("labelFontWeight", value)} />
                <TextField label="Line Height" value={formStyles.labelLineHeight} onChange={(value) => patchStyle("labelLineHeight", value)} />
                <TextField label="Letter Spacing" value={formStyles.labelLetterSpacing} onChange={(value) => patchStyle("labelLetterSpacing", value)} />
                <SelectField label="Text Transform" value={formStyles.labelTextTransform} onChange={(value) => patchStyle("labelTextTransform", value)} options={["none", "uppercase", "lowercase", "capitalize"].map((value) => ({ label: value, value }))} />
                <TextField label="Label Spacing" value={formStyles.labelSpacing} onChange={(value) => patchStyle("labelSpacing", value)} />
              </div></div>
              <div className={styles.settingsSection}><strong>Input Fields</strong><div className={styles.controlGrid}>
                <ColorField label="Text Color" value={formStyles.fieldTextColor} onChange={(value) => patchStyle("fieldTextColor", value)} globalColors={globalColors} />
                <ColorField label="Placeholder Color" value={formStyles.fieldPlaceholderColor} onChange={(value) => patchStyle("fieldPlaceholderColor", value)} globalColors={globalColors} />
                <ColorField label="Background" value={formStyles.fieldBackground} onChange={(value) => patchStyle("fieldBackground", value)} globalColors={globalColors} />
                <SelectField label="Border Type" value={formStyles.fieldBorderStyle} onChange={(value) => patchStyle("fieldBorderStyle", value)} options={["none", "solid", "dashed", "dotted", "double"].map((value) => ({ label: value, value }))} />
                <TextField label="Border Width" value={formStyles.fieldBorderWidth} onChange={(value) => patchStyle("fieldBorderWidth", value)} />
                <ColorField label="Border Color" value={formStyles.fieldBorderColor} onChange={(value) => patchStyle("fieldBorderColor", value)} globalColors={globalColors} />
                <TextField label="Border Radius" value={formStyles.fieldBorderRadius} onChange={(value) => patchStyle("fieldBorderRadius", value)} />
                <TextField label="Padding" value={formStyles.fieldPadding} onChange={(value) => patchStyle("fieldPadding", value)} />
                <ColorField label="Focus Border Color" value={formStyles.fieldFocusColor} onChange={(value) => patchStyle("fieldFocusColor", value)} globalColors={globalColors} />
                <FontField label="Font Family" value={formStyles.fieldFontFamily} onChange={(value) => patchStyle("fieldFontFamily", value)} globalFonts={globalFonts} />
                <TextField label="Font Size" value={formStyles.fieldFontSize} onChange={(value) => patchStyle("fieldFontSize", value)} />
                <TextField label="Line Height" value={formStyles.fieldLineHeight} onChange={(value) => patchStyle("fieldLineHeight", value)} />
                <TextField label="Letter Spacing" value={formStyles.fieldLetterSpacing} onChange={(value) => patchStyle("fieldLetterSpacing", value)} />
              </div></div>
              <div className={styles.settingsSection}><strong>HTML Field</strong><div className={styles.controlGrid}>
                <ColorField label="Text Color" value={formStyles.htmlColor} onChange={(value) => patchStyle("htmlColor", value)} globalColors={globalColors} />
                <FontField label="Font Family" value={formStyles.htmlFontFamily} onChange={(value) => patchStyle("htmlFontFamily", value)} globalFonts={globalFonts} />
                <TextField label="Font Size" value={formStyles.htmlFontSize} onChange={(value) => patchStyle("htmlFontSize", value)} />
                <TextField label="Line Height" value={formStyles.htmlLineHeight} onChange={(value) => patchStyle("htmlLineHeight", value)} />
                <TextField label="Spacing" value={formStyles.htmlSpacing} onChange={(value) => patchStyle("htmlSpacing", value)} />
              </div></div>
              <div className={styles.settingsSection}><strong>Steps</strong><div className={styles.controlGrid}>
                <ColorField label="Text Color" value={formStyles.stepColor} onChange={(value) => patchStyle("stepColor", value)} globalColors={globalColors} />
                <ColorField label="Active Color" value={formStyles.stepActiveColor} onChange={(value) => patchStyle("stepActiveColor", value)} globalColors={globalColors} />
                <ColorField label="Progress Background" value={formStyles.stepProgressBackground} onChange={(value) => patchStyle("stepProgressBackground", value)} globalColors={globalColors} />
                <TextField label="Progress Height" value={formStyles.stepProgressHeight} onChange={(value) => patchStyle("stepProgressHeight", value)} />
              </div></div>
              <div className={styles.settingsSection}><strong>Submit Button</strong><div className={styles.controlGrid}>
                <ColorField label="Text Color" value={formStyles.buttonTextColor} onChange={(value) => patchStyle("buttonTextColor", value)} globalColors={globalColors} />
                <ColorField label="Background" value={formStyles.buttonBackground} onChange={(value) => patchStyle("buttonBackground", value)} globalColors={globalColors} />
                <ColorField label="Hover Text Color" value={formStyles.buttonHoverTextColor} onChange={(value) => patchStyle("buttonHoverTextColor", value)} globalColors={globalColors} />
                <ColorField label="Hover Background" value={formStyles.buttonHoverBackground} onChange={(value) => patchStyle("buttonHoverBackground", value)} globalColors={globalColors} />
                <SelectField label="Border Type" value={formStyles.buttonBorderStyle} onChange={(value) => patchStyle("buttonBorderStyle", value)} options={["none", "solid", "dashed", "dotted", "double"].map((value) => ({ label: value, value }))} />
                <TextField label="Border Width" value={formStyles.buttonBorderWidth} onChange={(value) => patchStyle("buttonBorderWidth", value)} />
                <ColorField label="Border Color" value={formStyles.buttonBorderColor} onChange={(value) => patchStyle("buttonBorderColor", value)} globalColors={globalColors} />
                <TextField label="Border Radius" value={formStyles.buttonBorderRadius} onChange={(value) => patchStyle("buttonBorderRadius", value)} />
                <TextField label="Padding" value={formStyles.buttonPadding} onChange={(value) => patchStyle("buttonPadding", value)} />
                <TextField label="Gap Above Submit Button" value={formStyles.buttonTopGap} onChange={(value) => patchStyle("buttonTopGap", value)} />
                <FontField label="Font Family" value={formStyles.buttonFontFamily} onChange={(value) => patchStyle("buttonFontFamily", value)} globalFonts={globalFonts} />
                <TextField label="Font Size" value={formStyles.buttonFontSize} onChange={(value) => patchStyle("buttonFontSize", value)} />
                <SelectField label="Font Weight" value={formStyles.buttonFontWeight} onChange={(value) => patchStyle("buttonFontWeight", value)} options={["400", "500", "600", "700", "800", "900"].map((value) => ({ label: value, value }))} />
                <TextField label="Line Height" value={formStyles.buttonLineHeight} onChange={(value) => patchStyle("buttonLineHeight", value)} />
                <TextField label="Letter Spacing" value={formStyles.buttonLetterSpacing} onChange={(value) => patchStyle("buttonLetterSpacing", value)} />
                <SelectField label="Text Transform" value={formStyles.buttonTextTransform} onChange={(value) => patchStyle("buttonTextTransform", value)} options={["none", "uppercase", "lowercase", "capitalize"].map((value) => ({ label: value, value }))} />
                <p className={`${styles.muted} ${styles.fullWidth}`}>Button size, column width and alignment are configured in Content → Buttons. Use this panel for typography, colors, border and hover design.</p>
              </div></div>
              <div className={styles.settingsSection}><strong>Messages</strong><div className={styles.controlGrid}>
                <ColorField label="Success Color" value={formStyles.successMessageColor} onChange={(value) => patchStyle("successMessageColor", value)} globalColors={globalColors} />
                <ColorField label="Error Color" value={formStyles.errorMessageColor} onChange={(value) => patchStyle("errorMessageColor", value)} globalColors={globalColors} />
                <TextField label="Font Size" value={formStyles.messageFontSize} onChange={(value) => patchStyle("messageFontSize", value)} />
              </div></div>
            </div>
          ) : (
            <div className={styles.settingsSection}>
              <strong>Additional Options</strong>
              <div className={styles.controlGrid}>
                <label className={styles.checkControl}><input type="checkbox" checked={settings.displayTitle === true} onChange={(event) => patchSettings("displayTitle", event.target.checked)} /><span>Show form title</span></label>
                <label className={styles.checkControl}><input type="checkbox" checked={settings.displayDescription === true} onChange={(event) => patchSettings("displayDescription", event.target.checked)} /><span>Show form description</span></label>
                <label className={styles.checkControl}><input type="checkbox" checked={settings.showLabels !== false} onChange={(event) => patchSettings("showLabels", event.target.checked)} /><span>Show field labels</span></label>
                <label className={styles.checkControl}><input type="checkbox" checked={settings.showRequiredMark !== false} onChange={(event) => patchSettings("showRequiredMark", event.target.checked)} /><span>Show required mark</span></label>
                <label className={styles.checkControl}><input type="checkbox" checked={settings.honeypotEnabled !== false} onChange={(event) => patchSettings("honeypotEnabled", event.target.checked)} /><span>Enable honeypot protection</span></label>
                <label className={styles.checkControl}><input type="checkbox" checked={advanced.recaptchaEnabled === true} onChange={(event) => patchSettings("advanced", { ...advanced, recaptchaEnabled: event.target.checked })} /><span>Enable Google reCAPTCHA v3</span></label>
                {advanced.recaptchaEnabled === true ? <>
                  <TextField label="reCAPTCHA v3 Site Key" value={advanced.recaptchaSiteKey || ""} onChange={(value) => patchSettings("advanced", { ...advanced, recaptchaSiteKey: value.trim() })} />
                  <SelectField label="Minimum Score" value={String(advanced.recaptchaMinimumScore || "0.5")} onChange={(value) => patchSettings("advanced", { ...advanced, recaptchaMinimumScore: value })} options={[{ label: "0.3 – More permissive", value: "0.3" }, { label: "0.5 – Balanced", value: "0.5" }, { label: "0.7 – Stricter", value: "0.7" }, { label: "0.9 – Strictest", value: "0.9" }]} />
                  <p className={`${styles.muted} ${styles.fullWidth}`}>Set the matching secret on the server as RECAPTCHA_SECRET_KEY. The secret is never stored in this form.</p>
                </> : null}
                <TextField label="Form HTML ID" value={advanced.htmlId || ""} onChange={(value) => patchSettings("advanced", { ...advanced, htmlId: value.replace(/[^a-zA-Z0-9_-]/g, "-") })} />
                <TextField label="Submit Button ID" value={advanced.submitButtonId || ""} onChange={(value) => patchSettings("advanced", { ...advanced, submitButtonId: value.replace(/[^a-zA-Z0-9_-]/g, "-") })} />
                <TextField label="Form CSS Classes" value={advanced.cssClasses || ""} onChange={(value) => patchSettings("advanced", { ...advanced, cssClasses: value.replace(/[^a-zA-Z0-9 _-]/g, "") })} />
              </div>
            </div>
          )}

          {(error || notice) ? <p className={error ? styles.error : styles.notice} role={error ? "alert" : "status"}>{error || notice}</p> : null}
          <button type="button" className={styles.saveButton} disabled={saving || loading} onClick={() => void save()}>
            <Save size={14} /> {saving ? "Saving Form…" : "Save Form"}
          </button>
        </>
      )}
    </section>
  );
}

// FORM PREVIEW FIELD TYPES FIX V1
