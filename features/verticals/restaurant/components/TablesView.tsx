"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Plus,
  UtensilsCrossed,
  Users,
  Trash2,
  X,
  Clock,
  Receipt,
  CheckCircle2,
  RefreshCw,
  Pencil,
} from "lucide-react";

interface Area {
  id: string;
  name: string;
}

interface TableRow {
  id: string;
  areaId: string;
  label: string;
  capacity: number;
  status: "FREE" | "OCCUPIED" | "BILL_PRINTED" | "RESERVED";
  activeOrder: {
    id: string;
    orderNo: string;
    status: string;
    grandTotal: number;
    guestCount: number;
    customerName: string | null;
    createdAt: string;
    items: Array<{ id: string; qty: number }>;
  } | null;
}

const STATUS_STYLE: Record<
  TableRow["status"],
  { card: string; badge: string; label: string }
> = {
  FREE: {
    card: "bg-white border-emerald-200 hover:border-emerald-400",
    badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
    label: "Available",
  },
  OCCUPIED: {
    card: "bg-gradient-to-br from-indigo-50 to-violet-50 border-indigo-400 shadow-md shadow-indigo-200/50",
    badge: "bg-indigo-600 text-white border-indigo-600",
    label: "Running",
  },
  BILL_PRINTED: {
    card: "bg-gradient-to-br from-amber-50 to-orange-50 border-amber-400",
    badge: "bg-amber-500 text-white border-amber-500",
    label: "Bill Ready",
  },
  RESERVED: {
    card: "bg-gradient-to-br from-fuchsia-50 to-purple-50 border-purple-300",
    badge: "bg-purple-600 text-white border-purple-600",
    label: "Reserved",
  },
};

