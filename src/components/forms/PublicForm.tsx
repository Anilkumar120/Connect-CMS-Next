
"use client";

import {
  useState,
  useRef,
  type ChangeEvent,
  type FormEvent,
  type FocusEvent,
  type KeyboardEvent,
  type CSSProperties,
} from "react";
import sanitizeHtml from "sanitize-html";
import { sanitizeBuilderRichText } from "@/lib/builder/rich-text";
import Script from "next/script";

import type { FormField } from "@/lib/forms";

type Props = {
  title: string;
  description: string;
  fields: FormField[];
  settings?: unknown;
  styles: unknown;
  slug: string;
  preview?: boolean;
  embedded?: boolean;
};

type FormValues = Record<string, unknown>;

const STRUCTURAL_FIELDS = [
  "html",
  "divider",
  "section",
  "page-break",
  "recaptcha_v3",
  "honeypot",
];

function safeCssValue(value: unknown, fallback: string): string {
  if (typeof value !== "string" || !value.trim() || value.length > 180) return fallback;
  const candidate = value.trim();
  return /^[#(),.%/\w\s-]+$/i.test(candidate) ? candidate : fallback;
}
type PublicFieldPosition = {
  columnStart: number;
  columnWidth: number;
  row: number;
};

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

/** Read settings.layout.rows while keeping Form.fields as the source of truth. */
function getPublicFieldPositions(
  fields: FormField[],
  settings: unknown
): Map<string, PublicFieldPosition> {
  const positions = new Map<string, PublicFieldPosition>();
  const fieldById = new Map(fields.map((field) => [field.id, field]));
  const settingsObject = isPlainRecord(settings) ? settings : {};
  const layout = isPlainRecord(settingsObject.layout) ? settingsObject.layout : null;
  const rawRows = layout && Array.isArray(layout.rows) ? layout.rows : null;

  // Older forms without a saved layout continue to display full-width fields.
  if (!rawRows) {
    fields.forEach((field, index) => {
      positions.set(field.id, { columnStart: 1, columnWidth: 12, row: index + 1 });
    });
    return positions;
  }

  const allowedWidths = [3, 4, 6, 8, 9, 12];
  const used = new Set<string>();
  let rowOffset = 0;

  for (const rawRow of rawRows) {
    if (!isPlainRecord(rawRow)) continue;
    const columns = Array.isArray(rawRow.columns) ? rawRow.columns : [];
    let columnStart = 1;
    let rowHeight = 0;

    for (const rawColumn of columns) {
      if (!isPlainRecord(rawColumn) || columnStart > 12) continue;
      const rawWidth = Number(rawColumn.width);
      const requestedWidth = allowedWidths.includes(rawWidth) ? rawWidth : 12;
      const columnWidth = Math.max(1, Math.min(requestedWidth, 13 - columnStart));
      const rawIds = Array.isArray(rawColumn.fieldIds) ? rawColumn.fieldIds : [];
      let visibleIndex = 0;

      for (const rawId of rawIds) {
        if (typeof rawId !== "string" || used.has(rawId)) continue;
        const field = fieldById.get(rawId);
        if (!field) continue;
        used.add(rawId);

        // Hidden inputs do not take up a visible grid cell.
        if (field.type === "hidden") {
          positions.set(field.id, { columnStart, columnWidth, row: rowOffset + 1 });
          continue;
        }

        positions.set(field.id, {
          columnStart,
          columnWidth,
          row: rowOffset + visibleIndex + 1,
        });
        visibleIndex += 1;
      }

      rowHeight = Math.max(rowHeight, visibleIndex);
      columnStart += columnWidth;
    }

    rowOffset += Math.max(1, rowHeight);
  }

  // Never hide fields if a saved layout is incomplete or from an older version.
  fields.filter((field) => !used.has(field.id)).forEach((field) => {
    rowOffset += 1;
    positions.set(field.id, { columnStart: 1, columnWidth: 12, row: rowOffset });
  });

  return positions;
}

export default function PublicForm({
  title,
  description,
  fields,
  settings,
  styles,
  slug,
  preview = false,
  embedded = false,
}: Props) {
  const [values, setValues] = useState<FormValues>(() => {
    const initial: FormValues = {};

    for (const field of fields) {
      if (field.type === "hidden") {
        initial[field.id] = field.defaultValue ?? field.placeholder ?? "";
      } else if (field.defaultValue && field.type !== "password") {
        initial[field.id] = (field.type === "multi-select" || (field.type === "dropdown" && field.multiple === true))
          ? field.defaultValue.split(/[\n,]/).map((value) => value.trim()).filter(Boolean)
          : field.type === "checkbox" && (field.options ?? []).length > 0
            ? field.defaultValue.split(/[\n,]/).map((value) => value.trim()).filter(Boolean)
            : field.defaultValue;
      }

      if (field.type === "scale") {
        initial[field.id] = 1;
      }
    }

    return initial;
  });

  const [files, setFiles] = useState<Record<string, File[]>>({});
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [complete, setComplete] = useState(false);
  const [buttonHovered, setButtonHovered] = useState(false);
  const [activeStep, setActiveStep] = useState(0);
  const formElementRef = useRef<HTMLFormElement>(null);

  // Searchable City dropdown state
  const [citySearch, setCitySearch] = useState<Record<string, string>>({});
  const [cityDropdownOpen, setCityDropdownOpen] = useState<
    Record<string, boolean>
  >({});

  function setValue(fieldId: string, value: unknown) {
    setValues((current) => ({ ...current, [fieldId]: value }));
  }

  const look =
    styles && typeof styles === "object"
      ? (styles as Record<string, unknown>)
      : {};
  const formSettings =
    settings && typeof settings === "object" && !Array.isArray(settings)
      ? (settings as Record<string, unknown>)
      : {};
  const formMessages =
    formSettings.formMessages &&
    typeof formSettings.formMessages === "object" &&
    !Array.isArray(formSettings.formMessages)
      ? (formSettings.formMessages as Record<string, unknown>)
      : {};

  const primaryColor = safeCssValue(look.buttonBackground ?? look.primaryColor, "#0c2f55");
  const submitButtonText =
    typeof formMessages.submitButtonText === "string" && formMessages.submitButtonText.trim()
      ? formMessages.submitButtonText
      : "Submit";
  const showLabels = formSettings.showLabels !== false;
  const showRequiredMark = formSettings.showRequiredMark !== false;
  const advanced = formSettings.advanced && typeof formSettings.advanced === "object" && !Array.isArray(formSettings.advanced)
    ? formSettings.advanced as Record<string, unknown>
    : {};
  const safeSlug = slug.replace(/[^a-zA-Z0-9_-]/g, "-");
  const safeDescriptionHtml = sanitizeBuilderRichText(description);
  const formId = typeof advanced.htmlId === "string" && /^[a-zA-Z][a-zA-Z0-9_-]{0,80}$/.test(advanced.htmlId) ? advanced.htmlId : undefined;
  const extraClasses = typeof advanced.cssClasses === "string" ? advanced.cssClasses.split(/\s+/).filter((item) => /^[a-zA-Z_][a-zA-Z0-9_-]{0,60}$/.test(item)).join(" ") : "";
  const submitButtonId = typeof advanced.submitButtonId === "string" && /^[a-zA-Z][a-zA-Z0-9_-]{0,80}$/.test(advanced.submitButtonId) ? advanced.submitButtonId : undefined;
  const displayTitle = formSettings.displayTitle !== false;
  const displayDescription = formSettings.displayDescription !== false;
  const recaptchaV2Field = fields.find((field) => field.type === "recaptcha");
  const recaptchaV3Field = fields.find((field) => field.type === "recaptcha_v3");
  const recaptchaEnabled = advanced.recaptchaEnabled === true || Boolean(recaptchaV3Field);
  const recaptchaSiteKey = (typeof recaptchaV3Field?.siteKey === "string" && recaptchaV3Field.siteKey.trim()) || (typeof advanced.recaptchaSiteKey === "string" ? advanced.recaptchaSiteKey.trim() : "");
  const recaptchaV2SiteKey = typeof recaptchaV2Field?.siteKey === "string" ? recaptchaV2Field.siteKey.trim() : "";
  const recaptchaScriptUrl = recaptchaEnabled && recaptchaSiteKey
    ? `https://www.google.com/recaptcha/api.js?render=${encodeURIComponent(recaptchaSiteKey)}`
    : recaptchaV2Field && recaptchaV2SiteKey
      ? "https://www.google.com/recaptcha/api.js"
      : "";

  const formBackground = safeCssValue(look.formBackground, "#ffffff");
  const formMaxWidth = safeCssValue(look.formMaxWidth, "720px");
  const formPadding = safeCssValue(look.formPadding, preview || embedded ? "16px" : "32px");
  const formBorderStyle = safeCssValue(look.formBorderStyle, "none");
  const formBorderWidth = safeCssValue(look.formBorderWidth, "1px");
  const formBorderColor = safeCssValue(look.formBorderColor, "#e2e8f0");
  const formBorder = formBorderStyle === "none" ? "none" : `${formBorderWidth} ${formBorderStyle || "solid"} ${formBorderColor}`;
  const formBorderRadius = safeCssValue(look.formBorderRadius, "12px");
  const formBoxShadow = safeCssValue(look.formBoxShadow, preview || embedded ? "none" : "0 8px 36px #152b4512");
  const labelColor = safeCssValue(look.labelColor, "#19283a");
  const labelFontFamily = safeCssValue(look.labelFontFamily, "inherit");
  const labelFontSize = safeCssValue(look.labelFontSize, "14px");
  const labelFontWeight = safeCssValue(look.labelFontWeight, "600");
  const labelLineHeight = safeCssValue(look.labelLineHeight, "1.4");
  const labelLetterSpacing = safeCssValue(look.labelLetterSpacing, "0px");
  const labelTextTransform = safeCssValue(look.labelTextTransform, "none");
  const labelSpacing = safeCssValue(look.labelSpacing, "7px");
  const fieldTextColor = safeCssValue(look.fieldTextColor, "#19283a");
  const fieldBackground = safeCssValue(look.fieldBackground, "#ffffff");
  const fieldBorderStyle = safeCssValue(look.fieldBorderStyle, "solid");
  const fieldBorderWidth = safeCssValue(look.fieldBorderWidth, "1px");
  const fieldBorderColor = safeCssValue(look.fieldBorderColor, "#ccd5e0");
  const fieldBorderRadius = safeCssValue(look.fieldBorderRadius, "7px");
  const fieldPadding = safeCssValue(look.fieldPadding, "11px 12px");
  const fieldFontFamily = safeCssValue(look.fieldFontFamily, "inherit");
  const fieldFontSize = safeCssValue(look.fieldFontSize, "14px");
  const fieldLineHeight = safeCssValue(look.fieldLineHeight, "1.4");
  const fieldLetterSpacing = safeCssValue(look.fieldLetterSpacing, "0px");
  const fieldFocusColor = safeCssValue(look.fieldFocusColor, "#3984e8");
  const buttonBackground = safeCssValue(buttonHovered ? look.buttonHoverBackground : look.buttonBackground ?? look.primaryColor, primaryColor);
  const buttonTextColor = safeCssValue(buttonHovered ? look.buttonHoverTextColor : look.buttonTextColor, "#ffffff");
  const buttonBorderStyle = safeCssValue(look.buttonBorderStyle, "none");
  const buttonBorderWidth = safeCssValue(look.buttonBorderWidth, "1px");
  const buttonBorderColor = safeCssValue(look.buttonBorderColor, "#0c2f55");
  const buttonBorderRadius = safeCssValue(look.buttonBorderRadius, "7px");
  const buttonPadding = safeCssValue(look.buttonPadding, "12px 22px");
  const buttonFontFamily = safeCssValue(look.buttonFontFamily, "inherit");
  const buttonFontSize = safeCssValue(look.buttonFontSize, "14px");
  const buttonFontWeight = safeCssValue(look.buttonFontWeight, "700");
  const buttonLineHeight = safeCssValue(look.buttonLineHeight, "1.4");
  const buttonLetterSpacing = safeCssValue(look.buttonLetterSpacing, "0px");
  const buttonTextTransform = safeCssValue(look.buttonTextTransform, "none");
  const buttonTopGap = safeCssValue(look.buttonTopGap, "24px");
  const buttonColumnWidth = ["25%", "33%", "50%", "66%", "75%", "100%"].includes(String(formSettings.buttonColumnWidth))
    ? String(formSettings.buttonColumnWidth)
    : "100%";
  const buttonAlignment = ["left", "center", "right"].includes(String(formSettings.buttonAlignment))
    ? String(formSettings.buttonAlignment)
    : safeCssValue(look.buttonAlignment, "left");
  const buttonWidth = safeCssValue(look.buttonWidth, "auto");
  const htmlColor = safeCssValue(look.htmlColor, fieldTextColor);
  const htmlFontFamily = safeCssValue(look.htmlFontFamily, "inherit");
  const htmlFontSize = safeCssValue(look.htmlFontSize, "14px");
  const htmlLineHeight = safeCssValue(look.htmlLineHeight, "1.6");
  const htmlSpacing = safeCssValue(look.htmlSpacing, "8px");
  const stepColor = safeCssValue(look.stepColor, "#667085");
  const stepActiveColor = safeCssValue(look.stepActiveColor, "#0c2f55");
  const stepProgressBackground = safeCssValue(look.stepProgressBackground, "#e4e7ec");
  const stepProgressHeight = safeCssValue(look.stepProgressHeight, "6px");
  const stepIndicatorType = ["none", "number", "text", "progress"].includes(String(formSettings.stepIndicatorType))
    ? String(formSettings.stepIndicatorType)
    : "none";
  const previousButtonText = typeof formMessages.previousButtonText === "string" && formMessages.previousButtonText.trim()
    ? formMessages.previousButtonText : "Previous";
  const nextButtonText = typeof formMessages.nextButtonText === "string" && formMessages.nextButtonText.trim()
    ? formMessages.nextButtonText : "Next";

  const fieldPositions = getPublicFieldPositions(fields, settings);
  const stepCount = Math.max(1, fields.filter((field) => field.type === "page-break").length + 1);
  const fieldSteps = new Map<string, number>();
  let stepCursor = 0;
  for (const field of fields) {
    if (field.type === "page-break") {
      stepCursor += 1;
      fieldSteps.set(field.id, stepCursor);
    } else {
      fieldSteps.set(field.id, stepCursor);
    }
  }
  const visibleFields = fields.filter((field) =>
    field.type === "hidden" || (field.type !== "page-break" && field.type !== "recaptcha_v3" && field.type !== "honeypot" && (fieldSteps.get(field.id) ?? 0) === activeStep),
  );
  const fieldGridStyle = (fieldId: string): CSSProperties => {
    const position = fieldPositions.get(fieldId) ?? { columnStart: 1, columnWidth: 12, row: 1 };
    const field = fields.find((item) => item.id === fieldId);
    return {
      "--form-column-start": String(position.columnStart),
      "--form-column-span": String(position.columnWidth),
      "--form-column-span-tablet": String(field?.columnWidthTablet ?? position.columnWidth),
      "--form-column-span-mobile": String(field?.columnWidthMobile ?? 12),
      "--form-row": String(position.row),
    } as CSSProperties;
  };

  const labelStyle: CSSProperties = {
    display: "block",
    marginBottom: labelSpacing,
    fontWeight: labelFontWeight,
    fontSize: labelFontSize,
    fontFamily: labelFontFamily,
    lineHeight: labelLineHeight,
    letterSpacing: labelLetterSpacing,
    textTransform: labelTextTransform as CSSProperties["textTransform"],
    color: labelColor,
  };

  const inputStyle: CSSProperties = {
    width: "100%",
    padding: fieldPadding,
    border: `${fieldBorderWidth} ${fieldBorderStyle} ${fieldBorderColor}`,
    borderRadius: fieldBorderRadius,
    fontFamily: fieldFontFamily,
    fontSize: fieldFontSize,
    lineHeight: fieldLineHeight,
    letterSpacing: fieldLetterSpacing,
    background: fieldBackground,
    color: fieldTextColor,
    boxSizing: "border-box",
  };

  const fieldContainerStyle: CSSProperties = {
    display: "grid",
    gridTemplateColumns: "repeat(12, minmax(0, 1fr))",
    rowGap: safeCssValue(look.rowsGap, "18px"),
    columnGap: safeCssValue(look.columnsGap, "16px"),
    alignItems: "start",
  };

  function handleInputChange(
    field: FormField,
    event: ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) {
    const value = event.target.value;

    if (field.type === "number") {
      setValue(
        field.id,
        value === "" ? "" : Number(value)
      );
      return;
    }

    setValue(field.id, value);
  }

  function isCityDropdown(field: FormField) {
    return (
      ["dropdown", "select"].includes(field.type) &&
      field.label.trim().toLowerCase() === "city"
    );
  }

  function handleCityBlur(
    fieldId: string,
    event: FocusEvent<HTMLDivElement>
  ) {
    const nextTarget = event.relatedTarget;

    if (
      nextTarget instanceof Node &&
      event.currentTarget.contains(nextTarget)
    ) {
      return;
    }

    setCityDropdownOpen((current) => ({
      ...current,
      [fieldId]: false,
    }));
  }

  function handleCityKeyDown(
    fieldId: string,
    event: KeyboardEvent<HTMLInputElement>
  ) {
    if (event.key === "Escape") {
      setCityDropdownOpen((current) => ({
        ...current,
        [fieldId]: false,
      }));

      setCitySearch((current) => ({
        ...current,
        [fieldId]: "",
      }));
    }
  }

  function validateCurrentStep(): boolean {
    const currentFields = fields.filter((field) => field.type !== "page-break" && field.type !== "hidden" && (fieldSteps.get(field.id) ?? 0) === activeStep);
    for (const field of currentFields) {
      const fieldDisplayName = field.label.trim() || field.placeholder?.trim() || "This field";
      if (!field.required) continue;
      if (field.type === "checkbox" && (field.options ?? []).length > 0) {
        const selected = values[field.id];
        if (!Array.isArray(selected) || selected.length === 0) {
          setError(`${fieldDisplayName} is required.`);
          return false;
        }
      }
      if (["consent", "acceptance"].includes(field.type) && values[field.id] !== true) {
        setError(`${fieldDisplayName} is required.`);
        return false;
      }
      if (["file", "image", "upload"].includes(field.type) && !(files[field.id]?.length)) {
        setError(`${fieldDisplayName} is required.`);
        return false;
      }
    }
    const formElement = formElementRef.current;
    if (formElement && !formElement.reportValidity()) return false;
    setError("");
    return true;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setMessage("");

    if (loading) return;
    if (!validateCurrentStep()) return;

    // Validate that a real City option was selected.
    for (const field of fields) {
      if (isCityDropdown(field) && field.required) {
        const selectedCity = String(values[field.id] ?? "");
        const validCities = field.options ?? [];

        if (!validCities.includes(selectedCity)) {
          setError(`Please select a valid ${field.label.trim() || field.placeholder?.trim() || "city"}.`);
          return;
        }
      }
    }

    setLoading(true);

    try {
      const formElement = event.currentTarget;
      const body = new FormData();

      const honeypot = new FormData(formElement).get("_website");

      body.set("data", JSON.stringify(values));
      body.set("_website", String(honeypot ?? ""));

      if (recaptchaV2Field) {
        const v2Response = new FormData(formElement).get("g-recaptcha-response");
        if (typeof v2Response !== "string" || !v2Response.trim()) {
          throw new Error("Please complete the reCAPTCHA check.");
        }
        body.set("_recaptchaV2Token", v2Response);
      }

      if (recaptchaEnabled) {
        if (!recaptchaSiteKey) throw new Error("The form's reCAPTCHA site key has not been configured.");
        type RecaptchaApi = {
          ready: (callback: () => void) => void;
          execute: (siteKey: string, options: { action: string }) => Promise<string>;
        };
        const recaptcha = (window as Window & { grecaptcha?: RecaptchaApi }).grecaptcha;
        if (!recaptcha) throw new Error("reCAPTCHA is still loading. Please reload the page and try again.");
        const token = await new Promise<string>((resolve, reject) => {
          recaptcha.ready(() => {
            void recaptcha.execute(recaptchaSiteKey, { action: "connect_form_submit" }).then(resolve).catch(() => reject(new Error("reCAPTCHA verification could not be started.")));
          });
        });
        body.set("_recaptchaToken", token);
      }

      for (const [fieldId, selectedFiles] of Object.entries(files)) {
        for (const file of selectedFiles) {
          body.append(`file:${fieldId}`, file);
        }
      }

      const response = await fetch(
        `/api/public/forms/${encodeURIComponent(slug)}/submit`,
        {
          method: "POST",
          body,
        }
      );

      const responseText = await response.text();

      let result: {
        success?: boolean;
        message?: string;
        redirectUrl?: string;
      };

      try {
        result = JSON.parse(responseText);
      } catch {
        throw new Error(
          `Server returned an invalid response (${response.status}).`
        );
      }

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to submit the form."
        );
      }

      if (result.redirectUrl && (/^https?:\/\//i.test(result.redirectUrl) || (result.redirectUrl.startsWith("/") && !result.redirectUrl.startsWith("//")))) {
        window.location.assign(result.redirectUrl);
        return;
      }
      setComplete(true);
      setMessage(result.message || "Thank you. Your response has been received.");
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Unable to submit the form."
      );
    } finally {
      setLoading(false);
    }
  }

  if (complete) {
    return (
      <section
        className={`public-form-card ${extraClasses}`}
        data-form-slug={safeSlug}
        id={formId}
        role="status"
        style={{
          maxWidth: preview || embedded ? "100%" : formMaxWidth, width: preview || embedded ? "100%" : undefined, margin: preview || embedded ? 0 : "48px auto", padding: formPadding,
          border: formBorder, borderRadius: formBorderRadius,
          background: formBackground, color: fieldTextColor, boxShadow: formBoxShadow, boxSizing: "border-box",
        }}
      >
        {displayTitle ? <h1 style={{ marginTop: 0, color: labelColor }}>{title}</h1> : null}
        <p style={{ color: safeCssValue(look.successMessageColor, "#067647"), fontSize: safeCssValue(look.messageFontSize, "14px") }}>{message}</p>
      </section>
    );
  }

  return (
    <section
      className={`public-form-card ${extraClasses}`}
      data-form-slug={safeSlug}
      id={formId}
      style={{
        maxWidth: preview || embedded ? "100%" : formMaxWidth, width: preview || embedded ? "100%" : undefined, margin: preview || embedded ? 0 : "48px auto", padding: formPadding,
        border: formBorder, borderRadius: formBorderRadius,
        background: formBackground, boxShadow: formBoxShadow, color: fieldTextColor, boxSizing: "border-box",
      }}
    >
      {displayTitle ? <h1 style={{ margin: "0 0 8px", fontSize: 30, color: labelColor, fontFamily: labelFontFamily }}>{title}</h1> : null}

      {displayDescription && description && (
        <div
          style={{
            margin: "0 0 26px",
            color: fieldTextColor,
            lineHeight: 1.65,
          }}
          dangerouslySetInnerHTML={{ __html: safeDescriptionHtml }}
        />
      )}

      {!preview && recaptchaScriptUrl ? (
        <Script src={recaptchaScriptUrl} strategy="afterInteractive" />
      ) : null}
      <form
        ref={formElementRef}
        onSubmit={(event) => {
          if (preview) {
            event.preventDefault();
            return;
          }
          void submit(event);
        }}
      >
        {/* Honeypot anti-spam field */}
        {formSettings.honeypotEnabled !== false || fields.some((field) => field.type === "honeypot") ? (
          <div aria-hidden="true" style={{ position: "absolute", left: "-10000px", width: 1, height: 1, overflow: "hidden" }}>
            <label htmlFor={`website-address-${safeSlug}`}>Leave this field empty</label>
            <input id={`website-address-${safeSlug}`} name="_website" tabIndex={-1} autoComplete="off" />
          </div>
        ) : null}

        <style>{`
          .public-form-card[data-form-slug="${safeSlug}"] .public-form-fields-grid { display:grid; grid-template-columns:repeat(12,minmax(0,1fr)); row-gap:${safeCssValue(look.rowsGap,"18px")}; column-gap:${safeCssValue(look.columnsGap,"16px")}; }
          .public-form-card[data-form-slug="${safeSlug}"] .public-form-fields-grid > .public-form-field { grid-column:var(--form-column-start) / span var(--form-column-span); grid-row:var(--form-row); min-width:0; }
          .public-form-card[data-form-slug="${safeSlug}"] input:focus, .public-form-card[data-form-slug="${safeSlug}"] select:focus, .public-form-card[data-form-slug="${safeSlug}"] textarea:focus { outline:2px solid ${fieldFocusColor}; outline-offset:1px; border-color:${fieldFocusColor}; }
          .public-form-card[data-form-slug="${safeSlug}"] input::placeholder, .public-form-card[data-form-slug="${safeSlug}"] textarea::placeholder { color:${safeCssValue(look.fieldPlaceholderColor,"#98a2b3")}; }
          @media (max-width:1024px) { .public-form-card[data-form-slug="${safeSlug}"] .public-form-fields-grid > .public-form-field { grid-column:span var(--form-column-span-tablet); grid-row:auto; } }
          @media (max-width:640px) { .public-form-card[data-form-slug="${safeSlug}"] .public-form-fields-grid { grid-template-columns:repeat(12,minmax(0,1fr)); } .public-form-card[data-form-slug="${safeSlug}"] .public-form-fields-grid > .public-form-field { grid-column:span var(--form-column-span-mobile); grid-row:auto; } }
        `}</style>
        {stepCount > 1 && stepIndicatorType !== "none" ? (
          <div className="public-form-step-indicator" aria-live="polite" style={{ margin: "0 0 20px", color: stepColor }}>
            {stepIndicatorType === "progress" ? (
              <>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 12, marginBottom: 7, fontSize: 12 }}>
                  <span>{`Step ${activeStep + 1} of ${stepCount}`}</span>
                  <span>{`${Math.round(((activeStep + 1) / stepCount) * 100)}%`}</span>
                </div>
                <div style={{ height: stepProgressHeight, overflow: "hidden", borderRadius: 999, background: stepProgressBackground }}>
                  <div style={{ width: `${((activeStep + 1) / stepCount) * 100}%`, height: "100%", borderRadius: 999, background: stepActiveColor, transition: "width 180ms ease" }} />
                </div>
              </>
            ) : stepIndicatorType === "text" ? (
              <strong style={{ color: stepActiveColor }}>{fields.filter((field) => field.type === "page-break")[activeStep - 1]?.label || `Step ${activeStep + 1}`}</strong>
            ) : (
              <strong style={{ color: stepActiveColor }}>{`Step ${activeStep + 1} of ${stepCount}`}</strong>
            )}
          </div>
        ) : null}
        <div className="public-form-fields-grid" style={fieldContainerStyle}>
          {visibleFields.map((field) => {
            const options = field.options ?? [];
            const fieldAccessibleLabel = field.label.trim() || field.placeholder?.trim() || "Form field";
            const shouldShowFieldLabel = showLabels && field.showLabel !== false && Boolean(field.label.trim());

            if (field.type === "hidden") {
              return (
                <input
                  key={field.id}
                  type="hidden"
                  name={field.id}
                  value={String(values[field.id] ?? "")}
                />
              );
            }

            if (field.type === "recaptcha") {
              return (
                <div key={field.id} className="public-form-field" style={fieldGridStyle(field.id)}>
                  {preview ? (
                    <div style={{ padding: 14, border: "1px dashed #98a2b3", borderRadius: 6, color: "#667085", fontSize: 12 }}>reCAPTCHA checkbox preview — verified on the published form.</div>
                  ) : recaptchaV2SiteKey ? (
                    <div className="g-recaptcha" data-sitekey={recaptchaV2SiteKey} />
                  ) : (
                    <p role="alert" style={{ color: "#b42318", fontSize: 12 }}>reCAPTCHA site key is missing.</p>
                  )}
                </div>
              );
            }

            if (field.type === "divider") {
              return (
                <hr
                  key={field.id}
                  style={{
                    ...fieldGridStyle(field.id),
                    width: "100%",
                    border: 0,
                    borderTop: "1px solid #e2e8f0",
                    margin: "8px 0",
                  }}
                />
              );
            }

            if (field.type === "section") {
              return (
                <div key={field.id} className={`public-form-field ${String(field.cssClass || "").split(/\s+/).filter((part) => /^[a-zA-Z_][a-zA-Z0-9_-]{0,60}$/.test(part)).join(" ")}`} style={fieldGridStyle(field.id)}>
                  <h2
                    style={{
                      margin: 0,
                      fontSize: 20,
                      color: "#0c2f55",
                    }}
                  >
                    {field.label}
                  </h2>
                </div>
              );
            }

            if (field.type === "page-break") return null;

            if (field.type === "html") {
              const safeContent = sanitizeHtml(field.content || field.label || "", {
                allowedTags: ["a", "abbr", "b", "blockquote", "br", "code", "div", "em", "h2", "h3", "h4", "hr", "i", "img", "li", "ol", "p", "small", "span", "strong", "u", "ul"],
                allowedAttributes: {
                  a: ["href", "name", "target", "rel"],
                  img: ["src", "alt", "width", "height", "loading"],
                  "*": ["class"],
                },
                allowedSchemes: ["http", "https", "mailto"],
                transformTags: {
                  a: (tagName, attributes) => ({
                    tagName,
                    attribs: { ...attributes, target: "_blank", rel: "noopener noreferrer nofollow" },
                  }),
                },
              });
              return (
                <div
                  key={field.id}
                  className="public-form-field"
                  style={{ ...fieldGridStyle(field.id), color: htmlColor, fontFamily: htmlFontFamily, fontSize: htmlFontSize, lineHeight: htmlLineHeight, marginBlock: htmlSpacing }}
                  dangerouslySetInnerHTML={{ __html: safeContent }}
                />
              );
            }

            if (STRUCTURAL_FIELDS.includes(field.type)) {
              return null;
            }

            const common = {
              id: field.id,
              name: field.id,
              placeholder: field.placeholder,
              style: inputStyle,
              "aria-label": fieldAccessibleLabel,
            };

            return (
              <div key={field.id} className={`public-form-field ${String(field.cssClass || "").split(/\s+/).filter((part) => /^[a-zA-Z_][a-zA-Z0-9_-]{0,60}$/.test(part)).join(" ")}`} style={fieldGridStyle(field.id)}>
                {shouldShowFieldLabel ? (
                  <label htmlFor={field.id} style={labelStyle}>
                    {field.label}
                    {field.required && showRequiredMark ? <span aria-hidden="true"> *</span> : null}
                  </label>
                ) : null}
                {field.helpText ? <small style={{ display: "block", margin: "-2px 0 7px", color: "#667085", fontSize: 12, lineHeight: 1.45 }}>{field.helpText}</small> : null}

                {/* Text fields */}
                {[
                  "text",
                  "name",
                  "signature",
                  "telephone",
                  "address",
                  "city",
                  "state",
                  "country",
                  "postal-code",
                ].includes(field.type) && (
                  <>
                    {field.type === "signature" && (
                      <small
                        style={{
                          display: "block",
                          marginBottom: 6,
                          color: "#637286",
                        }}
                      >
                        Type your full name as your signature.
                      </small>
                    )}

                    <input
                      {...common}
                      type={
                        field.type === "telephone"
                          ? "tel"
                          : "text"
                      }
                      required={field.required}
                      autoComplete={
                        field.type === "name"
                          ? "name"
                          : field.type === "telephone"
                            ? "tel"
                            : field.type === "address"
                              ? "street-address"
                              : field.type === "city"
                                ? "address-level2"
                                : field.type === "state"
                                  ? "address-level1"
                                  : field.type === "country"
                                    ? "country-name"
                                    : field.type === "postal-code"
                                      ? "postal-code"
                                      : undefined
                      }
                      onChange={(event) =>
                        handleInputChange(field, event)
                      }
                    />
                  </>
                )}

                {/* Email */}
                {field.type === "email" && (
                  <input
                    {...common}
                    type="email"
                    required={field.required}
                    autoComplete="email"
                    onChange={(event) =>
                      handleInputChange(field, event)
                    }
                  />
                )}

                {/* URL */}
                {field.type === "url" && (
                  <input
                    {...common}
                    type="url"
                    required={field.required}
                    onChange={(event) =>
                      handleInputChange(field, event)
                    }
                  />
                )}

                {/* Password */}
                {field.type === "password" && (
                  <input {...common} type="password" required={field.required} autoComplete="new-password" onChange={(event) => handleInputChange(field, event)} />
                )}

                {/* Number */}
                {field.type === "number" && (
                  <input
                    {...common}
                    type="number"
                    min={field.min}
                    max={field.max}
                    required={field.required}
                    onChange={(event) =>
                      handleInputChange(field, event)
                    }
                  />
                )}

                {/* Paragraph */}
                {["paragraph", "textarea"].includes(field.type) && (
                  <textarea
                    {...common}
                    rows={field.rows || 4}
                    required={field.required}
                    style={{
                      ...inputStyle,
                      resize: "vertical",
                    }}
                    onChange={(event) =>
                      handleInputChange(field, event)
                    }
                  />
                )}

                {/* Date */}
                {field.type === "date" && (
                  <input
                    {...common}
                    type="date"
                    required={field.required}
                    onChange={(event) =>
                      handleInputChange(field, event)
                    }
                  />
                )}

                {/* Time */}
                {field.type === "time" && (
                  <input
                    {...common}
                    type="time"
                    required={field.required}
                    onChange={(event) =>
                      handleInputChange(field, event)
                    }
                  />
                )}

                {/* Date and time */}
                {field.type === "datetime" && (
                  <input
                    {...common}
                    type="datetime-local"
                    required={field.required}
                    onChange={(event) =>
                      handleInputChange(field, event)
                    }
                  />
                )}

                {/* Searchable City dropdown */}
                {isCityDropdown(field) && (
                  <div
                    style={{
                      position: "relative",
                      width: "100%",
                    }}
                    onBlur={(event) =>
                      handleCityBlur(field.id, event)
                    }
                  >
                    <input
                      id={field.id}
                      name={field.id}
                      type="text"
                      role="combobox"
                      aria-autocomplete="list"
                      aria-expanded={
                        cityDropdownOpen[field.id] === true
                      }
                      aria-controls={`${field.id}-city-options`}
                      autoComplete="off"
                      placeholder="Search city..."
                      value={
                        cityDropdownOpen[field.id]
                          ? citySearch[field.id] ?? ""
                          : String(values[field.id] ?? "")
                      }
                      style={inputStyle}
                      onFocus={() => {
                        setCitySearch((current) => ({
                          ...current,
                          [field.id]: "",
                        }));

                        setCityDropdownOpen((current) => ({
                          ...current,
                          [field.id]: true,
                        }));
                      }}
                      onChange={(event) => {
                        setCitySearch((current) => ({
                          ...current,
                          [field.id]: event.target.value,
                        }));

                        setCityDropdownOpen((current) => ({
                          ...current,
                          [field.id]: true,
                        }));
                      }}
                      onKeyDown={(event) =>
                        handleCityKeyDown(field.id, event)
                      }
                    />

                    {cityDropdownOpen[field.id] && (
                      <div
                        id={`${field.id}-city-options`}
                        role="listbox"
                        aria-label={`${fieldAccessibleLabel} options`}
                        style={{
                          position: "absolute",
                          top: "calc(100% + 4px)",
                          left: 0,
                          right: 0,
                          zIndex: 100,
                          maxHeight: 230,
                          overflowY: "auto",
                          background: "#fff",
                          border: "1px solid #ccd5e0",
                          borderRadius: 7,
                          boxShadow: "0 6px 18px #152b451a",
                        }}
                      >
                        {options
                          .filter((option) =>
                            option
                              .toLowerCase()
                              .includes(
                                (citySearch[field.id] ?? "")
                                  .trim()
                                  .toLowerCase()
                              )
                          )
                          .map((option) => (
                            <button
                              key={option}
                              type="button"
                              role="option"
                              aria-selected={
                                values[field.id] === option
                              }
                              onMouseDown={(event) =>
                                event.preventDefault()
                              }
                              onClick={() => {
                                setValue(field.id, option);

                                setCitySearch((current) => ({
                                  ...current,
                                  [field.id]: "",
                                }));

                                setCityDropdownOpen((current) => ({
                                  ...current,
                                  [field.id]: false,
                                }));
                              }}
                              style={{
                                display: "block",
                                width: "100%",
                                padding: "10px 12px",
                                border: 0,
                                borderBottom: "1px solid #edf0f4",
                                background:
                                  values[field.id] === option
                                    ? "#eef4fb"
                                    : "#fff",
                                color: "#19283a",
                                textAlign: "left",
                                font: "inherit",
                                cursor: "pointer",
                              }}
                            >
                              {option}
                            </button>
                          ))}

                        {options.filter((option) =>
                          option
                            .toLowerCase()
                            .includes(
                              (citySearch[field.id] ?? "")
                                .trim()
                                .toLowerCase()
                            )
                        ).length === 0 && (
                          <div
                            style={{
                              padding: 12,
                              color: "#637286",
                              fontSize: 14,
                            }}
                          >
                            No matching city found.
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Normal Dropdown - other fields */}
                {["dropdown", "select"].includes(field.type) &&
                  !isCityDropdown(field) && field.multiple !== true && (
                    <select
                      {...common}
                      required={field.required}
                      value={String(values[field.id] ?? "")}
                      onChange={(event) =>
                        handleInputChange(field, event)
                      }
                    >
                      <option value="">
                        Select an option
                      </option>

                      {options.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  )}

                {/* Elementor Select can be configured for multiple values; keep legacy Multi Select support. */}
                {(((field.type === "dropdown" || field.type === "select") && field.multiple === true) || field.type === "multi-select") && (
                  <select
                    {...common}
                    multiple
                    required={field.required}
                    value={
                      Array.isArray(values[field.id])
                        ? (values[field.id] as string[])
                        : []
                    }
                    onChange={(event) =>
                      setValue(
                        field.id,
                        Array.from(
                          event.currentTarget.selectedOptions,
                          (option) => option.value
                        )
                      )
                    }
                    style={{ ...inputStyle, minHeight: 104 }}
                  >
                    {options.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                )}

                {/* Radio and multiple choice */}
                {["radio", "multiple-choice"].includes(
                  field.type
                ) && (
                  <div
                    role="radiogroup"
                    aria-label={fieldAccessibleLabel}
                    style={{
                      display: "grid",
                      gap: 9,
                    }}
                  >
                    {options.map((option) => (
                      <label
                        key={option}
                        style={{
                          display: "flex",
                          gap: 9,
                          alignItems: "center",
                          cursor: "pointer",
                        }}
                      >
                        <input
                          type="radio"
                          name={field.id}
                          value={option}
                          required={field.required}
                          checked={values[field.id] === option}
                          onChange={() =>
                            setValue(field.id, option)
                          }
                        />
                        {option}
                      </label>
                    ))}
                  </div>
                )}

                {/* Checkbox: multiple choices when options are provided; otherwise a single toggle. */}
                {field.type === "checkbox" && (options.length > 0 ? (
                  <div
                    role="group"
                    aria-label={fieldAccessibleLabel}
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 150px), 1fr))",
                      alignItems: "center",
                      gap: 8,
                      width: "100%",
                      minWidth: 0,
                    }}
                  >
                    {options.map((option) => {
                      const selected = Array.isArray(values[field.id]) ? values[field.id] as string[] : [];
                      return (
                        <label
                          key={option}
                          style={{
                            display: "flex",
                            gap: 9,
                            alignItems: "center",
                            cursor: "pointer",
                            width: "100%",
                            minWidth: 0,
                            minHeight: 36,
                            boxSizing: "border-box",
                          }}
                        >
                          <input
                            type="checkbox"
                            value={option}
                            checked={selected.includes(option)}
                            onChange={(event) => setValue(field.id, event.target.checked ? [...selected, option] : selected.filter((item) => item !== option))}
                            style={{ flex: "0 0 auto" }}
                          />
                          <span style={{ minWidth: 0, overflowWrap: "anywhere" }}>{option}</span>
                        </label>
                      );
                    })}
                  </div>
                ) : (
                  <label style={{ display: "flex", gap: 9, alignItems: "center", cursor: "pointer" }}>
                    <input type="checkbox" checked={values[field.id] === true} required={field.required} onChange={(event) => setValue(field.id, event.target.checked)} />
                    {field.placeholder || field.label || "Yes"}
                  </label>
                ))}

                {/* Consent */}
                {["consent", "acceptance"].includes(field.type) && (
                  <label
                    style={{
                      display: "flex",
                      gap: 9,
                      alignItems: "flex-start",
                      cursor: "pointer",
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={values[field.id] === true}
                      required={field.required}
                      onChange={(event) =>
                        setValue(
                          field.id,
                          event.target.checked
                        )
                      }
                    />

                    <span>
                      {field.acceptanceText || field.placeholder || field.label}
                    </span>
                  </label>
                )}

                {/* Rating: 1 to 5 */}
                {field.type === "rating" && (
                  <div
                    role="radiogroup"
                    aria-label={fieldAccessibleLabel}
                    style={{
                      display: "flex",
                      gap: 14,
                      flexWrap: "wrap",
                    }}
                  >
                    {[1, 2, 3, 4, 5].map((rating) => (
                      <label
                        key={rating}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 5,
                          cursor: "pointer",
                        }}
                      >
                        <input
                          type="radio"
                          name={field.id}
                          value={rating}
                          required={field.required}
                          checked={values[field.id] === rating}
                          onChange={() =>
                            setValue(field.id, rating)
                          }
                        />

                        {rating} â˜…
                      </label>
                    ))}
                  </div>
                )}

                {/* Scale: 1 to 10 */}
                {field.type === "scale" && (
                  <div>
                    <input
                      type="range"
                      min={1}
                      max={10}
                      value={Number(values[field.id] ?? 1)}
                      onChange={(event) =>
                        setValue(
                          field.id,
                          Number(event.target.value)
                        )
                      }
                      style={{ width: "100%" }}
                    />

                    <p
                      style={{
                        margin: "5px 0 0",
                        color: "#637286",
                      }}
                    >
                      Selected: {String(values[field.id] ?? 1)}
                    </p>
                  </div>
                )}

                {/* File and image upload */}
                {["file", "image", "upload"].includes(field.type) && (
                  <input
                    id={field.id}
                    name={field.id}
                    type="file"
                    required={field.required}
                    multiple={field.multiple === true}
                    accept={
                      field.type === "image"
                        ? "image/png,image/jpeg,image/gif,image/webp"
                        : field.allowedFileTypes || "image/png,image/jpeg,image/gif,image/webp,application/pdf,text/csv,.csv"
                    }
                    onChange={(event) => {
                      const selectedFiles = Array.from(event.target.files ?? []);
                      const maximumBytes = (typeof field.maxFileSize === "number" ? Math.max(1, Math.min(10, field.maxFileSize)) : 10) * 1024 * 1024;
                      const oversizedFile = selectedFiles.find((file) => file.size > maximumBytes);
                      if (oversizedFile) {
                        setError(`${fieldAccessibleLabel}: ${field.maxFileSize || 10} MB maximum file size.`);
                        event.currentTarget.value = "";
                        setFiles((current) => ({ ...current, [field.id]: [] }));
                        return;
                      }
                      setError("");
                      setFiles((current) => ({ ...current, [field.id]: selectedFiles }));
                    }}
                  />
                )}
              </div>
            );
          })}
        </div>

        {error && (
          <p
            role="alert"
            style={{
              color: safeCssValue(look.errorMessageColor, "#b42318"),
              fontSize: safeCssValue(look.messageFontSize, "14px"),
              margin: "18px 0 0",
            }}
          >
            {error}
          </p>
        )}

        <div style={{ width: buttonColumnWidth, maxWidth: "100%", marginLeft: buttonAlignment === "right" || buttonAlignment === "center" ? "auto" : 0, marginRight: buttonAlignment === "center" ? "auto" : 0, display: "flex", justifyContent: stepCount > 1 ? "space-between" : buttonAlignment === "center" ? "center" : buttonAlignment === "right" ? "flex-end" : "flex-start", gap: 10, marginTop: buttonTopGap }}>
          {stepCount > 1 && activeStep > 0 ? (
            <button
              type="button"
              className="public-form-button"
              disabled={preview || loading}
              onMouseEnter={() => setButtonHovered(true)}
              onMouseLeave={() => setButtonHovered(false)}
              onClick={() => setActiveStep((current) => Math.max(0, current - 1))}
              style={{ border: `${buttonBorderWidth} ${buttonBorderStyle} ${buttonBorderColor}`, borderRadius: buttonBorderRadius, padding: buttonPadding, background: buttonHovered ? safeCssValue(look.buttonHoverBackground, "#3984e8") : "transparent", color: buttonHovered ? safeCssValue(look.buttonHoverTextColor, "#ffffff") : fieldTextColor, fontFamily: buttonFontFamily, fontSize: buttonFontSize, fontWeight: buttonFontWeight, lineHeight: buttonLineHeight, letterSpacing: buttonLetterSpacing, textTransform: buttonTextTransform as CSSProperties["textTransform"], cursor: preview ? "not-allowed" : "pointer", transition: "background-color 160ms ease, color 160ms ease" }}
            >{previousButtonText}</button>
          ) : <span />}
          {stepCount > 1 && activeStep < stepCount - 1 ? (
            <button
              type="button"
              className="public-form-button"
              disabled={preview || loading}
              onMouseEnter={() => setButtonHovered(true)}
              onMouseLeave={() => setButtonHovered(false)}
              onClick={() => {
                if (!validateCurrentStep()) return;
                setActiveStep((current) => Math.min(stepCount - 1, current + 1));
              }}
              style={{ width: buttonWidth === "auto" ? "auto" : buttonWidth, border: `${buttonBorderWidth} ${buttonBorderStyle} ${buttonBorderColor}`, borderRadius: buttonBorderRadius, padding: buttonPadding, background: buttonBackground, color: buttonTextColor, fontFamily: buttonFontFamily, fontSize: buttonFontSize, fontWeight: buttonFontWeight, lineHeight: buttonLineHeight, letterSpacing: buttonLetterSpacing, textTransform: buttonTextTransform as CSSProperties["textTransform"], cursor: preview ? "not-allowed" : "pointer" }}
            >{nextButtonText}</button>
          ) : (
            <button
              type="submit"
              id={submitButtonId}
              disabled={loading || preview}
              className="public-form-button public-form-submit"
              onMouseEnter={() => setButtonHovered(true)}
              onMouseLeave={() => setButtonHovered(false)}
              style={{
                width: buttonWidth === "auto" ? "auto" : buttonWidth, border: `${buttonBorderWidth} ${buttonBorderStyle} ${buttonBorderColor}`,
                borderRadius: buttonBorderRadius, padding: buttonPadding, background: buttonBackground, color: buttonTextColor,
                fontFamily: buttonFontFamily, fontSize: buttonFontSize, fontWeight: buttonFontWeight, lineHeight: buttonLineHeight, letterSpacing: buttonLetterSpacing, textTransform: buttonTextTransform as CSSProperties["textTransform"], cursor: loading ? "wait" : preview ? "not-allowed" : "pointer",
              }}
            >
              {preview ? `${submitButtonText} (preview)` : loading ? "Submitting..." : submitButtonText}
            </button>
          )}
        </div>
      </form>
    </section>
  );
}

