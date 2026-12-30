"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Briefcase,
  TrendingUp,
  ShieldCheck,
  Zap,
  IndianRupee,
  Bot,
  
  ArrowRight,
  CheckCircle2,
  FileCheck2,
  FileText,
  MessageSquare,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import PageHeader from "@/components/PageHeader";
import GuidedProgress from "@/components/GuidedProgress";

type ExtractedData = {
  employee_name?: string;
  pan?: string;
  employer_name?: string;
  assessment_year?: string;
  total_salary?: string;
  gross_income?: string;
  taxable_income?: string;
  deductions?: Record<string, string>;
  tds?: string;
  [key: string]: unknown;
};

type OcrResult = {
  success: boolean;
  file_name: string;
  extracted_data: ExtractedData;
  itr_recommendation: string;
};

/** Parse Indian formatted numbers like "12,80,000" or "₹12,80,000" into a number */
function parseIndianNumber(val?: string): number {
  if (!val || val === "—" || val === "N/A" || val === "null" || val === "") return 0;
  return Number(val.replace(/[₹,\s]/g, "")) || 0;
}

/** Format a number in Indian locale style */
function fmtINR(n: number): string {
  if (n === 0) return "0";
  return n.toLocaleString("en-IN");
}

const PIE_COLORS = ["#15803d", "#101010", "#4ade80", "#bbf7d0"];

