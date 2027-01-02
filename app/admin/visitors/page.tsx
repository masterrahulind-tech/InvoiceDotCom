"use client";

import { useCallback, useEffect, useState } from "react";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import {
  CheckCircle2,
  Download,
  Globe,
  Laptop,
  MapPin,
  RefreshCw,
  Search,
  Trash2,
  UserCheck,
  Users,
} from "lucide-react";

interface VisitorLeadRow {
  id: string;
  visitorKey: string;
  ipAddress: string | null;
  deviceName: string | null;
  browser: string | null;
  os: string | null;
  city: string | null;
  region: string | null;
  country: string | null;
  latitude: number | null;
  longitude: number | null;
  locationSource: string | null;
  pagePath: string | null;
  referrer: string | null;
  name: string | null;
  phone: string | null;
  email: string | null;
  businessName: string | null;
  leadStatus: "VISITOR" | "LEAD" | "CONTACTED" | "CONVERTED";
  notes: string | null;
  visitCount: number;
  firstSeenAt: string;
  lastSeenAt: string;
}

interface VisitorStats {
  totalUniqueVisitors: number;
  totalPageVisits: number;
  totalLeads: number;
  contactedOrConverted: number;
}

const STATUS_BADGE: Record<string, string> = {
  VISITOR: "bg-slate-100 text-slate-600",
  LEAD: "bg-indigo-50 text-indigo-700",
  CONTACTED: "bg-amber-50 text-amber-800",
  CONVERTED: "bg-emerald-50 text-emerald-700",
};

