"use client";

import { useState, type FormEvent } from "react";

import styles from "./PayBillForm.module.css";

type SubscriberSummary = {
  accountNumber: string;
  customerName: string;
  email: string;
  phone: string;
  address: string;
  planName: string;
};

type BillSummary = {
  invoiceNumber: string;
  amount: string;
  dueDate: string | null;
  period: string | null;
};

type ApiResult = {
  success?: boolean;
  message?: string;
  challengeId?: string;
  subscriber?: SubscriberSummary;
  bill?: BillSummary;
};

const money = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
});

export default function PayBillForm() {
  const [identifier, setIdentifier] = useState("");
  const [challengeId, setChallengeId] = useState("");
  const [code, setCode] = useState("");
  const [subscriber, setSubscriber] = useState<SubscriberSummary | null>(null);
  const [bill, setBill] = useState<BillSummary | null>(null);
  const [step, setStep] = useState<"account" | "verify" | "bill">("account");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function requestCode(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    setSubscriber(null);
    setBill(null);
    setCode("");
    try {
      const response = await fetch("/api/public/payments/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier }),
      });
      const result = await response.json() as ApiResult;
      if (!response.ok || !result.success || !result.challengeId) {
        throw new Error(result.message || "Unable to request bill verification.");
      }
      setChallengeId(result.challengeId);
      setNotice(result.message || "If your account matches, a verification code has been sent to its registered contacts.");
      setStep("verify");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to request bill verification.");
    } finally {
      setBusy(false);
    }
  }

  async function verifyCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/public/payments/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ challengeId, code }),
      });
      const result = await response.json() as ApiResult;
      if (!response.ok || !result.success || !result.subscriber || !result.bill) {
        throw new Error(result.message || "Unable to verify the bill.");
      }
      setSubscriber(result.subscriber);
      setBill(result.bill);
      setNotice(result.message || "Bill verified.");
      setStep("bill");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to verify the bill.");
    } finally {
      setBusy(false);
    }
  }

  function startOver() {
    setStep("account");
    setChallengeId("");
    setCode("");
    setSubscriber(null);
    setBill(null);
    setError("");
    setNotice("");
  }

  return (
    <section className={styles.page}>
      <div className={styles.card}>
        <p className={styles.eyebrow}>Customer services</p>
        <h1>Pay Bill</h1>
        <div className={styles.warning} role="note">
          <strong>Online payments are disabled.</strong> Bill lookup only shows the current
          amount stored by the administrator. No charge or payment confirmation is available
          until a payment gateway is connected.
        </div>
        {notice && <div className={styles.success} role="status">{notice}</div>}
        {error && <div className={styles.error} role="alert">{error}</div>}

        {step === "account" && (
          <form className={styles.form} onSubmit={(event) => void requestCode(event)}>
            <label>
              Account / registered phone number
              <input
                autoComplete="off"
                maxLength={80}
                minLength={3}
                required
                value={identifier}
                onChange={(event) => setIdentifier(event.target.value)}
              />
            </label>
            <p className={styles.help}>Enter an account number or a registered phone number. A 10-digit Indian phone number or international format is accepted.</p>
            <button type="submit" disabled={busy}>
              {busy ? "Requesting code…" : "Continue"}
            </button>
          </form>
        )}

        {step === "verify" && (
          <form className={styles.form} onSubmit={verifyCode}>
            <label>
              6-digit verification code
              <input
                autoComplete="one-time-code"
                inputMode="numeric"
                maxLength={6}
                minLength={6}
                pattern="[0-9]{6}"
                required
                value={code}
                onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
              />
            </label>
            <p className={styles.help}>The code expires in 10 minutes. It verifies bill access only and does not make a payment.</p>
            <button type="submit" disabled={busy || code.length !== 6}>
              {busy ? "Verifying…" : "Verify and view bill"}
            </button>
            <button className={styles.secondaryButton} type="button" disabled={busy} onClick={() => void requestCode()}>
              Resend code
            </button>
            <button className={styles.secondaryButton} type="button" disabled={busy} onClick={startOver}>
              Change account number
            </button>
          </form>
        )}

        {step === "bill" && subscriber && bill && (
          <div className={styles.form}>
            <h2>Verified account and current bill</h2>
            <dl className={styles.details}>
              <dt>Account number</dt><dd>{subscriber.accountNumber}</dd>
              <dt>Customer</dt><dd>{subscriber.customerName}</dd>
              <dt>Registered email</dt><dd>{subscriber.email}</dd>
              <dt>Registered phone</dt><dd>{subscriber.phone}</dd>
              <dt>Address</dt><dd>{subscriber.address}</dd>
              <dt>Plan</dt><dd>{subscriber.planName}</dd>
              <dt>Invoice</dt><dd>{bill.invoiceNumber}</dd>
              {bill.period && <><dt>Billing period</dt><dd>{bill.period}</dd></>}
              {bill.dueDate && <><dt>Due date</dt><dd>{new Date(`${bill.dueDate.slice(0, 10)}T12:00:00`).toLocaleDateString("en-IN")}</dd></>}
              <dt>Amount due</dt><dd>{money.format(Number(bill.amount))}</dd>
            </dl>
            <div className={styles.warning} role="note">
              Payment checkout is unavailable. This verified amount has not been paid, and the account has not been marked paid.
            </div>
            <button className={styles.secondaryButton} type="button" onClick={startOver}>Look up another account</button>
          </div>
        )}
      </div>
    </section>
  );
}
