import { useState } from "react";
import { CheckCircle2, Building2 } from "lucide-react";
import { useIMS } from "../../ims-context";
import { SectionCard, Field, PrimaryButton } from "../ui-primitives";
import type { OrgSettings } from "../../ims-types";

export function OrgSettingsPanel() {
  const { state, updateOrgSettings } = useIMS();
  const [form, setForm] = useState<OrgSettings>(state.orgSettings);
  const set = (k: keyof OrgSettings, v: string) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <SectionCard
      title="Organisation Profile & Branding"
      description="Reflected across the application and all official system communications."
      icon={Building2}
      actions={
        <PrimaryButton onClick={() => updateOrgSettings(form)}>
          <CheckCircle2 className="w-4 h-4" /> Save Settings
        </PrimaryButton>
      }
      bodyClassName="space-y-5"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Field label="Organisation name" required>
          <input
            className="ims-input"
            value={form.name}
            onChange={(e) => set("name", e.target.value)}
          />
        </Field>
        <Field label="Tagline">
          <input
            className="ims-input"
            value={form.tagline}
            onChange={(e) => set("tagline", e.target.value)}
          />
        </Field>
        <Field label="Logo URL">
          <input
            className="ims-input"
            value={form.logoUrl}
            onChange={(e) => set("logoUrl", e.target.value)}
          />
        </Field>
        <Field label="Official email">
          <input
            className="ims-input"
            value={form.officialEmail}
            onChange={(e) => set("officialEmail", e.target.value)}
          />
        </Field>
        <Field label="Phone">
          <input
            className="ims-input"
            value={form.phone}
            onChange={(e) => set("phone", e.target.value)}
          />
        </Field>
        <Field label="Website">
          <input
            className="ims-input"
            value={form.website}
            onChange={(e) => set("website", e.target.value)}
          />
        </Field>
        <Field label="Address">
          <input
            className="ims-input"
            value={form.address}
            onChange={(e) => set("address", e.target.value)}
          />
        </Field>
        <Field label="Country / operating location">
          <input
            className="ims-input"
            value={form.country}
            onChange={(e) => set("country", e.target.value)}
          />
        </Field>
        <Field label="Registration number">
          <input
            className="ims-input"
            value={form.registrationNo}
            onChange={(e) => set("registrationNo", e.target.value)}
          />
        </Field>
        <Field label="Default time zone">
          <input
            className="ims-input"
            value={form.timezone}
            onChange={(e) => set("timezone", e.target.value)}
          />
        </Field>
        <Field label="Date format">
          <input
            className="ims-input"
            value={form.dateFormat}
            onChange={(e) => set("dateFormat", e.target.value)}
          />
        </Field>
        <Field label="Default currency">
          <input
            className="ims-input"
            value={form.currency}
            onChange={(e) => set("currency", e.target.value)}
          />
        </Field>
      </div>
      <Field label="Official email signature">
        <textarea
          className="ims-input min-h-[90px]"
          value={form.emailSignature}
          onChange={(e) => set("emailSignature", e.target.value)}
        />
      </Field>
      <div className="rounded-lg border border-border bg-muted/40 p-4 flex items-center gap-3">
        <img
          src={form.logoUrl}
          alt="Organisation logo"
          className="h-10 w-auto object-contain bg-white p-1 rounded border border-border"
        />
        <div className="text-[14px] text-muted-foreground">
          <span className="font-semibold text-foreground">{form.name}</span> — {form.tagline}
        </div>
      </div>
    </SectionCard>
  );
}
