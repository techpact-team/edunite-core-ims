import { useEffect, useMemo, useState } from "react";
import {
  parsePhoneNumberFromString,
  getCountries,
  getCountryCallingCode,
  type CountryCode,
} from "libphonenumber-js";
import type { ChatState } from "./chat-widget-types";

export function ContactForm({
  state,
  formValues,
  setFormValues,
  consent,
  setConsent,
  formErr,
  onSubmit,
}: {
  state: ChatState;
  formValues: Record<string, string>;
  setFormValues: (v: Record<string, string>) => void;
  consent: boolean;
  setConsent: (v: boolean) => void;
  formErr: string | null;
  onSubmit: (e: React.FormEvent) => void;
}) {
  const fields = state.config?.contactForm?.fields ?? [];
  const compliance = state.config?.compliance ?? {};
  const inProgress = state.requestState === "in_progress";

  return (
    <form className="emis-chat-form" onSubmit={onSubmit}>
      {fields.map((f: any) => {
        const value = formValues[f.value] ?? "";
        if (f.dataType === "PHONE") {
          return (
            <PhoneField
              key={f.value}
              field={f}
              detectedCountry={state.detectedCountry}
              onChange={(v) => setFormValues({ ...formValues, [f.value]: v })}
              errorField={state.error?.field}
              errorMsg={state.error?.message}
            />
          );
        }
        return (
          <div key={f.value} className="emis-chat-field">
            <label className="emis-chat-label">
              {f.label}
              {f.required && <span className="emis-chat-req">*</span>}
            </label>
            {f.dataType === "TEXTAREA" ? (
              <textarea
                className="emis-chat-textarea"
                placeholder={f.placeholder}
                required={f.required}
                value={value}
                onChange={(e) => setFormValues({ ...formValues, [f.value]: e.target.value })}
              />
            ) : (
              <input
                className="emis-chat-input"
                type={f.dataType === "EMAIL" ? "email" : "text"}
                placeholder={f.placeholder}
                required={f.required}
                value={value}
                onChange={(e) => setFormValues({ ...formValues, [f.value]: e.target.value })}
              />
            )}
          </div>
        );
      })}

      {compliance.showConsentCheckbox && (
        <div className="emis-chat-consent">
          <label className="emis-chat-consent-row">
            <input
              type="checkbox"
              checked={consent || compliance.defaultConsentCheck}
              onChange={(e) => setConsent(e.target.checked)}
            />
            <span className="emis-chat-consent-text">{compliance.consentText}</span>
          </label>
        </div>
      )}

      {formErr && <p className="emis-chat-form-err">{formErr}</p>}
      {state.error?.message && !state.captchaRequired && (
        <p className="emis-chat-form-err">{state.error.message}</p>
      )}

      <button
        className="emis-chat-submit"
        type="submit"
        disabled={inProgress || state.captchaRequired}
      >
        {inProgress ? "Sending…" : "Submit"}
      </button>
    </form>
  );
}

function PhoneField({
  field,
  detectedCountry,
  onChange,
  errorField,
  errorMsg,
}: {
  field: any;
  detectedCountry?: string | null | undefined;
  onChange: (v: string) => void;
  errorField?: string | undefined;
  errorMsg?: string | undefined;
}) {
  const [raw, setRaw] = useState("");
  const [country, setCountry] = useState<CountryCode>((detectedCountry as CountryCode) ?? "US");
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");

  useEffect(() => {
    if (!raw && detectedCountry) setCountry(detectedCountry as CountryCode);
  }, [detectedCountry, raw]);

  const countries = useMemo(
    () =>
      getCountries()
        .map((c) => ({
          c,
          name: new Intl.DisplayNames(["en"], { type: "region" }).of(c) ?? c,
          dial: `+${getCountryCallingCode(c)}`,
        }))
        .sort((a, b) => a.name.localeCompare(b.name)),
    [],
  );

  const update = (text: string, c: CountryCode = country) => {
    setRaw(text);
    const p = parsePhoneNumberFromString(text, c);
    onChange(p?.isValid() ? p.number : "");
  };

  return (
    <div className="emis-chat-field">
      <label className="emis-chat-label">
        {field.label}
        {field.required && <span className="emis-chat-req">*</span>}
      </label>
      <div className="emis-chat-phone">
        <button
          type="button"
          className="emis-chat-dial"
          aria-haspopup="listbox"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          {country} +{getCountryCallingCode(country)}
        </button>
        {open && (
          <div role="listbox" className="emis-chat-countries">
            <input
              autoFocus
              placeholder="Search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="emis-chat-country-search"
            />
            {countries
              .filter((x) => x.name.toLowerCase().includes(q.toLowerCase()))
              .map((x) => (
                <div
                  key={x.c}
                  role="option"
                  aria-selected={x.c === country}
                  className="emis-chat-country-opt"
                  onClick={() => {
                    setCountry(x.c);
                    setOpen(false);
                    update(raw, x.c);
                  }}
                >
                  {x.name} {x.dial}
                </div>
              ))}
          </div>
        )}
        <input
          type="tel"
          className="emis-chat-input"
          required={field.required}
          placeholder={field.placeholder}
          value={raw}
          onChange={(e) => update(e.target.value)}
        />
      </div>
      {errorField === field.value && errorMsg && <p className="emis-chat-form-err">{errorMsg}</p>}
    </div>
  );
}
