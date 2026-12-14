
export type FormField = {
  id: string;
  label: string;
  /** Whether the field label is rendered visually. Existing fields default to visible. */
  showLabel?: boolean;
  type: string;
  required?: boolean;
  placeholder?: string;
  options?: string[];

  // Elementor-style field settings. Existing fields remain readable.
  min?: number;
  max?: number;
  content?: string;
  defaultValue?: string;
  columnWidth?: number;
  columnWidthTablet?: number;
  columnWidthMobile?: number;
  siteKey?: string;
  minimumScore?: number;
  rows?: number;
  acceptanceText?: string;
  allowedFileTypes?: string;
  maxFileSize?: number;
  multiple?: boolean;
  helpText?: string;
  cssClass?: string;
};

export const FORM_FIELD_TYPES = [
  // Basic fields
  "text",
  "paragraph",
  "name",
  "email",
  "number",
  "telephone",
  "url",

  // Selection fields
  "dropdown",
  "multi-select",
  "checkbox",
  "radio",
  "multiple-choice",

  // Date and time
  "date",
  "time",
  "datetime",

  // Upload and media
  "image",
  "file",
  "signature",

  // Address fields
  "address",
  "city",
  "state",
  "country",
  "postal-code",

  // Advanced fields
  "hidden",
  "html",
  "divider",
  "section",
  "page-break",

  // Consent and rating
  "consent",
  "rating",
  "scale",
  "password",

  // Elementor Form anti-spam fields
  "recaptcha",
  "recaptcha_v3",
  "honeypot",
] as const;

/** New field choices shown in the visual builders (labels follow Elementor's Form widget terminology). */
export const ELEMENTOR_FORM_FIELD_OPTIONS = [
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

export type FormFieldType = (typeof FORM_FIELD_TYPES)[number];

export const NON_INPUT_FIELD_TYPES = [
  "html",
  "divider",
  "section",
  "page-break",
  "recaptcha",
  "recaptcha_v3",
  "honeypot",
] as const;

export function isNonInputField(type: string): boolean {
  return (NON_INPUT_FIELD_TYPES as readonly string[]).includes(type);
}

export function getFormFields(value: unknown): FormField[] {
  if (!Array.isArray(value)) return [];

  return value
    .filter((field): field is Record<string, unknown> => {
      if (!field || typeof field !== "object" || Array.isArray(field)) {
        return false;
      }

      const item = field as Record<string, unknown>;

      return (
        typeof item.id === "string" &&
        (typeof item.label === "string" || item.label === undefined) &&
        typeof item.type === "string" &&
        FORM_FIELD_TYPES.includes(item.type as FormFieldType)
      );
    })
    .map((field) => ({
      id: field.id as string,
      label: typeof field.label === "string" ? field.label : "",
      showLabel: field.showLabel !== false,
      type: field.type as string,
      required:
        typeof field.required === "boolean"
          ? field.required
          : false,
      placeholder:
        typeof field.placeholder === "string"
          ? field.placeholder
          : "",
      options: Array.isArray(field.options)
        ? field.options.filter(
            (option): option is string =>
              typeof option === "string"
          )
        : [],
      min:
        typeof field.min === "number" &&
        Number.isFinite(field.min)
          ? field.min
          : undefined,
      max:
        typeof field.max === "number" &&
        Number.isFinite(field.max)
          ? field.max
          : undefined,
      content:
        typeof field.content === "string"
          ? field.content
          : "",
      defaultValue:
        typeof field.defaultValue === "string"
          ? field.defaultValue
          : "",
      columnWidth:
        typeof field.columnWidth === "number" &&
        [3, 4, 6, 8, 9, 12].includes(field.columnWidth)
          ? field.columnWidth
          : 12,
      columnWidthTablet:
        typeof field.columnWidthTablet === "number" && [3, 4, 6, 8, 9, 12].includes(field.columnWidthTablet)
          ? field.columnWidthTablet : undefined,
      columnWidthMobile:
        typeof field.columnWidthMobile === "number" && [3, 4, 6, 8, 9, 12].includes(field.columnWidthMobile)
          ? field.columnWidthMobile : undefined,
      siteKey: typeof field.siteKey === "string" ? field.siteKey.slice(0, 255) : undefined,
      minimumScore: typeof field.minimumScore === "number" && Number.isFinite(field.minimumScore)
        ? Math.max(0.1, Math.min(0.9, field.minimumScore)) : undefined,
      rows:
        typeof field.rows === "number" && Number.isFinite(field.rows)
          ? Math.max(2, Math.min(20, field.rows))
          : undefined,
      acceptanceText:
        typeof field.acceptanceText === "string"
          ? field.acceptanceText
          : undefined,
      allowedFileTypes:
        typeof field.allowedFileTypes === "string"
          ? field.allowedFileTypes
          : undefined,
      maxFileSize:
        typeof field.maxFileSize === "number" && Number.isFinite(field.maxFileSize)
          ? Math.max(1, Math.min(10, field.maxFileSize))
          : undefined,
      multiple: field.multiple === true,
      helpText: typeof field.helpText === "string" ? field.helpText : undefined,
      cssClass: typeof field.cssClass === "string" ? field.cssClass : undefined,
    }));
}

export function normalizeFormSlug(value: string): string {
  return value
    .normalize("NFKD")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 200);
}
