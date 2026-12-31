"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Edit3,
  FileSpreadsheet,
  Plus,
  Search,
  Trash2,
  Upload,
  UtensilsCrossed,
  X,
} from "lucide-react";

interface Category {
  id: string;
  name: string;
  color: string;
}

interface MenuItemRow {
  id: string;
  categoryId: string;
  name: string;
  shortCode: string | null;
  description: string | null;
  foodType: "VEG" | "NON_VEG" | "EGG" | "VEGAN";
  imageUrl: string | null;
  price: number;
  taxRate: number;
  kitchenStation: "MAIN" | "TANDOOR" | "CHINESE" | "BAR" | "DESSERT";
  inStock: boolean;
  totalOrderedQty?: number;
  orderCount?: number;
  bestSellerRank?: number | null;
  isBestSeller?: boolean;
  category: { id: string; name: string; color: string };
}

interface ParsedImportRow {
  name: string;
  category: string;
  price: number;
  foodType: "VEG" | "NON_VEG" | "EGG" | "VEGAN";
  taxRate: number;
  shortCode?: string;
}

const FOOD_DOT: Record<string, string> = {
  VEG: "border-emerald-600 bg-emerald-600",
  VEGAN: "border-green-600 bg-green-600",
  EGG: "border-amber-600 bg-amber-600",
  NON_VEG: "border-rose-600 bg-rose-600",
};

const SAMPLE_IMPORT = `Paneer Butter Masala, Main Course, 280, VEG, 5, PBM
Butter Naan, Breads, 55, VEG, 5, BN
Chicken Biryani, Biryani, 320, NON_VEG, 5, CB
Veg Hakka Noodles, Chinese, 210, VEG, 5, VHN
Masala Chai, Beverages, 40, VEG, 5, MC
Gulab Jamun, Desserts, 90, VEG, 5, GJ`;

const EMPTY_FORM = {
  categoryId: "",
  name: "",
  shortCode: "",
  price: "",
  foodType: "VEG" as MenuItemRow["foodType"],
  taxRate: "5",
  kitchenStation: "MAIN" as MenuItemRow["kitchenStation"],
  description: "",
  imageUrl: "",
  inStock: true,
};

/** Compresses an uploaded image file to a crisp lightweight JPEG data URL */
function compressImage(file: File, maxDim = 560, quality = 0.78): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read file"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image file"));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result || ""));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  });
}

