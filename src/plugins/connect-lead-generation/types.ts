export type ConnectionTypeOption = {
  code: string;
  label: string;
  customerType: string;
};

export type LeadGenerationSettings = {
  title: string;
  description: string;
  submitLabel: string;
  successMessage: string;
  thankYouUrl: string;
  customerType: string;
  connectionTypes: ConnectionTypeOption[];
};

export type LeadStatus = "NEW" | "CONTACTED" | "CONVERTED" | "CLOSED" | "SPAM";

export type LeadIntegrationStatus = "NOT_CONFIGURED" | "SENT" | "FAILED";
