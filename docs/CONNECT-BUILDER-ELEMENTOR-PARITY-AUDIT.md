# Connect Builder – Elementor-style parity and canvas/public consistency audit

Audit date: 11 December 2026

## Scope and guardrails

This pass audits the custom Next.js builder, not the WordPress Elementor plugin runtime. It aligns the project's existing widgets and their controls; it does not claim that the custom CMS is a complete Elementor Pro clone. Existing saved-document compatibility fields are retained where removing them could break previously saved data.

## Architecture retained

- `src/components/admin/UniversalBuilder.tsx`: editor state, canvas preview, Structure/Navigator, drag/drop and inspector controls.
- `src/components/admin/UniversalBuilder.module.css`: editor-only styles.
- `src/lib/builder/types.ts`: node, style, responsive and global-style types.
- `src/lib/builder/widgets.ts`: widget definitions, palette and default props.
- `src/lib/builder/responsive.ts`: responsive prop/style resolution.
- `src/lib/builder/public-layout.ts`: public layout and style helpers.
- `src/components/public/PublicBuilderDocument.tsx`: public rendering of current Universal Builder documents.
- `src/components/public/BuilderLottiePlayer.tsx`: shared runtime player used by editor canvas and public renderer.
- `src/components/public/PublicBuilderPosts.tsx` and `PublicBuilderPostTabs.tsx`: real public post data widgets.
- `src/components/public/PublicPageBuilder.tsx` and `src/lib/page-builder-*`: legacy compatibility renderer/types; retained because older published documents may still use them.

## Changes made in this consistency pass

### Controls that were removed or made real

- Removed the regular Image widget's `Image Resolution` selector. Its input is an arbitrary single URL; no media-variant/srcset resolver existed, so the selector could not change the rendered file.
- Removed the Background Image `Image Resolution` selector for the same reason. CSS background URLs are not automatically switched to WordPress-style media sizes in this project.
- Removed Lottie's unsupported `Renderer` selector (`svg`/`canvas`/`html`). No renderer backend existed behind it. Replaced it with working playback speed and mode controls.
- Implemented Lottie with the shared `dotlottie-wc` Web Component player in both canvas and frontend. It accepts HTTPS or same-site-relative `.json` / `.lottie` files, loop, autoplay, speed and forward/reverse/bounce mode. The official player script is loaded from the LottieFiles CDN at runtime; CSP/ad-blocker/network rules must permit that CDN.
- Kept the optional `resolution` type field for legacy saved-document compatibility, but no new inspector writes or default props depend on it.

### Canvas/public rendering parity fixes

- Image widget: public output previously applied the complete widget style to both the outer `<figure>` and inner `<img>`, while canvas applied it only to the image. The outer figure now only owns alignment/margin; image dimensions, border, radius, filters and other image styles are applied once to the image, like canvas.
- Image Box: retained distinct image border/radius and title/description typography + normal/hover style controls; public CSS consumes the same responsive values that the canvas resolves for the selected device.
- Price Table: canvas now consumes Card Background, Card Border, Title Color, Price Color, Button Background and Button Text Color. The `Featured Plan` toggle now renders a matching Featured indicator/accent in canvas and public output.
- Google Maps: zoom is clamped to 1–21 and added to the embed URL in both canvas and public output. Canvas now uses the same iframe-based preview instead of an address-only placeholder.
- Loop Carousel: `Slides Per View` is a single responsive Style control rather than a hidden/unresponsive field; the public carousel calculates slide width from the same device-specific value and shared gap CSS variable.
- Posts/Loop Grid/Loop Carousel/Post Tabs: editor sample cards now reflect frontend card background, border, radius, image height, content visibility, padding and grid/card spacing. Post Tabs canvas hover/active tab colors and spacing were aligned with `PublicPostTabsClient`.

## Widget availability and retained compatibility

- The project has 67 registered widget/node definitions and exposes 63 insertable widgets.
- Four internal/compatibility types stay hidden from new insertions: `row`, `column`, `sidebar` (project-specific slot), and `star-rating` (duplicate of Rating). Existing saved nodes remain supported.
- Layout nodes include Section, Container and Grid (legacy Inner Section remains supported). Widget inspector tabs are Content, Style and Advanced; layout nodes use Layout, Style and Advanced.
- The builder's desktop/tablet/mobile editing modes use 768px and 390px canvas previews. Public responsive style output uses tablet media from 768px–1024px and mobile at <=767px; per-device props/styles are emitted through responsive CSS rules.

## Known limits that remain

- The canvas uses sample data for database-driven Posts/Loop Grid/Loop Carousel/Post Tabs while the public renderer queries actual published posts. Card geometry and styling are aligned, but the actual post titles/images/excerpts are not loaded into the editor canvas in this pass. That requires a secure admin preview-data endpoint and client loading/error states.
- Shortcode, login/form integrations, and some WordPress-specific dynamic features have environment-dependent canvas previews; frontend output remains authoritative for live submissions and query results.
- This is not a full Elementor Pro implementation. Missing/partial product-level areas include a full WooCommerce widget suite, Popup Builder, complete Theme Builder display-condition engine, full Dynamic Tags/query builder, and various third-party/social/ecommerce integrations. Do not create palette entries for unsupported widgets until each one has registry + controls + responsive/hover state + canvas + public rendering + data/security support.
- Some animation/motion features depend on browser APIs and need live-browser verification. Lottie additionally depends on its external CDN runtime.
- CSS duplicate selectors in `UniversalBuilder.module.css` include intentional editor-shell override layers from previous iterations; they were not mechanically deleted because doing so without visual regression testing could change toolbar/sidebar/canvas behavior.

## Validation results for this pass

- `node scripts/check-builder-parity.mjs`: passed; includes assertions for widget count/palette, legacy compatibility, Lottie runtime + controls, Google Maps zoom, Price Table Featured, responsive Loop Carousel slide basis, Image figure style and absence of core Builder `!important`.
- Targeted ESLint on changed Builder/admin/public files: passed.
- TypeScript full-project check: not clean in this environment. `prisma generate --schema=prisma/schema.prisma` could not download the required Prisma schema engine because network DNS to `binaries.prisma.sh` was unavailable. `tsc` consequently reports 143 errors across unrelated files due to the missing generated Prisma Client (for example missing `Prisma`, `UserRole`, `Page`, and type inference cascading from Prisma's stub client). No TypeScript diagnostics were emitted for the modified UniversalBuilder, PublicBuilderDocument, BuilderLottiePlayer, PublicBuilderPosts, or widgets registry files.
- No live browser session connected to the user's database/admin account was available; visual canvas-vs-frontend regression still needs to be checked in the target project after Prisma Client generation.
