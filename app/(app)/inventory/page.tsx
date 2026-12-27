"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, Download, Camera, Package, AlertTriangle, CheckCircle2, IndianRupee } from "lucide-react";
import { InventoryTable, type InventoryItemRecord } from "./_components/InventoryTable";
import { BulkImportModal } from "./_components/BulkImportModal";
import { AddItemModal } from "./_components/AddItemModal";
import { usePhysicalBarcodeScanner } from "@/lib/usePhysicalBarcodeScanner";
import { useScannerStore } from "@/lib/store/useScannerStore";

export default function InventoryPage() {
  const [items, setItems] = useState<InventoryItemRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItemRecord | null>(null);
  const openScanner = useScannerStore((s) => s.openScanner);
  const [scannedSku, setScannedSku] = useState("");

  usePhysicalBarcodeScanner((barcode: string) => {
    if (!isAddModalOpen && !isBulkModalOpen) {
      setScannedSku(barcode);
      setIsAddModalOpen(true);
    }
  }, true);

  const fetchItems = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/inventory");
      if (res.ok) {
        const data = await res.json();
        setItems(Array.isArray(data) ? data : data.items || []);
      }
    } catch (error) {
      console.error("Failed to fetch inventory:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (item: InventoryItemRecord) => {
    if (confirm(`Are you sure you want to delete ${item.name}?`)) {
      try {
        const res = await fetch(`/api/items/${item.id}`, { method: "DELETE" });
        if (res.ok) {
          fetchItems();
        } else {
          alert("Failed to delete item.");
        }
      } catch {
        alert("An error occurred while deleting.");
      }
    }
  };

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const res = await fetch("/api/inventory");
        if (res.ok && active) {
          const data = await res.json();
          setItems(Array.isArray(data) ? data : data.items || []);
        }
      } catch (error) {
        console.error("Failed to fetch inventory:", error);
      } finally {
        if (active) setLoading(false);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, []);

  const stats = useMemo(() => {
    const total = items.length;
    const lowStock = items.filter((i) => i.stockQty <= (i.lowStockThreshold ?? 10)).length;
    const inStock = total - lowStock;
    const totalValue = items.reduce((s, i) => s + (i.salePrice || 0) * Math.max(0, i.stockQty || 0), 0);
    return { total, lowStock, inStock, totalValue };
  }, [items]);

  return (
    <div className="space-y-6">
      {/* Executive Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0f1117] via-[#171b2d] to-[#1e1b4b] p-6 sm:p-7 text-white shadow-xl border border-white/10">
        <div className="pointer-events-none absolute -top-20 -right-20 w-72 h-72 rounded-full bg-indigo-500/25 blur-3xl" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[10px] font-bold uppercase tracking-wider text-indigo-200 mb-2.5">
              <Package className="w-3 h-3 text-cyan-300" /> Stock &amp; Barcode Suite
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Inventory Catalog</h1>
            <p className="text-sm text-slate-300/90 mt-1">
              Manage SKUs, barcode labels, bulk imports, and real-time low-stock alerts.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => setIsBulkModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs sm:text-sm font-semibold cursor-pointer"
            >
              <Download className="w-4 h-4" /> Bulk Import
            </button>
            <button
              onClick={() =>
                openScanner((barcode) => {
                  setScannedSku(barcode);
                  setIsAddModalOpen(true);
                })
              }
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs sm:text-sm font-semibold cursor-pointer"
              title="Scan Barcode to Add"
            >
              <Camera className="w-4 h-4" /> Scan
            </button>
            <button
              onClick={() => {
                setScannedSku("");
                setEditingItem(null);
                setIsAddModalOpen(true);
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-slate-900 hover:bg-slate-100 text-xs sm:text-sm font-bold shadow-lg cursor-pointer"
            >
              <Plus className="w-4 h-4 text-[#6730e3]" /> Add Item
            </button>
          </div>
        </div>
      </section>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Items</p>
            <p className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">{stats.total}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <Package className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">In Stock</p>
            <p className="text-2xl font-extrabold text-emerald-600 mt-1 tabular-nums">{stats.inStock}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Low Stock</p>
            <p className="text-2xl font-extrabold text-rose-600 mt-1 tabular-nums">{stats.lowStock}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Stock Value</p>
            <p className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
              ₹{Math.round(stats.totalValue).toLocaleString("en-IN")}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center shrink-0">
            <IndianRupee className="w-5 h-5" />
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex h-64 items-center justify-center rounded-2xl border border-slate-200/80 bg-white shadow-sm">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-[#6730e3]" />
        </div>
      ) : (
        <InventoryTable
          items={items}
          onEdit={(item) => {
            setEditingItem(item);
            setIsAddModalOpen(true);
          }}
          onDelete={handleDelete}
        />
      )}

      <BulkImportModal
        isOpen={isBulkModalOpen}
        onClose={() => setIsBulkModalOpen(false)}
        onSuccess={() => {
          setIsBulkModalOpen(false);
          fetchItems();
        }}
      />

      <AddItemModal
        isOpen={isAddModalOpen}
        initialSku={scannedSku}
        editingItem={editingItem}
        onClose={() => {
          setIsAddModalOpen(false);
          setEditingItem(null);
        }}
        onSuccess={() => {
          setIsAddModalOpen(false);
          setEditingItem(null);
          fetchItems();
        }}
      />
    </div>
  );
}
