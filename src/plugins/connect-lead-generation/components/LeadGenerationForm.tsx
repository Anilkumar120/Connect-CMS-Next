"use client";

import { useEffect, useId, useMemo, useState, type FormEvent } from "react";
import styles from "./LeadGenerationForm.module.css";

type ConnectionTypeOption = { code: string; label: string; customerType: string };
type PublicOptions = {
  title?: string;
  description?: string;
  submitLabel?: string;
  connectionTypes?: ConnectionTypeOption[];
  cities?: string[];
  cityError?: string;
};
type ApiResult = { success?: boolean; message?: string; redirectUrl?: string };

export default function LeadGenerationForm({ preview = false }: { preview?: boolean }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const [options, setOptions] = useState<PublicOptions>({});
  const [optionsLoading, setOptionsLoading] = useState(true);
  const [optionsError, setOptionsError] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [city, setCity] = useState("");
  const [citySearch, setCitySearch] = useState("");
  const [cityOpen, setCityOpen] = useState(false);
  const [connectionType, setConnectionType] = useState("");
  const [customerType, setCustomerType] = useState("3");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [complete, setComplete] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/public/lead-generation/options", { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json() as PublicOptions & { success?: boolean; message?: string };
        if (!response.ok || !result.success) throw new Error(result.message || "Unable to load form options.");
        if (active) {
          setOptions(result);
          const firstType = result.connectionTypes?.[0];
          if (firstType) {
            setConnectionType(firstType.code);
            setCustomerType(firstType.customerType || "3");
          }
        }
      })
      .catch((caught: unknown) => {
        if (active) setOptionsError(caught instanceof Error ? caught.message : "Unable to load form options.");
      })
      .finally(() => { if (active) setOptionsLoading(false); });
    return () => { active = false; };
  }, []);

  const filteredCities = useMemo(() => {
    const query = citySearch.trim().toLowerCase();
    const values = options.cities ?? [];
    return values.filter((item) => !query || item.toLowerCase().includes(query)).slice(0, 80);
  }, [citySearch, options.cities]);

  function chooseConnectionType(value: string) {
    setConnectionType(value);
    const option = (options.connectionTypes ?? []).find((item) => item.code === value);
    if (option) setCustomerType(option.customerType || "3");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    if (preview) {
      setMessage("This is a Builder preview. Submit is disabled until the page is published.");
      return;
    }
    if (!name.trim()) return setError("Name is required.");
    if (!/^\d{10}$/.test(phone)) return setError("Please enter a valid 10-digit mobile number.");
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError("Please enter a valid email address.");
    if (!city) return setError("Please select a city.");
    if (!connectionType) return setError("Please select a connection type.");

    setBusy(true);
    try {
      const params = new URLSearchParams(window.location.search);
      const response = await fetch("/api/public/lead-generation/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(), phone, email: email.trim(), city,
          connectionType, customerType, pageId: "new",
          utmSource: params.get("utm_source") || "",
          utmMedium: params.get("utm_medium") || "",
          utmCampaign: params.get("utm_campaign") || "",
          referrer: document.referrer || "",
          website,
        }),
      });
      const result = await response.json() as ApiResult;
      if (!response.ok || !result.success) throw new Error(result.message || "Unable to submit your details.");
      setComplete(true);
      setMessage(result.message || "Thank you. Your details have been submitted successfully.");
      if (result.redirectUrl && result.redirectUrl.startsWith("/") && !result.redirectUrl.startsWith("//")) {
        window.location.assign(result.redirectUrl);
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to submit your details. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={styles.form} aria-label="New connection lead form">
      <h4 className={styles.title}>{options.title || "Submit Your Details"}</h4>
      {options.description ? <p className={styles.description}>{options.description}</p> : null}
      {optionsError ? <p className={`${styles.message} ${styles.error}`} role="alert">{optionsError}</p> : null}
      <form onSubmit={(event) => void submit(event)} noValidate>
        <input type="hidden" id={`hdnpageId-${id}`} name="hdnpageId" value="new" readOnly />
        <input type="hidden" id={`conCustomerType-${id}`} name="conCustomerType" value={customerType} readOnly />
        <div aria-hidden="true" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)" }}>
          <label htmlFor={`website-${id}`}>Leave this field empty</label>
          <input id={`website-${id}`} name="website" tabIndex={-1} autoComplete="off" value={website} onChange={(event) => setWebsite(event.target.value)} />
        </div>
        <div className={styles.grid}>
          <div className={styles.field}>
            <label htmlFor={`conName-${id}`}>Name*</label>
            <input id={`conName-${id}`} name="conName" className={styles.input} type="text" autoComplete="name" maxLength={160} required value={name} onChange={(event) => setName(event.target.value)} disabled={busy || complete} />
          </div>
          <div className={styles.field}>
            <label htmlFor={`conContactNo-${id}`}>Mobile No*</label>
            <input id={`conContactNo-${id}`} name="conContactNo" className={styles.input} type="tel" inputMode="numeric" autoComplete="tel-national" maxLength={10} minLength={10} pattern="[0-9]{10}" required value={phone} onChange={(event) => setPhone(event.target.value.replace(/\D/g, "").slice(0, 10))} disabled={busy || complete} />
          </div>
          <div className={styles.field}>
            <label htmlFor={`conCity-${id}`}>City*</label>
            <div className={styles.cityControl}>
              <input id={`conCity-${id}`} className={styles.searchInput} role="combobox" aria-expanded={cityOpen} aria-controls={`city-options-${id}`} aria-autocomplete="list" autoComplete="off" placeholder="Search your city..." required value={cityOpen ? citySearch : city || citySearch} onFocus={() => { setCitySearch(city); setCityOpen(true); }} onChange={(event) => { setCity(""); setCitySearch(event.target.value); setCityOpen(true); }} onBlur={() => window.setTimeout(() => setCityOpen(false), 120)} disabled={busy || complete || optionsLoading} />
              {cityOpen ? <div className={styles.cityOptions} id={`city-options-${id}`} role="listbox">
                {filteredCities.map((item) => <button className={styles.cityOption} type="button" role="option" aria-selected={city === item} key={item} onMouseDown={(event) => event.preventDefault()} onClick={() => { setCity(item); setCitySearch(item); setCityOpen(false); }}>{item}</button>)}
                {!filteredCities.length ? <p className={styles.hint}>No matching city found.</p> : null}
              </div> : null}
            </div>
            {options.cityError ? <small className={styles.hint}>{options.cityError}</small> : null}
          </div>
          <div className={`${styles.field} ${styles.emailField}`}>
            <label htmlFor={`conEmail-${id}`}>Email</label>
            <input id={`conEmail-${id}`} name="conEmail" className={styles.input} type="email" autoComplete="email" maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} disabled={busy || complete} />
          </div>
          <div className={styles.field}>
            <label htmlFor={`conConnectionType-${id}`}>Connection Type*</label>
            <select id={`conConnectionType-${id}`} name="conConnectionType" className={styles.select} required value={connectionType} onChange={(event) => chooseConnectionType(event.target.value)} disabled={busy || complete || optionsLoading || !(options.connectionTypes?.length)}>
              <option value="">{optionsLoading ? "Loading..." : "Select"}</option>
              {(options.connectionTypes ?? []).map((item) => <option value={item.code} key={item.code}>{item.label}</option>)}
            </select>
            {!(options.connectionTypes?.length) && !optionsLoading ? <small className={styles.hint}>Connection types are not configured. Add the exact codes and labels in Admin → Lead Generation → Settings.</small> : null}
          </div>
        </div>
        {error ? <p className={`${styles.message} ${styles.error}`} role="alert">{error}</p> : null}
        {message ? <p className={`${styles.message} ${complete ? styles.success : ""}`} role="status">{message}</p> : null}
        <div className={styles.submitRow}>
          <button id={`btnSubmitNewConnection-${id}`} className={styles.submit} type="submit" disabled={busy || optionsLoading || complete || !(options.connectionTypes?.length)}>{busy ? "Submitting..." : options.submitLabel || "SUBMIT"}</button>
        </div>
      </form>
    </section>
  );
}
