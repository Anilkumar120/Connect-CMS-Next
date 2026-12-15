"use client";

import { useEffect, useState } from "react";
import PublicForm from "@/components/forms/PublicForm";
import LeadGenerationForm from "@/plugins/connect-lead-generation/components/LeadGenerationForm";
import type { FormField } from "@/lib/forms";

type ResolvedForm = {
  title: string;
  description: string | null;
  slug: string;
  fields: FormField[];
  settings: unknown;
  styles: unknown;
};

type Props = {
  code?: string;
  formId?: string;
  preview?: boolean;
  embedded?: boolean;
  previewData?: ResolvedForm;
  refreshKey?: string | number;
};

const LEAD_GENERATION_SHORTCODE = /^\s*\[connect_lead_generation\s*\/?\]\s*$/i;

export default function PublicShortcodeWidget({
  code = "",
  formId = "",
  preview = false,
  embedded = false,
  previewData,
  refreshKey = "",
}: Props) {
  const [form, setForm] = useState<ResolvedForm | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const isLeadGenerationShortcode = LEAD_GENERATION_SHORTCODE.test(code);

  useEffect(() => {
    let active = true;

    if (isLeadGenerationShortcode) {
      setLoading(false);
      setError("");
      return () => { active = false; };
    }

    // Render the unsaved draft directly from props instead of mirroring it into
    // state. This avoids a render -> effect -> setState loop while typing.
    if (preview && formId && previewData) {
      return () => { active = false; };
    }

    const load = async () => {
      try {
        // Builder preview is authenticated and may load drafts; public output
        // always resolves through the published-only shortcode endpoint.
        const endpoint = preview && formId
          ? `/api/admin/forms/${encodeURIComponent(formId)}`
          : `/api/public/builder/shortcode?code=${encodeURIComponent(code)}`;
        const response = await fetch(endpoint, { cache: "no-store" });
        const result = await response.json() as {
          success?: boolean;
          message?: string;
          form?: ResolvedForm & { id?: string; status?: string };
        };

        if (!response.ok || !result.success || !result.form) {
          throw new Error(result.message || "Unable to load form.");
        }

        if (active) {
          const loaded = result.form;
          if (preview && loaded.status && loaded.status !== "PUBLISHED" && !formId) {
            throw new Error("Preview access is not available for this form.");
          }
          setForm({
            title: loaded.title,
            description: loaded.description || "",
            slug: loaded.slug,
            fields: Array.isArray(loaded.fields) ? loaded.fields : [],
            settings: loaded.settings,
            styles: loaded.styles,
          });
        }
      } catch (loadError) {
        if (active) setError(loadError instanceof Error ? loadError.message : "Unable to load form.");
      } finally {
        if (active) setLoading(false);
      }
    };

    if ((preview && formId) || code) void load();
    else setLoading(false);

    return () => { active = false; };
  }, [code, formId, preview, previewData, refreshKey, isLeadGenerationShortcode]);

  if (isLeadGenerationShortcode) return <LeadGenerationForm preview={preview} />;
  if (!((preview && formId) || code)) return <div role="status">Choose a form to preview.</div>;

  const draftForm: ResolvedForm | null = preview && formId && previewData
    ? {
        title: previewData.title,
        description: previewData.description || "",
        slug: previewData.slug,
        fields: Array.isArray(previewData.fields) ? previewData.fields : [],
        settings: previewData.settings,
        styles: previewData.styles,
      }
    : null;
  const resolvedForm = draftForm || form;

  if (!resolvedForm && loading) return <div aria-live="polite">Loading form preview…</div>;
  if (!resolvedForm || (!draftForm && error)) return <div role="status">{error || "Form could not be loaded."}</div>;

  return (
    <PublicForm
      title={resolvedForm.title}
      description={resolvedForm.description || ""}
      fields={Array.isArray(resolvedForm.fields) ? resolvedForm.fields : []}
      settings={resolvedForm.settings}
      styles={resolvedForm.styles}
      slug={resolvedForm.slug}
      preview={preview}
      embedded={embedded}
    />
  );
}