export default function RestaurantMenuPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<MenuItemRow[]>([]);
  const [activeCat, setActiveCat] = useState("ALL");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  const [showCatModal, setShowCatModal] = useState(false);
  const [catName, setCatName] = useState("");
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [editingCatName, setEditingCatName] = useState("");
  const [confirmDeleteCatId, setConfirmDeleteCatId] = useState<string | null>(null);
  const [showInlineCat, setShowInlineCat] = useState(false);
  const [inlineCatName, setInlineCatName] = useState("");
  const [creatingInlineCat, setCreatingInlineCat] = useState(false);

  const [showItemModal, setShowItemModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [savingItem, setSavingItem] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [itemForm, setItemForm] = useState(EMPTY_FORM);

  const [showImportModal, setShowImportModal] = useState(false);
  const [importText, setImportText] = useState(SAMPLE_IMPORT);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<string | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2800);
  };

  const loadMenu = async () => {
    try {
      const res = await fetch("/api/restaurant/menu", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setCategories(data.categories || []);
      setItems(data.items || []);
      if (data.categories?.length && !itemForm.categoryId) {
        setItemForm((prev) => ({ ...prev, categoryId: data.categories[0].id }));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadMenu();
      if (typeof window !== "undefined" && window.location.search.includes("import=1")) {
        setShowImportModal(true);
      }
    }, 0);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openAddModal = () => {
    if (categories.length === 0) {
      setShowCatModal(true);
      return;
    }
    setEditingId(null);
    setShowAdvanced(false);
    setItemForm({
      ...EMPTY_FORM,
      categoryId: activeCat !== "ALL" ? activeCat : categories[0].id,
    });
    setShowItemModal(true);
  };

  const openEditModal = (item: MenuItemRow) => {
    setEditingId(item.id);
    setShowAdvanced(Boolean(item.shortCode || item.description || item.kitchenStation !== "MAIN"));
    setItemForm({
      categoryId: item.categoryId,
      name: item.name,
      shortCode: item.shortCode || "",
      price: String(item.price),
      foodType: item.foodType,
      taxRate: String(item.taxRate),
      kitchenStation: item.kitchenStation,
      description: item.description || "",
      imageUrl: item.imageUrl || "",
      inStock: item.inStock,
    });
    setShowItemModal(true);
  };

  const handleDishImageFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 6 * 1024 * 1024) {
      notify("Image must be under 6 MB");
      return;
    }
    setUploadingImg(true);
    try {
      const dataUrl = await compressImage(file, 560, 0.78);
      setItemForm((prev) => ({ ...prev, imageUrl: dataUrl }));
    } catch {
      notify("Could not process image file");
    } finally {
      setUploadingImg(false);
    }
  };

  const saveDish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemForm.name.trim() || !itemForm.categoryId) return;
    setSavingItem(true);
    try {
      const payload = {
        ...(editingId ? { id: editingId } : {}),
        categoryId: itemForm.categoryId,
        name: itemForm.name.trim(),
        shortCode: itemForm.shortCode.trim() || null,
        description: itemForm.description.trim() || null,
        foodType: itemForm.foodType,
        imageUrl: itemForm.imageUrl.trim() || null,
        price: Number(itemForm.price),
        taxRate: Number(itemForm.taxRate) || 0,
        kitchenStation: itemForm.kitchenStation,
        inStock: itemForm.inStock,
      };
      const res = await fetch("/api/restaurant/menu", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Could not save dish");
      }
      setShowItemModal(false);
      setEditingId(null);
      await loadMenu();
      notify(editingId ? "Dish updated!" : "Dish added to menu!");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSavingItem(false);
    }
  };

  const parsedImport = useMemo<ParsedImportRow[]>(() => {
    const trimmed = importText.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith("[")) {
      try {
        const arr = JSON.parse(trimmed) as Array<Record<string, unknown>>;
        return arr
          .map((r) => ({
            name: String(r.name || r.itemName || r.title || "").trim(),
            category: String(r.category || r.section || "General").trim(),
            price: Number(r.price || r.rate || 0),
            foodType: (String(r.foodType || r.type || "VEG").toUpperCase().includes("NON")
              ? "NON_VEG"
              : String(r.foodType || r.type || "VEG").toUpperCase().includes("EGG")
              ? "EGG"
              : "VEG") as ParsedImportRow["foodType"],
            taxRate: Number(r.taxRate ?? r.gst ?? 5),
            shortCode: r.shortCode ? String(r.shortCode) : undefined,
          }))
          .filter((r) => r.name && Number.isFinite(r.price) && r.price >= 0);
      } catch {
        return [];
      }
    }
    return trimmed
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line && !/^name\s*,/i.test(line))
      .map((line) => {
        const parts = line.split(",").map((s) => s.trim());
        const rawType = (parts[3] || "VEG").toUpperCase();
        const foodType: ParsedImportRow["foodType"] = rawType.includes("NON")
          ? "NON_VEG"
          : rawType.includes("EGG")
          ? "EGG"
          : rawType.includes("VEGAN")
          ? "VEGAN"
          : "VEG";
        return {
          name: parts[0] || "",
          category: parts[1] || "General",
          price: Number(parts[2] || 0),
          foodType,
          taxRate: parts[4] !== undefined && parts[4] !== "" ? Number(parts[4]) : 5,
          shortCode: parts[5] || undefined,
        };
      })
      .filter((r) => r.name && Number.isFinite(r.price) && r.price >= 0);
  }, [importText]);

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setImportText(text);
  };

  const runImport = async () => {
    if (parsedImport.length === 0) return;
    setImporting(true);
    setImportResult(null);
    try {
      const res = await fetch("/api/restaurant/menu/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: parsedImport }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Import failed");
      setImportResult(
        `Imported ${data.imported} dish(es)${data.skipped ? `, skipped ${data.skipped} duplicate(s)` : ""}.`
      );
      await loadMenu();
    } catch (err) {
      setImportResult(err instanceof Error ? err.message : "Import failed");
    } finally {
      setImporting(false);
    }
  };

  const addCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    const res = await fetch("/api/restaurant/menu", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "category", name: catName.trim() }),
    });
    if (res.ok) {
      setCatName("");
      await loadMenu();
      notify("Category added!");
    }
  };

  const renameCategory = async (id: string) => {
    const trimmed = editingCatName.trim();
    if (!trimmed) return;
    const res = await fetch("/api/restaurant/menu", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "category", id, name: trimmed }),
    });
    if (res.ok) {
      setEditingCatId(null);
      setEditingCatName("");
      await loadMenu();
      notify("Category renamed!");
    } else {
      notify("Could not rename category");
    }
  };

  const deleteCategory = async (id: string) => {
    const res = await fetch(`/api/restaurant/menu?kind=category&id=${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      if (activeCat === id) setActiveCat("ALL");
      setConfirmDeleteCatId(null);
      await loadMenu();
      notify("Category removed");
    } else {
      notify("Could not remove category");
    }
  };

  const createInlineCategory = async () => {
    const trimmed = inlineCatName.trim();
    if (!trimmed) return;
    setCreatingInlineCat(true);
    try {
      const res = await fetch("/api/restaurant/menu", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "category", name: trimmed }),
      });
      if (!res.ok) throw new Error("Failed");
      const data = await res.json();
      const created: Category = data.category;
      setCategories((prev) => [...prev, created]);
      setItemForm((prev) => ({ ...prev, categoryId: created.id }));
      setInlineCatName("");
      setShowInlineCat(false);
      notify(`Category "${created.name}" created & selected!`);
    } catch {
      notify("Could not create category");
    } finally {
      setCreatingInlineCat(false);
    }
  };

  const toggleStock = async (item: MenuItemRow) => {
    await fetch("/api/restaurant/menu", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: item.id, inStock: !item.inStock }),
    });
    await loadMenu();
  };

  const deleteItem = async (id: string) => {
    await fetch(`/api/restaurant/menu?id=${id}`, { method: "DELETE" });
    await loadMenu();
    notify("Dish removed");
  };

  const bestSellerCount = items.filter((i) => i.isBestSeller).length;
  const visibleItems = items
    .filter((it) => {
      if (activeCat === "BEST_SELLERS" && !it.isBestSeller) return false;
      if (activeCat !== "ALL" && activeCat !== "BEST_SELLERS" && it.categoryId !== activeCat) {
        return false;
      }
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return `${it.name} ${it.shortCode || ""} ${it.category.name}`.toLowerCase().includes(q);
      }
      return true;
    })
    .sort((a, b) => {
      if (activeCat === "BEST_SELLERS") {
        return (a.bestSellerRank ?? 999) - (b.bestSellerRank ?? 999);
      }
      return 0;
    });

  return (
    <div className="space-y-5">
      {toast && (
        <div className="fixed bottom-5 right-5 z-[60] px-4 py-2.5 rounded-2xl bg-[#100f23] text-white text-xs font-bold border border-[#c99b3b]/40 shadow-2xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#d4a84b]" /> {toast}
        </div>
      )}

      {/* Compact Royal Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#e6e0d4]">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-2xl bg-[#100f23] text-[#f3d893] flex items-center justify-center shadow-sm">
            <BookOpen className="w-5 h-5" />
          </span>
          <div>
            <h1 className="font-heading text-xl font-extrabold text-[#100f23] leading-tight">
              Menu Manager
            </h1>
            <p className="text-[11px] font-semibold text-[#7a7468]">
              {items.length} dishes · {categories.length} categories · Upload photos &amp; edit prices
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => {
              setImportResult(null);
              setShowImportModal(true);
            }}
            className="h-9 px-3.5 rounded-xl bg-white border border-[#dfd9cb] hover:border-[#c99b3b] text-[#100f23] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-[#c99b3b]" /> Import Menu
          </button>
          <button
            onClick={() => setShowCatModal(true)}
            className="h-9 px-3 rounded-xl bg-white border border-[#dfd9cb] hover:border-[#4f28c9] text-[#100f23] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5 text-[#4f28c9]" /> Categories
          </button>
          <button
            onClick={openAddModal}
            className="h-9 px-4 rounded-xl bg-gradient-to-r from-[#161332] to-[#4f28c9] text-[#f3d893] text-xs font-extrabold inline-flex items-center gap-1.5 shadow-md cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add Dish
          </button>
        </div>
      </div>

      {/* Search + Category Pills */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setActiveCat("ALL")}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
              activeCat === "ALL"
                ? "bg-[#100f23] text-[#f3d893] border-[#100f23]"
                : "bg-white text-[#5a5449] border-[#dfd9cb]"
            }`}
          >
            All ({items.length})
          </button>
          {bestSellerCount > 0 && (
            <button
              onClick={() => setActiveCat("BEST_SELLERS")}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold border cursor-pointer ${
                activeCat === "BEST_SELLERS"
                  ? "bg-gradient-to-r from-[#161332] to-[#4f28c9] text-[#f3d893] border-[#b8860b]"
                  : "bg-violet-50 text-violet-700 border-violet-200 hover:bg-violet-100/80"
              }`}
            >
              ★ Best Sellers ({bestSellerCount})
            </button>
          )}
          {categories.map((c) => (
            <button
              key={c.id}
              onClick={() => setActiveCat(c.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                activeCat === c.id
                  ? "bg-[#100f23] text-[#f3d893] border-[#100f23]"
                  : "bg-white text-[#5a5449] border-[#dfd9cb]"
              }`}
            >
              {c.name} ({items.filter((i) => i.categoryId === c.id).length})
            </button>
          ))}
          <button
            type="button"
            onClick={() => setShowCatModal(true)}
            className="px-3 py-1.5 rounded-xl text-xs font-bold border border-dashed border-[#c99b3b] bg-[#f3f0ff] hover:bg-[#faf3e0] text-[#4f28c9] inline-flex items-center gap-1 cursor-pointer transition"
          >
            <Plus className="w-3.5 h-3.5" /> Manage Categories
          </button>
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-[#7a7468] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search dish or code..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-9 pl-9 pr-3 rounded-xl border border-[#dfd9cb] bg-white text-xs text-[#100f23] focus:border-[#4f28c9] focus:outline-none"
          />
        </div>
      </div>

      {/* Royal Dish Cards Grid with Product Photos & Edit Button */}
      {loading ? (
        <div className="py-12 text-center text-sm text-[#7a7468]">Loading menu...</div>
      ) : visibleItems.length === 0 ? (
        <div className="bg-white rounded-3xl border border-[#e6e0d4] p-12 text-center space-y-3">
          <FileSpreadsheet className="w-10 h-10 text-[#c99b3b] mx-auto" />
          <h3 className="text-lg font-extrabold text-[#100f23]">Your menu is empty</h3>
          <p className="text-sm text-[#7a7468] max-w-md mx-auto">
            Add dishes with photos or use one-click Import Menu to load CSV/JSON lists.
          </p>
          <button
            onClick={() => setShowImportModal(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#161332] to-[#4f28c9] text-[#f3d893] text-xs font-extrabold shadow-lg cursor-pointer"
          >
            <Upload className="w-4 h-4" /> Import Sample Menu
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {visibleItems.map((item) => (
            <div
              key={item.id}
              className={`group bg-white rounded-2xl border overflow-hidden flex flex-col justify-between transition-all ${
                item.inStock
                  ? "border-[#e6e0d4] hover:border-[#4f28c9]/60 hover:shadow-md"
                  : "border-rose-200 opacity-75"
              }`}
            >
              {/* Product Image Banner */}
              <div className="relative h-36 bg-gradient-to-br from-[#f3f0e9] to-[#e6e0d4] overflow-hidden">
                {item.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => openEditModal(item)}
                    className="w-full h-full flex flex-col items-center justify-center gap-1.5 text-[#7a7468] hover:text-[#4f28c9] cursor-pointer transition"
                  >
                    <UtensilsCrossed className="w-6 h-6 opacity-50" />
                    <span className="text-[10.5px] font-bold">+ Add Photo</span>
                  </button>
                )}

                <span
                  className={`absolute top-2.5 left-2.5 w-4 h-4 rounded-[3px] border-2 bg-white flex items-center justify-center shadow-xs ${
                    FOOD_DOT[item.foodType].split(" ")[0]
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${FOOD_DOT[item.foodType].split(" ")[1]}`}
                  />
                </span>

                <button
                  type="button"
                  onClick={() => openEditModal(item)}
                  title="Edit dish & photo"
                  className="absolute top-2.5 right-2.5 h-7.5 w-7.5 rounded-xl bg-white/95 hover:bg-indigo-600 text-slate-700 hover:text-white border border-[#e6e0d4] flex items-center justify-center shadow-sm cursor-pointer transition"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#7a7468] truncate">
                        {item.category.name}
                      </span>
                      {item.isBestSeller && (
                        <span className="px-1.5 py-0.5 rounded-md bg-violet-50 border border-violet-200 text-violet-700 text-[9.5px] font-extrabold">
                          ★ #{item.bestSellerRank} Best Seller · {item.totalOrderedQty} sold
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-extrabold text-[#100f23] line-clamp-1 mt-0.5">
                      {item.name}
                    </h3>
                    {item.description && (
                      <p className="text-[11px] text-[#7a7468] line-clamp-1 mt-0.5">
                        {item.description}
                      </p>
                    )}
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-heading text-base font-extrabold text-[#4f28c9] tabular-nums">
                      ₹{item.price.toLocaleString("en-IN")}
                    </div>
                    <div className="text-[10px] font-semibold text-[#7a7468]">
                      {item.taxRate > 0 ? `${item.taxRate}% GST` : "No Tax"}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-[#f3f0e9]">
                  <button
                    onClick={() => void toggleStock(item)}
                    className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold border cursor-pointer ${
                      item.inStock
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : "bg-rose-50 text-rose-700 border-rose-200"
                    }`}
                  >
                    {item.inStock ? "In Stock" : "Sold Out"}
                  </button>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openEditModal(item)}
                      className="h-7.5 px-2.5 rounded-lg border border-[#dfd9cb] bg-[#fbfaf7] hover:border-[#4f28c9] text-[11px] font-bold text-[#100f23] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Edit3 className="w-3 h-3" /> Edit
                    </button>
                    <button
                      onClick={() => void deleteItem(item.id)}
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 cursor-pointer"
                      title="Delete dish"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* One-Click Import Modal */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-[#100f23]/40 backdrop-blur-xs"
            onClick={() => setShowImportModal(false)}
          />
          <div className="relative z-10 w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-[#e6e0d4] overflow-hidden max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 border-b border-[#e6e0d4] flex items-center justify-between bg-[#fbfaf7]">
              <div>
                <h3 className="font-heading text-lg font-extrabold text-[#100f23]">
                  Import Menu in One Click
                </h3>
                <p className="text-xs text-[#7a7468]">
                  Upload CSV/JSON or paste:{" "}
                  <code className="bg-white px-1 rounded border border-[#e6e0d4]">
                    Name, Category, Price, VEG/NON_VEG, GST%, Code
                  </code>
                </p>
              </div>
              <button
                onClick={() => setShowImportModal(false)}
                className="text-[#7a7468] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4 overflow-y-auto">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#f3f0ff] border border-[#c7d2fe] text-xs font-bold text-[#4f28c9] cursor-pointer">
                  <Upload className="w-3.5 h-3.5" /> Upload CSV / JSON File
                  <input
                    type="file"
                    accept=".csv,.json,.txt"
                    className="hidden"
                    onChange={handleImportFile}
                  />
                </label>
                <span className="text-xs font-bold text-emerald-700">
                  {parsedImport.length} valid dish(es) ready
                </span>
              </div>

              <textarea
                rows={7}
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                className="w-full rounded-2xl border border-[#dfd9cb] bg-[#fbfaf7] p-3.5 text-xs font-mono text-[#100f23] focus:bg-white focus:border-[#4f28c9] focus:outline-none"
              />

              {importResult && (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
                  <CheckCircle2 className="w-4 h-4 shrink-0" /> {importResult}
                </div>
              )}

              <button
                onClick={() => void runImport()}
                disabled={importing || parsedImport.length === 0}
                className="w-full h-11 rounded-xl bg-gradient-to-r from-[#161332] to-[#4f28c9] text-[#f3d893] text-sm font-extrabold shadow-lg disabled:opacity-50 cursor-pointer"
              >
                {importing
                  ? "Importing Menu..."
                  : `Import ${parsedImport.length} Dish(es)`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Manage Categories Modal (Add / Edit / Remove) */}
      {showCatModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-[#100f23]/40 backdrop-blur-xs"
            onClick={() => {
              setShowCatModal(false);
              setEditingCatId(null);
              setConfirmDeleteCatId(null);
            }}
          />
          <div className="relative z-10 w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl border border-[#e6e0d4] space-y-4 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-lg font-extrabold text-[#100f23]">
                Manage Categories
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowCatModal(false);
                  setEditingCatId(null);
                  setConfirmDeleteCatId(null);
                }}
                className="text-[#7a7468] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Add New Category Row */}
            <form onSubmit={addCategory} className="flex items-center gap-2">
              <input
                type="text"
                required
                placeholder="New category (e.g. Beverages, Starters)"
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                className="flex-1 h-10 px-3.5 rounded-xl border border-[#dfd9cb] text-sm font-semibold focus:border-[#4f28c9] focus:outline-none"
              />
              <button
                type="submit"
                className="h-10 px-4 rounded-xl bg-gradient-to-r from-[#161332] to-[#4f28c9] text-[#f3d893] text-xs font-extrabold cursor-pointer shrink-0"
              >
                + Add
              </button>
            </form>

            {/* Existing Categories List (Rename / Delete) */}
            <div className="flex-1 overflow-y-auto divide-y divide-[#f3f0e9] border-t border-[#e6e0d4] pt-1">
              {categories.length === 0 ? (
                <p className="text-xs text-[#7a7468] text-center py-6">
                  No categories yet. Add your first one above.
                </p>
              ) : (
                categories.map((c) => {
                  const dishCount = items.filter((i) => i.categoryId === c.id).length;
                  const isEditing = editingCatId === c.id;
                  const isConfirming = confirmDeleteCatId === c.id;
                  return (
                    <div key={c.id} className="py-2.5 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        {isEditing ? (
                          <div className="flex-1 flex items-center gap-1.5">
                            <input
                              autoFocus
                              type="text"
                              value={editingCatName}
                              onChange={(e) => setEditingCatName(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  void renameCategory(c.id);
                                } else if (e.key === "Escape") {
                                  setEditingCatId(null);
                                }
                              }}
                              className="flex-1 h-8.5 px-2.5 rounded-lg border border-[#4f28c9] text-xs font-bold focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => void renameCategory(c.id)}
                              className="h-8.5 px-3 rounded-lg bg-[#100f23] text-[#f3d893] text-[11px] font-bold cursor-pointer"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingCatId(null)}
                              className="h-8.5 px-2 text-[#7a7468] text-xs font-bold cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <>
                            <div className="min-w-0">
                              <div className="text-sm font-bold text-[#100f23] truncate">
                                {c.name}
                              </div>
                              <div className="text-[11px] text-[#7a7468]">
                                {dishCount} dish{dishCount === 1 ? "" : "es"}
                              </div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setConfirmDeleteCatId(null);
                                  setEditingCatId(c.id);
                                  setEditingCatName(c.name);
                                }}
                                title="Rename category"
                                className="h-8 px-2.5 rounded-lg border border-[#dfd9cb] bg-[#fbfaf7] hover:border-[#4f28c9] text-[11px] font-bold text-[#100f23] inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Edit3 className="w-3 h-3" /> Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingCatId(null);
                                  setConfirmDeleteCatId(isConfirming ? null : c.id);
                                }}
                                title="Delete category"
                                className="h-8 w-8 rounded-lg hover:bg-rose-50 text-rose-500 flex items-center justify-center cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </>
                        )}
                      </div>

                      {isConfirming && (
                        <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-[11px]">
                          <span className="font-semibold text-rose-700">
                            {dishCount > 0
                              ? `Delete "${c.name}" & its ${dishCount} dish${dishCount === 1 ? "" : "es"}?`
                              : `Delete empty category "${c.name}"?`}
                          </span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteCatId(null)}
                              className="px-2 py-1 rounded-lg bg-white border border-rose-200 text-[#5a5449] font-bold cursor-pointer"
                            >
                              No
                            </button>
                            <button
                              type="button"
                              onClick={() => void deleteCategory(c.id)}
                              className="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-bold cursor-pointer"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Unified Add / Edit Dish Modal with Product Image Upload */}
      {showItemModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-[#100f23]/40 backdrop-blur-xs"
            onClick={() => setShowItemModal(false)}
          />
          <form
            onSubmit={saveDish}
            className="relative z-10 w-full max-w-lg bg-white rounded-3xl p-6 shadow-2xl border border-[#e6e0d4] space-y-4 max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-lg font-extrabold text-[#100f23]">
                {editingId ? "Edit Dish" : "Add Dish"}
              </h3>
              <button
                type="button"
                onClick={() => setShowItemModal(false)}
                className="text-[#7a7468] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Product Image Upload + URL Picker */}
            <div className="flex items-center gap-4 p-3 rounded-2xl bg-[#fbfaf7] border border-[#e6e0d4]">
              <label className="relative w-20 h-20 rounded-2xl border-2 border-dashed border-[#c99b3b]/60 bg-white flex flex-col items-center justify-center overflow-hidden cursor-pointer shrink-0 hover:border-[#4f28c9] transition">
                {itemForm.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={itemForm.imageUrl}
                    alt="Dish preview"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <>
                    <Camera className="w-5 h-5 text-[#4f28c9]" />
                    <span className="text-[9.5px] font-bold text-[#7a7468] mt-1">
                      {uploadingImg ? "..." : "Upload"}
                    </span>
                  </>
                )}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => void handleDishImageFile(e)}
                  className="hidden"
                />
              </label>

              <div className="flex-1 min-w-0 space-y-1.5">
                <div className="text-xs font-extrabold text-[#100f23]">Product Image</div>
                <input
                  type="text"
                  placeholder="Upload photo or paste https:// URL"
                  value={itemForm.imageUrl.startsWith("data:") ? "" : itemForm.imageUrl}
                  onChange={(e) => setItemForm((p) => ({ ...p, imageUrl: e.target.value }))}
                  className="w-full h-8.5 px-2.5 rounded-xl border border-[#dfd9cb] bg-white text-[11.5px] focus:border-[#4f28c9] focus:outline-none"
                />
                {itemForm.imageUrl && (
                  <button
                    type="button"
                    onClick={() => setItemForm((p) => ({ ...p, imageUrl: "" }))}
                    className="text-[11px] font-bold text-rose-500 hover:underline cursor-pointer"
                  >
                    Remove image
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-bold text-[#5a5449]">Category</label>
                  <button
                    type="button"
                    onClick={() => setShowInlineCat((v) => !v)}
                    className="text-[10.5px] font-extrabold text-[#4f28c9] hover:underline cursor-pointer"
                  >
                    {showInlineCat ? "Cancel" : "+ New"}
                  </button>
                </div>
                {showInlineCat ? (
                  <div className="flex items-center gap-1.5">
                    <input
                      autoFocus
                      type="text"
                      placeholder="e.g. Beverages"
                      value={inlineCatName}
                      onChange={(e) => setInlineCatName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          void createInlineCategory();
                        }
                      }}
                      className="flex-1 min-w-0 h-10 px-2.5 rounded-xl border border-[#4f28c9] text-xs font-bold focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={creatingInlineCat || !inlineCatName.trim()}
                      onClick={() => void createInlineCategory()}
                      className="h-10 px-2.5 rounded-xl bg-[#100f23] text-[#f3d893] text-xs font-extrabold cursor-pointer disabled:opacity-40 shrink-0"
                    >
                      {creatingInlineCat ? "..." : "Add"}
                    </button>
                  </div>
                ) : (
                  <select
                    value={itemForm.categoryId}
                    onChange={(e) => {
                      if (e.target.value === "__NEW__") {
                        setShowInlineCat(true);
                        return;
                      }
                      setItemForm((p) => ({ ...p, categoryId: e.target.value }));
                    }}
                    className="w-full h-10 px-3 rounded-xl border border-[#dfd9cb] text-xs font-bold bg-white"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                    <option value="__NEW__">+ Add New Category...</option>
                  </select>
                )}
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#5a5449] mb-1.5">
                  Veg / Non-Veg Mark
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {(
                    [
                      { id: "VEG", label: "Veg", border: "border-emerald-600", dot: "bg-emerald-600", activeBg: "bg-emerald-50 border-emerald-500 text-emerald-800 ring-2 ring-emerald-500/20" },
                      { id: "NON_VEG", label: "Non-Veg", border: "border-rose-600", dot: "bg-rose-600", activeBg: "bg-rose-50 border-rose-500 text-rose-800 ring-2 ring-rose-500/20" },
                      { id: "EGG", label: "Egg", border: "border-amber-600", dot: "bg-amber-600", activeBg: "bg-amber-50 border-amber-500 text-amber-800 ring-2 ring-amber-500/20" },
                      { id: "VEGAN", label: "Vegan", border: "border-green-700", dot: "bg-green-700", activeBg: "bg-green-50 border-green-600 text-green-900 ring-2 ring-green-600/20" },
                    ] as const
                  ).map((opt) => {
                    const selected = itemForm.foodType === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setItemForm((p) => ({ ...p, foodType: opt.id }))}
                        className={`h-10 px-2 rounded-xl border text-xs font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                          selected
                            ? opt.activeBg
                            : "bg-white border-[#dfd9cb] text-[#5a5449] hover:border-[#b7ad99]"
                        }`}
                      >
                        <span
                          className={`w-3.5 h-3.5 rounded-[3px] border-2 bg-white flex items-center justify-center shrink-0 ${opt.border}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${opt.dot}`} />
                        </span>
                        <span className="truncate">{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#5a5449] mb-1">
                Dish Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Paneer Butter Masala"
                value={itemForm.name}
                onChange={(e) => setItemForm((p) => ({ ...p, name: e.target.value }))}
                className="w-full h-10 px-3.5 rounded-xl border border-[#dfd9cb] text-sm font-semibold focus:border-[#4f28c9] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-[#5a5449] mb-1">
                  Price (₹) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  step="0.01"
                  placeholder="280"
                  value={itemForm.price}
                  onChange={(e) => setItemForm((p) => ({ ...p, price: e.target.value }))}
                  className="w-full h-10 px-3 rounded-xl border border-[#dfd9cb] text-sm font-extrabold focus:border-[#4f28c9] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#5a5449] mb-1">GST %</label>
                <select
                  value={itemForm.taxRate}
                  onChange={(e) => setItemForm((p) => ({ ...p, taxRate: e.target.value }))}
                  className="w-full h-10 px-3 rounded-xl border border-[#dfd9cb] text-xs font-bold bg-white"
                >
                  <option value="5">GST @ 5%</option>
                  <option value="18">GST @ 18%</option>
                  <option value="1">Composite (1%)</option>
                  <option value="0">No Tax (0%)</option>
                </select>
              </div>
            </div>

            {/* Collapsed Advanced Details */}
            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-[#fbfaf7] border border-[#e6e0d4] text-xs font-bold text-[#5a5449] cursor-pointer"
            >
              <span>Advanced (Short Code, Kitchen Station, Description)</span>
              {showAdvanced ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>

            {showAdvanced && (
              <div className="space-y-3 pt-1">
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Short code (e.g. PBM)"
                    value={itemForm.shortCode}
                    onChange={(e) =>
                      setItemForm((p) => ({ ...p, shortCode: e.target.value.toUpperCase() }))
                    }
                    className="h-9.5 px-3 rounded-xl border border-[#dfd9cb] text-xs font-mono uppercase"
                  />
                  <select
                    value={itemForm.kitchenStation}
                    onChange={(e) =>
                      setItemForm((p) => ({
                        ...p,
                        kitchenStation: e.target.value as MenuItemRow["kitchenStation"],
                      }))
                    }
                    className="h-9.5 px-3 rounded-xl border border-[#dfd9cb] text-xs font-bold bg-white"
                  >
                    <option value="MAIN">Main Kitchen</option>
                    <option value="TANDOOR">Tandoor / Grill</option>
                    <option value="CHINESE">Chinese / Wok</option>
                    <option value="BAR">Bar / Beverages</option>
                    <option value="DESSERT">Desserts</option>
                  </select>
                </div>
                <textarea
                  rows={2}
                  placeholder="Optional short description for digital QR menu"
                  value={itemForm.description}
                  onChange={(e) => setItemForm((p) => ({ ...p, description: e.target.value }))}
                  className="w-full p-3 rounded-xl border border-[#dfd9cb] text-xs focus:border-[#4f28c9] focus:outline-none"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={savingItem}
              className="w-full h-11.5 rounded-xl bg-gradient-to-r from-[#161332] to-[#4f28c9] text-[#f3d893] text-sm font-extrabold shadow-lg disabled:opacity-50 cursor-pointer"
            >
              {savingItem ? "Saving..." : editingId ? "Save Changes" : "Add Dish"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
