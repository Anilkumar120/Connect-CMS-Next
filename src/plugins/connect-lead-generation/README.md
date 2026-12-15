# Connect Lead Generation plugin

This plugin owns the dedicated New Connection / Lead Generation form. It is intentionally separate from the general Elementor-style Form Builder.

## Public embed

Add a **Shortcode** widget in the Connect Builder and enter:

```text
[connect_lead_generation]
```

The Builder renders a read-only preview. The published page renders the live form.

## Form behavior

- Name and 10-digit Indian mobile are required; Email is optional.
- City options are loaded server-side from the legacy city-list service.
- Connection Type options are managed in **Admin → Lead Generation → Form Settings**.
- Page ID (`new`), referrer and UTM source / medium / campaign are captured.
- Leads are stored locally in `LeadGenerationLead` before an external CMSS sync is attempted.
- The Leads screen supports status management and CSV export.
- The default Thank You path matches the legacy redirect (`/thank_you`) and can be changed in Form Settings.

## Connection Type mapping

The old WordPress source populated the Connection Type dropdown from the `wpcon_connectiontype` database table. That table's rows were not present in the supplied Next.js project ZIP, so the plugin does not guess the codes or labels. Copy the exact code, description and customer type values into Admin → Lead Generation → Form Settings, one per line:

```text
connection-code | exact display label | customer-type-code
```

Customer type `2` maps to the legacy Retail route; other values map to Enterprise unless the legacy service specifies otherwise.

## External CMSS integration

Optional environment variables:

```dotenv
CONNECT_LEAD_CITY_LIST_URL="http://202.164.33.182:8086/connectZoneService.asmx/getCityList"
CONNECT_LEAD_SUBMIT_URL="https://YOUR-CONFIRMED-CMSS-HOST/connectZoneService.asmx/initSalesLeadReq"
```

The city-list endpoint only returns public city names. The lead submission endpoint receives customer name, phone, optional email, city and attribution values; this plugin therefore requires the submit endpoint to use **HTTPS**. The legacy WordPress URL used HTTP and is intentionally not copied as a live PII submission target. Until a confirmed HTTPS endpoint is configured, every lead remains safely saved in the CMS with integration status `NOT_CONFIGURED`.

The external service response body is not stored or logged because it can contain customer data. Only its HTTP status and a short sync status message are retained.

## Database

The plugin adds `LeadGenerationLead` and includes migrations for MySQL and PostgreSQL. It also stores plugin settings in the existing `SiteSetting` table. No existing Form or Payment model is replaced.
