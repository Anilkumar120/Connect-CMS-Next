# Connect Builder – Elementor-style Form Builder audit

## Scope

This patch updates the Form widget and the form data / public rendering / submission path in the supplied Connect Broadband Next.js project. It does not rewrite unrelated Page, Post, Media, Navigation or other widgets.

## Original project gaps identified

- The Form widget could only select an existing form. Its fields were primarily managed elsewhere and it did not behave like a form-design widget inside the visual Builder.
- Field ordering and column layout were not sufficiently available from the Builder inspector.
- The form container, labels, input controls and submit button did not have one focused Elementor-style Content / Style control set inside the main Builder.
- Draft preview relied on stored form data, so unsaved field and design edits were not guaranteed to appear immediately on the canvas.
- Select multiple behavior was represented as a legacy separate field type rather than the Elementor Select field's Allow Multiple option.
- Form-field width was not exposed separately for desktop, tablet and mobile.
- reCAPTCHA V2 / V3 and Honeypot were not complete field-level controls wired through the public form and server verification path.
- Button styling and button placement/size were mixed together, and the button could not be configured with a clear Elementor-style Content control for size, column width and alignment.

## Changes in this update

### Builder Content
- Create a new Draft form or select an existing form from the Form widget inspector.
- Edit form name, slug, description and status.
- Add, select, duplicate, delete, drag/drop reorder and move form fields up/down.
- Elementor-style field catalogue includes Text, Email, Textarea, URL, Tel, Radio, Select, Checkbox, Acceptance, Number, Date, Time, File Upload, Password, HTML, Hidden, Step, reCAPTCHA, reCAPTCHA V3 and Honeypot.
- Existing legacy field types remain accepted and renderable for old forms.
- Field controls include label, placeholder, required, default value, field ID, help text, CSS class, options, number min/max, textarea rows, acceptance text, upload extensions/size and multiple file selection.
- Select has an `Allow multiple selections` control; the old `multi-select` field type stays supported for compatibility but is not offered as a new field type.
- Desktop, Tablet and Mobile column-width controls are available per field.
- Buttons section provides submit text, XS/S/M/L/XL size, button column width, alignment, and multi-step Previous/Next labels.
- Step indicator controls include None, Number, Step Name and Progress Bar.
- Actions include submission collection, Email notification (static/dynamic To and CC plus Reply-To field), success/error text and post-submit redirect.

### Builder Style
- Form container background/transparent, max width, padding, border, radius, shadow and row/column gaps.
- Label color and typography.
- Input background, text/placeholder color, border/radius/padding, focus color and typography.
- HTML field typography/color/spacing.
- Submit/Previous/Next button normal and hover colors, typography, border, radius and padding.
- Success/error message colors and step indicator design.
- Button size/column width/alignment were removed from the Style panel and placed in Content > Buttons to avoid duplicate controls.

### Preview, public view and submission path
- Builder form controls publish unsaved draft state into a shared preview context.
- `PublicShortcodeWidget` can render that draft directly in the canvas without requiring a save round-trip.
- The public page continues to load only published forms through the public shortcode API.
- Canvas preview and published frontend use the same `PublicForm` component for layout and form styling.
- Public form field grid supports desktop, tablet and mobile column spans.
- Select multiple values render as an array and are validated server-side against the configured options.
- reCAPTCHA V2 checkbox and V3 score/action tokens are verified by the public submission API using server-side `RECAPTCHA_SECRET_KEY`.
- Honeypot remains hidden and the public submission endpoint rejects a filled honeypot.
- Existing file upload validation/private Blob storage and password redaction remain intact.

## Static audit results

The updated `scripts/check-builder-form-parity.mjs` checks source wiring for the Builder preview context, field repeater, responsive field widths, multiple Select, anti-spam fields, button settings, public/server validation, email/redirect, file upload and existing widget palette. Latest run against the updated working copy: **24/24 checks passed**.

Targeted ESLint passed across all 12 updated TypeScript / TSX source files (including the Builder preview component and both public/admin form APIs). Babel emitted only its informational message about the large existing UniversalBuilder source file.

Full project TypeScript check is not clean in this extracted environment: it emits 144 diagnostics because Prisma Client types are not generated (`@prisma/client` has no exported `Prisma` member), which also causes implicit/unknown-type errors in Prisma-dependent admin form route handlers. No TypeScript diagnostics were reported in the changed Builder Form controls, PublicForm renderer, PublicShortcodeWidget preview path, or shared field type module. Generate Prisma Client on the user's machine and re-run `npx tsc --noEmit` before treating the whole project typecheck as complete.

## Remaining differences from full Elementor Pro

This is an Elementor-style Form widget implementation, not a byte-for-byte Elementor Pro clone. Separate Email 2 templates, CRM/marketing integrations (Mailchimp/Zapier), Webhook actions, Popup actions, conditional field logic, field-value shortcode interpolation, per-field dynamic tag mapping and some other Pro integrations are not included. The existing Forms & Submissions admin area remains the submission-management surface.

Static source checks cannot prove actual browser rendering, email deliverability, Google site-key configuration or file storage. Before production, test a Draft form in the Builder, then publish a test form and submit it from a real browser with required validation, Select multiple, responsive widths, email, redirect, reCAPTCHA and file upload.
