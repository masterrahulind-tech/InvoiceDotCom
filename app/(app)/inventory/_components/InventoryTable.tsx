"use client";

import { useState } from "react";
import { Package, Search, Printer, Edit, Trash2 } from "lucide-react";
import { PrintBarcodeModal } from "./PrintBarcodeModal";
import { useDebouncedValue } from "@/lib/use-debounced-value";

export interface InventoryItemRecord {
  id: string;
  name: string;
  sku?: string | null;
  category?: string | null;
  unit?: string | null;
  mrp?: number;
  salePrice?: number;
  stockQty: number;
  lowStockThreshold?: number;
}

export function InventoryTable({
  items,
  onEdit,
  onDelete,
}: {
  items: InventoryItemRecord[];
  onEdit?: (item: InventoryItemRecord) => void;
  onDelete?: (item: InventoryItemRecord) => void;
}) {
  const [printItem, setPrintItem] = useState<InventoryItemRecord | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearch = useDebouncedValue(searchQuery, 250);
  const [stockFilter, setStockFilter] = useState<"all" | "in" | "low">("all");

  if (!items || items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-14 text-center">
        <div className="rounded-2xl bg-indigo-50 p-4 mb-4">
          <Package className="h-8 w-8 text-indigo-600" />
        </div>
        <h3 className="text-lg font-extrabold text-slate-900">No inventory items found</h3>
        <p className="mt-1 text-sm text-slate-500">
          Get started by adding items manually, scanning a barcode, or bulk importing.
        </p>
      </div>
    );
  }

  const filtered = items.filter((item) => {
    const query = debouncedSearch.toLowerCase();
    const matchesSearch =
      !query ||
      item.name?.toLowerCase().includes(query) ||
      item.sku?.toLowerCase().includes(query) ||
      item.category?.toLowerCase().includes(query);
    const isLow = item.stockQty <= (item.lowStockThreshold ?? 10);
    if (stockFilter === "low" && !isLow) return false;
    if (stockFilter === "in" && isLow) return false;
    return matchesSearch;
  });

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white shadow-sm overflow-hidden">
      {/* Table Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/60 px-4 py-3.5">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search items by name, SKU, or category..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="h-9 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3 text-xs focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
          />
        </div>
        <div className="inline-flex p-1 rounded-xl bg-slate-200/60 self-start sm:self-auto">
          {[
            { id: "all" as const, label: "All Items" },
            { id: "in" as const, label: "In Stock" },
            { id: "low" as const, label: "Low Stock" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setStockFilter(tab.id)}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                stockFilter === tab.id ? "bg-white text-slate-900 shadow-xs" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm whitespace-nowrap">
          <thead className="bg-white border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            <tr>
              <th className="px-5 py-3.5">Item Details</th>
              <th className="px-4 py-3.5">Category / Unit</th>
              <th className="px-4 py-3.5 text-right">MRP</th>
              <th className="px-4 py-3.5 text-right">Sale Price</th>
              <th className="px-4 py-3.5 text-right">Stock</th>
              <th className="px-4 py-3.5 text-center">Status</th>
              <th className="px-5 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((item) => {
              const isLow = item.stockQty <= (item.lowStockThreshold ?? 10);
              return (
                <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="px-5 py-3.5">
                    <div className="font-bold text-slate-900">{item.name}</div>
                    {item.sku && (
                      <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                        SKU: {item.sku}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-slate-600">
                    <span className="inline-flex px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-semibold">
                      {item.category || "General"}
                    </span>
                    <div className="text-[11px] text-slate-400 mt-0.5">per {item.unit}</div>
                  </td>
                  <td className="px-4 py-3.5 text-right text-slate-400 line-through text-xs tabular-nums">
                    ₹{item.mrp?.toFixed(2) || "0.00"}
                  </td>
                  <td className="px-4 py-3.5 text-right font-extrabold text-slate-900 tabular-nums">
                    ₹{item.salePrice?.toFixed(2)}
                  </td>
                  <td className="px-4 py-3.5 text-right font-bold text-slate-800 tabular-nums">
                    {item.stockQty}
                  </td>
                  <td className="px-4 py-3.5 text-center">
                    {isLow ? (
                      <span className="inline-flex rounded-full bg-rose-50 border border-rose-200 px-2.5 py-0.5 text-[10px] font-bold text-rose-700">
                        LOW STOCK
                      </span>
                    ) : (
                      <span className="inline-flex rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                        IN STOCK
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => setPrintItem(item)}
                        className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-xl border border-transparent hover:border-slate-200 transition-colors cursor-pointer"
                        title="Print Barcode Labels"
                      >
                        <Printer className="w-4 h-4" />
                      </button>
                      {onEdit && (
                        <button
                          onClick={() => onEdit(item)}
                          className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-xl border border-transparent hover:border-indigo-200 transition-colors cursor-pointer"
                          title="Edit Item"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                      )}
                      {onDelete && (
                        <button
                          onClick={() => onDelete(item)}
                          className="p-2 text-rose-500 hover:bg-rose-50 rounded-xl border border-transparent hover:border-rose-200 transition-colors cursor-pointer"
                          title="Delete Item"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="py-12 text-center text-sm text-slate-400">
                  No items match your current filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Footer */}
      <div className="border-t border-slate-100 bg-slate-50/70 px-5 py-3 text-xs font-medium text-slate-500 flex justify-between items-center">
        <span>
          Showing <strong className="text-slate-800">{filtered.length}</strong> of {items.length} items
        </span>
      </div>

      <PrintBarcodeModal
        isOpen={!!printItem}
        onClose={() => setPrintItem(null)}
        item={printItem}
      />
    </div>
  );
}
