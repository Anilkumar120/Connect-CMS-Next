# Connect Lead Generation plugin update

## What was added

- A dedicated **New Connection Form** widget in the Builder's Forms category.
- Public shortcode: `[connect_lead_generation]`.
- Legacy field flow: Name, Mobile No, City, optional Email, hidden Customer Type, Connection Type, hidden Page ID (`new`) and Submit.
- 10-digit Indian mobile validation and searchable City selector.
- UTM source, medium and campaign plus referrer capture.
- Server-side origin checking, request throttling, honeypot check and schema validation.
- Local lead persistence before external forwarding, so an unavailable CMSS endpoint does not lose the enquiry.
- Admin screen at `/admin/lead-generation`, with search, status updates, CMSS sync status and CSV export.
- Form heading, description, button label, thank-you path and Connection Type mappings managed from the Admin screen.

## Important setup step

The uploaded Next.js source did not contain the rows from the legacy WordPress `wpcon_connectiontype` table. Open **Admin → Lead Generation → Form Settings** and add the exact legacy option code, description and customer type values. Use one line per connection type:

```text
connection-code | exact display label | customer-type-code
```

Do not guess the codes. The legacy flow specifically treated customer type code `2` as Retail; other values were routed as Enterprise in the old PHP logic.

## External services

`CONNECT_LEAD_CITY_LIST_URL` is optional; if omitted, the plugin uses the existing public city-list endpoint found in the WordPress AJAX source. This request only fetches city names.

`CONNECT_LEAD_SUBMIT_URL` is optional. When configured, it must be an HTTPS endpoint for the legacy `initSalesLeadReq` service (or a compatible secure adapter). The old WordPress file used plain HTTP for customer details, so that URL is deliberately not enabled by default. Leads are saved locally while external forwarding is not configured.

The default success redirect is `/thank_you`; change it in Lead Generation settings if the migrated page uses a different path.

## Data and migrations

The plugin adds the `LeadGenerationLead` model and MySQL/PostgreSQL migrations. Settings are stored in the existing `SiteSetting` table. Existing Form, FormSubmission and payment models are not replaced.
