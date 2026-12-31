"use client";

import { useCallback, useEffect, useState } from "react";
import { ChefHat, Clock, CheckCircle2, Flame, RefreshCw } from "lucide-react";

interface KotTicket {
  id: string;
  kotNo: string;
  station: string;
  status: "NEW" | "PREPARING" | "READY" | "SERVED";
  notes: string | null;
  printedAt: string;
  items: Array<{ name: string; qty: number; foodType: string; note?: string }>;
  order: {
    id: string;
    orderNo: string;
    orderType: string;
    customerName: string | null;
    table: { label: string } | null;
  };
}

const STATIONS = ["ALL", "MAIN", "TANDOOR", "CHINESE", "BAR", "DESSERT"];

export default function RestaurantKdsPage() {
  const [tickets, setTickets] = useState<KotTicket[]>([]);
  const [station, setStation] = useState("ALL");
  const [loading, setLoading] = useState(true);

  const loadTickets = useCallback(async () => {
    try {
      const res = await fetch(`/api/restaurant/kds?station=${station}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = await res.json();
      setTickets(data.tickets || []);
    } finally {
      setLoading(false);
    }
  }, [station]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadTickets();
    }, 0);
    const interval = setInterval(() => {
      void loadTickets();
    }, 5000);
    return () => {
      window.clearTimeout(timer);
      clearInterval(interval);
    };
  }, [loadTickets]);

  const activeStations = Array.from(new Set(tickets.map((t) => t.station)));
  const showStationFilter = activeStations.length > 1 || station !== "ALL";

  const updateStatus = async (id: string, status: KotTicket["status"]) => {
    await fetch("/api/restaurant/kds", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    await loadTickets();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#e6e0d4]">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-2xl bg-[#100f23] text-[#f3d893] flex items-center justify-center shadow-sm">
            <ChefHat className="w-5 h-5" />
          </span>
          <div>
            <h1 className="font-heading text-xl font-extrabold text-[#100f23] leading-tight">
              Kitchen Queue (KDS)
            </h1>
            <p className="text-[11px] font-semibold text-[#7a7468]">
              Live tickets · Auto-refreshes every 5s
            </p>
          </div>
        </div>
        <button
          onClick={() => void loadTickets()}
          className="h-9 px-3.5 rounded-xl bg-white border border-[#dfd9cb] hover:border-[#4f28c9] text-[#100f23] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5 text-[#c99b3b]" /> Refresh
        </button>
      </div>

      {showStationFilter && (
        <div className="flex flex-wrap gap-2">
          {STATIONS.map((s) => (
            <button
              key={s}
              onClick={() => setStation(s)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                station === s
                  ? "bg-[#100f23] text-[#f3d893] border-[#100f23]"
                  : "bg-white text-[#5a5449] border-[#dfd9cb] hover:border-[#4f28c9]"
              }`}
            >
              {s === "ALL" ? "All Stations" : s}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="py-12 text-center text-sm text-slate-500">Loading kitchen tickets...</div>
      ) : tickets.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-14 text-center space-y-2">
          <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
          <h3 className="text-lg font-extrabold text-slate-900">Kitchen is all caught up!</h3>
          <p className="text-sm text-slate-500">New KOTs fired from POS appear here automatically.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {tickets.map((t) => {
            const borderCls =
              t.status === "NEW"
                ? "border-rose-400 bg-rose-50/40"
                : t.status === "PREPARING"
                ? "border-amber-400 bg-amber-50/40"
                : "border-emerald-400 bg-emerald-50/40";
            return (
              <div
                key={t.id}
                className={`rounded-2xl border-2 p-4 shadow-sm flex flex-col justify-between gap-4 bg-white ${borderCls}`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-200">
                    <div>
                      <div className="font-mono text-xs font-extrabold text-[#6730e3]">{t.kotNo}</div>
                      <div className="font-heading text-lg font-extrabold text-slate-900">
                        {t.order.table ? `Table ${t.order.table.label}` : t.order.orderType}
                      </div>
                      <div className="text-[11px] font-semibold text-slate-500">
                        {t.order.orderNo} · {t.station}
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-slate-200 text-[11px] font-bold text-slate-700">
                      <Clock className="w-3 h-3" />
                      {new Date(t.printedAt).toLocaleTimeString("en-IN", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>

                  <ul className="space-y-2">
                    {t.items.map((it, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 text-sm">
                        <span className="px-2 py-0.5 rounded-lg bg-[#100f23] text-white text-xs font-extrabold tabular-nums shrink-0">
                          {it.qty}×
                        </span>
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900">{it.name}</div>
                          {it.note && (
                            <div className="text-xs font-semibold text-amber-700 mt-0.5">
                              Note: {it.note}
                            </div>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>

                  {t.notes && (
                    <div className="p-2.5 rounded-xl bg-amber-100/70 text-xs font-semibold text-amber-900">
                      {t.notes}
                    </div>
                  )}
                </div>

                <div className="flex gap-2">
                  {t.status === "NEW" && (
                    <button
                      onClick={() => updateStatus(t.id, "PREPARING")}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-extrabold cursor-pointer"
                    >
                      <Flame className="w-4 h-4" /> Start Preparing
                    </button>
                  )}
                  {t.status === "PREPARING" && (
                    <button
                      onClick={() => updateStatus(t.id, "READY")}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" /> Mark Ready
                    </button>
                  )}
                  {t.status === "READY" && (
                    <button
                      onClick={() => updateStatus(t.id, "SERVED")}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#100f23] hover:bg-slate-800 text-white text-xs font-extrabold cursor-pointer"
                    >
                      Served / Clear
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
