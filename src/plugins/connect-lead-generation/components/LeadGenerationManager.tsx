"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import styles from "./LeadGenerationManager.module.css";
import type { LeadGenerationSettings, LeadStatus } from "../types";

type Lead = {
  id: number;
  name: string;
  mobile: string;
  email: string | null;
  city: string;
  customerType: string;
  connectionType: string;
  pageId: string;
  referer: string | null;
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  status: LeadStatus;
  integrationStatus: string;
  integrationMessage: string | null;
  integrationResponseCode: number | null;
  createdAt: string;
};
type ApiResult = { success?: boolean; message?: string; leads?: Lead[]; settings?: LeadGenerationSettings };

type SettingsDraft = Omit<LeadGenerationSettings, "connectionTypes"> & { connectionTypesText: string };
const STATUS_OPTIONS: LeadStatus[] = ["NEW", "CONTACTED", "CONVERTED", "CLOSED", "SPAM"];
const buttonBase = `${styles.button}`;

function settingsToDraft(settings: LeadGenerationSettings): SettingsDraft {
  return {
    ...settings,
    connectionTypesText: settings.connectionTypes.map((item) => `${item.code} | ${item.label} | ${item.customerType}`).join("\n"),
  };
}

export default function LeadGenerationManager({ canEditSettings }: { canEditSettings: boolean }) {
  const [tab, setTab] = useState<"leads" | "settings">("leads");
  const [leads, setLeads] = useState<Lead[]>([]);
  const [settings, setSettings] = useState<SettingsDraft | null>(null);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadLeads = useCallback(async () => {
    const response = await fetch("/api/admin/lead-generation/leads", { cache: "no-store" });
    const result = await response.json() as ApiResult;
    if (!response.ok || !result.success) throw new Error(result.message || "Unable to load leads.");
    setLeads(result.leads ?? []);
  }, []);

  const loadSettings = useCallback(async () => {
    const response = await fetch("/api/admin/lead-generation/settings", { cache: "no-store" });
    const result = await response.json() as ApiResult;
    if (!response.ok || !result.success || !result.settings) throw new Error(result.message || "Unable to load settings.");
    setSettings(settingsToDraft(result.settings));
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      await Promise.all([loadLeads(), loadSettings()]);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to load Lead Generation module.");
    } finally {
      setLoading(false);
    }
  }, [loadLeads, loadSettings]);

  useEffect(() => { void refresh(); }, [refresh]);

  const filteredLeads = useMemo(() => {
    const term = query.trim().toLowerCase();
    return leads.filter((lead) => {
      if (statusFilter !== "ALL" && lead.status !== statusFilter) return false;
      if (!term) return true;
      return [lead.name, lead.mobile, lead.email, lead.city, lead.connectionType, String(lead.id)]
        .some((value) => String(value || "").toLowerCase().includes(term));
    });
  }, [leads, query, statusFilter]);

  async function updateStatus(leadId: number, status: LeadStatus) {
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/admin/lead-generation/leads/${leadId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const result = await response.json() as ApiResult;
      if (!response.ok || !result.success) throw new Error(result.message || "Unable to update lead status.");
      setLeads((current) => current.map((lead) => lead.id === leadId ? { ...lead, status } : lead));
      setNotice(`Lead #${leadId} updated to ${status}.`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to update lead status.");
    }
  }

  async function saveSettings() {
    if (!settings || !canEditSettings) return;
    const connectionTypes = settings.connectionTypesText.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).map((line) => {
      const [code = "", label = "", customerType = settings.customerType] = line.split("|").map((part) => part.trim());
      return { code, label, customerType: customerType || settings.customerType };
    });
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/lead-generation/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: settings.title,
          description: settings.description,
          submitLabel: settings.submitLabel,
          successMessage: settings.successMessage,
          thankYouUrl: settings.thankYouUrl,
          customerType: settings.customerType,
          connectionTypes,
        }),
      });
      const result = await response.json() as ApiResult;
      if (!response.ok || !result.success) throw new Error(result.message || "Unable to save settings.");
      setNotice(result.message || "Settings saved.");
      await loadSettings();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to save settings.");
    } finally {
      setBusy(false);
    }
  }

  function exportCsv() {
    const headers = ["Lead ID", "Created", "Status", "Name", "Mobile", "Email", "City", "Connection Type", "Customer Type", "Page ID", "UTM Source", "UTM Medium", "UTM Campaign", "CMSS Sync"];
    const quote = (value: unknown) => `"${String(value ?? "").replace(/"/g, '""')}"`;
    const rows = filteredLeads.map((lead) => [lead.id, lead.createdAt, lead.status, lead.name, lead.mobile, lead.email, lead.city, lead.connectionType, lead.customerType, lead.pageId, lead.utmSource, lead.utmMedium, lead.utmCampaign, lead.integrationStatus]);
    const csv = [headers, ...rows].map((row) => row.map(quote).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "connect-leads.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div><h1>Lead Generation</h1><p>Manage new-connection enquiries and the public lead form.</p></div>
        <button className={`${buttonBase} ${styles.primary}`} type="button" onClick={() => void refresh()} disabled={loading}>Refresh</button>
      </header>
      {error ? <div className={`${styles.notice} ${styles.error}`} role="alert">{error}</div> : null}
      {notice ? <div className={`${styles.notice} ${styles.success}`} role="status">{notice}</div> : null}
      <nav className={styles.tabs} aria-label="Lead Generation sections">
        <button type="button" className={`${styles.tab} ${tab === "leads" ? styles.active : ""}`} onClick={() => setTab("leads")}>Leads ({leads.length})</button>
        {canEditSettings ? <button type="button" className={`${styles.tab} ${tab === "settings" ? styles.active : ""}`} onClick={() => setTab("settings")}>Form Settings</button> : null}
      </nav>

      {tab === "leads" ? (
        <section className={styles.card}>
          <div className={styles.toolbar}>
            <label className={styles.label}>Search<input className={styles.input} type="search" placeholder="Name, mobile, city, email or lead ID" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
            <label className={styles.label}>Status<select className={styles.select} value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="ALL">All statuses</option>{STATUS_OPTIONS.map((status) => <option key={status} value={status}>{status}</option>)}</select></label>
            <button className={buttonBase} type="button" onClick={exportCsv} disabled={!filteredLeads.length}>Export CSV</button>
          </div>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead><tr><th>Lead</th><th>Contact</th><th>City / Connection</th><th>CMSS Sync</th><th>Created</th><th>Status</th></tr></thead>
              <tbody>
                {loading ? <tr><td colSpan={6} className={styles.empty}>Loading leads...</td></tr> : null}
                {!loading && filteredLeads.map((lead) => (
                  <tr key={lead.id}>
                    <td><strong>{lead.name}</strong><small>Lead #{lead.id} · Page {lead.pageId || "new"}</small></td>
                    <td>{lead.mobile}<small>{lead.email || "No email supplied"}</small></td>
                    <td>{lead.city}<small>Connection code: {lead.connectionType}</small></td>
                    <td><span className={styles.status}>{lead.integrationStatus}</span><small>{lead.integrationMessage || (lead.integrationResponseCode ? `HTTP ${lead.integrationResponseCode}` : "")}</small></td>
                    <td>{new Date(lead.createdAt).toLocaleString("en-IN")}</td>
                    <td><select aria-label={`Status for lead ${lead.id}`} className={styles.select} value={lead.status} onChange={(event) => void updateStatus(lead.id, event.target.value as LeadStatus)}>{STATUS_OPTIONS.map((status) => <option value={status} key={status}>{status}</option>)}</select></td>
                  </tr>
                ))}
                {!loading && !filteredLeads.length ? <tr><td colSpan={6} className={styles.empty}>No lead records found.</td></tr> : null}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {tab === "settings" && settings && canEditSettings ? (
        <section className={styles.card}>
          <div className={styles.settingsGrid}>
            <label className={styles.label}>Form heading<input className={styles.input} value={settings.title} onChange={(event) => setSettings({ ...settings, title: event.target.value })} maxLength={160} /></label>
            <label className={styles.label}>Submit button text<input className={styles.input} value={settings.submitLabel} onChange={(event) => setSettings({ ...settings, submitLabel: event.target.value })} maxLength={60} /></label>
            <label className={`${styles.label} ${styles.full}`}>Description<input className={styles.input} value={settings.description} onChange={(event) => setSettings({ ...settings, description: event.target.value })} maxLength={1000} /></label>
            <label className={styles.label}>Default customer type code<input className={styles.input} value={settings.customerType} onChange={(event) => setSettings({ ...settings, customerType: event.target.value.replace(/\D/g, "").slice(0, 8) })} /></label>
            <label className={styles.label}>Thank-you page URL<input className={styles.input} value={settings.thankYouUrl} onChange={(event) => setSettings({ ...settings, thankYouUrl: event.target.value })} placeholder="/thank_you" /><small className={styles.help}>Use a path on this website, for example /thank_you.</small></label>
            <label className={`${styles.label} ${styles.full}`}>Success message<input className={styles.input} value={settings.successMessage} onChange={(event) => setSettings({ ...settings, successMessage: event.target.value })} maxLength={500} /></label>
            <label className={`${styles.label} ${styles.full}`}>Connection Type options<textarea className={styles.textarea} value={settings.connectionTypesText} onChange={(event) => setSettings({ ...settings, connectionTypesText: event.target.value })} placeholder={'25 | [exact label from wpcon_connectiontype] | 2\n[code] | [exact connection label] | 3'} /><small className={styles.help}>One option per line: connection-code | display-label | customer-type-code. Copy the exact codes and labels from the old WordPress wpcon_connectiontype table. Customer type 2 is treated as Retail; other codes follow the configured customer type.</small></label>
          </div>
          <div className={styles.toolbar}><button className={`${buttonBase} ${styles.primary}`} type="button" onClick={() => void saveSettings()} disabled={busy}>{busy ? "Saving..." : "Save Settings"}</button></div>
          <div className={`${styles.notice} ${styles.error}`}>CMSS lead forwarding requires CONNECT_LEAD_SUBMIT_URL to be set to an HTTPS endpoint. Leads are saved in this CMS even while external forwarding is not configured.</div>
        </section>
      ) : null}
    </div>
  );
}
