"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Crown,
  Flame,
  Gift,
  LayoutGrid,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  Printer,
  Receipt,
  Search,
  Send,
  Settings,
  ShoppingBag,
  User,
  UtensilsCrossed,
  X,
  Bike,
  FileSpreadsheet,
  Pencil,
  Trash2,
} from "lucide-react";
import { UpiQrPayModal } from "@/components/UpiQrPayModal";

interface DesktopPrinterInfo {
  name: string;
  displayName: string;
  isDefault: boolean;
}

declare global {
  interface Window {
    idcDesktop?: {
      isDesktop: boolean;
      getPrinters: () => Promise<DesktopPrinterInfo[]>;
      printSilent: (options?: { deviceName?: string; silent?: boolean }) => Promise<{ ok: boolean; error?: string | null }>;
    };
  }
}

interface MenuCategory {
  id: string;
  name: string;
}

interface MenuItem {
  id: string;
  categoryId: string;
  name: string;
  shortCode: string | null;
  foodType: "VEG" | "NON_VEG" | "EGG" | "VEGAN";
  imageUrl?: string | null;
  price: number;
  taxRate: number;
  kitchenStation: string;
  inStock: boolean;
  totalOrderedQty?: number;
  bestSellerRank?: number | null;
  isBestSeller?: boolean;
}

interface TableInfo {
  id: string;
  label: string;
  capacity: number;
  status: string;
  activeOrderId: string | null;
  area?: { id: string; name: string };
  activeOrder?: {
    id: string;
    orderNo: string;
    grandTotal: number;
    customerName: string | null;
  } | null;
}

interface CartItem {
  menuItemId: string;
  name: string;
  foodType: "VEG" | "NON_VEG" | "EGG" | "VEGAN";
  qty: number;
  unitPrice: number;
  taxRate: number;
  station: string;
  note: string;
}

interface ActiveOrder {
  id: string;
  orderNo: string;
  orderType: string;
  status: string;
  tableId: string | null;
  subtotal: number;
  taxAmount: number;
  discountAmount?: number;
  loyaltyDiscount?: number;
  grandTotal: number;
  paymentMode?: string | null;
  customerName: string | null;
  customerPhone: string | null;
  createdAt: string;
  settledAt?: string | null;
  table?: { id: string; label: string } | null;
  items: Array<{
    id: string;
    menuItemId?: string | null;
    nameSnapshot: string;
    foodType?: string;
    qty: number;
    unitPrice: number;
    taxRate: number;
    station?: string;
    note?: string | null;
    kotBatchNo: number | null;
  }>;
}

interface OutletSettings {
  loyaltyEnabled: boolean;
  pointsPer100: number;
  pointValueInr: number;
  minRedeemPoints: number;
  maxDiscountPct: number;
  defaultGstRate: number;
  receiptFooter: string | null;
  printerPaperSize: "2in" | "3in";
  printerMode: "fast" | "unicode";
  printerExtraLines: number;
  printerName: string | null;
  fssaiNumber: string | null;
  contactPhone: string | null;
}

interface OutletProfile {
  businessName: string;
  gstin: string | null;
  address: string | null;
  upiId: string | null;
  logoUrl: string | null;
}

interface CouponOption {
  id: string;
  code: string;
  title: string;
  discountType: "PERCENT" | "FLAT";
  discountValue: number;
  minOrderAmount: number;
  maxDiscountInr: number | null;
  regularOnly: boolean;
  autoApply: boolean;
}

interface DraftOrderTab {
  tabId: string;
  num: number;
  orderType: "DINE_IN" | "TAKEAWAY" | "DELIVERY";
  tableId: string;
  cart: CartItem[];
  customerName: string;
  customerPhone: string;
  isRegularGuest: boolean;
  couponCode: string;
  manualDiscount: string;
  loyaltyBalance: number;
  redeemPoints: number;
  paymentMode: "cash" | "upi" | "card" | "split";
  splitCash: string;
  splitUpi: string;
}

interface ReceiptSnapshot {
  invoiceNo: string;
  orderNo: string;
  dateStr: string;
  tableLabel?: string;
  orderType: string;
  customerName: string;
  customerPhone: string;
  items: Array<{ name: string; qty: number; unitPrice: number; taxRate: number }>;
  subtotal: number;
  tax: number;
  discount: number;
  loyaltyDiscount: number;
  total: number;
  paymentMode: string;
  loyaltyEarned: number;
}

function makeTab(num: number, initialTableId = ""): DraftOrderTab {
  return {
    tabId: `tab-${num}-${Date.now()}`,
    num,
    orderType: "DINE_IN",
    tableId: initialTableId,
    cart: [],
    customerName: "",
    customerPhone: "",
    isRegularGuest: false,
    couponCode: "",
    manualDiscount: "0",
    loyaltyBalance: 0,
    redeemPoints: 0,
    paymentMode: "cash",
    splitCash: "",
    splitUpi: "",
  };
}

const TAX_PRESETS = [
  { label: "GST @ 5%", rate: 5 },
  { label: "GST @ 18%", rate: 18 },
  { label: "Composite", rate: 1 },
  { label: "Don't maintain tax", rate: 0 },
];

function PosContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTableId = searchParams.get("tableId") || "";
  const containerRef = useRef<HTMLDivElement>(null);
  const skipNextSyncRef = useRef(false);
  const [tableSyncStatus, setTableSyncStatus] = useState<"idle" | "saving" | "saved">("idle");

  // Server data
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [tables, setTables] = useState<TableInfo[]>([]);
  const [activeOrders, setActiveOrders] = useState<ActiveOrder[]>([]);
  const [closedOrders, setClosedOrders] = useState<ActiveOrder[]>([]);
  const [coupons, setCoupons] = useState<CouponOption[]>([]);
  const [settings, setSettings] = useState<OutletSettings>({
    loyaltyEnabled: true,
    pointsPer100: 5,
    pointValueInr: 1,
    minRedeemPoints: 50,
    maxDiscountPct: 20,
    defaultGstRate: 5,
    receiptFooter: "Thank you for dining with us! Visit again.",
    printerPaperSize: "3in",
    printerMode: "fast",
    printerExtraLines: 2,
    printerName: "Default Thermal Printer",
    fssaiNumber: null,
    contactPhone: null,
  });
  const [outletProfile, setOutletProfile] = useState<OutletProfile>({
    businessName: "InvoiceDotCom Outlet",
    gstin: null,
    address: null,
    upiId: null,
    logoUrl: null,
  });

  // Workspace view state
  const [viewMode, setViewMode] = useState<"ORDER" | "TABLES">("ORDER");
  const [tabs, setTabs] = useState<DraftOrderTab[]>(() => [makeTab(1, initialTableId)]);
  const [activeTabId, setActiveTabId] = useState<string>("");
  const tabCounterRef = useRef(1);
  const [tableFilter, setTableFilter] = useState<"ALL" | "OCCUPIED" | "EMPTY">("ALL");

  // Menu filters
  const [activeCat, setActiveCat] = useState("ALL");
  const [search, setSearch] = useState("");
  const [showSummaryDetails, setShowSummaryDetails] = useState(false);
  const [showCustomerPop, setShowCustomerPop] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Drawers & modals
  const [showPrinterDrawer, setShowPrinterDrawer] = useState(false);
  const [showClosedDrawer, setShowClosedDrawer] = useState(false);
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [showAddTable, setShowAddTable] = useState(false);
  const [receipt, setReceipt] = useState<ReceiptSnapshot | null>(null);
  const [showSettledModal, setShowSettledModal] = useState(false);
  const [upiModalOpen, setUpiModalOpen] = useState(false);
  const [upiPrintAfter, setUpiPrintAfter] = useState(false);
  const [configuredMethods, setConfiguredMethods] = useState<
    Array<{ id: string; type: string; value: string; isDefault: boolean }>
  >([]);

  // Quick Add Item form
  const [quickName, setQuickName] = useState("");
  const [quickPrice, setQuickPrice] = useState("");
  const [quickTaxInclusive, setQuickTaxInclusive] = useState(true);
  const [quickTaxRate, setQuickTaxRate] = useState(5);
  const [quickFoodType, setQuickFoodType] = useState<"VEG" | "NON_VEG" | "EGG">("VEG");
  const [quickSaving, setQuickSaving] = useState(false);

  // Quick Add / Edit Table form
  const [editingTableId, setEditingTableId] = useState<string | null>(null);
  const [newTableLabel, setNewTableLabel] = useState("");
  const [newTableSeats, setNewTableSeats] = useState(4);

  // Printer draft form
  const [desktopPrinters, setDesktopPrinters] = useState<DesktopPrinterInfo[]>([]);
  const [printerDraft, setPrinterDraft] = useState({
    printerName: "Default Thermal Printer",
    printerPaperSize: "3in" as "2in" | "3in",
    printerMode: "fast" as "fast" | "unicode",
    printerExtraLines: 2,
    isDefault: true,
  });

  useEffect(() => {
    if (showPrinterDrawer && typeof window !== "undefined" && window.idcDesktop?.isDesktop) {
      window.idcDesktop
        .getPrinters()
        .then((list) => setDesktopPrinters(list || []))
        .catch(() => {});
    }
  }, [showPrinterDrawer]);

  const triggerReceiptPrint = useCallback(() => {
    if (typeof window !== "undefined" && window.idcDesktop?.isDesktop) {
      const targetPrinter =
        settings.printerName && settings.printerName !== "Default Thermal Printer"
          ? settings.printerName
          : undefined;
      window.setTimeout(() => {
        void window.idcDesktop?.printSilent({ deviceName: targetPrinter, silent: true });
      }, 220);
      return;
    }
    window.setTimeout(() => window.print(), 220);
  }, [settings.printerName]);

  const activeTab = useMemo(
    () => tabs.find((t) => t.tabId === activeTabId) || tabs[0],
    [tabs, activeTabId]
  );

  const notify = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3000);
  }, []);

  const loadAll = useCallback(async () => {
    const [menuRes, tblRes, ordRes, closedRes, outletRes, loyRes, payRes] = await Promise.all([
      fetch("/api/restaurant/menu", { cache: "no-store" }),
      fetch("/api/restaurant/tables", { cache: "no-store" }),
      fetch("/api/restaurant/orders?status=active", { cache: "no-store" }),
      fetch("/api/restaurant/orders?status=SETTLED", { cache: "no-store" }),
      fetch("/api/restaurant/outlet", { cache: "no-store" }),
      fetch("/api/restaurant/loyalty", { cache: "no-store" }),
      fetch("/api/settings/payment", { cache: "no-store" }),
    ]);

    if (menuRes.ok) {
      const m = await menuRes.json();
      setCategories(m.categories || []);
      setMenuItems((m.items || []).filter((i: MenuItem) => i.inStock));
    }
    if (tblRes.ok) {
      const t = await tblRes.json();
      setTables(t.tables || []);
    }
    if (ordRes.ok) {
      const o = await ordRes.json();
      setActiveOrders(o.orders || []);
    }
    if (closedRes.ok) {
      const c = await closedRes.json();
      setClosedOrders(c.orders || []);
    }
    if (loyRes.ok) {
      const l = await loyRes.json();
      setCoupons(l.coupons || []);
    }
    if (payRes.ok) {
      const p = await payRes.json();
      setConfiguredMethods(p.paymentMethods || []);
      if (p.upiId) {
        setOutletProfile((prev) => ({
          businessName: prev?.businessName || p.businessName || "My Restaurant",
          gstin: prev?.gstin || null,
          address: prev?.address || null,
          upiId: p.upiId,
          logoUrl: prev?.logoUrl || null,
        }));
      }
    }
    if (outletRes.ok) {
      const out = await outletRes.json();
      if (out.profile) {
        setOutletProfile({
          businessName: out.profile.businessName,
          gstin: out.profile.gstin,
          address: out.profile.address,
          upiId: out.profile.upiId,
          logoUrl: out.profile.logoUrl ?? null,
        });
      }
      if (out.settings) {
        const s = out.settings;
        const paper = s.printerPaperSize === "2in" ? "2in" : "3in";
        const mode = s.printerMode === "unicode" ? "unicode" : "fast";
        setSettings({
          loyaltyEnabled: s.loyaltyEnabled ?? true,
          pointsPer100: s.pointsPer100 ?? 5,
          pointValueInr: s.pointValueInr ?? 1,
          minRedeemPoints: s.minRedeemPoints ?? 50,
          maxDiscountPct: s.maxDiscountPct ?? 20,
          defaultGstRate: s.defaultGstRate ?? 5,
          receiptFooter: s.receiptFooter ?? "Thank you for dining with us! Visit again.",
          printerPaperSize: paper,
          printerMode: mode,
          printerExtraLines: s.printerExtraLines ?? 2,
          printerName: s.printerName ?? "Default Thermal Printer",
          fssaiNumber: s.fssaiNumber ?? null,
          contactPhone: s.contactPhone ?? null,
        });
        setPrinterDraft({
          printerName: s.printerName ?? "Default Thermal Printer",
          printerPaperSize: paper,
          printerMode: mode,
          printerExtraLines: s.printerExtraLines ?? 2,
          isDefault: true,
        });
        setQuickTaxRate(s.defaultGstRate ?? 5);
      }
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadAll();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadAll]);

  // Helper to update the active tab
  const patchTab = useCallback(
    (tabId: string, updater: (prev: DraftOrderTab) => DraftOrderTab) => {
      setTabs((prev) => prev.map((t) => (t.tabId === tabId ? updater(t) : t)));
    },
    []
  );

  // Loyalty & Auto-Reward lookup for active tab phone
  const activePhone = activeTab?.customerPhone || "";
  const currentTabIdForEffect = activeTab?.tabId || "";
  useEffect(() => {
    const clean = activePhone.trim();
    if (clean.length < 10 || !currentTabIdForEffect) return;
    const timer = window.setTimeout(async () => {
      const res = await fetch(`/api/restaurant/loyalty?phone=${encodeURIComponent(clean)}`);
      if (res.ok) {
        const d = await res.json();
        const isRegular = Boolean(d.isRegular);
        const eligibleCoupons: CouponOption[] = d.coupons || [];
        const autoCoupon = eligibleCoupons.find((c) => c.autoApply && (!c.regularOnly || isRegular));
        patchTab(currentTabIdForEffect, (prev) => ({
          ...prev,
          loyaltyBalance: d.account?.pointsBalance || 0,
          isRegularGuest: isRegular,
          customerName: prev.customerName || d.account?.name || "",
          couponCode: prev.couponCode || (autoCoupon ? autoCoupon.code : ""),
        }));
      }
    }, 300);
    return () => window.clearTimeout(timer);
  }, [activePhone, currentTabIdForEffect, patchTab]);

  // Active running table order linked to the selected table
  const activeOrderForTable = useMemo(
    () =>
      activeTab.orderType === "DINE_IN" && activeTab.tableId
        ? activeOrders.find((o) => o.tableId === activeTab.tableId) || null
        : null,
    [activeTab.orderType, activeTab.tableId, activeOrders]
  );

  // Items already fired to kitchen (kotBatchNo !== null); kotBatchNo === null live in activeTab.cart
  const sentItems = useMemo(
    () => activeOrderForTable?.items.filter((i) => i.kotBatchNo !== null) || [],
    [activeOrderForTable]
  );

  // Debounced auto-persist of pending table items (kotBatchNo: null) to Neon DB per tableId
  const activeTableIdForSync = activeTab.orderType === "DINE_IN" ? activeTab.tableId : "";
  const activeCartForSync = activeTab.cart;
  const activeCustNameForSync = activeTab.customerName;
  const activeCustPhoneForSync = activeTab.customerPhone;
  const hasExistingTableOrder = Boolean(activeOrderForTable);

  useEffect(() => {
    if (!activeTableIdForSync) return;
    if (skipNextSyncRef.current) {
      skipNextSyncRef.current = false;
      return;
    }
    if (!hasExistingTableOrder && activeCartForSync.length === 0) return;

    const timer = window.setTimeout(async () => {
      setTableSyncStatus("saving");
      try {
        const res = await fetch("/api/restaurant/orders/table", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            tableId: activeTableIdForSync,
            customerName: activeCustNameForSync || null,
            customerPhone: activeCustPhoneForSync || null,
            items: activeCartForSync,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          const syncedOrder: ActiveOrder | null = data.order || null;
          setActiveOrders((prev) => {
            const without = prev.filter((o) => o.tableId !== activeTableIdForSync);
            return syncedOrder ? [syncedOrder, ...without] : without;
          });
          setTables((prev) =>
            prev.map((t) =>
              t.id === activeTableIdForSync
                ? {
                    ...t,
                    status: syncedOrder ? "OCCUPIED" : "FREE",
                    activeOrderId: syncedOrder?.id || null,
                  }
                : t
            )
          );
          setTableSyncStatus("saved");
        }
      } catch {
        setTableSyncStatus("idle");
      }
    }, 350);
    return () => window.clearTimeout(timer);
  }, [
    activeTableIdForSync,
    activeCartForSync,
    activeCustNameForSync,
    activeCustPhoneForSync,
    hasExistingTableOrder,
  ]);

  // Tab live totals for left rail (avoid double-counting kotBatchNo === null items already in tab.cart)
  const getTabTotal = useCallback(
    (tab: DraftOrderTab) => {
      const running =
        tab.orderType === "DINE_IN" && tab.tableId
          ? activeOrders.find((o) => o.tableId === tab.tableId)
          : null;
      const runningSentTotal = (running?.items || [])
        .filter((i) => i.kotBatchNo !== null)
        .reduce((s, i) => s + i.qty * i.unitPrice * (1 + i.taxRate / 100), 0);
      const cartSub = tab.cart.reduce((s, c) => s + c.qty * c.unitPrice, 0);
      const cartTax = tab.cart.reduce((s, c) => s + c.qty * c.unitPrice * (c.taxRate / 100), 0);
      return Math.max(0, runningSentTotal + cartSub + cartTax);
    },
    [activeOrders]
  );

  // Active tab calculations
  const cartSubtotal = activeTab.cart.reduce((s, c) => s + c.qty * c.unitPrice, 0);
  const cartTax = activeTab.cart.reduce(
    (s, c) => s + c.qty * c.unitPrice * (c.taxRate / 100),
    0
  );
  const sentSubtotal = sentItems.reduce((s, i) => s + i.qty * i.unitPrice, 0);
  const sentTax = sentItems.reduce((s, i) => s + i.qty * i.unitPrice * (i.taxRate / 100), 0);
  const combinedSubtotal = sentSubtotal + cartSubtotal;
  const combinedTax = sentTax + cartTax;
  const discNum = Math.max(0, Number(activeTab.manualDiscount) || 0);

  const appliedCoupon = useMemo(() => {
    const code = activeTab.couponCode.trim().toUpperCase();
    if (!code) return null;
    const match = coupons.find((c) => c.code === code);
    if (!match) return null;
    if (combinedSubtotal < match.minOrderAmount) return null;
    if (match.regularOnly && !activeTab.isRegularGuest) return null;
    return match;
  }, [activeTab.couponCode, activeTab.isRegularGuest, combinedSubtotal, coupons]);

  const couponDiscountInr = useMemo(() => {
    if (!appliedCoupon) return 0;
    const raw =
      appliedCoupon.discountType === "PERCENT"
        ? combinedSubtotal * (appliedCoupon.discountValue / 100)
        : appliedCoupon.discountValue;
    const capped = appliedCoupon.maxDiscountInr
      ? Math.min(raw, appliedCoupon.maxDiscountInr)
      : raw;
    return Math.min(capped, Math.max(0, combinedSubtotal - discNum));
  }, [appliedCoupon, combinedSubtotal, discNum]);

  const loyaltyDiscountInr = settings.loyaltyEnabled
    ? Math.min(
        activeTab.redeemPoints * (settings.pointValueInr || 1),
        combinedSubtotal * ((settings.maxDiscountPct || 20) / 100),
        Math.max(0, combinedSubtotal - discNum - couponDiscountInr)
      )
    : 0;
  const finalTotal = Math.max(
    0,
    combinedSubtotal + combinedTax - discNum - couponDiscountInr - loyaltyDiscountInr
  );

  // Filtered menu items (with automatic Best Seller ranking)
  const bestSellerCount = menuItems.filter((i) => i.isBestSeller).length;
  const visibleItems = menuItems
    .filter((it) => {
      if (activeCat === "BEST_SELLERS" && !it.isBestSeller) return false;
      if (activeCat !== "ALL" && activeCat !== "BEST_SELLERS" && it.categoryId !== activeCat) {
        return false;
      }
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return `${it.name} ${it.shortCode || ""}`.toLowerCase().includes(q);
      }
      return true;
    })
    .sort((a, b) => {
      if (activeCat === "BEST_SELLERS") {
        return (a.bestSellerRank ?? 999) - (b.bestSellerRank ?? 999);
      }
      return 0;
    });

  // Filtered tables
  const occupiedCount = tables.filter((t) => t.status === "OCCUPIED" || t.status === "BILL_PRINTED").length;
  const emptyCount = tables.length - occupiedCount;
  const visibleTables = tables.filter((t) => {
    const isOcc = t.status === "OCCUPIED" || t.status === "BILL_PRINTED";
    if (tableFilter === "OCCUPIED") return isOcc;
    if (tableFilter === "EMPTY") return !isOcc;
    return true;
  });

  const addItemToCart = (item: MenuItem) => {
    patchTab(activeTab.tabId, (prev) => {
      const idx = prev.cart.findIndex((c) => c.menuItemId === item.id);
      if (idx >= 0) {
        return {
          ...prev,
          cart: prev.cart.map((c, i) => (i === idx ? { ...c, qty: c.qty + 1 } : c)),
        };
      }
      return {
        ...prev,
        cart: [
          ...prev.cart,
          {
            menuItemId: item.id,
            name: item.name,
            foodType: item.foodType,
            qty: 1,
            unitPrice: item.price,
            taxRate: item.taxRate,
            station: item.kitchenStation,
            note: "",
          },
        ],
      };
    });
  };

  const updateQty = (menuItemId: string, delta: number) => {
    patchTab(activeTab.tabId, (prev) => ({
      ...prev,
      cart: prev.cart
        .map((c) => (c.menuItemId === menuItemId ? { ...c, qty: c.qty + delta } : c))
        .filter((c) => c.qty > 0),
    }));
  };

  const createNewTab = useCallback(
    (orderType: "DINE_IN" | "TAKEAWAY" | "DELIVERY" = "TAKEAWAY") => {
      tabCounterRef.current += 1;
      const nt = makeTab(tabCounterRef.current);
      nt.orderType = orderType;
      setTabs((prev) => [...prev, nt]);
      setActiveTabId(nt.tabId);
      setViewMode("ORDER");
    },
    []
  );

  const switchChannel = (nextType: "DINE_IN" | "TAKEAWAY" | "DELIVERY") => {
    if (nextType === activeTab.orderType) return;

    // Preserve active Dine-In table order by switching/spawning a parallel Takeaway/Delivery tab
    if (activeTab.orderType === "DINE_IN" && activeTab.tableId && nextType !== "DINE_IN") {
      const existing = tabs.find((t) => t.orderType === nextType);
      if (existing) {
        setActiveTabId(existing.tabId);
      } else {
        createNewTab(nextType);
      }
      setViewMode("ORDER");
      return;
    }

    // Preserve active Takeaway/Delivery cart when switching to Dine-In
    if (activeTab.orderType !== "DINE_IN" && activeTab.cart.length > 0 && nextType === "DINE_IN") {
      const existingDineIn = tabs.find((t) => t.orderType === "DINE_IN");
      if (existingDineIn) {
        setActiveTabId(existingDineIn.tabId);
        setViewMode(existingDineIn.tableId ? "ORDER" : "TABLES");
      } else {
        createNewTab("DINE_IN");
        setViewMode("TABLES");
      }
      return;
    }

    patchTab(activeTab.tabId, (p) => ({
      ...p,
      orderType: nextType,
      ...(nextType !== "DINE_IN" ? { tableId: "" } : {}),
    }));
  };

  const closeTab = (tabId: string) => {
    setTabs((prev) => {
      if (prev.length === 1) {
        tabCounterRef.current = 1;
        const fresh = makeTab(1);
        setActiveTabId(fresh.tabId);
        return [fresh];
      }
      const next = prev.filter((t) => t.tabId !== tabId);
      tabCounterRef.current = next.reduce((max, t) => Math.max(max, t.num), 0);
      if (activeTabId === tabId) setActiveTabId(next[0].tabId);
      return next;
    });
  };

  const openTableInPos = useCallback(
    (tblId: string) => {
      const existingOrder = activeOrders.find((o) => o.tableId === tblId);
      const pendingCart: CartItem[] = (existingOrder?.items || [])
        .filter((i) => i.kotBatchNo === null)
        .map((i) => ({
          menuItemId: i.menuItemId || i.id,
          name: i.nameSnapshot,
          foodType: (i.foodType as "VEG" | "NON_VEG" | "EGG") || "VEG",
          qty: i.qty,
          unitPrice: i.unitPrice,
          taxRate: i.taxRate,
          station: i.station || "KITCHEN",
          note: i.note || "",
        }));

      const existingTab = tabs.find((t) => t.orderType === "DINE_IN" && t.tableId === tblId);
      if (existingTab) {
        if (pendingCart.length > 0 && existingTab.cart.length === 0) {
          skipNextSyncRef.current = true;
          patchTab(existingTab.tabId, (prev) => ({
            ...prev,
            cart: pendingCart,
            customerName: prev.customerName || existingOrder?.customerName || "",
            customerPhone: prev.customerPhone || existingOrder?.customerPhone || "",
          }));
        }
        setActiveTabId(existingTab.tabId);
      } else if (activeTab.orderType !== "DINE_IN" && activeTab.cart.length > 0) {
        tabCounterRef.current += 1;
        const nt = makeTab(tabCounterRef.current, tblId);
        nt.customerName = existingOrder?.customerName || "";
        nt.customerPhone = existingOrder?.customerPhone || "";
        nt.cart = pendingCart;
        skipNextSyncRef.current = true;
        setTabs((prev) => [...prev, nt]);
        setActiveTabId(nt.tabId);
      } else {
        skipNextSyncRef.current = true;
        patchTab(activeTab.tabId, (prev) => ({
          ...prev,
          orderType: "DINE_IN",
          tableId: tblId,
          cart: pendingCart,
          customerName: existingOrder?.customerName || "",
          customerPhone: existingOrder?.customerPhone || "",
        }));
      }
      setTableSyncStatus(existingOrder ? "saved" : "idle");
      setViewMode("ORDER");
    },
    [activeOrders, activeTab.cart.length, activeTab.orderType, activeTab.tabId, patchTab, tabs]
  );

  const handleTransferTable = async (toTableId: string) => {
    if (!activeOrderForTable || !toTableId) return;
    setBusy(true);
    try {
      const res = await fetch("/api/restaurant/orders/table", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: activeOrderForTable.id, toTableId }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Could not move table");
      }
      skipNextSyncRef.current = true;
      patchTab(activeTab.tabId, (prev) => ({ ...prev, tableId: toTableId }));
      await loadAll();
      const targetLabel = tables.find((t) => t.id === toTableId)?.label || "new table";
      notify(`Order moved to ${targetLabel}`);
    } catch (e) {
      notify(e instanceof Error ? e.message : "Table move failed");
    } finally {
      setBusy(false);
    }
  };

  const handleQuickAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const priceNum = Number(quickPrice);
    if (!quickName.trim() || !Number.isFinite(priceNum) || priceNum <= 0) {
      notify("Enter item name and valid price");
      return;
    }
    setQuickSaving(true);
    try {
      const res = await fetch("/api/restaurant/menu/quick", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: quickName.trim(),
          salePrice: priceNum,
          taxInclusive: quickTaxInclusive,
          taxRate: quickTaxRate,
          foodType: quickFoodType,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Could not add item");
      }
      const data = await res.json();
      const created: MenuItem = data.item;
      setMenuItems((prev) => [...prev, created]);
      if (created.categoryId && !categories.some((c) => c.id === created.categoryId)) {
        await loadAll();
      }
      addItemToCart(created);
      setQuickName("");
      setQuickPrice("");
      setShowQuickAdd(false);
      notify(`${created.name} added to menu & bill!`);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Quick add failed");
    } finally {
      setQuickSaving(false);
    }
  };

  const handleQuickAddTable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTableLabel.trim()) return;
    const res = await fetch("/api/restaurant/tables", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        areaId: "AUTO",
        label: newTableLabel.trim(),
        capacity: newTableSeats,
      }),
    });
    if (res.ok) {
      setNewTableLabel("");
      setShowAddTable(false);
      await loadAll();
      notify("Table added!");
    } else {
      notify("Could not add table");
    }
  };

  const handleSavePrinter = async () => {
    const res = await fetch("/api/restaurant/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        printerName: printerDraft.printerName,
        printerPaperSize: printerDraft.printerPaperSize,
        printerMode: printerDraft.printerMode,
        printerExtraLines: printerDraft.printerExtraLines,
      }),
    });
    if (res.ok) {
      setSettings((prev) => ({
        ...prev,
        printerName: printerDraft.printerName,
        printerPaperSize: printerDraft.printerPaperSize,
        printerMode: printerDraft.printerMode,
        printerExtraLines: printerDraft.printerExtraLines,
      }));
      setShowPrinterDrawer(false);
      notify("Printer preferences saved!");
    }
  };

  const handleFireKot = async () => {
    if (activeTab.cart.length === 0) return;
    setBusy(true);
    try {
      if (activeOrderForTable) {
        // Ensure latest pending cart is synced to DB first, then convert pending rows to KOT
        if (activeTab.orderType === "DINE_IN" && activeTab.tableId) {
          await fetch("/api/restaurant/orders/table", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              tableId: activeTab.tableId,
              customerName: activeTab.customerName || null,
              customerPhone: activeTab.customerPhone || null,
              items: activeTab.cart,
            }),
          });
        }
        const res = await fetch(`/api/restaurant/orders/${activeOrderForTable.id}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "kot",
            items: activeTab.orderType === "DINE_IN" && activeTab.tableId ? [] : activeTab.cart,
          }),
        });
        if (!res.ok) throw new Error("Failed to send KOT");
        notify(`KOT sent for ${activeOrderForTable.orderNo}`);
      } else {
        const res = await fetch("/api/restaurant/orders", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orderType: activeTab.orderType,
            tableId: activeTab.orderType === "DINE_IN" ? activeTab.tableId || null : null,
            customerName: activeTab.customerName || null,
            customerPhone: activeTab.customerPhone || null,
            items: activeTab.cart,
            fireKot: true,
          }),
        });
        if (!res.ok) throw new Error("Failed to create order");
        const data = await res.json();
        notify(`Order ${data.order.orderNo} sent to Kitchen!`);
      }
      skipNextSyncRef.current = true;
      patchTab(activeTab.tabId, (p) => ({ ...p, cart: [] }));
      await loadAll();
    } catch (e) {
      notify(e instanceof Error ? e.message : "KOT failed");
    } finally {
      setBusy(false);
    }
  };

  const handleSettle = async (printAfter: boolean) => {
    if (!activeOrderForTable && activeTab.cart.length === 0) return;
    setBusy(true);
    try {
      const snapshotItems = [
        ...sentItems.map((i) => ({
          name: i.nameSnapshot,
          qty: i.qty,
          unitPrice: i.unitPrice,
          taxRate: i.taxRate,
        })),
        ...activeTab.cart.map((c) => ({
          name: c.name,
          qty: c.qty,
          unitPrice: c.unitPrice,
          taxRate: c.taxRate,
        })),
      ];
      const tableLabel = tables.find((t) => t.id === activeTab.tableId)?.label;

      let targetOrderId = activeOrderForTable?.id;
      if (!targetOrderId) {
        const createRes = await fetch("/api/restaurant/orders", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orderType: activeTab.orderType,
            tableId: activeTab.orderType === "DINE_IN" ? activeTab.tableId || null : null,
            customerName: activeTab.customerName || null,
            customerPhone: activeTab.customerPhone || null,
            items: activeTab.cart,
            fireKot: false,
          }),
        });
        if (!createRes.ok) throw new Error("Could not create bill");
        const created = await createRes.json();
        targetOrderId = created.order.id;
      } else if (activeTab.orderType === "DINE_IN" && activeTab.tableId) {
        await fetch("/api/restaurant/orders/table", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            tableId: activeTab.tableId,
            customerName: activeTab.customerName || null,
            customerPhone: activeTab.customerPhone || null,
            items: activeTab.cart,
          }),
        });
      } else if (activeTab.cart.length > 0) {
        await fetch(`/api/restaurant/orders/${targetOrderId}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "kot", items: activeTab.cart }),
        });
      }

      const settleRes = await fetch(`/api/restaurant/orders/${targetOrderId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "settle",
          paymentMode: activeTab.paymentMode,
          splitCashAmount: activeTab.paymentMode === "split" ? Number(activeTab.splitCash) || 0 : 0,
          splitUpiAmount: activeTab.paymentMode === "split" ? Number(activeTab.splitUpi) || 0 : 0,
          discountAmount: discNum,
          couponCode: appliedCoupon?.code || null,
          redeemPoints: activeTab.redeemPoints,
          customerName:
            activeTab.customerName.trim() ||
            activeOrderForTable?.customerName ||
            (tableLabel ? `Table ${tableLabel}` : "Walk-in Guest"),
          customerPhone: activeTab.customerPhone.trim() || activeOrderForTable?.customerPhone || "",
        }),
      });
      if (!settleRes.ok) throw new Error("Settlement failed");
      const settled = await settleRes.json();

      const snap: ReceiptSnapshot = {
        invoiceNo: settled.invoice.invoiceNo,
        orderNo: settled.order.orderNo,
        dateStr: new Date().toLocaleString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }),
        tableLabel,
        orderType: activeTab.orderType,
        customerName: settled.order.customerName || "Walk-in Guest",
        customerPhone: settled.order.customerPhone || "",
        items: snapshotItems,
        subtotal: combinedSubtotal,
        tax: combinedTax,
        discount: discNum,
        loyaltyDiscount: settled.order.loyaltyDiscount || 0,
        total: settled.order.grandTotal,
        paymentMode: activeTab.paymentMode,
        loyaltyEarned: settled.order.loyaltyPointsEarned || 0,
      };
      setReceipt(snap);

      // Reset current tab cleanly
      patchTab(activeTab.tabId, () => makeTab(activeTab.num));
      await loadAll();

      if (printAfter) {
        triggerReceiptPrint();
      } else {
        setShowSettledModal(true);
      }
    } catch (e) {
      notify(e instanceof Error ? e.message : "Settlement error");
    } finally {
      setBusy(false);
    }
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      void containerRef.current?.requestFullscreen?.();
      setIsFullscreen(true);
    } else {
      void document.exitFullscreen?.();
      setIsFullscreen(false);
    }
  };

  const reprintClosedOrder = (o: ActiveOrder) => {
    setReceipt({
      invoiceNo: o.orderNo,
      orderNo: o.orderNo,
      dateStr: new Date(o.settledAt || o.createdAt).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
      tableLabel: o.table?.label,
      orderType: o.orderType,
      customerName: o.customerName || "Walk-in Guest",
      customerPhone: o.customerPhone || "",
      items: o.items.map((i) => ({
        name: i.nameSnapshot,
        qty: i.qty,
        unitPrice: i.unitPrice,
        taxRate: i.taxRate,
      })),
      subtotal: o.subtotal,
      tax: o.taxAmount,
      discount: o.discountAmount || 0,
      loyaltyDiscount: o.loyaltyDiscount || 0,
      total: o.grandTotal,
      paymentMode: o.paymentMode || "cash",
      loyaltyEarned: 0,
    });
    triggerReceiptPrint();
  };

  return (
    <div
      ref={containerRef}
      className="min-h-screen bg-[#fbfaf7] flex flex-col"
    >
      {/* Dedicated Thermal Receipt Print Styles */}
      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          #idc-thermal-receipt, #idc-thermal-receipt * { visibility: visible !important; }
          #idc-thermal-receipt {
            display: block !important;
            position: fixed !important;
            left: 0; top: 0;
            width: ${settings.printerPaperSize === "2in" ? "58mm" : "80mm"} !important;
            padding: 8px 6px !important;
            background: #ffffff !important;
            color: #000000 !important;
            font-family: ${settings.printerMode === "unicode" ? "sans-serif" : "'Courier New', monospace"} !important;
            font-size: ${settings.printerPaperSize === "2in" ? "11px" : "12px"} !important;
            box-shadow: none !important;
          }
        }
      `}</style>

      {/* Hidden Thermal Receipt Printable Container */}
      {receipt && (
        <div id="idc-thermal-receipt" className="hidden print:block">
          <div style={{ textAlign: "center", borderBottom: "1px dashed #222", paddingBottom: 8 }}>
            {outletProfile.logoUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={outletProfile.logoUrl}
                alt={outletProfile.businessName}
                style={{
                  maxHeight: 52,
                  maxWidth: "75%",
                  objectFit: "contain",
                  margin: "0 auto 6px auto",
                  display: "block",
                }}
              />
            )}
            <div style={{ fontWeight: 800, fontSize: 15, letterSpacing: "0.02em" }}>
              {outletProfile.businessName}
            </div>
            {outletProfile.address && (
              <div style={{ fontSize: 10, marginTop: 2, lineHeight: 1.35 }}>
                {outletProfile.address}
              </div>
            )}
            <div
              style={{
                fontSize: 9.5,
                marginTop: 4,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 1,
              }}
            >
              {settings.contactPhone && <div>Ph: {settings.contactPhone}</div>}
              {outletProfile.gstin && <div>GSTIN: {outletProfile.gstin}</div>}
              {settings.fssaiNumber && <div>FSSAI: {settings.fssaiNumber}</div>}
            </div>
          </div>
          <div style={{ padding: "6px 0", borderBottom: "1px dashed #222", fontSize: 10 }}>
            <div>Bill: {receipt.invoiceNo} ({receipt.orderType.replace("_", " ")})</div>
            {receipt.tableLabel && <div>Table: {receipt.tableLabel}</div>}
            <div>Date: {receipt.dateStr}</div>
            <div>Guest: {receipt.customerName}</div>
          </div>
          <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 6, fontSize: 11 }}>
            <thead>
              <tr style={{ borderBottom: "1px solid #222" }}>
                <th style={{ textAlign: "left" }}>Item</th>
                <th style={{ textAlign: "center" }}>Qty</th>
                <th style={{ textAlign: "right" }}>Amt</th>
              </tr>
            </thead>
            <tbody>
              {receipt.items.map((it, i) => (
                <tr key={i}>
                  <td style={{ padding: "3px 0" }}>{it.name}</td>
                  <td style={{ textAlign: "center" }}>{it.qty}</td>
                  <td style={{ textAlign: "right" }}>{(it.qty * it.unitPrice).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div style={{ borderTop: "1px dashed #222", marginTop: 6, paddingTop: 6, fontSize: 11 }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>Subtotal</span><span>₹{receipt.subtotal.toFixed(2)}</span>
            </div>
            {receipt.discount > 0 && (
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>Discount</span><span>-₹{receipt.discount.toFixed(2)}</span>
              </div>
            )}
            {receipt.loyaltyDiscount > 0 && (
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>Loyalty Saved</span><span>-₹{receipt.loyaltyDiscount.toFixed(2)}</span>
              </div>
            )}
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>GST</span><span>₹{receipt.tax.toFixed(2)}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 800, fontSize: 14, marginTop: 4 }}>
              <span>TOTAL</span><span>₹{receipt.total.toFixed(2)}</span>
            </div>
            <div style={{ fontSize: 10, marginTop: 2 }}>
              Paid via: {receipt.paymentMode.toUpperCase()}
            </div>
          </div>
          <div style={{ textAlign: "center", borderTop: "1px dashed #222", marginTop: 8, paddingTop: 6, fontSize: 10 }}>
            <div>{settings.receiptFooter || "Thank you for dining with us!"}</div>
            <div style={{ marginTop: 4, fontWeight: 700, fontSize: 10 }}>
              Powered by InvoiceDotCom (IDC)
            </div>
            <div style={{ marginTop: 2, fontWeight: 800, fontSize: 10, letterSpacing: "0.08em" }}>
              SAVERA GRAPHICS
            </div>
            <div style={{ fontSize: 8, letterSpacing: "0.06em", marginTop: 1 }}>
              A SINDHURA GROUP COMPANY
            </div>
          </div>
          {Array.from({ length: settings.printerExtraLines }).map((_, idx) => (
            <div key={idx} style={{ height: 14 }} />
          ))}
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-[60] px-4 py-2.5 rounded-2xl bg-[#100f23] text-white text-xs font-semibold border border-[#c99b3b]/40 shadow-2xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#d4a84b]" /> {toast}
        </div>
      )}

      {/* Minimal Royal Top Bar */}
      <header className="h-14 px-4 sm:px-5 bg-white border-b border-[#e6e0d4] flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#161332] to-[#4f28c9] text-[#f3d893] flex items-center justify-center shadow-sm">
            <Crown className="w-4 h-4" />
          </span>
          <div>
            <h1 className="font-heading text-base font-extrabold text-[#100f23] leading-none">
              Add Order
            </h1>
            <p className="text-[10.5px] font-semibold text-[#7a7468] mt-0.5 hidden sm:block">
              {outletProfile.businessName} · IDC Restaurant OS
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowClosedDrawer(true)}
            className="h-8.5 px-3.5 rounded-xl border border-[#dfd9cb] bg-[#fbfaf7] hover:bg-[#f2efe8] text-xs font-bold text-[#1d1b31] transition cursor-pointer flex items-center gap-1.5"
          >
            <Clock className="w-3.5 h-3.5 text-[#c99b3b]" />
            <span>Closed Orders</span>
          </button>
          <button
            onClick={() => setShowPrinterDrawer(true)}
            title="Printer Setup"
            className="h-8.5 w-8.5 rounded-xl border border-[#dfd9cb] bg-white hover:bg-[#f3f0e9] text-[#322f47] flex items-center justify-center cursor-pointer transition"
          >
            <Settings className="w-4 h-4" />
          </button>
          <button
            onClick={toggleFullscreen}
            title="Toggle Fullscreen"
            className="h-8.5 w-8.5 rounded-xl border border-[#dfd9cb] bg-white hover:bg-[#f3f0e9] text-[#322f47] hidden sm:flex items-center justify-center cursor-pointer transition"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
          <button
            onClick={() => router.push("/dashboard")}
            title="Exit POS"
            className="h-8.5 w-8.5 rounded-xl hover:bg-rose-50 text-[#5a5449] hover:text-rose-600 flex items-center justify-center cursor-pointer transition"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>
      </header>

      {/* Main 3-Column Royal Workspace */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-[640px] pb-20 lg:pb-0">
        {/* LEFT VERTICAL ORDER TAB RAIL (horizontal scroll strip on mobile/tablet) */}
        <aside className="lg:w-[92px] bg-[#fbfaf7] border-b lg:border-b-0 lg:border-r border-[#e6e0d4] p-2.5 lg:pb-14 flex lg:flex-col items-center gap-2 overflow-x-auto lg:overflow-x-visible shrink-0 no-scrollbar">
          <div className="flex lg:flex-col items-center gap-2 lg:w-full">
            {/* TABLES Toggle Tile */}
            <button
              onClick={() => setViewMode(viewMode === "TABLES" ? "ORDER" : "TABLES")}
              className={`w-[72px] shrink-0 py-2.5 rounded-2xl border text-[10px] font-extrabold uppercase tracking-wider flex flex-col items-center justify-center gap-1 transition cursor-pointer ${
                viewMode === "TABLES"
                  ? "bg-[#100f23] text-[#f3d893] border-[#100f23] shadow-md"
                  : "bg-white text-[#322f47] border-[#dfd9cb] hover:border-[#4f28c9]"
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
              <span>Tables</span>
            </button>

            <div className="hidden lg:block w-10 h-px bg-[#e6e0d4] my-0.5" />

            {/* Live Running Tables from Global DB */}
            {activeOrders
              .filter((o) => o.tableId)
              .map((ord) => {
                const isTableActive =
                  viewMode === "ORDER" &&
                  activeTab.orderType === "DINE_IN" &&
                  activeTab.tableId === ord.tableId;
                const displayTotal = isTableActive
                  ? combinedSubtotal + combinedTax
                  : ord.grandTotal;
                return (
                  <button
                    key={ord.id}
                    type="button"
                    onClick={() => openTableInPos(ord.tableId!)}
                    className={`w-[72px] shrink-0 rounded-2xl border p-2 text-center cursor-pointer transition relative ${
                      isTableActive
                        ? "bg-amber-50 border-[#c99b3b] shadow-sm"
                        : "bg-white border-amber-200 hover:border-[#c99b3b]"
                    }`}
                  >
                    <div className="flex items-center justify-center gap-1 text-[11px] font-extrabold text-[#100f23] truncate">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                      <span className="truncate">{ord.table?.label || "Tbl"}</span>
                    </div>
                    <div className="text-[10.5px] font-bold text-[#9e7724] tabular-nums mt-0.5">
                      ₹{displayTotal.toFixed(0)}
                    </div>
                  </button>
                );
              })}

            {/* Parallel Draft Order Tabs (hide tabs already represented by a running table pill) */}
            {tabs
              .filter(
                (tab) =>
                  !(
                    tab.orderType === "DINE_IN" &&
                    tab.tableId &&
                    activeOrders.some((o) => o.tableId === tab.tableId)
                  )
              )
              .map((tab) => {
              const isSelected = viewMode === "ORDER" && tab.tabId === activeTab.tabId;
              const liveTotal = getTabTotal(tab);
              return (
                <div
                  key={tab.tabId}
                  onClick={() => {
                    setActiveTabId(tab.tabId);
                    setViewMode("ORDER");
                  }}
                  className={`w-[72px] shrink-0 rounded-2xl border p-2 text-center cursor-pointer transition relative ${
                    isSelected
                      ? "bg-[#f3f0ff] border-[#4f28c9] shadow-sm"
                      : "bg-white border-[#dfd9cb] hover:border-[#b7ad99]"
                  }`}
                >
                  <div className="text-[10px] font-extrabold text-[#100f23] truncate">
                    {tab.orderType === "TAKEAWAY"
                      ? `Take #${tab.num}`
                      : tab.orderType === "DELIVERY"
                      ? `Del #${tab.num}`
                      : `#${tab.num}`}
                  </div>
                  <div className="text-[10.5px] font-bold text-[#4f28c9] tabular-nums mt-0.5">
                    ₹{liveTotal.toFixed(0)}
                  </div>
                  {isSelected && (tabs.length > 1 || tab.cart.length > 0) && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        closeTab(tab.tabId);
                      }}
                      className="mt-1.5 w-full py-0.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-[9px] font-extrabold text-rose-600 uppercase tracking-wide cursor-pointer"
                    >
                      × Close
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {/* Add New Parallel Takeaway / Counter Order Tab */}
          <button
            onClick={() => createNewTab("TAKEAWAY")}
            title="New Parallel Takeaway / Counter Bill"
            className="w-[72px] py-2 shrink-0 rounded-2xl border border-dashed border-[#c99b3b] bg-[#f3f0ff] hover:bg-[#faf3e0] text-[#100f23] flex flex-col items-center justify-center gap-0.5 cursor-pointer transition"
          >
            <Plus className="w-4 h-4" />
            <span className="text-[9px] font-extrabold uppercase tracking-wide">Takeaway</span>
          </button>
        </aside>

        {/* CENTER WORKSPACE (TABLES OR MENU GRID) */}
        <main className="flex-1 p-4 sm:p-5 flex flex-col justify-between gap-5 overflow-y-auto">
          {viewMode === "TABLES" ? (
            <div className="space-y-4">
              {/* Filter Pills */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex p-1 rounded-2xl bg-[#f3f0e9] border border-[#e6e0d4]">
                  {(
                    [
                      { key: "ALL", label: `All (${tables.length})` },
                      { key: "OCCUPIED", label: `Occupied (${occupiedCount})` },
                      { key: "EMPTY", label: `Empty (${emptyCount})` },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.key}
                      onClick={() => setTableFilter(f.key)}
                      className={`px-4 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                        tableFilter === f.key
                          ? "bg-white text-[#4f28c9] shadow-xs"
                          : "text-[#5a5449] hover:text-[#100f23]"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
                <button
                  onClick={() => setShowAddTable(true)}
                  className="h-9 px-3.5 rounded-xl bg-[#100f23] text-[#f3d893] text-xs font-bold flex items-center gap-1.5 cursor-pointer hover:opacity-95"
                >
                  <Plus className="w-3.5 h-3.5" /> New Table
                </button>
              </div>

              {/* Clean Table Grid with dashed + Add Table card */}
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3">
                {visibleTables.map((t) => {
                  const isOcc = t.status === "OCCUPIED" || t.status === "BILL_PRINTED";
                  const liveOrd = activeOrders.find((o) => o.tableId === t.id);
                  const isSelectedTbl =
                    activeTab.orderType === "DINE_IN" && activeTab.tableId === t.id;
                  const liveGrand = liveOrd
                    ? isSelectedTbl
                      ? combinedSubtotal + combinedTax
                      : liveOrd.grandTotal
                    : t.activeOrder?.grandTotal || 0;
                  const liveItemCount = liveOrd
                    ? isSelectedTbl
                      ? sentItems.reduce((s, i) => s + i.qty, 0) +
                        activeTab.cart.reduce((s, c) => s + c.qty, 0)
                      : liveOrd.items.reduce((s, i) => s + i.qty, 0)
                    : 0;
                  return (
                    <button
                      key={t.id}
                      onClick={() => openTableInPos(t.id)}
                      className={`rounded-2xl border p-4 text-left transition cursor-pointer flex flex-col justify-between min-h-[118px] ${
                        isOcc
                          ? `bg-gradient-to-br from-indigo-50 to-violet-50 border-indigo-400 text-slate-900 shadow-sm ${
                              isSelectedTbl ? "ring-2 ring-[#4f28c9]" : "ring-1 ring-indigo-500/15"
                            }`
                          : `bg-white border-slate-200 hover:border-indigo-400 text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.03)] ${
                              isSelectedTbl ? "ring-2 ring-[#4f28c9]" : ""
                            }`
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-heading text-base font-extrabold truncate">{t.label}</span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span
                            className={`text-[9.5px] font-bold uppercase px-2 py-0.5 rounded-full ${
                              isOcc
                                ? "bg-[#100f23] text-[#f3d893]"
                                : "bg-emerald-50 text-emerald-700 border border-emerald-200/70"
                            }`}
                          >
                            {isOcc ? "Running" : "Free"}
                          </span>
                          <span
                            role="button"
                            tabIndex={0}
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingTableId(t.id);
                              setNewTableLabel(t.label);
                              setNewTableSeats(t.capacity || 4);
                              setShowAddTable(true);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.stopPropagation();
                                setEditingTableId(t.id);
                                setNewTableLabel(t.label);
                                setNewTableSeats(t.capacity || 4);
                                setShowAddTable(true);
                              }
                            }}
                            title="Edit Table"
                            className="w-6 h-6 rounded-lg border border-slate-200 bg-white hover:border-[#4f28c9] text-slate-500 hover:text-[#4f28c9] flex items-center justify-center transition"
                          >
                            <Pencil className="w-3 h-3" />
                          </span>
                        </div>
                      </div>
                      <div className="mt-3">
                        {isOcc && (liveOrd || t.activeOrder) ? (
                          <div className="space-y-0.5">
                            <div className="font-heading text-lg font-extrabold text-indigo-700 tabular-nums">
                              ₹{liveGrand.toFixed(2)}
                            </div>
                            <div className="text-[10.5px] font-semibold text-slate-500">
                              {liveItemCount} item{liveItemCount === 1 ? "" : "s"}
                              {liveOrd?.orderNo ? ` · ${liveOrd.orderNo}` : ""}
                            </div>
                          </div>
                        ) : (
                          <div className="text-xs text-[#7a7468] font-semibold">
                            {t.capacity} Seats · Tap to bill
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}

                {/* Dashed Add Table Tile */}
                <button
                  onClick={() => {
                    setEditingTableId(null);
                    setNewTableLabel("");
                    setNewTableSeats(4);
                    setShowAddTable(true);
                  }}
                  className="rounded-2xl border-2 border-dashed border-[#c99b3b]/50 bg-white/70 hover:bg-[#f3f0ff] hover:border-[#c99b3b] min-h-[118px] flex flex-col items-center justify-center gap-2 text-[#4f28c9] transition cursor-pointer"
                >
                  <span className="w-9 h-9 rounded-full border-2 border-[#4f28c9] flex items-center justify-center">
                    <Plus className="w-4.5 h-4.5" />
                  </span>
                  <span className="text-xs font-extrabold">Add Table</span>
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="space-y-3.5">
                {/* Search + Category Pills */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                  <div className="relative flex-1 max-w-md">
                    <Search className="w-4 h-4 text-[#7a7468] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Search dish or code..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      className="w-full h-10 pl-9 pr-3 rounded-2xl border border-[#e6e0d4] bg-white text-xs sm:text-sm text-[#100f23] focus:border-[#4f28c9] focus:outline-none"
                    />
                  </div>
                  <div className="flex gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
                    <button
                      onClick={() => setActiveCat("ALL")}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer transition ${
                        activeCat === "ALL"
                          ? "bg-[#100f23] text-[#f3d893]"
                          : "bg-white border border-[#e6e0d4] text-[#5a5449] hover:border-[#4f28c9]"
                      }`}
                    >
                      All Items
                    </button>
                    {bestSellerCount > 0 && (
                      <button
                        onClick={() => setActiveCat("BEST_SELLERS")}
                        className={`px-3.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap cursor-pointer transition ${
                          activeCat === "BEST_SELLERS"
                            ? "bg-gradient-to-r from-[#161332] to-[#4f28c9] text-[#f3d893] shadow-sm"
                            : "bg-violet-50 border border-violet-200 text-violet-700 hover:bg-violet-100/80"
                        }`}
                      >
                        ★ Best Sellers ({bestSellerCount})
                      </button>
                    )}
                    {categories.map((c) => (
                      <button
                        key={c.id}
                        onClick={() => setActiveCat(c.id)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer transition ${
                          activeCat === c.id
                            ? "bg-[#100f23] text-[#f3d893]"
                            : "bg-white border border-[#e6e0d4] text-[#5a5449] hover:border-[#4f28c9]"
                        }`}
                      >
                        {c.name}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Clean Dish Cards + Inline Qty Stepper + Quick Add Item Card */}
                <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
                  {visibleItems.map((item) => {
                    const inCart = activeTab.cart.find((c) => c.menuItemId === item.id);
                    return (
                      <div
                        key={item.id}
                        onClick={() => addItemToCart(item)}
                        className={`group rounded-2xl border overflow-hidden cursor-pointer transition flex flex-col justify-between min-h-[138px] ${
                          inCart
                            ? "bg-[#f3f0ff] border-[#4f28c9] ring-1 ring-[#4f28c9]/20 shadow-sm"
                            : "bg-white border-[#e6e0d4] hover:border-[#4f28c9]/70 hover:shadow-sm"
                        }`}
                      >
                        {/* Top Visual Strip with Dish Photo, Veg Indicator & Inline Stepper */}
                        <div className="relative h-20 px-2.5 pt-2.5 bg-gradient-to-br from-[#fbfaf7] to-[#f3f0ff] flex items-start justify-between overflow-hidden">
                          {item.imageUrl && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={item.imageUrl}
                              alt={item.name}
                              className="absolute inset-0 w-full h-full object-cover"
                            />
                          )}
                          <span
                            className={`relative z-10 w-3.5 h-3.5 rounded-[3px] border flex items-center justify-center bg-white shadow-xs ${
                              item.foodType === "NON_VEG"
                                ? "border-rose-600"
                                : item.foodType === "EGG"
                                ? "border-amber-600"
                                : "border-emerald-600"
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                item.foodType === "NON_VEG"
                                  ? "bg-rose-600"
                                  : item.foodType === "EGG"
                                  ? "bg-amber-600"
                                  : "bg-emerald-600"
                              }`}
                            />
                          </span>

                          {inCart ? (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className="relative z-10 flex items-center gap-1 bg-white/95 rounded-xl border border-[#4f28c9]/30 px-1.5 py-0.5 shadow-sm"
                            >
                              <button
                                onClick={() => updateQty(item.id, -1)}
                                className="w-5 h-5 flex items-center justify-center text-[#4f28c9] cursor-pointer"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="text-xs font-extrabold text-[#100f23] w-4 text-center tabular-nums">
                                {inCart.qty}
                              </span>
                              <button
                                onClick={() => updateQty(item.id, 1)}
                                className="w-5 h-5 flex items-center justify-center text-[#4f28c9] cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                          ) : !item.imageUrl ? (
                            <UtensilsCrossed className="relative z-10 w-4 h-4 text-[#b7ad99] group-hover:text-[#4f28c9] transition" />
                          ) : null}
                        </div>

                        <div className="p-3 flex-1 flex flex-col justify-between gap-1.5">
                          <div>
                            {item.isBestSeller && (
                              <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-violet-50 border border-violet-200 text-violet-700 text-[9.5px] font-extrabold mb-1">
                                ★ Best Seller{item.bestSellerRank ? ` #${item.bestSellerRank}` : ""}
                              </span>
                            )}
                            <div className="text-xs sm:text-[13px] font-bold text-[#100f23] leading-snug line-clamp-2">
                              {item.name}
                            </div>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="font-heading text-sm font-extrabold text-[#4f28c9] tabular-nums">
                              ₹{item.price.toFixed(2)}
                            </span>
                            {item.taxRate > 0 && (
                              <span className="text-[10px] font-semibold text-[#878073]">
                                +{item.taxRate}% GST
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {/* Dashed Quick Add Item Card */}
                  <button
                    onClick={() => setShowQuickAdd(true)}
                    className="rounded-2xl border-2 border-dashed border-[#c99b3b]/60 bg-white/75 hover:bg-[#f3f0ff] hover:border-[#c99b3b] min-h-[138px] p-4 flex flex-col items-center justify-center gap-2 text-[#4f28c9] transition cursor-pointer"
                  >
                    <span className="w-10 h-10 rounded-full border-2 border-[#4f28c9] flex items-center justify-center">
                      <Plus className="w-5 h-5" />
                    </span>
                    <span className="text-xs font-extrabold">Quick Add Item</span>
                  </button>
                </div>
              </div>

              {/* 10-Second Menu Setup Dock — auto-hides once > 5 items */}
              {menuItems.length <= 5 && (
                <section className="rounded-2xl bg-white border border-[#e6e0d4] p-4 shadow-xs">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-xs sm:text-sm font-extrabold text-[#100f23]">
                      Set up your menu in 10 seconds
                    </h3>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#c99b3b]">
                      Quick Start
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <Link
                      href="/restaurant/menu?import=1"
                      className="flex items-center gap-3 p-3 rounded-xl border border-[#e6e0d4] bg-[#fbfaf7] hover:border-[#4f28c9] transition"
                    >
                      <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#161332] to-[#4f28c9] text-[#f3d893] flex items-center justify-center shrink-0">
                        <FileSpreadsheet className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold text-[#100f23]">Import Menu</div>
                        <div className="text-[10.5px] text-[#7a7468] truncate">Upload CSV, JSON or paste list</div>
                      </div>
                    </Link>
                    <button
                      onClick={() => setShowQuickAdd(true)}
                      className="flex items-center gap-3 p-3 rounded-xl border border-[#e6e0d4] bg-[#fbfaf7] hover:border-[#c99b3b] transition text-left cursor-pointer"
                    >
                      <span className="w-9 h-9 rounded-xl bg-[#f3f0ff] text-[#4f28c9] border border-[#4f28c9]/20 flex items-center justify-center shrink-0">
                        <Plus className="w-4.5 h-4.5" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold text-[#100f23]">Quick Add Item</div>
                        <div className="text-[10.5px] text-[#7a7468] truncate">Add a dish &amp; bill immediately</div>
                      </div>
                    </button>
                  </div>
                </section>
              )}
            </>
          )}
        </main>

        {/* RIGHT STICKY ORDER SUMMARY PANEL */}
        <aside
          id="pos-order-summary"
          className="w-full lg:w-[370px] xl:w-[395px] bg-white border-t lg:border-t-0 lg:border-l border-[#e6e0d4] flex flex-col justify-between shrink-0"
        >
          <div className="p-4 space-y-3.5 flex-1 flex flex-col">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#7a7468]">
                Order Summary
              </span>
              {activeTab.cart.length > 0 && (
                <button
                  onClick={() => patchTab(activeTab.tabId, (p) => ({ ...p, cart: [] }))}
                  className="text-[11px] font-bold text-rose-500 hover:underline cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>

            {/* Channel Segmented Tabs */}
            <div className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-[#f3f0e9] border border-[#e6e0d4]">
              {(
                [
                  { id: "DINE_IN", label: "Dine-In", icon: UtensilsCrossed },
                  { id: "TAKEAWAY", label: "Takeaway", icon: ShoppingBag },
                  { id: "DELIVERY", label: "Delivery", icon: Bike },
                ] as const
              ).map((ch) => {
                const Icon = ch.icon;
                const active = activeTab.orderType === ch.id;
                return (
                  <button
                    key={ch.id}
                    onClick={() => switchChannel(ch.id)}
                    className={`h-9 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                      active
                        ? "bg-white text-[#4f28c9] shadow-xs"
                        : "text-[#5a5449] hover:text-[#100f23]"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{ch.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Compact Table + Customer Pickers */}
            <div className="grid grid-cols-2 gap-2 relative">
              {activeTab.orderType === "DINE_IN" ? (
                <select
                  value={activeTab.tableId}
                  onChange={(e) => {
                    const nextTbl = e.target.value;
                    if (nextTbl) {
                      openTableInPos(nextTbl);
                    } else {
                      patchTab(activeTab.tabId, (p) => ({ ...p, tableId: "" }));
                    }
                  }}
                  className="h-9.5 px-2.5 rounded-xl border border-[#e6e0d4] bg-[#fbfaf7] text-xs font-semibold text-[#1d1b31] focus:border-[#4f28c9] focus:outline-none"
                >
                  <option value="">Select Table</option>
                  {tables.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label} {t.status === "OCCUPIED" ? "• Live" : ""}
                    </option>
                  ))}
                </select>
              ) : (
                <div className="h-9.5 px-2.5 rounded-xl border border-[#e6e0d4] bg-[#f3f0e9] text-xs font-semibold text-[#7a7468] flex items-center">
                  {activeTab.orderType === "TAKEAWAY" ? "Counter Token" : "Delivery Bill"}
                </div>
              )}

              <button
                type="button"
                onClick={() => setShowCustomerPop((v) => !v)}
                className="h-9.5 px-2.5 rounded-xl border border-[#e6e0d4] bg-[#fbfaf7] hover:border-[#4f28c9] text-xs font-semibold text-[#1d1b31] flex items-center justify-between gap-1 cursor-pointer truncate"
              >
                <span className="flex items-center gap-1.5 truncate">
                  <User className="w-3.5 h-3.5 text-[#c99b3b] shrink-0" />
                  <span className="truncate">
                    {activeTab.customerName || activeTab.customerPhone || "Select Customer"}
                  </span>
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-[#7a7468] shrink-0" />
              </button>

              {showCustomerPop && (
                <div className="absolute left-0 right-0 sm:left-auto sm:right-0 top-11 z-30 sm:w-64 rounded-2xl bg-white border border-[#e6e0d4] shadow-2xl p-3 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold text-[#100f23]">
                      Guest &amp; Loyalty Lookup
                    </span>
                    <button
                      onClick={() => setShowCustomerPop(false)}
                      className="text-[#7a7468] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <input
                    type="text"
                    placeholder="Guest Name"
                    value={activeTab.customerName}
                    onChange={(e) =>
                      patchTab(activeTab.tabId, (p) => ({ ...p, customerName: e.target.value }))
                    }
                    className="w-full h-9 px-3 rounded-xl border border-[#e6e0d4] text-xs focus:border-[#4f28c9] focus:outline-none"
                  />
                  <input
                    type="tel"
                    placeholder="10-digit Phone (Loyalty)"
                    value={activeTab.customerPhone}
                    onChange={(e) =>
                      patchTab(activeTab.tabId, (p) => ({ ...p, customerPhone: e.target.value }))
                    }
                    className="w-full h-9 px-3 rounded-xl border border-[#e6e0d4] text-xs focus:border-[#4f28c9] focus:outline-none"
                  />
                  {settings.loyaltyEnabled && activeTab.loyaltyBalance > 0 && (
                    <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-2 flex items-center justify-between text-[11px]">
                      <span className="font-bold text-emerald-800 flex items-center gap-1">
                        <Gift className="w-3.5 h-3.5" /> {activeTab.loyaltyBalance} pts
                      </span>
                      {activeTab.loyaltyBalance >= settings.minRedeemPoints ? (
                        <button
                          onClick={() =>
                            patchTab(activeTab.tabId, (p) => ({
                              ...p,
                              redeemPoints: p.redeemPoints > 0 ? 0 : p.loyaltyBalance,
                            }))
                          }
                          className="px-2 py-0.5 rounded-lg bg-emerald-600 text-white font-bold cursor-pointer"
                        >
                          {activeTab.redeemPoints > 0 ? "Remove" : "Redeem"}
                        </button>
                      ) : (
                        <span className="text-[10px] text-emerald-700">
                          Min {settings.minRedeemPoints}
                        </span>
                      )}
                    </div>
                  )}
                  <button
                    onClick={() => setShowCustomerPop(false)}
                    className="w-full h-8 rounded-xl bg-[#100f23] text-[#f3d893] text-xs font-bold cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              )}
            </div>

            {/* Table Sync Status & Move Table Action */}
            {activeTab.orderType === "DINE_IN" && activeTab.tableId && (
              <div className="flex items-center justify-between gap-2 text-[10.5px]">
                <span className="font-semibold text-[#7a7468]">
                  {tableSyncStatus === "saving"
                    ? "Saving to table..."
                    : tableSyncStatus === "saved" || activeOrderForTable
                    ? "✓ Saved to Table"
                    : "Ready for Table"}
                </span>
                {activeOrderForTable &&
                  tables.some((t) => t.status === "FREE" && t.id !== activeOrderForTable.tableId) && (
                    <select
                      value=""
                      onChange={(e) => {
                        if (e.target.value) handleTransferTable(e.target.value);
                      }}
                      className="h-7 px-2 rounded-lg border border-[#dfd9cb] bg-[#fbfaf7] text-[10.5px] font-bold text-[#4f28c9] cursor-pointer focus:outline-none"
                    >
                      <option value="">Move Table →</option>
                      {tables
                        .filter((t) => t.status === "FREE" && t.id !== activeOrderForTable.tableId)
                        .map((t) => (
                          <option key={t.id} value={t.id}>
                            Move to {t.label}
                          </option>
                        ))}
                    </select>
                  )}
              </div>
            )}

            {/* Already Sent Items (if resuming running table) */}
            {activeOrderForTable && sentItems.length > 0 && (
              <div className="rounded-xl bg-[#f5f3ff] border border-[#ddd6fe] p-2.5 space-y-1">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#4f28c9]">
                  Sent to Kitchen · {activeOrderForTable.orderNo}
                </div>
                {sentItems.map((it) => {
                  const inclTotal = it.qty * it.unitPrice * (1 + it.taxRate / 100);
                  return (
                    <div key={it.id} className="flex justify-between text-[11.5px] text-[#322f47]">
                      <span>{it.qty}× {it.nameSnapshot}</span>
                      <span className="font-bold tabular-nums">
                        ₹{inclTotal.toFixed(2)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Cart Line Items */}
            <div className="flex-1 min-h-[160px] max-h-[300px] overflow-y-auto divide-y divide-[#f3f0e9] pr-0.5">
              {activeTab.cart.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-8 text-[#b7ad99]">
                  <Receipt className="w-8 h-8 mb-2 opacity-40" />
                  <p className="text-xs font-semibold">Add items from menu to start the bill.</p>
                </div>
              ) : (
                activeTab.cart.map((c) => {
                  const lineInclTotal = c.qty * c.unitPrice * (1 + c.taxRate / 100);
                  return (
                  <div key={c.menuItemId} className="py-2.5 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-[#100f23] truncate">{c.name}</div>
                        <div className="text-[10px] text-[#7a7468]">
                          Base ₹{(c.qty * c.unitPrice).toFixed(2)}
                          {c.taxRate > 0 ? ` + ${c.taxRate}% GST` : ""}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <div className="flex items-center border border-[#dfd9cb] rounded-lg bg-[#fbfaf7]">
                          <button
                            onClick={() => updateQty(c.menuItemId, -1)}
                            className="w-6 h-6 flex items-center justify-center text-[#4f28c9] cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-5 text-center text-xs font-extrabold tabular-nums">
                            {c.qty}
                          </span>
                          <button
                            onClick={() => updateQty(c.menuItemId, 1)}
                            className="w-6 h-6 flex items-center justify-center text-[#4f28c9] cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                        <span className="w-16 text-right text-xs font-extrabold text-[#100f23] tabular-nums">
                          ₹{lineInclTotal.toFixed(2)}
                        </span>
                        <button
                          onClick={() =>
                            patchTab(activeTab.tabId, (p) => ({
                              ...p,
                              cart: p.cart.filter((x) => x.menuItemId !== c.menuItemId),
                            }))
                          }
                          className="text-[#b7ad99] hover:text-rose-500 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <input
                      type="text"
                      placeholder="Kitchen note (e.g. less spicy, no onion)"
                      value={c.note}
                      onChange={(e) =>
                        patchTab(activeTab.tabId, (p) => ({
                          ...p,
                          cart: p.cart.map((x) =>
                            x.menuItemId === c.menuItemId ? { ...x, note: e.target.value } : x
                          ),
                        }))
                      }
                      className="w-full h-7 px-2.5 rounded-lg border border-dashed border-[#e6e0d4] bg-[#fbfaf7] text-[10.5px] text-[#322f47] placeholder:text-[#b7ad99] focus:border-[#4f28c9] focus:outline-none"
                    />
                  </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Sticky Bottom Payment Footer */}
          <div className="p-4 bg-[#fbfaf7] border-t border-[#e6e0d4] space-y-3">
            {/* Collapsible Payment Summary */}
            <button
              type="button"
              onClick={() => setShowSummaryDetails((v) => !v)}
              className="w-full flex items-center justify-between text-xs font-bold text-[#322f47] cursor-pointer"
            >
              <span>Payment summary</span>
              {showSummaryDetails ? (
                <ChevronUp className="w-4 h-4 text-[#7a7468]" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[#7a7468]" />
              )}
            </button>

            {showSummaryDetails && (
              <div className="space-y-1.5 text-xs pt-1 pb-2 border-b border-[#e6e0d4]">
                <div className="flex justify-between text-[#7a7468]">
                  <span>Subtotal</span>
                  <span className="font-bold tabular-nums">₹{combinedSubtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-[#7a7468]">
                  <span>GST</span>
                  <span className="font-bold tabular-nums">₹{combinedTax.toFixed(2)}</span>
                </div>
                <div className="flex items-center justify-between gap-2 text-[#7a7468]">
                  <span>Discount (₹)</span>
                  <input
                    type="number"
                    min="0"
                    value={activeTab.manualDiscount}
                    onChange={(e) =>
                      patchTab(activeTab.tabId, (p) => ({
                        ...p,
                        manualDiscount: e.target.value,
                      }))
                    }
                    className="w-20 h-7 px-2 rounded-lg border border-[#dfd9cb] bg-white text-right text-xs font-bold"
                  />
                </div>
                <div className="flex items-center justify-between gap-2 text-[#7a7468]">
                  <span>Coupon Code</span>
                  <div className="flex items-center gap-1 relative">
                    <input
                      type="text"
                      placeholder="e.g. ZAYKA10"
                      value={activeTab.couponCode}
                      onChange={(e) =>
                        patchTab(activeTab.tabId, (p) => ({
                          ...p,
                          couponCode: e.target.value.toUpperCase(),
                        }))
                      }
                      className="w-28 h-7 pl-2 pr-6 rounded-lg border border-[#dfd9cb] bg-white text-right text-xs font-mono font-bold uppercase"
                    />
                    {activeTab.couponCode && (
                      <button
                        type="button"
                        onClick={() =>
                          patchTab(activeTab.tabId, (p) => ({
                            ...p,
                            couponCode: "",
                          }))
                        }
                        title="Remove coupon"
                        className="absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-rose-600 text-xs font-extrabold cursor-pointer"
                      >
                        ×
                      </button>
                    )}
                  </div>
                </div>
                {coupons.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {coupons
                      .filter((c) => !c.regularOnly || activeTab.isRegularGuest)
                      .slice(0, 4)
                      .map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() =>
                            patchTab(activeTab.tabId, (p) => ({
                              ...p,
                              couponCode: p.couponCode === c.code ? "" : c.code,
                            }))
                          }
                          className={`px-2 py-0.5 rounded-md border text-[10px] font-bold cursor-pointer ${
                            activeTab.couponCode === c.code
                              ? "bg-[#100f23] text-[#f3d893] border-[#100f23]"
                              : "bg-white text-[#4f28c9] border-[#dfd9cb]"
                          }`}
                        >
                          {c.code} ({c.discountType === "PERCENT" ? `${c.discountValue}%` : `₹${c.discountValue}`})
                        </button>
                      ))}
                  </div>
                )}
                {couponDiscountInr > 0 && appliedCoupon && (
                  <div className="flex justify-between text-[#4f28c9] font-bold">
                    <span>Coupon ({appliedCoupon.code})</span>
                    <span>-₹{couponDiscountInr.toFixed(2)}</span>
                  </div>
                )}
                {loyaltyDiscountInr > 0 && (
                  <div className="flex justify-between text-emerald-700 font-bold">
                    <span>Loyalty Discount</span>
                    <span>-₹{loyaltyDiscountInr.toFixed(2)}</span>
                  </div>
                )}
              </div>
            )}

            <div className="flex items-center justify-between">
              <span className="text-sm font-extrabold text-[#100f23]">Total</span>
              <span className="font-heading text-xl font-extrabold text-[#100f23] tabular-nums">
                ₹{finalTotal.toFixed(2)}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={activeTab.paymentMode}
                onChange={(e) =>
                  patchTab(activeTab.tabId, (p) => ({
                    ...p,
                    paymentMode: e.target.value as DraftOrderTab["paymentMode"],
                  }))
                }
                className="flex-1 h-10 px-3 rounded-xl border border-[#dfd9cb] bg-white text-xs font-bold text-[#1d1b31] focus:border-[#4f28c9] focus:outline-none"
              >
                <option value="cash">Cash</option>
                <option value="upi">UPI QR</option>
                <option value="card">Card</option>
                <option value="split">Split Payment</option>
              </select>

              {activeTab.cart.length > 0 && (
                <button
                  onClick={handleFireKot}
                  disabled={busy}
                  title="Send KOT to Kitchen"
                  className="h-10 px-3 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-extrabold flex items-center gap-1 cursor-pointer disabled:opacity-40"
                >
                  <Flame className="w-3.5 h-3.5" /> KOT
                </button>
              )}
            </div>

            {activeTab.paymentMode === "split" && (
              <div className="grid grid-cols-2 gap-2 p-2.5 rounded-xl bg-white border border-[#e6e0d4]">
                <div>
                  <label className="text-[10px] font-bold uppercase text-[#7a7468]">Cash ₹</label>
                  <input
                    type="number"
                    min="0"
                    placeholder="0"
                    value={activeTab.splitCash}
                    onChange={(e) => {
                      const v = e.target.value;
                      const cashNum = Number(v) || 0;
                      const rem = Math.max(0, finalTotal - cashNum);
                      patchTab(activeTab.tabId, (p) => ({
                        ...p,
                        splitCash: v,
                        splitUpi: rem > 0 ? rem.toFixed(0) : "0",
                      }));
                    }}
                    className="w-full h-8 px-2 rounded-lg border border-[#dfd9cb] text-xs font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase text-[#7a7468]">UPI / Card ₹</label>
                  <input
                    type="number"
                    min="0"
                    placeholder={finalTotal.toFixed(0)}
                    value={activeTab.splitUpi}
                    onChange={(e) =>
                      patchTab(activeTab.tabId, (p) => ({ ...p, splitUpi: e.target.value }))
                    }
                    className="w-full h-8 px-2 rounded-lg border border-[#dfd9cb] text-xs font-bold tabular-nums"
                  />
                </div>
              </div>
            )}

            {/* Configured Payment Hint (UPI / Card / Gateway from Payment Settings) */}
            {activeTab.paymentMode === "upi" && (
              <div className="flex items-center justify-between text-[10.5px] px-2.5 py-1.5 rounded-lg bg-indigo-50/70 border border-indigo-200/70 text-[#4f28c9]">
                <span className="font-bold truncate">
                  {outletProfile?.upiId
                    ? `UPI QR: ${outletProfile.upiId}`
                    : "No UPI ID set yet"}
                </span>
                <Link href="/settings/payment" className="font-extrabold underline shrink-0 ml-2">
                  {outletProfile?.upiId ? "Change" : "Set UPI →"}
                </Link>
              </div>
            )}
            {activeTab.paymentMode === "card" &&
              configuredMethods.some((m) => m.type === "CARD_TERMINAL") && (
                <div className="text-[10.5px] px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-600 font-semibold truncate">
                  Terminal: {configuredMethods.find((m) => m.type === "CARD_TERMINAL")?.value}
                </div>
              )}

            {/* Dual Royal Primary Buttons */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                onClick={() => {
                  const splitUpiVal = Number(activeTab.splitUpi) || 0;
                  if (
                    activeTab.paymentMode === "upi" ||
                    (activeTab.paymentMode === "split" && splitUpiVal > 0)
                  ) {
                    setUpiPrintAfter(false);
                    setUpiModalOpen(true);
                    return;
                  }
                  void handleSettle(false);
                }}
                disabled={busy || (activeTab.cart.length === 0 && !activeOrderForTable)}
                className="h-11 rounded-xl border border-[#100f23] bg-white hover:bg-[#f3f0e9] text-[#100f23] text-xs font-extrabold flex items-center justify-center gap-1.5 disabled:opacity-40 cursor-pointer transition"
              >
                <Check className="w-3.5 h-3.5" /> Bill ₹{finalTotal.toFixed(0)}
              </button>
              <button
                onClick={() => {
                  const splitUpiVal = Number(activeTab.splitUpi) || 0;
                  if (
                    activeTab.paymentMode === "upi" ||
                    (activeTab.paymentMode === "split" && splitUpiVal > 0)
                  ) {
                    setUpiPrintAfter(true);
                    setUpiModalOpen(true);
                    return;
                  }
                  void handleSettle(true);
                }}
                disabled={busy || (activeTab.cart.length === 0 && !activeOrderForTable)}
                className="h-11 rounded-xl bg-gradient-to-r from-[#161332] via-[#3f229e] to-[#4f28c9] hover:opacity-95 text-[#f7e3ab] text-xs font-extrabold flex items-center justify-center gap-1.5 disabled:opacity-40 cursor-pointer shadow-lg shadow-[#4f28c9]/20 transition"
              >
                <Printer className="w-3.5 h-3.5" /> Bill &amp; Print
              </button>
            </div>
          </div>
        </aside>
      </div>

      {/* MOBILE / TABLET STICKY FLOATING BILL BAR */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#100f23]/95 backdrop-blur-md border-t border-[#c99b3b]/40 px-4 py-2.5 flex items-center justify-between gap-3 text-white shadow-2xl print:hidden">
        <div className="min-w-0">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#f3d893]">
            {activeTab.cart.reduce((s, c) => s + c.qty, 0)} Item(s) · #{activeTab.num}
          </div>
          <div className="font-heading text-base font-extrabold tabular-nums">
            ₹{finalTotal.toFixed(2)}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() =>
              document
                .getElementById("pos-order-summary")
                ?.scrollIntoView({ behavior: "smooth", block: "start" })
            }
            className="h-9.5 px-3.5 rounded-xl bg-white/10 border border-white/20 text-xs font-bold text-white cursor-pointer"
          >
            View Bill
          </button>
          <button
            type="button"
            onClick={() => handleSettle(false)}
            disabled={busy || (activeTab.cart.length === 0 && !activeOrderForTable)}
            className="h-9.5 px-4 rounded-xl bg-gradient-to-r from-[#c99b3b] to-[#f3d893] text-[#100f23] text-xs font-extrabold disabled:opacity-40 cursor-pointer"
          >
            Bill ₹{finalTotal.toFixed(0)}
          </button>
        </div>
      </div>

      {/* QUICK ADD ITEM MODAL (Screenshot 5 Inspired, Royal IDC Style) */}
      {showQuickAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-[#100f23]/40 backdrop-blur-xs"
            onClick={() => setShowQuickAdd(false)}
          />
          <form
            onSubmit={handleQuickAddItem}
            className="relative z-10 w-full max-w-md bg-white rounded-3xl p-6 sm:p-7 shadow-2xl border border-[#e6e0d4] space-y-5"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-xl font-extrabold text-[#100f23]">
                Add Item to bill
              </h2>
              <button
                type="button"
                onClick={() => setShowQuickAdd(false)}
                className="text-[#7a7468] hover:text-[#100f23] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#5a5449] mb-1.5">
                Item Name <span className="text-rose-500">*</span>
              </label>
              <input
                autoFocus
                type="text"
                required
                placeholder="e.g. Masala Chai, Paneer Tikka"
                value={quickName}
                onChange={(e) => setQuickName(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl border border-[#dfd9cb] text-sm font-semibold text-[#100f23] focus:border-[#4f28c9] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#5a5449] mb-1.5">Sale Price</label>
              <div className="flex h-11 rounded-xl border border-[#4f28c9] overflow-hidden focus-within:ring-2 focus-within:ring-[#4f28c9]/20">
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  placeholder="50"
                  value={quickPrice}
                  onChange={(e) => setQuickPrice(e.target.value)}
                  className="flex-1 px-3.5 text-sm font-extrabold text-[#100f23] focus:outline-none"
                />
                <select
                  value={quickTaxInclusive ? "WITH" : "WITHOUT"}
                  onChange={(e) => setQuickTaxInclusive(e.target.value === "WITH")}
                  className="px-3 bg-[#f3f0ff] border-l border-[#c7d2fe] text-xs font-bold text-[#4f28c9] focus:outline-none cursor-pointer"
                >
                  <option value="WITH">With Tax</option>
                  <option value="WITHOUT">Without Tax</option>
                </select>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-bold text-[#5a5449]">
                  GST applicable on your restaurant
                </label>
                <div className="flex items-center gap-1.5">
                  {(["VEG", "NON_VEG", "EGG"] as const).map((ft) => (
                    <button
                      type="button"
                      key={ft}
                      onClick={() => setQuickFoodType(ft)}
                      title={ft}
                      className={`w-5 h-5 rounded-md border flex items-center justify-center cursor-pointer ${
                        quickFoodType === ft ? "ring-2 ring-[#4f28c9]/30" : "opacity-50"
                      } ${
                        ft === "NON_VEG"
                          ? "border-rose-600"
                          : ft === "EGG"
                          ? "border-amber-600"
                          : "border-emerald-600"
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full ${
                          ft === "NON_VEG"
                            ? "bg-rose-600"
                            : ft === "EGG"
                            ? "bg-amber-600"
                            : "bg-emerald-600"
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {TAX_PRESETS.map((tp) => {
                  const selected = quickTaxRate === tp.rate;
                  return (
                    <button
                      key={tp.label}
                      type="button"
                      onClick={() => setQuickTaxRate(tp.rate)}
                      className={`px-3.5 py-2 rounded-full text-xs font-bold border transition cursor-pointer ${
                        selected
                          ? "border-[#4f28c9] bg-[#f3f0ff] text-[#4f28c9]"
                          : "border-[#dfd9cb] bg-white text-[#5a5449] hover:border-[#b7ad99]"
                      }`}
                    >
                      {tp.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              disabled={quickSaving}
              className="w-full h-12 rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600 text-white text-sm font-extrabold shadow-lg hover:opacity-95 disabled:opacity-50 cursor-pointer"
            >
              {quickSaving ? "Adding..." : "Add Item"}
            </button>
          </form>
        </div>
      )}

      {/* QUICK ADD / EDIT TABLE MODAL */}
      {showAddTable && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-[#100f23]/40 backdrop-blur-xs"
            onClick={() => {
              setShowAddTable(false);
              setEditingTableId(null);
            }}
          />
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!editingTableId) {
                await handleQuickAddTable(e);
                return;
              }
              const res = await fetch("/api/restaurant/tables", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  id: editingTableId,
                  label: newTableLabel.trim(),
                  capacity: newTableSeats,
                }),
              });
              if (res.ok) {
                setShowAddTable(false);
                setEditingTableId(null);
                setNewTableLabel("");
                setNewTableSeats(4);
                await loadAll();
                notify("Table updated!");
              }
            }}
            className="relative z-10 w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl border border-[#e6e0d4] space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-lg font-extrabold text-[#100f23]">
                {editingTableId ? "Edit Table" : "Add Table"}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setShowAddTable(false);
                  setEditingTableId(null);
                }}
                className="text-[#7a7468] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#5a5449] mb-1">Table Name</label>
              <input
                autoFocus
                required
                placeholder="e.g. T1, Rooftop 2"
                value={newTableLabel}
                onChange={(e) => setNewTableLabel(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-[#dfd9cb] text-sm font-semibold focus:border-[#4f28c9] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#5a5449] mb-1">Seats</label>
              <input
                type="number"
                min={1}
                max={40}
                value={newTableSeats}
                onChange={(e) => setNewTableSeats(Number(e.target.value) || 4)}
                className="w-full h-10 px-3 rounded-xl border border-[#dfd9cb] text-sm font-semibold focus:border-[#4f28c9] focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-2">
              {editingTableId &&
                tables.find((t) => t.id === editingTableId)?.status === "FREE" && (
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await fetch(`/api/restaurant/tables?id=${editingTableId}`, {
                        method: "DELETE",
                      });
                      if (res.ok) {
                        setShowAddTable(false);
                        setEditingTableId(null);
                        await loadAll();
                        notify("Table deleted");
                      }
                    }}
                    className="h-11 px-3.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                )}
              <button
                type="submit"
                className="flex-1 h-11 rounded-xl bg-[#100f23] text-[#f3d893] text-sm font-extrabold cursor-pointer"
              >
                {editingTableId ? "Save Changes" : "Create Table"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* PRINTER SETUP SLIDE-OVER DRAWER (Screenshot 2 Inspired) */}
      {showPrinterDrawer && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-[#100f23]/35 backdrop-blur-xs"
            onClick={() => setShowPrinterDrawer(false)}
          />
          <div className="relative z-10 w-full max-w-sm bg-white h-full shadow-2xl border-l border-[#e6e0d4] flex flex-col justify-between">
            <div className="p-6 space-y-6 overflow-y-auto">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-lg font-extrabold text-[#100f23]">
                  Set-up your Printer
                </h2>
                <button
                  onClick={() => setShowPrinterDrawer(false)}
                  className="text-[#7a7468] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-2.5">
                <div className="text-xs font-extrabold text-[#5a5449]">Available Printer(s)</div>
                {desktopPrinters.length > 0 && (
                  <div className="space-y-2">
                    {desktopPrinters.map((dp) => {
                      const active = printerDraft.printerName === dp.name;
                      return (
                        <button
                          key={dp.name}
                          type="button"
                          onClick={() =>
                            setPrinterDraft((p) => ({
                              ...p,
                              printerName: dp.name,
                              isDefault: dp.isDefault,
                            }))
                          }
                          className={`w-full text-left rounded-2xl border p-3 flex items-center gap-2.5 transition cursor-pointer ${
                            active
                              ? "border-2 border-[#4f28c9] bg-[#f3f0ff]"
                              : "border-[#e6e0d4] bg-white hover:border-[#4f28c9]"
                          }`}
                        >
                          <span
                            className={`w-4 h-4 rounded-full shrink-0 ${
                              active
                                ? "border-4 border-[#4f28c9] bg-white"
                                : "border-2 border-slate-300 bg-white"
                            }`}
                          />
                          <span className="text-xs font-bold text-[#100f23] truncate flex-1">
                            {dp.displayName}
                          </span>
                          {dp.isDefault && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                              System Default
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
                <div className="rounded-2xl border-2 border-[#4f28c9] bg-[#f3f0ff] p-3.5 space-y-3">
                  <div className="flex items-center gap-2.5">
                    <span className="w-4 h-4 rounded-full border-4 border-[#4f28c9] bg-white shrink-0" />
                    <input
                      type="text"
                      value={printerDraft.printerName}
                      onChange={(e) =>
                        setPrinterDraft((p) => ({ ...p, printerName: e.target.value }))
                      }
                      className="flex-1 bg-transparent text-xs font-bold text-[#100f23] focus:outline-none"
                    />
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-[#c7d2fe]">
                    <span className="text-xs font-semibold text-[#5a5449]">
                      Set as Default printer
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setPrinterDraft((p) => ({ ...p, isDefault: !p.isDefault }))
                      }
                      className={`w-10 h-5.5 rounded-full p-0.5 transition cursor-pointer ${
                        printerDraft.isDefault ? "bg-[#4f28c9]" : "bg-slate-300"
                      }`}
                    >
                      <span
                        className={`block w-4.5 h-4.5 rounded-full bg-white shadow transition-transform ${
                          printerDraft.isDefault ? "translate-x-4.5" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>
                </div>
              </div>

              {/* Paper Size */}
              <div className="space-y-2">
                <div className="text-xs font-extrabold text-[#5a5449]">Page Size</div>
                <div className="flex items-center gap-5">
                  {(
                    [
                      { id: "2in", label: "2-inch (58mm)" },
                      { id: "3in", label: "3-inch (80mm)" },
                    ] as const
                  ).map((sz) => (
                    <button
                      key={sz.id}
                      type="button"
                      onClick={() =>
                        setPrinterDraft((p) => ({ ...p, printerPaperSize: sz.id }))
                      }
                      className="flex items-center gap-2 text-xs font-bold text-[#1d1b31] cursor-pointer"
                    >
                      <span
                        className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                          printerDraft.printerPaperSize === sz.id
                            ? "border-[#4f28c9]"
                            : "border-[#dfd9cb]"
                        }`}
                      >
                        {printerDraft.printerPaperSize === sz.id && (
                          <span className="w-2 h-2 rounded-full bg-[#4f28c9]" />
                        )}
                      </span>
                      {sz.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Printing Type */}
              <div className="space-y-2">
                <div className="text-xs font-extrabold text-[#5a5449]">Printing type</div>
                <div className="grid grid-cols-2 gap-2.5">
                  {(
                    [
                      { id: "fast", title: "Fast print", sub: "English only" },
                      { id: "unicode", title: "Language print", sub: "All languages" },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setPrinterDraft((p) => ({ ...p, printerMode: m.id }))}
                      className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                        printerDraft.printerMode === m.id
                          ? "border-[#4f28c9] bg-[#f3f0ff]"
                          : "border-[#dfd9cb] bg-white"
                      }`}
                    >
                      <div className="text-xs font-extrabold text-[#100f23]">{m.title}</div>
                      <div className="text-[10.5px] text-[#7a7468] mt-0.5">{m.sub}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Extra Feed Lines */}
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-extrabold text-[#100f23]">
                    Extra lines at the end
                  </div>
                  <div className="text-[10.5px] text-[#7a7468]">
                    Provides tear-off spacing below total.
                  </div>
                </div>
                <div className="flex items-center gap-2 border border-[#dfd9cb] rounded-xl px-2 py-1">
                  <button
                    type="button"
                    onClick={() =>
                      setPrinterDraft((p) => ({
                        ...p,
                        printerExtraLines: Math.max(0, p.printerExtraLines - 1),
                      }))
                    }
                    className="w-6 h-6 flex items-center justify-center text-[#4f28c9] cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-xs font-extrabold w-4 text-center tabular-nums">
                    {printerDraft.printerExtraLines}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setPrinterDraft((p) => ({
                        ...p,
                        printerExtraLines: Math.min(10, p.printerExtraLines + 1),
                      }))
                    }
                    className="w-6 h-6 flex items-center justify-center text-[#4f28c9] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="pt-3 border-t border-[#e6e0d4]">
                <Link
                  href="/settings/payment"
                  onClick={() => setShowPrinterDrawer(false)}
                  className="w-full h-10 rounded-xl border border-[#dfd9cb] bg-[#fbfaf7] hover:border-[#4f28c9] text-[#4f28c9] text-xs font-extrabold flex items-center justify-center gap-1.5 transition"
                >
                  Manage UPI QR &amp; Payment Methods →
                </Link>
              </div>
            </div>

            <div className="p-5 border-t border-[#e6e0d4] flex items-center justify-end gap-2.5 bg-[#fbfaf7]">
              <button
                type="button"
                onClick={() => setShowPrinterDrawer(false)}
                className="h-10 px-4 rounded-xl border border-[#dfd9cb] bg-white text-xs font-bold text-[#1d1b31] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSavePrinter}
                className="h-10 px-5 rounded-xl bg-gradient-to-r from-[#161332] to-[#4f28c9] text-[#f3d893] text-xs font-extrabold cursor-pointer shadow-md"
              >
                Save Printer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CLOSED ORDERS SLIDE-OVER DRAWER */}
      {showClosedDrawer && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-[#100f23]/35 backdrop-blur-xs"
            onClick={() => setShowClosedDrawer(false)}
          />
          <div className="relative z-10 w-full max-w-md bg-white h-full shadow-2xl border-l border-[#e6e0d4] flex flex-col">
            <div className="p-5 border-b border-[#e6e0d4] flex items-center justify-between">
              <h2 className="font-heading text-lg font-extrabold text-[#100f23]">
                Closed Orders
              </h2>
              <button
                onClick={() => setShowClosedDrawer(false)}
                className="text-[#7a7468] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
              {closedOrders.length === 0 ? (
                <p className="text-xs text-[#7a7468] text-center py-10">
                  No settled orders yet. Complete a bill to view &amp; reprint here.
                </p>
              ) : (
                closedOrders.map((o) => (
                  <div
                    key={o.id}
                    className="rounded-2xl border border-[#e6e0d4] bg-[#fbfaf7] p-3.5 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="text-xs font-extrabold text-[#100f23]">
                        {o.orderNo} {o.table ? `· ${o.table.label}` : `· ${o.orderType.replace("_", " ")}`}
                      </div>
                      <div className="text-[11px] text-[#7a7468] mt-0.5">
                        {o.customerName || "Walk-in"} · {(o.paymentMode || "cash").toUpperCase()}
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <span className="font-heading text-sm font-extrabold text-[#4f28c9] tabular-nums">
                        ₹{o.grandTotal.toFixed(0)}
                      </span>
                      <button
                        onClick={() => reprintClosedOrder(o)}
                        className="h-8 w-8 rounded-xl border border-[#dfd9cb] bg-white hover:bg-[#f3f0e9] flex items-center justify-center cursor-pointer"
                        title="Reprint Receipt"
                      >
                        <Printer className="w-3.5 h-3.5 text-[#100f23]" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* SETTLED RECEIPT CONFIRM MODAL */}
      {showSettledModal && receipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-[#100f23]/40 backdrop-blur-xs"
            onClick={() => setShowSettledModal(false)}
          />
          <div className="relative z-10 w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl border border-[#e6e0d4] text-center space-y-4">
            <button
              onClick={() => setShowSettledModal(false)}
              className="absolute top-4 right-4 text-[#7a7468] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto border border-emerald-200">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div>
              <h3 className="font-heading text-xl font-extrabold text-[#100f23]">
                Bill Settled!
              </h3>
              <p className="text-xs text-[#7a7468] mt-0.5">
                #{receipt.invoiceNo} · {receipt.orderNo}
              </p>
            </div>
            <div className="rounded-2xl bg-[#f3f0e9] p-4 space-y-1">
              <div className="font-heading text-2xl font-extrabold text-[#4f28c9]">
                ₹{receipt.total.toFixed(2)}
              </div>
              {receipt.loyaltyDiscount > 0 && (
                <div className="text-xs font-bold text-emerald-700">
                  Saved ₹{receipt.loyaltyDiscount.toFixed(2)} via Loyalty
                </div>
              )}
              {receipt.loyaltyEarned > 0 && (
                <div className="text-xs font-semibold text-[#4f28c9]">
                  +{receipt.loyaltyEarned.toFixed(1)} Loyalty Points Earned
                </div>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                onClick={() => triggerReceiptPrint()}
                className="h-10 rounded-xl border border-[#dfd9cb] bg-white text-xs font-bold text-[#100f23] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4" /> Print Bill
              </button>
              {receipt.customerPhone ? (
                <a
                  href={`https://wa.me/${receipt.customerPhone.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(
                    `Thank you for visiting ${outletProfile.businessName}! Bill #${receipt.invoiceNo} — Paid ₹${receipt.total.toFixed(2)}.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-10 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <Send className="w-4 h-4" /> WhatsApp
                </a>
              ) : (
                <button
                  onClick={() => setShowSettledModal(false)}
                  className="h-10 rounded-xl bg-[#100f23] text-[#f3d893] text-xs font-bold cursor-pointer"
                >
                  New Bill
                </button>
              )}
            </div>
          </div>
        </div>
      )}
      <UpiQrPayModal
        open={upiModalOpen}
        onClose={() => setUpiModalOpen(false)}
        amount={
          activeTab.paymentMode === "split"
            ? Math.max(0, Number(activeTab.splitUpi) || 0)
            : finalTotal
        }
        upiId={
          outletProfile?.upiId ||
          configuredMethods.find((m) => m.type === "UPI")?.value ||
          ""
        }
        businessName={outletProfile?.businessName || "InvoiceDotCom"}
        referenceLabel={
          activeOrderForTable?.orderNo ||
          (activeTab.tableId
            ? tables.find((t) => t.id === activeTab.tableId)?.label || "Table Order"
            : activeTab.orderType)
        }
        paymentLink={configuredMethods.find((m) => m.type === "PAYMENT_LINK")?.value || null}
        confirmLabel={
          upiPrintAfter
            ? "Payment Verified · Generate & Print Bill"
            : "Payment Verified · Generate Bill"
        }
        onConfirm={async (utr) => {
          setUpiModalOpen(false);
          if (utr) notify(`UPI Ref ${utr} verified`);
          await handleSettle(upiPrintAfter);
        }}
      />
    </div>
  );
}

export default function RestaurantPosPage() {
  return (
    <Suspense
      fallback={<div className="p-10 text-center text-sm text-[#7a7468]">Loading POS...</div>}
    >
      <PosContent />
    </Suspense>
  );
}
