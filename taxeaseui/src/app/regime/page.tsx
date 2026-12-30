"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, Loader2 } from "lucide-react";
import PageHeader from "@/components/PageHeader";

type Side = {
  gross_total_income: number;
  deductions: number;
  taxable_income: number;
  salary_exemptions: number;
  standard_deduction: number;
  hra_exemption: number;
  house_property_income: number;
  normal_tax: number;
  rebate_87a: number;
  special_rate_tax: number;
  surcharge: number;
  cess: number;
  total_tax: number;
};

type Comparison = {
  recommended: "old" | "new";
  tax_saving: number;
  new: Side;
  old: Side;
  extra_old_deductions_needed_for_old_to_win: number;
  notes: string[];
};

/** Raw text of every amount field, as typed. */
type Draft = Record<string, string>;

type FieldDef = { key: string; label: string; hint?: string };

const SECTIONS: { title: string; fields: FieldDef[] }[] = [
  {
    title: "Salary",
    fields: [
      { key: "salary", label: "Gross salary for the year (₹)", hint: "Form 16, item 1(d)" },
      { key: "basic_da", label: "Basic pay + DA (₹)", hint: "Needed for HRA and employer NPS" },
      { key: "hra_received", label: "HRA received (₹)" },
      { key: "rent_paid", label: "Rent you paid in the year (₹)" },
      { key: "professional_tax", label: "Professional tax (₹)" },
      { key: "other_exempt_allowances", label: "Other exempt allowances (₹)", hint: "For example, LTA" },
    ],
  },
  {
    title: "Deductions",
    fields: [
      { key: "d80c", label: "80C investments (₹)", hint: "EPF, PPF, ELSS, life insurance" },
      { key: "d80d_self", label: "80D health insurance: you and family (₹)" },
      { key: "d80d_parents", label: "80D health insurance: parents (₹)" },
      { key: "d80ccd_1b", label: "80CCD(1B) your extra NPS (₹)" },
      { key: "d80ccd_2", label: "80CCD(2) employer NPS (₹)", hint: "Allowed in both regimes" },
      { key: "self_occ_interest", label: "Home loan interest: home you live in (₹)" },
      { key: "d80e", label: "80E education loan interest (₹)" },
      { key: "d80g", label: "80G donations (₹)", hint: "The eligible amount, after the 50% or 100% rule" },
    ],
  },
  {
    title: "Interest, rent and gains",
    fields: [
      { key: "interest_savings", label: "Savings account interest (₹)" },
      { key: "interest_other", label: "FD, RD and other interest (₹)" },
      { key: "dividend", label: "Dividends (₹)" },
      { key: "rent_received", label: "Rent received from a let-out property (₹)" },
      { key: "municipal_tax", label: "Municipal tax paid on it (₹)" },
      { key: "let_out_interest", label: "Home loan interest on the let-out property (₹)" },
      { key: "stcg_111a", label: "Short-term gains on listed shares and equity funds (₹)", hint: "Section 111A" },
      { key: "ltcg_112a", label: "Long-term gains on listed shares and equity funds (₹)", hint: "Section 112A" },
      { key: "ltcg_other", label: "Other long-term gains (₹)", hint: "Section 112" },
      { key: "vda_gain", label: "Gains on crypto and other digital assets (₹)", hint: "Section 115BBH" },
      { key: "other_income", label: "Any other income (₹)" },
    ],
  },
];

const inputClass =
  "w-full rounded-lg border border-slate-300 bg-surface px-3 py-2 text-sm text-foreground placeholder:text-faint";

function inr(n: number): string {
  return `₹${Math.round(n).toLocaleString("en-IN")}`;
}

const ROWS: { key: keyof Side; label: string; strong?: boolean }[] = [
  { key: "gross_total_income", label: "Gross total income" },
  { key: "deductions", label: "Deductions" },
  { key: "taxable_income", label: "Taxable income" },
  { key: "normal_tax", label: "Tax on slabs" },
  { key: "rebate_87a", label: "Rebate under 87A" },
  { key: "special_rate_tax", label: "Tax on gains at special rates" },
  { key: "surcharge", label: "Surcharge" },
  { key: "cess", label: "Health and education cess" },
  { key: "total_tax", label: "Total tax", strong: true },
];

