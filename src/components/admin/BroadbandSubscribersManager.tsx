"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";

import styles from "./BroadbandSubscribersManager.module.css";

type SubscriberForm = {
  accountNumber: string;
  customerName: string;
  email: string;
  phone: string;
  address: string;
  planName: string;
  invoiceNumber: string;
  amount: string;
  dueDate: string;
  period: string;
  isActive: boolean;
};

type Bill = {
  id: string;
  invoiceNumber: string;
  amount: string | number;
  dueDate: string | null;
  period: string | null;
  isCurrent: boolean;
};

type Subscriber = {
  id: string;
  accountNumber: string;
  customerName: string;
  email: string;
  phone: string;
  address: string;
  planName: string;
  isActive: boolean;
  bills: Bill[];
  updatedAt: string;
};

type ApiResult = {
  success?: boolean;
  message?: string;
  subscribers?: Subscriber[];
  subscriber?: Subscriber;
};

const emptyForm = (): SubscriberForm => ({
  accountNumber: "",
  customerName: "",
  email: "",
  phone: "",
  address: "",
  planName: "",
  invoiceNumber: "",
  amount: "",
  dueDate: "",
  period: "",
  isActive: true,
});

const money = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
});

export default function BroadbandSubscribersManager() {
  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);
  const [form, setForm] = useState<SubscriberForm>(emptyForm);
  const [editingId, setEditingId] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadSubscribers = useCallback(async () => {
    setError("");
    try {
      const response = await fetch("/api/admin/broadband-subscribers", { cache: "no-store" });
      const result = await response.json() as ApiResult;
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to load subscriber records.");
      }
      setSubscribers(result.subscribers ?? []);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to load subscriber records.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadSubscribers();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadSubscribers]);

  function updateField<Key extends keyof SubscriberForm>(key: Key, value: SubscriberForm[Key]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function startEditing(subscriber: Subscriber) {
    const bill = subscriber.bills[0];
    setEditingId(subscriber.id);
    setForm({
      accountNumber: subscriber.accountNumber,
      customerName: subscriber.customerName,
      email: subscriber.email,
      phone: subscriber.phone,
      address: subscriber.address,
      planName: subscriber.planName,
      invoiceNumber: bill?.invoiceNumber ?? "",
      amount: bill ? String(bill.amount) : "",
      dueDate: bill?.dueDate?.slice(0, 10) ?? "",
      period: bill?.period ?? "",
      isActive: subscriber.isActive,
    });
    setError("");
    setNotice("");
  }

  function cancelEditing() {
    setEditingId("");
    setForm(emptyForm());
    setError("");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch(
        editingId
          ? `/api/admin/broadband-subscribers/${encodeURIComponent(editingId)}`
          : "/api/admin/broadband-subscribers",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        },
      );
      const result = await response.json() as ApiResult;
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to save subscriber details.");
      }
      setNotice(editingId ? "Subscriber and current bill updated." : "Subscriber and current bill added.");
      setEditingId("");
      setForm(emptyForm());
      await loadSubscribers();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to save subscriber details.");
    } finally {
      setSaving(false);
    }
  }

  const filteredSubscribers = subscribers.filter((subscriber) => {
    const query = search.trim().toLowerCase();
    return !query || [
      subscriber.accountNumber,
      subscriber.customerName,
      subscriber.email,
      subscriber.phone,
    ].some((value) => value.toLowerCase().includes(query));
  });

  return (
    <div className={styles.page}>
      <header className={styles.heading}>
        <h1>Broadband Subscribers & Bills</h1>
        <p>Maintain local subscriber contacts and the exact current bill amount used for verified bill lookup.</p>
      </header>

      <div className={styles.notice} role="note">
        Bill lookup and OTP verification are available. No payment gateway is connected, so this page cannot charge customers or mark bills paid.
      </div>
      {error && <div className={styles.error} role="alert">{error}</div>}
      {notice && <div className={styles.notice} role="status">{notice}</div>}

      <section className={styles.card}>
        <h2>{editingId ? "Edit subscriber and current bill" : "Add subscriber and current bill"}</h2>
        <form className={styles.form} onSubmit={submit}>
          <label>
            Account / connection number
            <input required minLength={3} maxLength={80} value={form.accountNumber} onChange={(event) => updateField("accountNumber", event.target.value)} />
          </label>
          <label>
            Customer name
            <input required minLength={2} maxLength={160} autoComplete="name" value={form.customerName} onChange={(event) => updateField("customerName", event.target.value)} />
          </label>
          <label>
            Registered email (OTP)
            <input required type="email" maxLength={254} autoComplete="email" value={form.email} onChange={(event) => updateField("email", event.target.value)} />
          </label>
          <label>
            Registered phone (OTP, international format)
            <input required type="tel" maxLength={32} placeholder="+911234567890" autoComplete="tel" value={form.phone} onChange={(event) => updateField("phone", event.target.value)} />
          </label>
          <label>
            Broadband plan
            <input required maxLength={160} value={form.planName} onChange={(event) => updateField("planName", event.target.value)} />
          </label>
          <label>
            Invoice number
            <input required maxLength={80} value={form.invoiceNumber} onChange={(event) => updateField("invoiceNumber", event.target.value)} />
          </label>
          <label>
            Exact current amount (INR)
            <input required type="number" min="0.01" max="9999999999.99" step="0.01" value={form.amount} onChange={(event) => updateField("amount", event.target.value)} />
          </label>
          <label>
            Due date
            <input type="date" value={form.dueDate} onChange={(event) => updateField("dueDate", event.target.value)} />
          </label>
          <label>
            Billing period
            <input maxLength={80} placeholder="e.g. December 2026" value={form.period} onChange={(event) => updateField("period", event.target.value)} />
          </label>
          <label className={styles.wide}>
            Installation / billing address
            <textarea required maxLength={2000} autoComplete="street-address" value={form.address} onChange={(event) => updateField("address", event.target.value)} />
          </label>
          <label className={styles.checkbox}>
            <input type="checkbox" checked={form.isActive} onChange={(event) => updateField("isActive", event.target.checked)} />
            Active account (allows public lookup)
          </label>
          <div className={styles.actions}>
            <button className={styles.primaryButton} type="submit" disabled={saving}>
              {saving ? "Saving…" : editingId ? "Save changes" : "Add subscriber"}
            </button>
            {editingId && <button className={styles.secondaryButton} type="button" onClick={cancelEditing}>Cancel</button>}
          </div>
        </form>
      </section>

      <section className={styles.card}>
        <div className={styles.toolbar}>
          <h2>Subscriber records ({filteredSubscribers.length})</h2>
          <input aria-label="Search subscribers" placeholder="Search account, name, email or phone" value={search} onChange={(event) => setSearch(event.target.value)} />
        </div>
        {loading ? (
          <p className={styles.loading}>Loading subscriber records…</p>
        ) : filteredSubscribers.length === 0 ? (
          <p className={styles.empty}>No subscriber records found.</p>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Account / customer</th>
                  <th>Contact</th>
                  <th>Plan / address</th>
                  <th>Current bill</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredSubscribers.map((subscriber) => {
                  const bill = subscriber.bills[0];
                  return (
                    <tr key={subscriber.id}>
                      <td><strong>{subscriber.accountNumber}</strong><br />{subscriber.customerName}</td>
                      <td>{subscriber.email}<br />{subscriber.phone}</td>
                      <td>{subscriber.planName}<br />{subscriber.address}</td>
                      <td>
                        {bill ? (
                          <>
                            <strong>{money.format(Number(bill.amount))}</strong><br />
                            {bill.invoiceNumber}{bill.period ? ` · ${bill.period}` : ""}
                            {bill.dueDate ? <><br />Due {new Date(`${bill.dueDate.slice(0, 10)}T12:00:00`).toLocaleDateString("en-IN")}</> : null}
                          </>
                        ) : "No current bill"}
                      </td>
                      <td className={subscriber.isActive ? "" : styles.inactive}>{subscriber.isActive ? "Active" : "Inactive"}</td>
                      <td><button type="button" onClick={() => startEditing(subscriber)}>Edit</button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
