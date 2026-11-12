import { BRAND_LOGO_URL } from "./ims-context";

/**
 * Client-side branded document generator. Opens a print-ready window
 * containing the Edunite2Serve logo, a branded header, structured fields
 * and a sign-off block, then triggers the browser print dialog so the
 * user can save a real PDF. Used for vouchers, payslips, official
 * receipts, policy copies and employee documents.
 *
 * Must be called from a user gesture (event handler) so the window.open
 * is not blocked.
 */
export interface BrandedDocField {
  label: string;
  value: string;
}

export interface BrandedDocOptions {
  title: string;
  reference?: string;
  subtitle?: string;
  fields?: BrandedDocField[];
  bodyHtml?: string;
  footerNote?: string;
  /** Hide the Prepared / Authorised sign-off block (e.g. read-only policy copies). */
  hideSignOff?: boolean;
}

export function printBrandedDocument(opts: BrandedDocOptions) {
  if (typeof window === "undefined") return;

  const rows = (opts.fields ?? [])
    .map(
      (s) =>
        `<tr><td style="padding:7px 18px 7px 0;font-weight:700;color:#0f766e;width:38%;vertical-align:top;">${escapeHtml(
          s.label,
        )}</td><td style="padding:7px 0;vertical-align:top;">${escapeHtml(s.value)}</td></tr>`,
    )
    .join("");

  const signOff = opts.hideSignOff
    ? ""
    : `<div class="sign"><div>Prepared by</div><div>Authorised by</div></div>`;

  const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escapeHtml(
    opts.title,
  )}</title>
  <style>
    @page { margin: 22mm; }
    * { box-sizing: border-box; }
    body { font-family: 'Mulish', Arial, Helvetica, sans-serif; color:#1e293b; margin:0; }
    .head { text-align:center; border-bottom:3px solid #0f766e; padding-bottom:18px; margin-bottom:22px; }
    .head img { height:66px; width:auto; }
    .head h1 { color:#0f2b5c; margin:10px 0 2px; font-size:22px; font-weight:800; }
    .head p { color:#64748b; margin:0; font-size:12px; text-transform:uppercase; letter-spacing:.08em; font-weight:600; }
    .ref { text-align:right; color:#0f766e; font-weight:800; font-size:14px; margin-bottom:10px; }
    h2 { color:#0f2b5c; font-size:17px; font-weight:800; border-bottom:1px solid #e2e8f0; padding-bottom:7px; margin:0 0 12px; }
    .sub { color:#64748b; margin:0 0 14px; font-size:13px; }
    table { width:100%; font-size:14px; border-collapse:collapse; }
    .body { line-height:1.65; font-size:14px; margin-top:8px; }
    .foot { margin-top:30px; border-top:1px solid #e2e8f0; padding-top:12px; font-size:11px; color:#94a3b8; text-align:center; }
    .sign { margin-top:48px; display:flex; justify-content:space-between; font-size:13px; color:#475569; }
    .sign div { border-top:1px solid #94a3b8; padding-top:5px; width:38%; text-align:center; }
  </style></head><body>
    <div class="head">
      <img src="${BRAND_LOGO_URL}" alt="Edunite2Serve" />
      <h1>Edunite2Serve</h1>
      <p>Integrated Management System</p>
    </div>
    ${opts.reference ? `<div class="ref">Ref: ${escapeHtml(opts.reference)}</div>` : ""}
    <h2>${escapeHtml(opts.title)}</h2>
    ${opts.subtitle ? `<p class="sub">${escapeHtml(opts.subtitle)}</p>` : ""}
    ${rows ? `<table>${rows}</table>` : ""}
    ${opts.bodyHtml ? `<div class="body">${opts.bodyHtml}</div>` : ""}
    ${signOff}
    <div class="foot">${escapeHtml(
      opts.footerNote ??
        "Edunite2Serve — Enterprise for Wholeness · Official contact: info@edunite2serve.org",
    )}</div>
  </body></html>`;

  const w = window.open("", "_blank", "width=840,height=920");
  if (!w) {
    alert("Please allow pop-ups to export this document as a PDF.");
    return;
  }
  w.document.open();
  w.document.write(html);
  w.document.close();
  w.focus();
  // Give the logo image a moment to load before invoking print.
  setTimeout(() => {
    try {
      w.print();
    } catch {
      /* user can print manually */
    }
  }, 500);
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
