"use client";

import { useEffect, useState } from "react";
import {
  FilePieChart,
  Download,
  Building2,
  Receipt,
  BarChart2,
  ShieldCheck,
  Percent,
  CheckCircle2,
} from "lucide-react";

interface HsnRow {
  hsnCode: string;
  description: string;
  totalQty: number;
  taxableValue: number;
  cgst: number;
  sgst: number;
  igst: number;
  totalTax: number;
}

interface B2bInvoiceRow {
  id: string;
  invoiceNo: string;
  date: string;
  clientGstin: string;
  clientName: string;
  taxableAmount: number;
  cgst: number;
  sgst: number;
  totalAmount: number;
}

interface GstReportData {
  error?: string;
  businessGstin?: string;
  summary?: {
    totalOutputGst?: number;
    totalCgst?: number;
    totalSgst?: number;
    totalInputGst?: number;
    netGstLiability?: number;
    b2bCount?: number;
    b2cCount?: number;
    b2bTaxable?: number;
  };
  b2bInvoices?: B2bInvoiceRow[];
  hsnSummary?: HsnRow[];
}

export default function GstReportsPage() {
  const [report, setReport] = useState<GstReportData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadGstReport() {
      try {
        setLoading(true);
        const res = await fetch("/api/reports/gst");
        const data = await res.json();
        setReport(data);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    loadGstReport();
  }, []);

  const handleExportJson = () => {
    if (!report) return;
    const dataStr =
      "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(report, null, 2));
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `GSTR1_Summary_${report.businessGstin}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  if (loading) {
    return (
      <div className="p-16 bg-white rounded-2xl border border-slate-200/80 text-center text-sm text-slate-400">
        Generating GST GSTR-1 compliance reports...
      </div>
    );
  }

  if (report?.error) {
    return (
      <div className="p-16 text-center flex flex-col items-center justify-center border border-dashed border-slate-300 rounded-3xl bg-white shadow-xs">
        <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
          <Building2 className="h-7 w-7" />
        </div>
        <h3 className="text-lg font-extrabold text-slate-900">No Business Profile Found</h3>
        <p className="text-sm text-slate-500 mt-2 max-w-sm">
          Complete your business profile setup before viewing GST compliance reports.
        </p>
      </div>
    );
  }

  if (!report || !report.summary) {
    return (
      <div className="p-16 bg-white rounded-2xl border border-rose-200 text-center text-sm font-semibold text-rose-600">
        Failed to load reports data.
      </div>
    );
  }

  const { summary, b2bInvoices = [], hsnSummary = [] } = report;

  return (
    <div className="space-y-6">
      {/* Executive Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0f1117] via-[#171b2d] to-[#1e1b4b] p-6 sm:p-7 text-white shadow-xl border border-white/10">
        <div className="pointer-events-none absolute -top-20 -right-20 w-72 h-72 rounded-full bg-indigo-500/25 blur-3xl" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2.5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[10px] font-bold uppercase tracking-wider text-indigo-200">
                <ShieldCheck className="w-3 h-3 text-cyan-300" /> Tax &amp; Compliance
              </span>
              <span className="px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-emerald-400/20 text-emerald-200 border border-emerald-400/30">
                GSTIN: {report.businessGstin}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight flex items-center gap-2">
              <FilePieChart className="w-6 h-6 text-indigo-300" /> GST Reports &amp; GSTR-1 Filing
            </h1>
            <p className="text-sm text-slate-300/90 mt-1">
              Automated CGST / SGST / IGST liability summary, ITC offset, and HSN Table 12 breakdown.
            </p>
          </div>
          <button
            onClick={handleExportJson}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-slate-900 hover:bg-slate-100 text-xs sm:text-sm font-bold shadow-lg transition-all cursor-pointer self-start sm:self-auto"
          >
            <Download className="w-4 h-4 text-[#6730e3]" /> Download GSTR-1 JSON
          </button>
        </div>
      </section>

      {/* Tax Liability Metrics Grid (Fixed Light Contrast) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200/80 p-5 rounded-2xl shadow-sm">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
            Total Output Tax (Sales)
          </span>
          <div className="text-2xl font-black text-[#6730e3] mt-2 tabular-nums">
            ₹{(summary.totalOutputGst || 0).toLocaleString("en-IN")}
          </div>
          <div className="flex items-center gap-2 mt-1.5 text-[11px] text-slate-500 font-medium">
            <span>CGST: ₹{summary.totalCgst?.toLocaleString("en-IN")}</span>
            <span>•</span>
            <span>SGST: ₹{summary.totalSgst?.toLocaleString("en-IN")}</span>
          </div>
        </div>

        <div className="bg-gradient-to-br from-violet-50 via-white to-white border border-violet-200/80 p-5 rounded-2xl shadow-sm">
          <span className="text-[11px] font-bold text-violet-700 uppercase tracking-wider flex items-center gap-1">
            <Percent className="w-3.5 h-3.5" /> Input Tax Credit (ITC)
          </span>
          <div className="text-2xl font-black text-violet-700 mt-2 tabular-nums">
            ₹{(summary.totalInputGst || 0).toLocaleString("en-IN")}
          </div>
          <p className="text-[11px] text-violet-600/80 mt-1.5 font-medium">
            Claimed from expense vouchers
          </p>
        </div>

        <div className="bg-gradient-to-br from-emerald-50 via-white to-white border border-emerald-200/80 p-5 rounded-2xl shadow-sm">
          <span className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" /> Net GST Payable
          </span>
          <div className="text-2xl font-black text-emerald-700 mt-2 tabular-nums">
            ₹{(summary.netGstLiability || 0).toLocaleString("en-IN")}
          </div>
          <p className="text-[11px] text-emerald-700/75 mt-1.5 font-medium">
            Output GST minus Input Tax Credit
          </p>
        </div>

        <div className="bg-white border border-slate-200/80 p-5 rounded-2xl shadow-sm">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
            B2B vs B2C Sales
          </span>
          <div className="text-xl font-extrabold text-slate-900 mt-2 tabular-nums">
            B2B: {summary.b2bCount || 0} <span className="text-slate-300 font-normal">|</span> B2C:{" "}
            {summary.b2cCount || 0}
          </div>
          <p className="text-[11px] text-slate-500 mt-1.5 font-medium">
            B2B Taxable: ₹{(summary.b2bTaxable || 0).toLocaleString("en-IN")}
          </p>
        </div>
      </div>

      {/* HSN Summary Table */}
      <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-sm">
        <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/60 flex items-center justify-between">
          <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
            <BarChart2 className="w-4 h-4 text-[#6730e3]" /> HSN / SAC Summary Table (GSTR-1 Table 12)
          </h2>
          <span className="text-xs font-semibold text-slate-500">{hsnSummary.length} codes</span>
        </div>

        {hsnSummary.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-400">No HSN items recorded yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse whitespace-nowrap min-w-[800px]">
              <thead>
                <tr className="text-[11px] font-bold text-slate-400 bg-white border-b border-slate-100 uppercase tracking-wider">
                  <th className="py-3.5 px-5">HSN Code</th>
                  <th className="py-3.5 px-4">Description</th>
                  <th className="py-3.5 px-4 text-center">Qty</th>
                  <th className="py-3.5 px-4 text-right">Taxable Value</th>
                  <th className="py-3.5 px-4 text-right">CGST</th>
                  <th className="py-3.5 px-4 text-right">SGST</th>
                  <th className="py-3.5 px-4 text-right">IGST</th>
                  <th className="py-3.5 px-5 text-right">Total Tax</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {hsnSummary.map((hsn: HsnRow) => (
                  <tr key={hsn.hsnCode} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-5 font-mono font-bold text-[#6730e3]">{hsn.hsnCode}</td>
                    <td className="py-3.5 px-4 font-semibold text-slate-900">{hsn.description}</td>
                    <td className="py-3.5 px-4 text-center text-slate-700 font-bold tabular-nums">{hsn.totalQty}</td>
                    <td className="py-3.5 px-4 text-right text-slate-700 tabular-nums">
                      ₹{hsn.taxableValue.toLocaleString("en-IN")}
                    </td>
                    <td className="py-3.5 px-4 text-right text-slate-500 tabular-nums">
                      ₹{hsn.cgst.toLocaleString("en-IN")}
                    </td>
                    <td className="py-3.5 px-4 text-right text-slate-500 tabular-nums">
                      ₹{hsn.sgst.toLocaleString("en-IN")}
                    </td>
                    <td className="py-3.5 px-4 text-right text-slate-500 tabular-nums">
                      ₹{hsn.igst.toLocaleString("en-IN")}
                    </td>
                    <td className="py-3.5 px-5 text-right font-black text-[#6730e3] tabular-nums">
                      ₹{hsn.totalTax.toLocaleString("en-IN")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* B2B Registered Sales Table */}
      <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-sm">
        <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/60 flex items-center justify-between">
          <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
            <Receipt className="w-4 h-4 text-emerald-600" /> B2B Registered Sales (GSTR-1 Table 4A)
          </h2>
          <span className="text-xs font-semibold text-slate-500">{b2bInvoices.length} invoices</span>
        </div>

        {b2bInvoices.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-400">No B2B invoices recorded yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse whitespace-nowrap min-w-[800px]">
              <thead>
                <tr className="text-[11px] font-bold text-slate-400 bg-white border-b border-slate-100 uppercase tracking-wider">
                  <th className="py-3.5 px-5">Invoice No</th>
                  <th className="py-3.5 px-4">Date</th>
                  <th className="py-3.5 px-4">Buyer GSTIN</th>
                  <th className="py-3.5 px-4">Party Name</th>
                  <th className="py-3.5 px-4 text-right">Taxable</th>
                  <th className="py-3.5 px-4 text-right">CGST</th>
                  <th className="py-3.5 px-4 text-right">SGST</th>
                  <th className="py-3.5 px-5 text-right">Total Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {b2bInvoices.map((inv: B2bInvoiceRow) => (
                  <tr key={inv.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-5 font-mono font-bold text-[#6730e3]">{inv.invoiceNo}</td>
                    <td className="py-3.5 px-4 text-slate-500">
                      {new Date(inv.date).toLocaleDateString("en-IN")}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-emerald-700 font-bold">{inv.clientGstin}</td>
                    <td className="py-3.5 px-4 text-slate-900 font-semibold">{inv.clientName}</td>
                    <td className="py-3.5 px-4 text-right text-slate-700 tabular-nums">
                      ₹{inv.taxableAmount.toLocaleString("en-IN")}
                    </td>
                    <td className="py-3.5 px-4 text-right text-slate-500 tabular-nums">
                      ₹{inv.cgst.toLocaleString("en-IN")}
                    </td>
                    <td className="py-3.5 px-4 text-right text-slate-500 tabular-nums">
                      ₹{inv.sgst.toLocaleString("en-IN")}
                    </td>
                    <td className="py-3.5 px-5 text-right font-black text-slate-900 tabular-nums">
                      ₹{inv.totalAmount.toLocaleString("en-IN")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