export default function RestaurantTablesPage() {
  const [areas, setAreas] = useState<Area[]>([]);
  const [tables, setTables] = useState<TableRow[]>([]);
  const [activeArea, setActiveArea] = useState<string>("ALL");
  const [loading, setLoading] = useState(true);

  const [showAreaModal, setShowAreaModal] = useState(false);
  const [areaName, setAreaName] = useState("");

  const [showTableModal, setShowTableModal] = useState(false);
  const [editingTableId, setEditingTableId] = useState<string | null>(null);
  const [tableForm, setTableForm] = useState({ areaId: "", label: "", capacity: 4 });

  const openEditTableModal = (t: TableRow) => {
    setEditingTableId(t.id);
    setTableForm({ areaId: t.areaId, label: t.label, capacity: t.capacity });
    setShowTableModal(true);
  };

  const loadData = async () => {
    try {
      const res = await fetch("/api/restaurant/tables", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setAreas(data.areas || []);
      setTables(data.tables || []);
      if (data.areas?.length && !tableForm.areaId) {
        setTableForm((prev) => ({ ...prev, areaId: data.areas[0].id }));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 10000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAddArea = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!areaName.trim()) return;
    const res = await fetch("/api/restaurant/tables", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "area", name: areaName.trim() }),
    });
    if (res.ok) {
      setAreaName("");
      setShowAreaModal(false);
      await loadData();
    }
  };

  const handleAddTable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tableForm.areaId || !tableForm.label.trim()) return;
    const res = await fetch("/api/restaurant/tables", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(tableForm),
    });
    if (res.ok) {
      setTableForm((prev) => ({ ...prev, label: "", capacity: 4 }));
      setShowTableModal(false);
      await loadData();
    }
  };

  const setTableStatus = async (id: string, status: TableRow["status"]) => {
    await fetch("/api/restaurant/tables", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    await loadData();
  };

  const deleteTable = async (id: string) => {
    await fetch(`/api/restaurant/tables?id=${id}`, { method: "DELETE" });
    await loadData();
  };

  const visibleTables =
    activeArea === "ALL" ? tables : tables.filter((t) => t.areaId === activeArea);

  const counts = {
    total: tables.length,
    free: tables.filter((t) => t.status === "FREE").length,
    occupied: tables.filter((t) => t.status === "OCCUPIED").length,
    reserved: tables.filter((t) => t.status === "RESERVED").length,
  };

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#1e0b4b] via-[#311b92] to-[#1d4ed8] p-6 sm:p-7 text-white shadow-xl">
        <div className="pointer-events-none absolute -top-20 -right-20 w-72 h-72 rounded-full bg-fuchsia-500/30 blur-3xl" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[10px] font-bold uppercase tracking-wider text-cyan-200 mb-2">
              <UtensilsCrossed className="w-3 h-3" /> Live Floor View
            </span>
            <h1 className="font-heading text-2xl sm:text-3xl font-extrabold tracking-tight">
              Table Management
            </h1>
            <p className="text-sm text-indigo-100/85 mt-1">
              Track running orders, reserve tables, and open any table straight in POS.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={loadData}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-xs font-bold cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </button>
            <button
              onClick={() => setShowAreaModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/20 border border-white/20 text-xs font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Floor / Area
            </button>
            <button
              onClick={() => {
                if (areas.length === 0) {
                  setShowAreaModal(true);
                } else {
                  setTableForm((prev) => ({ ...prev, areaId: prev.areaId || areas[0].id }));
                  setShowTableModal(true);
                }
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white text-slate-900 hover:bg-slate-100 text-xs font-bold shadow-lg cursor-pointer"
            >
              <Plus className="w-4 h-4 text-[#6730e3]" /> Add Table
            </button>
          </div>
        </div>
      </section>

      {/* Summary Pills */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Tables</div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1">{counts.total}</div>
        </div>
        <div className="bg-emerald-50 rounded-2xl p-4 border border-emerald-200">
          <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">Available</div>
          <div className="text-2xl font-extrabold text-emerald-700 mt-1">{counts.free}</div>
        </div>
        <div className="bg-indigo-50 rounded-2xl p-4 border border-indigo-200">
          <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-700">Running Orders</div>
          <div className="text-2xl font-extrabold text-indigo-700 mt-1">{counts.occupied}</div>
        </div>
        <div className="bg-purple-50 rounded-2xl p-4 border border-purple-200">
          <div className="text-[10px] font-bold uppercase tracking-wider text-purple-700">Reserved</div>
          <div className="text-2xl font-extrabold text-purple-700 mt-1">{counts.reserved}</div>
        </div>
      </div>

      {/* Area Tabs */}
      {areas.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setActiveArea("ALL")}
            className={`px-4 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
              activeArea === "ALL"
                ? "bg-[#6730e3] text-white border-[#6730e3] shadow-sm"
                : "bg-white text-slate-600 border-slate-200 hover:border-indigo-300"
            }`}
          >
            All Areas ({tables.length})
          </button>
          {areas.map((a) => (
            <button
              key={a.id}
              onClick={() => setActiveArea(a.id)}
              className={`px-4 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                activeArea === a.id
                  ? "bg-[#6730e3] text-white border-[#6730e3] shadow-sm"
                  : "bg-white text-slate-600 border-slate-200 hover:border-indigo-300"
              }`}
            >
              {a.name} ({tables.filter((t) => t.areaId === a.id).length})
            </button>
          ))}
        </div>
      )}

      {/* Table Grid */}
      {loading ? (
        <div className="py-16 text-center text-sm text-slate-500 font-semibold">
          Loading floor plan...
        </div>
      ) : visibleTables.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center space-y-3">
          <UtensilsCrossed className="w-10 h-10 text-indigo-300 mx-auto" />
          <h3 className="text-lg font-extrabold text-slate-900">No tables configured yet</h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Create a dining area (like AC Hall, Main Dining, or Rooftop) and add your tables to manage live orders.
          </p>
          <button
            onClick={() => (areas.length === 0 ? setShowAreaModal(true) : setShowTableModal(true))}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#6730e3] to-[#2563eb] text-white text-xs font-bold shadow-lg cursor-pointer"
          >
            <Plus className="w-4 h-4" /> {areas.length === 0 ? "Create First Area" : "Add First Table"}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {visibleTables.map((t) => {
            const st = STATUS_STYLE[t.status] || STATUS_STYLE.FREE;
            return (
              <div
                key={t.id}
                className={`rounded-2xl border-2 p-4 transition-all flex flex-col justify-between gap-3 ${st.card}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-heading text-xl font-extrabold text-slate-900">
                      {t.label}
                    </div>
                    <div className="inline-flex items-center gap-1 text-xs text-slate-500 mt-0.5">
                      <Users className="w-3.5 h-3.5" /> {t.capacity} seats
                    </div>
                  </div>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${st.badge}`}>
                    {st.label}
                  </span>
                </div>

                {t.activeOrder ? (
                  <div className="bg-white/90 rounded-xl p-3 border border-indigo-100 text-xs space-y-1">
                    <div className="flex items-center justify-between font-bold text-slate-900">
                      <span className="font-mono text-[#6730e3]">{t.activeOrder.orderNo}</span>
                      <span>₹{t.activeOrder.grandTotal.toLocaleString("en-IN")}</span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span>{t.activeOrder.items.reduce((s, i) => s + i.qty, 0)} items</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {new Date(t.activeOrder.createdAt).toLocaleTimeString("en-IN", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="py-2 text-xs text-slate-400 font-medium">
                    Ready for guests
                  </div>
                )}

                <div className="flex items-center gap-2 pt-2 border-t border-slate-200/70">
                  <Link
                    href={`/restaurant/pos?tableId=${t.id}`}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-gradient-to-r from-[#6730e3] to-[#2563eb] text-white text-xs font-bold shadow-sm hover:opacity-95"
                  >
                    <Receipt className="w-3.5 h-3.5" />
                    {t.activeOrder ? "Manage Order" : "Open POS"}
                  </Link>
                  <button
                    type="button"
                    onClick={() => openEditTableModal(t)}
                    className="px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:text-indigo-600 hover:border-indigo-300 cursor-pointer"
                    title="Edit Table"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  {t.status === "FREE" && (
                    <button
                      onClick={() => setTableStatus(t.id, "RESERVED")}
                      className="px-2.5 py-2 rounded-xl border border-purple-200 bg-purple-50 text-purple-700 text-[11px] font-bold hover:bg-purple-100 cursor-pointer"
                      title="Mark Reserved"
                    >
                      Reserve
                    </button>
                  )}
                  {t.status === "RESERVED" && (
                    <button
                      onClick={() => setTableStatus(t.id, "FREE")}
                      className="px-2.5 py-2 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700 text-[11px] font-bold hover:bg-emerald-100 cursor-pointer"
                      title="Mark Free"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {!t.activeOrder && (
                    <button
                      onClick={() => deleteTable(t.id)}
                      className="p-2 rounded-xl text-rose-500 hover:bg-rose-50 cursor-pointer"
                      title="Delete table"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Area Modal */}
      {showAreaModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs" onClick={() => setShowAreaModal(false)} />
          <form
            onSubmit={handleAddArea}
            className="relative z-10 w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-lg font-extrabold text-slate-900">Add Dining Area</h3>
              <button type="button" onClick={() => setShowAreaModal(false)} className="text-slate-400 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <input
              type="text"
              required
              autoFocus
              placeholder="e.g. AC Hall, Rooftop, Garden"
              value={areaName}
              onChange={(e) => setAreaName(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:border-[#6730e3] focus:outline-none"
            />
            <button
              type="submit"
              className="w-full h-11 rounded-xl bg-gradient-to-r from-[#6730e3] to-[#2563eb] text-white text-sm font-bold cursor-pointer"
            >
              Create Area
            </button>
          </form>
        </div>
      )}

      {/* Add / Edit Table Modal */}
      {showTableModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => {
              setShowTableModal(false);
              setEditingTableId(null);
            }}
          />
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!editingTableId) {
                await handleAddTable(e);
                return;
              }
              const res = await fetch("/api/restaurant/tables", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  id: editingTableId,
                  areaId: tableForm.areaId || undefined,
                  label: tableForm.label.trim(),
                  capacity: tableForm.capacity,
                }),
              });
              if (res.ok) {
                setShowTableModal(false);
                setEditingTableId(null);
                setTableForm((prev) => ({ ...prev, label: "", capacity: 4 }));
                await loadData();
              }
            }}
            className="relative z-10 w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-lg font-extrabold text-slate-900">
                {editingTableId ? "Edit Table" : "Add Table"}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowTableModal(false);
                  setEditingTableId(null);
                }}
                className="text-slate-400 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Area / Floor</label>
              <select
                value={tableForm.areaId}
                onChange={(e) => setTableForm((prev) => ({ ...prev, areaId: e.target.value }))}
                className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm bg-white"
              >
                {areas.map((a) => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Table Label *</label>
                <input
                  type="text"
                  required
                  placeholder="T-01"
                  value={tableForm.label}
                  onChange={(e) => setTableForm((prev) => ({ ...prev, label: e.target.value }))}
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Seats</label>
                <input
                  type="number"
                  min={1}
                  max={40}
                  value={tableForm.capacity}
                  onChange={(e) =>
                    setTableForm((prev) => ({ ...prev, capacity: Number(e.target.value) || 4 }))
                  }
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full h-11 rounded-xl bg-gradient-to-r from-[#6730e3] to-[#2563eb] text-white text-sm font-bold cursor-pointer"
            >
              {editingTableId ? "Save Changes" : "Add Table"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