export default function AdminVisitorsPage() {
  const [visitors, setVisitors] = useState<VisitorLeadRow[]>([]);
  const [stats, setStats] = useState<VisitorStats>({
    totalUniqueVisitors: 0,
    totalPageVisits: 0,
    totalLeads: 0,
    contactedOrConverted: 0,
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 250);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [toast, setToast] = useState<string | null>(null);
  const [editingNotesId, setEditingNotesId] = useState<string | null>(null);
  const [notesDraft, setNotesDraft] = useState("");

  const notify = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2800);
  }, []);

  const loadVisitors = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/visitors", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setVisitors(data.visitors || []);
        if (data.stats) setStats(data.stats);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadVisitors();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadVisitors]);

  const updateLeadStatus = async (id: string, leadStatus: VisitorLeadRow["leadStatus"]) => {
    const res = await fetch("/api/admin/visitors", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, leadStatus }),
    });
    if (res.ok) {
      await loadVisitors();
      notify("Lead status updated");
    }
  };

  const saveNotes = async (id: string) => {
    const res = await fetch("/api/admin/visitors", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, notes: notesDraft }),
    });
    if (res.ok) {
      setEditingNotesId(null);
      await loadVisitors();
      notify("Outreach note saved");
    }
  };

  const deleteVisitor = async (id: string) => {
    const res = await fetch(`/api/admin/visitors?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      await loadVisitors();
      notify("Record deleted");
    }
  };

  const filtered = visitors.filter((v) => {
    const matchesStatus = statusFilter === "ALL" || v.leadStatus === statusFilter;
    const q = debouncedSearch.trim().toLowerCase();
    if (!q) return matchesStatus;
    return (
      matchesStatus &&
      ((v.ipAddress || "").toLowerCase().includes(q) ||
        (v.deviceName || "").toLowerCase().includes(q) ||
        (v.os || "").toLowerCase().includes(q) ||
        (v.browser || "").toLowerCase().includes(q) ||
        (v.city || "").toLowerCase().includes(q) ||
        (v.country || "").toLowerCase().includes(q) ||
        (v.name || "").toLowerCase().includes(q) ||
        (v.phone || "").toLowerCase().includes(q) ||
        (v.email || "").toLowerCase().includes(q) ||
        (v.businessName || "").toLowerCase().includes(q))
    );
  });

  const exportCsv = () => {
    const headers = [
      "Status",
      "Name",
      "Phone",
      "Email",
      "Business",
      "IP Address",
      "Device",
      "OS",
      "Browser",
      "City",
      "Region",
      "Country",
      "Page",
      "Visits",
      "Last Seen",
      "Notes",
    ];
    const rows = filtered.map((v) => [
      v.leadStatus,
      v.name || "",
      v.phone || "",
      v.email || "",
      v.businessName || "",
      v.ipAddress || "",
      v.deviceName || "",
      v.os || "",
      v.browser || "",
      v.city || "",
      v.region || "",
      v.country || "",
      v.pagePath || "",
      String(v.visitCount),
      v.lastSeenAt,
      (v.notes || "").replace(/[\r\n,]+/g, " "),
    ]);
    const csv = [headers, ...rows].map((r) => r.map((c) => `"${c}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `idc-visitors-leads-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-2xl bg-slate-900 text-amber-300 text-xs font-bold shadow-2xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {toast}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>UNIQUE VISITORS</span>
            <Users className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-2">{stats.totalUniqueVisitors}</div>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>TOTAL PAGE VISITS</span>
            <Globe className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-2">{stats.totalPageVisits}</div>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>CAPTURED LEADS</span>
            <UserCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold text-emerald-700 mt-2">{stats.totalLeads}</div>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>CONTACTED / CONVERTED</span>
            <Laptop className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-extrabold text-amber-700 mt-2">{stats.contactedOrConverted}</div>
        </div>
      </div>

      {/* Filters & Export */}
      <div className="rounded-3xl bg-white border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search IP, city, country, device, phone, email..."
                className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs font-bold cursor-pointer"
            >
              <option value="ALL">All ({visitors.length})</option>
              <option value="VISITOR">Visitors</option>
              <option value="LEAD">Leads</option>
              <option value="CONTACTED">Contacted</option>
              <option value="CONVERTED">Converted</option>
            </select>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void loadVisitors()}
              className="h-10 px-3.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
            </button>
            <button
              type="button"
              onClick={exportCsv}
              className="h-10 px-4 rounded-xl bg-slate-900 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs whitespace-nowrap">
            <thead className="bg-slate-50 text-[10.5px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Visitor / Lead</th>
                <th className="px-4 py-3">IP &amp; Device</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">Page &amp; Visits</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Outreach Notes</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-400">
                    No visitors or leads recorded yet.
                  </td>
                </tr>
              ) : (
                filtered.map((v) => {
                  const locText =
                    [v.city, v.region, v.country].filter(Boolean).join(", ") || "Unknown Location";
                  return (
                    <tr key={v.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3.5">
                        <div className="font-bold text-slate-900">
                          {v.name || v.businessName || `Visitor #${v.visitorKey.slice(0, 6)}`}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {[v.phone, v.email].filter(Boolean).join(" · ") || "Anonymous session"}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-mono font-bold text-slate-800">{v.ipAddress || "127.0.0.1"}</div>
                        <div className="text-[11px] text-slate-500">
                          {v.deviceName || "Device"} · {v.os} · {v.browser}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                          <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                          <span>{locText}</span>
                        </div>
                        {v.latitude != null && v.longitude != null && (
                          <a
                            href={`https://maps.google.com/?q=${v.latitude},${v.longitude}`}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[10.5px] font-bold text-indigo-600 hover:underline"
                          >
                            {v.latitude.toFixed(3)}, {v.longitude.toFixed(3)} ({v.locationSource || "GPS"}) →
                          </a>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-bold text-slate-800">{v.pagePath || "/"}</div>
                        <div className="text-[11px] text-slate-500">
                          {v.visitCount} visit{v.visitCount === 1 ? "" : "s"} ·{" "}
                          {new Date(v.lastSeenAt).toLocaleString("en-IN")}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <select
                          value={v.leadStatus}
                          onChange={(e) =>
                            void updateLeadStatus(v.id, e.target.value as VisitorLeadRow["leadStatus"])
                          }
                          className={`h-8 px-2.5 rounded-lg text-[10.5px] font-extrabold border border-transparent cursor-pointer ${
                            STATUS_BADGE[v.leadStatus] || STATUS_BADGE.VISITOR
                          }`}
                        >
                          <option value="VISITOR">VISITOR</option>
                          <option value="LEAD">LEAD</option>
                          <option value="CONTACTED">CONTACTED</option>
                          <option value="CONVERTED">CONVERTED</option>
                        </select>
                      </td>
                      <td className="px-4 py-3.5">
                        {editingNotesId === v.id ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              value={notesDraft}
                              onChange={(e) => setNotesDraft(e.target.value)}
                              className="h-8 px-2 rounded-lg border border-indigo-300 text-xs w-40"
                              placeholder="Call notes..."
                            />
                            <button
                              type="button"
                              onClick={() => void saveNotes(v.id)}
                              className="h-8 px-2.5 rounded-lg bg-indigo-600 text-white font-bold cursor-pointer"
                            >
                              Save
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingNotesId(v.id);
                              setNotesDraft(v.notes || "");
                            }}
                            className="text-left text-slate-600 hover:text-indigo-600 font-medium cursor-pointer max-w-[180px] truncate block"
                          >
                            {v.notes || "+ Add outreach note"}
                          </button>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => void deleteVisitor(v.id)}
                          className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                          title="Delete record"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
