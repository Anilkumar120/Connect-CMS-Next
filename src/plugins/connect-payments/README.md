# Connect Payments plugin

Payment maintenance code is isolated here so future gateway-specific changes do not require editing the Builder or general Form Builder.

- `payments.ts` contains the existing encrypted gateway settings and payment request helpers.
- `admin/PaymentsManager.tsx` contains the existing administrator UI.
- `gateways/types.ts` defines the provider adapter contract.
- `gateways/registry.ts` documents the available and legacy provider names.

The existing public bill-lookup / OTP path and payment request records are retained. **No real checkout adapter is enabled.** The existing Payments screen explicitly leaves charging disabled because a trusted bill-lookup API, current provider contracts, callback verification and production merchant credentials have not been configured. The legacy WordPress code alone is not enough to safely turn these on.

Legacy provider names found in the older implementation include BillDesk UPI, Paynimo / TechProcess, Paytm and Internet Banking. Their current official gateway API details and active merchant credentials must be confirmed before implementing and enabling those adapters. Old hard-coded credentials from the WordPress source must not be reused.
