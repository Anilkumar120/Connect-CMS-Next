# Connect Payments plugin organization

The current payment helper and administrator screen have been moved into `src/plugins/connect-payments/`. Existing application imports remain compatible through `src/lib/payments.ts` and `src/components/admin/PaymentsManager.tsx` facades.

The plugin now has a gateway adapter contract and a capability registry for current configuration options and legacy names. Existing bill lookup, OTP verification, payment request recording, encrypted credential storage and administrator request reporting remain unchanged.

**Real charging remains disabled.** The project does not yet contain a provider checkout request, verified callback/webhook handler or settlement reconciliation for any gateway. Legacy WordPress names include BillDesk UPI, Paynimo/TechProcess, Paytm and Internet Banking, but the older PHP source also contains outdated hard-coded merchant credentials. Those values were not copied. Implement an adapter only after current merchant contracts, active credentials, signing rules, callback URLs and test credentials have been confirmed with the provider.