export default function RegimePage() {
  const [age, setAge] = useState("30");
  const [onTime, setOnTime] = useState("yes");
  const [business, setBusiness] = useState(false);
  const [metro, setMetro] = useState(false);
  const [parentsSenior, setParentsSenior] = useState(false);
  const [draft, setDraft] = useState<Draft>({});
  const [result, setResult] = useState<Comparison | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const compare = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);

    const body: Record<string, number | boolean> = {
      age: Number(age) || 30,
      metro,
      parents_senior: parentsSenior,
      filing_on_time: onTime === "yes",
      has_business_income: business,
    };
    for (const { fields } of SECTIONS) {
      for (const { key } of fields) {
        const raw = draft[key];
        if (raw !== undefined && raw !== "") body[key] = Number(raw) || 0;
      }
    }

    try {
      const res = await fetch("/api/regime/compare", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Comparison failed");
      setResult(data as Comparison);
    } catch (err) {
      setResult(null);
      setError(err instanceof Error ? err.message : "Comparison failed");
    } finally {
      setBusy(false);
    }
  };

  const winner = result?.recommended;

  return (
    <div className="space-y-8 pb-16">
      <PageHeader title="Old or new tax regime?">
        Assessment year 2026-27, income from April 2025 to March 2026. Enter your yearly amounts to see the tax under
        each. Leave anything that does not apply blank.
      </PageHeader>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
        <form onSubmit={compare} className="min-w-0 space-y-6">
          <section className="panel space-y-4 p-6">
            <h2 className="text-lg font-semibold">About you</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-slate-700">Your age on 31 March 2026</span>
                <input
                  type="number"
                  min={18}
                  max={110}
                  inputMode="numeric"
                  className={inputClass}
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-slate-700">Did you file by the due date?</span>
                <select className={inputClass} value={onTime} onChange={(e) => setOnTime(e.target.value)}>
                  <option value="yes">Yes</option>
                  <option value="no">No, not yet or filed late</option>
                </select>
                <span className="mt-1 block text-xs text-muted">31 July 2026 for most people</span>
              </label>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="size-4 accent-[var(--primary)]"
                checked={business}
                onChange={(e) => setBusiness(e.target.checked)}
              />
              I have business or professional income
            </label>
          </section>

          {SECTIONS.map(({ title, fields }) => (
            <section key={title} className="panel space-y-4 p-6">
              <h2 className="text-lg font-semibold">{title}</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {fields.map(({ key, label, hint }) => (
                  <label key={key} className="block">
                    <span className="mb-1 block text-sm font-medium text-slate-700">{label}</span>
                    <input
                      type="number"
                      min={0}
                      inputMode="decimal"
                      className={`${inputClass} num`}
                      value={draft[key] ?? ""}
                      onChange={(e) => setDraft((d) => ({ ...d, [key]: e.target.value }))}
                    />
                    {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
                  </label>
                ))}
              </div>
              {title === "Salary" && (
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    className="size-4 accent-[var(--primary)]"
                    checked={metro}
                    onChange={(e) => setMetro(e.target.checked)}
                  />
                  I rent in Delhi, Mumbai, Kolkata or Chennai
                </label>
              )}
              {title === "Deductions" && (
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    className="size-4 accent-[var(--primary)]"
                    checked={parentsSenior}
                    onChange={(e) => setParentsSenior(e.target.checked)}
                  />
                  My parents are 60 or older
                </label>
              )}
            </section>
          ))}

          <button type="submit" disabled={busy} className="pill-solid px-6 disabled:opacity-50">
            {busy && <Loader2 className="size-4 animate-spin" aria-hidden />}
            Compare regimes
          </button>
        </form>

        <aside className="panel min-w-0 p-6 lg:sticky lg:top-6" aria-live="polite">
          <h2 className="text-lg font-semibold">Your comparison</h2>

          {error && (
            <p role="alert" className="mt-4 rounded-lg border border-danger/30 bg-danger-tint px-4 py-3 text-sm text-danger">
              {error}
            </p>
          )}

          {!result && !error && (
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Your result appears here. Nothing you enter on this page is saved.
            </p>
          )}

          {result && (
            <div className="mt-4 space-y-5">
              <div className="flex items-start gap-3 rounded-xl bg-primary-light p-4">
                <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-primary-dark" aria-hidden />
                <div>
                  <p className="font-semibold text-primary-dark">
                    {winner === "new" ? "New regime" : "Old regime"} costs less
                  </p>
                  <p className="num mt-1 text-2xl font-semibold text-foreground">{inr(result.tax_saving)}</p>
                  <p className="text-sm text-muted">less tax than the other regime</p>
                </div>
              </div>

              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-rule text-left text-muted">
                    <th className="py-2 pr-2 font-medium">
                      <span className="sr-only">Item</span>
                    </th>
                    <th className="py-2 text-right font-medium">Old</th>
                    <th className="py-2 pl-3 text-right font-medium">New</th>
                  </tr>
                </thead>
                <tbody>
                  {ROWS.map(({ key, label, strong }) => (
                    <tr key={key} className={`border-b border-rule last:border-0 ${strong ? "font-semibold" : ""}`}>
                      <th scope="row" className="py-2 pr-2 text-left font-normal text-slate-600">
                        {label}
                      </th>
                      <td className="num py-2 text-right">{inr(result.old[key])}</td>
                      <td className="num py-2 pl-3 text-right">{inr(result.new[key])}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {result.extra_old_deductions_needed_for_old_to_win > 0 && (
                <p className="text-sm leading-relaxed text-muted">
                  The old regime would win with about{" "}
                  <span className="num font-medium text-foreground">
                    {inr(result.extra_old_deductions_needed_for_old_to_win)}
                  </span>{" "}
                  more in old-regime deductions.
                </p>
              )}

              {result.notes.length > 0 && (
                <ul className="space-y-2 text-sm leading-relaxed text-muted">
                  {result.notes.map((note) => (
                    <li key={note} className="flex gap-2">
                      <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warn" aria-hidden />
                      <span>{note}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
