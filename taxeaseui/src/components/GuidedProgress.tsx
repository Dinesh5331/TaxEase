"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { Check } from "lucide-react";

/** Written by the Form check page once it has a result: the form and whether it is final. Never holds a PAN. */
export const ITR_KEY = "taxease_itr";
const OCR_KEY = "taxease_ocr_result";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}
const readOcr = () => sessionStorage.getItem(OCR_KEY);
const readItr = () => sessionStorage.getItem(ITR_KEY);
const onServer = () => null;

type Itr = { form?: string; status?: "final" | "provisional" };

const STEPS = [
  { title: "Add documents", text: "AIS, Form 16 and TIS", href: "/check" },
  { title: "Review figures", text: "Check what we’ve extracted", href: "/mapping" },
  { title: "A few questions", text: "Fill in the missing details", href: "/check" },
  { title: "Your recommendation", text: "Your form and next steps", href: "/check" },
];

/** Four steps from documents to a recommendation, worked out from what this browser tab already holds. */
export default function GuidedProgress() {
  const ocrRaw = useSyncExternalStore(subscribe, readOcr, onServer);
  const itrRaw = useSyncExternalStore(subscribe, readItr, onServer);

  let itr: Itr | null = null;
  try {
    itr = itrRaw ? (JSON.parse(itrRaw) as Itr) : null;
  } catch {
    itr = null;
  }
  const hasForm16 = Boolean(ocrRaw);

  // How many steps are finished, in order.
  let done = 0;
  if (itr) done = itr.status === "final" ? 4 : 2;
  else if (hasForm16) done = 1;

  return (
    <section className="panel p-6" aria-labelledby="progress-title">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="progress-title" className="text-lg font-semibold">
          Your progress
        </h2>
        <p className="num text-sm text-muted">{done} of 4</p>
      </div>

      <div
        className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={4}
        aria-valuenow={done}
        aria-label="Steps finished"
      >
        <div className="h-full rounded-full bg-primary" style={{ width: `${(done / 4) * 100}%` }} />
      </div>

      <ol className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        {STEPS.map(({ title, text, href }, i) => {
          const finished = i < done;
          const current = i === done;
          return (
            <li key={title}>
              <Link
                href={href}
                aria-current={current ? "step" : undefined}
                className={`flex h-full items-start gap-3 rounded-xl border p-3 transition-smooth hover:border-primary ${
                  current ? "border-primary bg-primary-tint" : "border-rule bg-surface"
                }`}
              >
                <span
                  className={`num flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-medium ${
                    finished
                      ? "bg-primary text-white"
                      : current
                        ? "border border-primary text-primary-dark"
                        : "border border-slate-300 text-muted"
                  }`}
                >
                  {finished ? <Check className="size-3.5" aria-label="Done" /> : i + 1}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-medium">{title}</span>
                  <span className="block text-xs leading-snug text-muted">{text}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ol>

      <dl className="mt-5 grid gap-4 border-t border-rule pt-4 sm:grid-cols-2">
        <div>
          <dt className="text-sm text-muted">Documents</dt>
          <dd className="mt-0.5 text-base font-medium">
            {itr ? "Checked in Form check" : hasForm16 ? "Form 16 read, ready for your review" : "Not added"}
          </dd>
        </div>
        <div>
          <dt className="text-sm text-muted">Suggested ITR form</dt>
          <dd className="mt-0.5 text-base font-medium">
            {itr?.form ?? "—"}
            {itr?.status && (
              <span className="ml-2 text-sm font-normal text-muted">
                {itr.status === "final" ? "Final" : "Provisional, answer the questions to confirm"}
              </span>
            )}
          </dd>
        </div>
      </dl>
      <p className="mt-4 text-sm text-muted">You can return to any step.</p>
    </section>
  );
}
