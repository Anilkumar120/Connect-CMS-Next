# Connect Builder – Consolidated final source status

## Consolidated implementation

This source snapshot consolidates the latest available Connect Broadband project archive with the Builder changes created during this conversation:

- Elementor-style layout hierarchy and 64-item widget insertion palette from 68 registered widget definitions, including the Connect New Connection Form widget. Four helper/legacy node types (`row`, `column`, `sidebar`, `star-rating`) remain available to load older documents but are hidden from new widget insertion.
- Admin Builder shell route handling and cleanup of the unused legacy Admin PageBuilder component and duplicate renderer module.
- Shared Canvas/Public rendering fixes for Image, Image Box, Lottie, Google Maps zoom, Price Table featured styling, Loop Carousel responsive slide basis, and Post widgets.
- Image Box Upload/Media Library/Remove/URL/Alt Text controls and Description typography, font token, and legacy `src` compatibility.
- Form field repeater with add/duplicate/delete/reorder, responsive field widths, multi-select, reCAPTCHA v2/v3, Honeypot, multi-step fields, submit button layout/style, form styling, public form rendering and submission APIs.
- Form preview data uses the shared `FormField[]` type rather than `unknown[]`.
- The Connect New Connection Form widget is registered in the Forms palette and shares its plugin-owned public renderer.

## Checks completed in the consolidation environment

- Builder static parity audit: passed (68 registered / 64 exposed / 4 internal).
- Form static parity audit: passed (24 checks).
- Image Box static audit: passed.
- Form preview type contract audit: passed (4 checks).
- Targeted ESLint for the changed Builder/Form modules: passed.
- TypeScript/TSX syntax parse: 261 files, zero syntax diagnostics.
- Local TypeScript alias resolution: zero unresolved non-CSS aliases.
- Builder Form CSS parsing: passed.
- Changed source trailing whitespace scan: zero issues.

## Still must be run on the target Windows machine before production

- `npx prisma generate --schema=prisma\schema.prisma` (the Prisma Client must be generated for the target machine; the user previously reported a Windows file-lock `EPERM` error).
- `npx tsc --noEmit` (full semantic TypeScript check; not certified by this package build environment).
- `npm run build` and a production smoke test.
- Live browser testing for builder drag/drop, save/reopen, Desktop/Tablet/Mobile preview, published page parity, form submissions, email sending, CAPTCHA credentials, file uploads and private Blob downloads.

## Elementor parity boundary

This is a Connect Builder implementation with an Elementor-style data model and inspector, not a byte-for-byte copy of Elementor and not complete Elementor Pro parity. Additional product features such as Email 2, Webhook/CRM integrations, Popup actions, conditional field logic, calculation fields, advanced dynamic tags/query workflows, and WooCommerce-specific widgets/integrations require separate implementation and live tests.