export default function Dashboard() {
  const router = useRouter();
  const [ocrResult, setOcrResult] = useState<OcrResult | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [userName, setUserName] = useState("TaxEase");

  useEffect(() => {
    // Load OCR data from sessionStorage (set by upload page)
    try {
      const raw = sessionStorage.getItem("taxease_ocr_result");
      if (raw) {
        const parsed = JSON.parse(raw) as OcrResult;
        setOcrResult(parsed);
      }
    } catch {
      // no data
    }

    // Load user name
    try {
      const userRaw = localStorage.getItem("taxease_user");
      if (userRaw) {
        const user = JSON.parse(userRaw);
        if (user?.name) setUserName(user.name.split(" ")[0]);
      }
    } catch {
      // no user
    }

    setIsLoaded(true);
  }, []);

  // Don't render until hydrated to avoid mismatch
  if (!isLoaded) {
    return (
      <div className="max-w-6xl mx-auto flex items-center justify-center min-h-[60vh]">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // ── No Form-16 uploaded yet → show the three things you can do ────────
  if (!ocrResult) {
    const choices = [
      {
        href: "/check",
        title: "ITR form check",
        text: "Your AIS, Form 16 and a few answers, run through fixed rules. You get the form and the reason.",
        Icon: FileCheck2,
      },
      {
        href: "/upload",
        title: "Form 16",
        text: "Salary, employer and tax deducted, read from your certificate for you to review and correct.",
        Icon: FileText,
      },
      {
        href: "/assistant",
        title: "Ask the law",
        text: "Answers from the Income-tax Acts, Rules and ITR instructions, with sources.",
        Icon: MessageSquare,
      },
    ];
    return (
      <div className="space-y-8 pb-16">
        <PageHeader
          title={`Hello, ${userName}`}
          actions={
            <>
              <button onClick={() => router.push("/check")} className="pill-solid">
                Find my ITR form
              </button>
              <button onClick={() => router.push("/upload")} className="pill">
                Upload Form 16
              </button>
            </>
          }
        >
          Know which return to file. For assessment year 2026-27. Check your ITR form, read your Form 16, or ask a
          question about the law.
        </PageHeader>

        <GuidedProgress />

        <div className="grid gap-4 md:grid-cols-3">
          {choices.map(({ href, title, text, Icon }) => (
            <button
              key={href}
              onClick={() => router.push(href)}
              className="panel group flex cursor-pointer flex-col items-start gap-4 p-6 text-left transition-smooth hover:border-primary hover:bg-primary-tint"
            >
              <span className="flex size-10 items-center justify-center rounded-xl bg-primary-light text-primary-dark">
                <Icon className="size-5" aria-hidden />
              </span>
              <span className="flex flex-col gap-1.5">
                <span className="text-lg font-semibold tracking-tight">{title}</span>
                <span className="text-sm leading-relaxed text-muted">{text}</span>
              </span>
              <span className="mt-auto flex items-center gap-1.5 text-sm font-medium text-primary">
                Open
                <ArrowRight className="size-4 transition-smooth group-hover:translate-x-1" aria-hidden />
              </span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // ── Form-16 data exists → show real dashboard ─────────────────────────
  const data = ocrResult.extracted_data;
  const grossIncome = parseIndianNumber(data.gross_income);
  const taxableIncome = parseIndianNumber(data.taxable_income);
  const totalSalary = parseIndianNumber(data.total_salary);
  const tds = parseIndianNumber(data.tds);
  const deductions = data.deductions ?? {};
  const ded80C = parseIndianNumber(deductions["80C"]);
  const ded80D = parseIndianNumber(deductions["80D"]);
  const totalDeductions = ded80C + ded80D;

  // Build a bar chart from the data we have
  const barData = [
    { name: "Gross Income", value: grossIncome, fill: "#15803d" },
    { name: "Taxable Income", value: taxableIncome, fill: "#4ade80" },
    { name: "Total TDS", value: tds, fill: "#0F172A" },
    { name: "Deductions", value: totalDeductions, fill: "#bbf7d0" },
  ].filter((d) => d.value > 0);

  // Build a pie chart for deductions breakdown
  const pieData = Object.entries(deductions)
    .map(([key, val]) => ({ name: `Section ${key}`, value: parseIndianNumber(val) }))
    .filter((d) => d.value > 0);

  // Calculate effective tax rate
  const effectiveTaxRate = grossIncome > 0 ? ((tds / grossIncome) * 100).toFixed(1) : "0";

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-10">
      <PageHeader
        title={`Hello, ${data.employee_name?.split(" ")[0] || userName}`}
        actions={
          <>
            <button onClick={() => router.push("/mapping")} className="pill-solid">
              Review figures
            </button>
            <button onClick={() => router.push("/check")} className="pill">
              Find my ITR form
            </button>
          </>
        }
      >
        {data.assessment_year ? `Assessment year ${data.assessment_year}, read from your Form 16.` : "Read from your Form 16."}
      </PageHeader>

      <GuidedProgress />

      {/* Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Salary Income */}
        <div className="p-6 panel relative overflow-hidden group hover:shadow-md transition-smooth">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center border border-slate-100">
              <Briefcase className="w-5 h-5 text-slate-600" />
            </div>
            <span className="text-sm font-medium text-slate-500">
              Gross Income
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <h2 className="num text-3xl font-semibold text-slate-900 flex items-center">
              <IndianRupee className="w-6 h-6 mr-1" />
              {fmtINR(grossIncome)}
            </h2>
          </div>
          {totalSalary > 0 && totalSalary !== grossIncome && (
            <div className="mt-4 text-sm text-slate-500">
              Total Salary: <span className="font-semibold text-slate-700">₹{fmtINR(totalSalary)}</span>
            </div>
          )}
        </div>

        {/* Tax Paid */}
        <div className="p-6 panel relative overflow-hidden group hover:shadow-md transition-smooth">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-full bg-emerald-50 flex items-center justify-center border border-emerald-100">
              <TrendingUp className="w-5 h-5 text-emerald-600" />
            </div>
            <span className="text-sm font-medium text-slate-500">
              Tax Paid (TDS)
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <h2 className="num text-3xl font-semibold text-slate-900 flex items-center">
              <IndianRupee className="w-6 h-6 mr-1" />
              {fmtINR(tds)}
            </h2>
          </div>
          <div className="mt-4 flex items-center gap-1.5 text-sm font-medium text-emerald-700">
            <span>Effective rate: {effectiveTaxRate}%</span>
          </div>
        </div>

        {/* Deductions */}
        <div className="p-6 panel relative overflow-hidden group hover:shadow-md transition-smooth">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center border border-blue-100">
              <ShieldCheck className="w-5 h-5 text-blue-600" />
            </div>
            <span className="text-sm font-medium text-slate-500">
              Total Deductions
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <h2 className="num text-3xl font-semibold text-slate-900 flex items-center">
              <IndianRupee className="w-6 h-6 mr-1" />
              {fmtINR(totalDeductions)}
            </h2>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {ded80C > 0 && (
              <span className="text-xs font-medium text-blue-700 bg-blue-50 px-2 py-1 rounded-md border border-blue-100">
                80C: ₹{fmtINR(ded80C)}
              </span>
            )}
            {ded80D > 0 && (
              <span className="text-xs font-medium text-blue-700 bg-blue-50 px-2 py-1 rounded-md border border-blue-100">
                80D: ₹{fmtINR(ded80D)}
              </span>
            )}
            {totalDeductions === 0 && (
              <span className="text-xs text-slate-400">No deductions claimed</span>
            )}
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Bar chart */}
        <div className="lg:col-span-2 p-6 panel flex flex-col">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-bold text-slate-900">Tax Breakdown</h3>
              <p className="text-sm text-slate-500 mt-1">
                Income vs Tax vs Deductions
              </p>
            </div>
            {data.assessment_year && (
              <span className="text-sm bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-slate-600 font-medium">
                AY {data.assessment_year}
              </span>
            )}
          </div>
          <div className="flex-1 min-h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={barData}
                margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#E2E8F0"
                  opacity={0.5}
                />
                <XAxis
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#64748b", fontSize: 12 }}
                  dy={10}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#64748b", fontSize: 12 }}
                  tickFormatter={(v) => `₹${(v / 100000).toFixed(1)}L`}
                />
                <Tooltip
                  cursor={{ fill: "#f1f5f9" }}
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid #e2e8f0",
                    boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                  }}
                  formatter={(value) => [`₹${fmtINR(Number(value ?? 0))}`, ""]}
                />
                <Bar dataKey="value" radius={[6, 6, 0, 0]} barSize={48}>
                  {barData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* AI Insights */}
        <div className="p-6 panel flex flex-col">
          <div className="mb-6">
            <h3 className="text-lg font-bold text-slate-900">Summary</h3>
            <p className="text-sm text-slate-500 mt-1">
              From your Form 16
            </p>
          </div>

          <div className="flex-1 flex flex-col gap-4">
            {/* ITR Recommendation */}
            {ocrResult.itr_recommendation && (
              <div className="bg-primary/5 border border-primary/20 rounded-xl p-4 flex gap-3 relative overflow-hidden">
                <div className="w-1.5 h-full bg-primary absolute left-0 top-0" />
                <div className="mt-0.5">
                  <Zap className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-primary-dark">
                    ITR Recommendation
                  </h4>
                  <p className="text-sm text-slate-600 mt-1 leading-snug line-clamp-4">
                    {ocrResult.itr_recommendation.slice(0, 200)}
                    {ocrResult.itr_recommendation.length > 200 ? "..." : ""}
                  </p>
                  <button
                    onClick={() => router.push("/mapping")}
                    className="mt-3 text-xs font-semibold text-primary hover:text-primary-dark flex items-center transition-smooth"
                  >
                    View Full Mapping
                    <ArrowRight className="w-3 h-3 ml-1" />
                  </button>
                </div>
              </div>
            )}

            {/* Deduction Summary */}
            {ded80C > 0 && (
              <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 flex gap-3">
                <div className="mt-0.5">
                  <ShieldCheck className="w-5 h-5 text-blue-500" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-700">
                    Section 80C
                  </h4>
                  <p className="text-sm text-slate-500 mt-1 leading-snug">
                    You claimed{" "}
                    <span className="font-semibold text-slate-800">
                      ₹{fmtINR(ded80C)}
                    </span>{" "}
                    {ded80C >= 150000
                      ? "— limit fully utilized!"
                      : `out of ₹1,50,000 limit.`}
                  </p>
                </div>
              </div>
            )}

            {/* PAN Info */}
            {data.pan && (
              <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 flex gap-3">
                <div className="mt-0.5">
                  <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-700">PAN on Form 16</h4>
                  <p className="text-sm text-slate-500 mt-1 leading-snug">
                    PAN:{" "}
                    <span className="font-mono font-semibold text-slate-700 bg-white px-1.5 py-0.5 rounded border border-slate-200">
                      {data.pan}
                    </span>
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Deductions Pie Chart (if any) */}
      {pieData.length > 0 && (
        <div className="p-6 panel">
          <h3 className="text-lg font-bold text-slate-900 mb-2">
            Deductions Breakdown
          </h3>
          <p className="text-sm text-slate-500 mb-6">
            Chapter VI-A deductions claimed
          </p>
          <div className="flex flex-col md:flex-row items-center gap-8">
            <div className="w-48 h-48">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={4}
                    dataKey="value"
                    strokeWidth={0}
                  >
                    {pieData.map((_entry, index) => (
                      <Cell
                        key={`pie-${index}`}
                        fill={PIE_COLORS[index % PIE_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) => [`₹${fmtINR(Number(value ?? 0))}`, ""]}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex flex-wrap gap-4">
              {pieData.map((entry, index) => (
                <div key={entry.name} className="flex items-center gap-2">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{
                      background: PIE_COLORS[index % PIE_COLORS.length],
                    }}
                  />
                  <span className="text-sm text-slate-600">
                    {entry.name}:{" "}
                    <span className="font-semibold text-slate-800">
                      ₹{fmtINR(entry.value)}
                    </span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Employer Info Strip */}
      {data.employer_name && (
        <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 flex items-center justify-between text-sm">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-white flex items-center justify-center border border-slate-200">
              <Briefcase className="w-4 h-4 text-slate-500" />
            </div>
            <div>
              <span className="text-slate-500">Employer: </span>
              <span className="font-semibold text-slate-800">{data.employer_name}</span>
            </div>
          </div>
          <button
            onClick={() => router.push("/mapping")}
            className="text-primary hover:text-primary-dark font-medium flex items-center gap-1 transition-smooth"
          >
            View Full Details <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
