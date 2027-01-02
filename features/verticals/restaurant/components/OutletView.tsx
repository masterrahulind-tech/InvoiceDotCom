"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  Building2,
  Calendar,
  Camera,
  CheckCircle2,
  Crown,
  Edit3,
  Eye,
  Globe,
  Mail,
  Phone,
  Plus,
  Save,
  Search,
  ShieldCheck,
  Store,
  Trash2,
  UserCheck,
  UserCog,
  UserX,
  X,
} from "lucide-react";

interface OutletData {
  profile: {
    id: string;
    businessName: string;
    gstin: string | null;
    address: string | null;
    upiId: string | null;
    logoUrl: string | null;
    ownerName: string;
    ownerEmail: string | null;
    ownerPhone: string | null;
    branchesCount: number;
    subscription: {
      status: string;
      planName: string;
      priceMonthly: number;
      currentPeriodEnd: string | null;
    } | null;
  };
  settings: {
    contactPhone: string | null;
    outletType: string | null;
    outletCategory: string | null;
    seatingCapacity: number | null;
    fssaiNumber: string | null;
    defaultGstRate: number;
    receiptFooter: string | null;
    googleReviewUrl: string | null;
    onlineLink1: string | null;
    onlineLink2: string | null;
  };
  usage: {
    tablesCount: number;
    menuItemsCount: number;
    ordersCount: number;
  };
}

interface BranchRow {
  id: string;
  name: string;
  address: string | null;
  phone?: string | null;
  gstin?: string | null;
  isMain: boolean;
}

interface MemberRow {
  id: string;
  role: string;
  status: string;
  createdAt?: string;
  user: {
    id: string;
    name: string;
    email: string | null;
    phone: string | null;
    createdAt?: string;
  };
  branch: { id: string; name: string } | null;
}

const TAX_LABEL = (rate: number) => {
  if (rate === 0) return "Don't maintain tax";
  if (rate === 1) return "Composite (1%)";
  return `GST @ ${rate}%`;
};

const ROLE_COLORS: Record<string, string> = {
  OWNER: "bg-[#100f23] text-[#f3d893]",
  MANAGER: "bg-[#f3f0ff] text-[#4f28c9]",
  CASHIER: "bg-blue-50 text-blue-700",
  WAITER: "bg-emerald-50 text-emerald-700",
  KITCHEN: "bg-amber-50 text-amber-800",
  STAFF: "bg-slate-100 text-slate-700",
};

const STATUS_COLORS: Record<string, string> = {
  ACTIVE: "bg-emerald-50 text-emerald-700 border-emerald-200",
  SUSPENDED: "bg-rose-50 text-rose-700 border-rose-200",
  INVITED: "bg-amber-50 text-amber-700 border-amber-200",
};

const ROLE_PERMISSIONS: Record<string, string[]> = {
  OWNER: ["Full POS & Billing", "Menu & Pricing", "Staff & Outlets", "Reports & GST", "Subscription & Settings"],
  MANAGER: ["POS & Billing", "Table & KOT Management", "Menu & Inventory", "Staff Management", "Daily Reports"],
  CASHIER: ["POS Billing & Settlement", "Takeaway & Delivery Orders", "Payment Collection & Receipts"],
  WAITER: ["Table Selection & Status", "Dine-In Order Entry", "Send KOT to Kitchen"],
  KITCHEN: ["View Live KOT Queue", "Mark Dishes Preparing / Ready"],
  STAFF: ["Basic Order Viewing", "Counter Assistance"],
};

export default function RestaurantOutletPage() {
  const [tab, setTab] = useState<"outlet" | "staff" | "plan">("outlet");
  const [editing, setEditing] = useState(false);
  const [data, setData] = useState<OutletData | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Staff & Outlets state
  const [branches, setBranches] = useState<BranchRow[]>([]);
  const [members, setMembers] = useState<MemberRow[]>([]);
  const [outletName, setOutletName] = useState("");
  const [outletAddress, setOutletAddress] = useState("");
  const [editingBranch, setEditingBranch] = useState<BranchRow | null>(null);
  const [branchEditForm, setBranchEditForm] = useState({ name: "", address: "", phone: "" });
  const [deletingBranch, setDeletingBranch] = useState<BranchRow | null>(null);

  const [staffSearch, setStaffSearch] = useState("");
  const [staffRoleFilter, setStaffRoleFilter] = useState("ALL");
  const [selectedStaff, setSelectedStaff] = useState<MemberRow | null>(null);
  const [editingStaff, setEditingStaff] = useState<MemberRow | null>(null);
  const [staffEditForm, setStaffEditForm] = useState({
    name: "",
    email: "",
    phone: "",
    role: "STAFF",
    branchId: "",
    status: "ACTIVE",
  });
  const [savingStaff, setSavingStaff] = useState(false);
  const [deletingStaff, setDeletingStaff] = useState<MemberRow | null>(null);
  const [staffForm, setStaffForm] = useState({
    name: "",
    email: "",
    phone: "",
    role: "MANAGER",
    branchId: "",
  });

  const [form, setForm] = useState({
    businessName: "",
    outletType: "",
    outletCategory: "",
    contactPhone: "",
    upiId: "",
    seatingCapacity: "",
    address: "",
    receiptFooter: "",
    fssaiNumber: "",
    gstin: "",
    defaultGstRate: 5,
    googleReviewUrl: "",
    onlineLink1: "",
    onlineLink2: "",
    logoUrl: "",
  });

  const notify = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2800);
  }, []);

  const hydrateForm = useCallback((d: OutletData) => {
    setForm({
      businessName: d.profile.businessName || "",
      outletType: d.settings.outletType || "",
      outletCategory: d.settings.outletCategory || "",
      contactPhone: d.settings.contactPhone || d.profile.ownerPhone || "",
      upiId: d.profile.upiId || "",
      seatingCapacity: d.settings.seatingCapacity ? String(d.settings.seatingCapacity) : "",
      address: d.profile.address || "",
      receiptFooter: d.settings.receiptFooter || "Thank you for dining with us! Visit again.",
      fssaiNumber: d.settings.fssaiNumber || "",
      gstin: d.profile.gstin || "",
      defaultGstRate: d.settings.defaultGstRate ?? 5,
      googleReviewUrl: d.settings.googleReviewUrl || "",
      onlineLink1: d.settings.onlineLink1 || "",
      onlineLink2: d.settings.onlineLink2 || "",
      logoUrl: d.profile.logoUrl || "",
    });
  }, []);

  const loadData = useCallback(async () => {
    const [outRes, staffRes] = await Promise.all([
      fetch("/api/restaurant/outlet", { cache: "no-store" }),
      fetch("/api/restaurant/staff", { cache: "no-store" }),
    ]);
    if (outRes.ok) {
      const d: OutletData = await outRes.json();
      setData(d);
      hydrateForm(d);
    }
    if (staffRes.ok) {
      const s = await staffRes.json();
      setBranches(s.branches || []);
      setMembers(s.members || []);
    }
  }, [hydrateForm]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadData();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadData]);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1024 * 1024) {
      notify("Logo must be under 1 MB");
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      setForm((prev) => ({ ...prev, logoUrl: String(reader.result || "") }));
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/restaurant/outlet", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessName: form.businessName.trim() || undefined,
          outletType: form.outletType.trim() || null,
          outletCategory: form.outletCategory.trim() || null,
          contactPhone: form.contactPhone.trim() || null,
          upiId: form.upiId.trim() || null,
          seatingCapacity: form.seatingCapacity ? Number(form.seatingCapacity) : null,
          address: form.address.trim() || null,
          receiptFooter: form.receiptFooter.trim() || null,
          fssaiNumber: form.fssaiNumber.trim() || null,
          gstin: form.gstin.trim() || null,
          defaultGstRate: form.defaultGstRate,
          googleReviewUrl: form.googleReviewUrl.trim() || null,
          onlineLink1: form.onlineLink1.trim() || null,
          onlineLink2: form.onlineLink2.trim() || null,
          logoUrl: form.logoUrl || null,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Save failed");
      }
      setEditing(false);
      await loadData();
      notify("Outlet details saved!");
    } catch (e) {
      notify(e instanceof Error ? e.message : "Could not save");
    } finally {
      setSaving(false);
    }
  };

  const addOutlet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!outletName.trim()) return;
    const res = await fetch("/api/restaurant/staff", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "outlet",
        name: outletName.trim(),
        address: outletAddress.trim() || null,
      }),
    });
    if (res.ok) {
      setOutletName("");
      setOutletAddress("");
      await loadData();
      notify("Outlet branch added!");
    } else {
      const err = await res.json().catch(() => ({}));
      notify(err.error || "Failed to add outlet");
    }
  };

  const openEditBranch = (branch: BranchRow) => {
    setEditingBranch(branch);
    setBranchEditForm({
      name: branch.name || "",
      address: branch.address || "",
      phone: branch.phone || "",
    });
  };

  const saveEditBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBranch || !branchEditForm.name.trim()) return;
    const res = await fetch("/api/restaurant/staff", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "outlet",
        id: editingBranch.id,
        name: branchEditForm.name.trim(),
        address: branchEditForm.address.trim() || null,
        phone: branchEditForm.phone.trim() || null,
      }),
    });
    if (res.ok) {
      setEditingBranch(null);
      await loadData();
      notify("Outlet branch updated!");
    } else {
      const err = await res.json().catch(() => ({}));
      notify(err.error || "Failed to update outlet");
    }
  };

  const confirmDeleteBranch = async () => {
    if (!deletingBranch) return;
    const res = await fetch(`/api/restaurant/staff?kind=outlet&id=${deletingBranch.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setDeletingBranch(null);
      await loadData();
      notify("Outlet branch deleted");
    } else {
      const err = await res.json().catch(() => ({}));
      notify(err.error || "Failed to delete outlet");
    }
  };

  const addStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/restaurant/staff", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "staff",
        name: staffForm.name.trim(),
        email: staffForm.email.trim() || null,
        phone: staffForm.phone.trim() || null,
        role: staffForm.role,
        branchId: staffForm.branchId || null,
      }),
    });
    if (res.ok) {
      setStaffForm({ name: "", email: "", phone: "", role: "MANAGER", branchId: "" });
      await loadData();
      notify("Staff member added!");
    } else {
      const err = await res.json().catch(() => ({}));
      notify(err.error || "Failed to add staff member");
    }
  };

  const openEditStaff = (member: MemberRow) => {
    setEditingStaff(member);
    setStaffEditForm({
      name: member.user.name || "",
      email: member.user.email || "",
      phone: member.user.phone || "",
      role: member.role,
      branchId: member.branch?.id || "",
      status: member.status || "ACTIVE",
    });
  };

  const saveEditStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStaff) return;
    setSavingStaff(true);
    try {
      const payload: Record<string, unknown> = {
        id: editingStaff.id,
        name: staffEditForm.name.trim(),
        email: staffEditForm.email.trim() || null,
        phone: staffEditForm.phone.trim() || null,
        branchId: staffEditForm.branchId || null,
      };
      if (editingStaff.role !== "OWNER") {
        payload.role = staffEditForm.role;
        payload.status = staffEditForm.status;
      }
      const res = await fetch("/api/restaurant/staff", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Failed to update staff");
      }
      const updated = await res.json();
      setEditingStaff(null);
      if (selectedStaff?.id === editingStaff.id && updated.member) {
        setSelectedStaff(updated.member);
      }
      await loadData();
      notify("Staff details updated!");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not update staff");
    } finally {
      setSavingStaff(false);
    }
  };

  const updateRole = async (id: string, role: string) => {
    const res = await fetch("/api/restaurant/staff", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, role }),
    });
    if (res.ok) {
      await loadData();
      notify("Role updated");
    } else {
      const err = await res.json().catch(() => ({}));
      notify(err.error || "Failed to update role");
    }
  };

  const toggleStaffStatus = async (member: MemberRow) => {
    if (member.role === "OWNER") return;
    const nextStatus = member.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE";
    const res = await fetch("/api/restaurant/staff", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: member.id, status: nextStatus }),
    });
    if (res.ok) {
      const updated = await res.json();
      if (selectedStaff?.id === member.id && updated.member) {
        setSelectedStaff(updated.member);
      }
      await loadData();
      notify(nextStatus === "ACTIVE" ? "Staff activated" : "Staff suspended");
    } else {
      const err = await res.json().catch(() => ({}));
      notify(err.error || "Failed to update status");
    }
  };

  const confirmDeleteStaff = async () => {
    if (!deletingStaff) return;
    const res = await fetch(`/api/restaurant/staff?id=${deletingStaff.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      if (selectedStaff?.id === deletingStaff.id) {
        setSelectedStaff(null);
      }
      setDeletingStaff(null);
      await loadData();
      notify("Staff member removed");
    } else {
      const err = await res.json().catch(() => ({}));
      notify(err.error || "Failed to delete staff");
    }
  };

  const renderField = (
    label: string,
    key: keyof typeof form,
    placeholder: string,
    displayOverride?: string
  ) => {
    const val = String(form[key] ?? "");
    return (
      <div className="space-y-1">
        <div className="text-[11.5px] font-semibold text-[#7a7468]">{label}</div>
        {editing ? (
          <input
            type={key === "seatingCapacity" ? "number" : "text"}
            value={val}
            placeholder={placeholder}
            onChange={(e) => setForm((p) => ({ ...p, [key]: e.target.value }))}
            className="w-full h-9.5 px-3 rounded-xl border border-[#dfd9cb] bg-[#fbfaf7] text-xs font-bold text-[#100f23] focus:border-[#4f28c9] focus:outline-none"
          />
        ) : val ? (
          <div className="text-sm font-bold text-[#100f23] break-words">
            {displayOverride || val}
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="text-xs font-bold text-[#4f28c9] hover:underline cursor-pointer"
          >
            + Add
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-5 max-w-5xl">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-2xl bg-[#100f23] text-white text-xs font-bold border border-[#c99b3b]/40 shadow-2xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#d4a84b]" /> {toast}
        </div>
      )}

      {/* Clean 3-Tab Royal Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e6e0d4]">
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          {(
            [
              { id: "outlet", label: "Outlet Info" },
              { id: "staff", label: "Staff & Outlets" },
              { id: "plan", label: "Plan Info" },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-5 py-3 text-sm font-extrabold border-b-2 transition cursor-pointer whitespace-nowrap ${
                tab === t.id
                  ? "border-[#4f28c9] text-[#4f28c9]"
                  : "border-transparent text-[#7a7468] hover:text-[#100f23]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === "outlet" && (
          <div className="flex items-center gap-2 pb-2">
            {editing ? (
              <>
                <button
                  onClick={() => {
                    if (data) hydrateForm(data);
                    setEditing(false);
                  }}
                  className="h-9 px-3.5 rounded-xl border border-[#dfd9cb] bg-white text-xs font-bold text-[#5a5449] flex items-center gap-1 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" /> Cancel
                </button>
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="h-9 px-4 rounded-xl bg-gradient-to-r from-[#161332] to-[#4f28c9] text-[#f3d893] text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shadow-md"
                >
                  <Save className="w-3.5 h-3.5" /> {saving ? "Saving..." : "Save Changes"}
                </button>
              </>
            ) : (
              <button
                onClick={() => setEditing(true)}
                className="h-9 px-4 rounded-xl border border-[#4f28c9] bg-white hover:bg-[#f3f0ff] text-[#4f28c9] text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition"
              >
                <Edit3 className="w-3.5 h-3.5" /> Edit
              </button>
            )}
          </div>
        )}
      </div>

      {!data ? (
        <div className="p-10 text-center text-sm text-[#7a7468]">Loading outlet profile...</div>
      ) : tab === "outlet" ? (
        <div className="space-y-4">
          {/* Card 1: Outlet Details */}
          <section className="rounded-3xl bg-white border border-[#e6e0d4] shadow-xs overflow-hidden">
            <div className="px-6 py-3.5 bg-[#fbfaf7] border-b border-[#e6e0d4] flex items-center gap-2 text-xs font-extrabold text-[#100f23]">
              <Store className="w-4 h-4 text-[#c99b3b]" /> Outlet details
            </div>
            <div className="p-6 space-y-6">
              <div className="flex items-center gap-4">
                <label className="relative w-20 h-20 rounded-full bg-[#f3f0ff] border-2 border-[#c7d2fe] flex items-center justify-center overflow-hidden cursor-pointer shrink-0">
                  {form.logoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={form.logoUrl} alt="Outlet logo" loading="lazy" decoding="async" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-[11px] font-extrabold text-[#4f28c9] text-center px-2">
                      Add logo
                    </span>
                  )}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(e) => {
                      setEditing(true);
                      handleLogoUpload(e);
                    }}
                    className="hidden"
                  />
                  <span className="absolute bottom-0 inset-x-0 bg-[#100f23]/65 text-white py-0.5 flex justify-center">
                    <Camera className="w-3 h-3" />
                  </span>
                </label>
                <div>
                  <div className="font-heading text-lg font-extrabold text-[#100f23]">
                    {data.profile.businessName}
                  </div>
                  <div className="text-xs text-[#7a7468] font-semibold">
                    {data.profile.branchesCount} Outlet{data.profile.branchesCount > 1 ? "s" : ""} · Owner: {data.profile.ownerName}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                {renderField("Outlet Name", "businessName", "e.g. Zayka Food")}
                {renderField("Outlet Type", "outletType", "Fine Dining / Cafe / QSR")}
                {renderField("Outlet Category", "outletCategory", "North Indian / Bakery")}
                {renderField("Phone Number", "contactPhone", "+91 XXXXX XXXXX")}
                <div className="space-y-1.5">
                  {renderField("Primary UPI ID", "upiId", "name@upi")}
                  <Link
                    href="/settings/payment"
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#4f28c9] hover:underline"
                  >
                    Manage Multi-UPI, QR &amp; Bank Methods →
                  </Link>
                </div>
                {renderField("Seating Capacity", "seatingCapacity", "e.g. 40")}
                <div className="sm:col-span-2">
                  {renderField("Outlet Address", "address", "Full street address & city")}
                </div>
                {renderField("Custom Footer Message on Bills", "receiptFooter", "Thank you for visiting!")}
              </div>
            </div>
          </section>

          {/* Card 2: Taxes & Compliance */}
          <section className="rounded-3xl bg-white border border-[#e6e0d4] shadow-xs overflow-hidden">
            <div className="px-6 py-3.5 bg-[#fbfaf7] border-b border-[#e6e0d4] flex items-center gap-2 text-xs font-extrabold text-[#100f23]">
              <ShieldCheck className="w-4 h-4 text-[#c99b3b]" /> Taxes &amp; compliance
            </div>
            <div className="p-6 grid grid-cols-1 sm:grid-cols-3 gap-5">
              {renderField("FSSAI Number", "fssaiNumber", "14-digit FSSAI license")}
              {renderField("GSTIN Number", "gstin", "15-char GSTIN")}
              <div className="space-y-1">
                <div className="text-[11.5px] font-semibold text-[#7a7468]">Tax Slab</div>
                {editing ? (
                  <select
                    value={form.defaultGstRate}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, defaultGstRate: Number(e.target.value) }))
                    }
                    className="w-full h-9.5 px-3 rounded-xl border border-[#dfd9cb] bg-[#fbfaf7] text-xs font-bold text-[#100f23] focus:border-[#4f28c9] focus:outline-none"
                  >
                    <option value={5}>GST @ 5%</option>
                    <option value={18}>GST @ 18%</option>
                    <option value={1}>Composite (1%)</option>
                    <option value={0}>Don&apos;t maintain tax</option>
                  </select>
                ) : (
                  <div className="text-sm font-bold text-[#100f23]">
                    {TAX_LABEL(form.defaultGstRate)}
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Card 3: Online Presence */}
          <section className="rounded-3xl bg-white border border-[#e6e0d4] shadow-xs overflow-hidden">
            <div className="px-6 py-3.5 bg-[#fbfaf7] border-b border-[#e6e0d4] flex items-center gap-2 text-xs font-extrabold text-[#100f23]">
              <Globe className="w-4 h-4 text-[#c99b3b]" /> Online presence
            </div>
            <div className="p-6 grid grid-cols-1 sm:grid-cols-3 gap-5">
              {renderField("Google Review Link", "googleReviewUrl", "https://g.page/r/...")}
              {renderField("Delivery Portal Link 1", "onlineLink1", "https://...")}
              {renderField("Delivery Portal Link 2", "onlineLink2", "https://...")}
            </div>
          </section>
        </div>
      ) : tab === "staff" ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Outlets Column */}
          <section className="lg:col-span-5 rounded-3xl bg-white border border-[#e6e0d4] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-base font-extrabold text-[#100f23] flex items-center gap-2">
                <Building2 className="w-4 h-4 text-[#c99b3b]" /> Outlets / Branches
              </h2>
              <span className="text-[11px] font-bold text-[#7a7468]">{branches.length} total</span>
            </div>
            <div className="space-y-2.5">
              {branches.map((b) => (
                <div
                  key={b.id}
                  className="p-3.5 rounded-2xl border border-[#e6e0d4] bg-[#fbfaf7] flex items-start justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[#100f23] truncate">{b.name}</span>
                      {b.isMain && (
                        <span className="px-2 py-0.5 rounded-full bg-[#100f23] text-[#f3d893] text-[10px] font-bold shrink-0">
                          Main
                        </span>
                      )}
                    </div>
                    {b.address && <div className="text-[#7a7468] mt-0.5 break-words">{b.address}</div>}
                    {b.phone && <div className="text-[#7a7468] mt-0.5">{b.phone}</div>}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditBranch(b)}
                      title="Edit outlet"
                      className="p-1.5 text-[#4f28c9] hover:bg-[#f3f0ff] rounded-lg cursor-pointer transition"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    {!b.isMain && (
                      <button
                        type="button"
                        onClick={() => setDeletingBranch(b)}
                        title="Delete outlet"
                        className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
            <form onSubmit={addOutlet} className="space-y-2 pt-3 border-t border-[#f3f0e9]">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#7a7468]">
                Add New Branch
              </div>
              <input
                required
                placeholder="New outlet name"
                value={outletName}
                onChange={(e) => setOutletName(e.target.value)}
                className="w-full h-9 px-3 rounded-xl border border-[#dfd9cb] text-xs font-semibold focus:border-[#4f28c9] focus:outline-none"
              />
              <input
                placeholder="Address (optional)"
                value={outletAddress}
                onChange={(e) => setOutletAddress(e.target.value)}
                className="w-full h-9 px-3 rounded-xl border border-[#dfd9cb] text-xs focus:border-[#4f28c9] focus:outline-none"
              />
              <button
                type="submit"
                className="w-full h-9.5 rounded-xl bg-[#100f23] text-[#f3d893] text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer hover:opacity-95 transition"
              >
                <Plus className="w-3.5 h-3.5" /> Add Outlet
              </button>
            </form>
          </section>

          {/* Staff Permissions Column */}
          <section className="lg:col-span-7 rounded-3xl bg-white border border-[#e6e0d4] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-heading text-base font-extrabold text-[#100f23] flex items-center gap-2">
                <UserCog className="w-4 h-4 text-[#c99b3b]" /> Staff &amp; Permissions
              </h2>
              <span className="px-2.5 py-1 rounded-full bg-[#fbfaf7] border border-[#e6e0d4] text-[11px] font-bold text-[#5a5449]">
                {members.length} Member{members.length === 1 ? "" : "s"}
              </span>
            </div>

            {/* Search & Role Filter */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[180px]">
                <Search className="w-3.5 h-3.5 text-[#7a7468] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={staffSearch}
                  onChange={(e) => setStaffSearch(e.target.value)}
                  placeholder="Search staff by name, email, or phone..."
                  className="w-full h-9 pl-8 pr-3 rounded-xl border border-[#dfd9cb] bg-[#fbfaf7] text-xs font-semibold text-[#100f23] focus:border-[#4f28c9] focus:outline-none"
                />
              </div>
              <select
                value={staffRoleFilter}
                onChange={(e) => setStaffRoleFilter(e.target.value)}
                className="h-9 px-3 rounded-xl border border-[#dfd9cb] bg-white text-xs font-bold text-[#100f23] focus:border-[#4f28c9] focus:outline-none cursor-pointer"
              >
                <option value="ALL">All Roles</option>
                <option value="OWNER">Owner</option>
                <option value="MANAGER">Manager</option>
                <option value="CASHIER">Cashier</option>
                <option value="WAITER">Waiter</option>
                <option value="KITCHEN">Kitchen</option>
                <option value="STAFF">Staff</option>
              </select>
            </div>

            <div className="divide-y divide-[#f3f0e9]">
              {members
                .filter((m) => {
                  const matchesRole = staffRoleFilter === "ALL" || m.role === staffRoleFilter;
                  const q = staffSearch.trim().toLowerCase();
                  if (!q) return matchesRole;
                  return (
                    matchesRole &&
                    (m.user.name.toLowerCase().includes(q) ||
                      (m.user.email || "").toLowerCase().includes(q) ||
                      (m.user.phone || "").toLowerCase().includes(q) ||
                      (m.branch?.name || "").toLowerCase().includes(q))
                  );
                })
                .map((m) => {
                  const initials = m.user.name
                    .split(" ")
                    .map((p) => p[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase();
                  return (
                    <div
                      key={m.id}
                      className="py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs"
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedStaff(m)}
                        className="flex items-center gap-3 text-left min-w-0 flex-1 cursor-pointer group"
                      >
                        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#161332] to-[#4f28c9] text-[#f3d893] font-extrabold text-[11px] flex items-center justify-center shrink-0">
                          {initials || "ST"}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-[#100f23] group-hover:text-[#4f28c9] transition truncate">
                              {m.user.name}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full border text-[9.5px] font-extrabold uppercase ${
                                STATUS_COLORS[m.status] || STATUS_COLORS.ACTIVE
                              }`}
                            >
                              {m.status}
                            </span>
                          </div>
                          <div className="text-[#7a7468] truncate mt-0.5">
                            {[m.user.email, m.user.phone].filter(Boolean).join(" · ") || "No contact"}
                            {m.branch ? ` · ${m.branch.name}` : " · All Outlets"}
                          </div>
                        </div>
                      </button>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {m.role === "OWNER" ? (
                          <span className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold ${ROLE_COLORS.OWNER}`}>
                            OWNER
                          </span>
                        ) : (
                          <select
                            value={m.role}
                            onChange={(e) => void updateRole(m.id, e.target.value)}
                            className={`h-8 px-2 rounded-lg text-[10.5px] font-bold border border-transparent cursor-pointer ${
                              ROLE_COLORS[m.role] || ROLE_COLORS.STAFF
                            }`}
                          >
                            <option value="MANAGER">MANAGER</option>
                            <option value="CASHIER">CASHIER</option>
                            <option value="WAITER">WAITER</option>
                            <option value="KITCHEN">KITCHEN</option>
                            <option value="STAFF">STAFF</option>
                          </select>
                        )}
                        <button
                          type="button"
                          onClick={() => setSelectedStaff(m)}
                          title="View staff details"
                          className="p-1.5 text-[#5a5449] hover:text-[#100f23] hover:bg-[#f3f0e9] rounded-lg cursor-pointer transition"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditStaff(m)}
                          title="Edit staff details"
                          className="p-1.5 text-[#4f28c9] hover:bg-[#f3f0ff] rounded-lg cursor-pointer transition"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        {m.role !== "OWNER" && (
                          <button
                            type="button"
                            onClick={() => setDeletingStaff(m)}
                            title="Remove staff"
                            className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
            </div>

            <form onSubmit={addStaff} className="space-y-2.5 pt-3 border-t border-[#f3f0e9]">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#7a7468]">
                Add New Staff Member
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  required
                  placeholder="Full name *"
                  value={staffForm.name}
                  onChange={(e) => setStaffForm((p) => ({ ...p, name: e.target.value }))}
                  className="h-9 px-3 rounded-xl border border-[#dfd9cb] text-xs font-semibold focus:border-[#4f28c9] focus:outline-none"
                />
                <input
                  type="email"
                  placeholder="Email address"
                  value={staffForm.email}
                  onChange={(e) => setStaffForm((p) => ({ ...p, email: e.target.value }))}
                  className="h-9 px-3 rounded-xl border border-[#dfd9cb] text-xs font-semibold focus:border-[#4f28c9] focus:outline-none"
                />
                <input
                  placeholder="Mobile number"
                  value={staffForm.phone}
                  onChange={(e) => setStaffForm((p) => ({ ...p, phone: e.target.value }))}
                  className="h-9 px-3 rounded-xl border border-[#dfd9cb] text-xs font-semibold focus:border-[#4f28c9] focus:outline-none"
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={staffForm.role}
                    onChange={(e) => setStaffForm((p) => ({ ...p, role: e.target.value }))}
                    className="h-9 px-2.5 rounded-xl border border-[#dfd9cb] bg-white text-xs font-bold focus:border-[#4f28c9] focus:outline-none"
                  >
                    <option value="MANAGER">Manager</option>
                    <option value="CASHIER">Cashier</option>
                    <option value="WAITER">Waiter</option>
                    <option value="KITCHEN">Kitchen</option>
                    <option value="STAFF">Staff</option>
                  </select>
                  <select
                    value={staffForm.branchId}
                    onChange={(e) => setStaffForm((p) => ({ ...p, branchId: e.target.value }))}
                    className="h-9 px-2.5 rounded-xl border border-[#dfd9cb] bg-white text-xs font-bold focus:border-[#4f28c9] focus:outline-none"
                  >
                    <option value="">All Outlets</option>
                    {branches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <button
                type="submit"
                className="w-full h-9.5 rounded-xl bg-gradient-to-r from-[#161332] to-[#4f28c9] text-[#f3d893] text-xs font-extrabold cursor-pointer hover:opacity-95 transition flex items-center justify-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" /> Add Staff Member
              </button>
            </form>
          </section>
        </div>
      ) : (
        /* Plan Info Tab */
        <div className="space-y-4">
          <section className="rounded-3xl bg-gradient-to-br from-indigo-600 via-violet-600 to-purple-600 p-7 text-white shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 border border-white/20 text-white text-[10px] font-bold uppercase tracking-wider mb-2">
                <Crown className="w-3.5 h-3.5" /> Active Subscription
              </span>
              <h2 className="font-heading text-2xl sm:text-3xl font-extrabold">
                {data.profile.subscription?.planName || "IDC Restaurant Starter"}
              </h2>
              <p className="text-xs sm:text-sm text-indigo-100/80 mt-1">
                Status:{" "}
                <strong className="uppercase text-white">
                  {data.profile.subscription?.status || "Active Free Trial"}
                </strong>
                {data.profile.subscription?.currentPeriodEnd
                  ? ` · Renews ${new Date(data.profile.subscription.currentPeriodEnd).toLocaleDateString("en-IN")}`
                  : ""}
              </p>
            </div>
            <div className="text-right">
              <div className="font-heading text-3xl font-extrabold text-white">
                {data.profile.subscription ? `₹${data.profile.subscription.priceMonthly}` : "₹0"}
                <span className="text-xs text-indigo-200 font-semibold">/mo</span>
              </div>
            </div>
          </section>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-2xl bg-white border border-[#e6e0d4] p-5">
              <div className="text-[11px] font-bold uppercase text-[#7a7468]">Tables Configured</div>
              <div className="font-heading text-2xl font-extrabold text-[#100f23] mt-1">
                {data.usage.tablesCount}
              </div>
            </div>
            <div className="rounded-2xl bg-white border border-[#e6e0d4] p-5">
              <div className="text-[11px] font-bold uppercase text-[#7a7468]">Menu Items</div>
              <div className="font-heading text-2xl font-extrabold text-[#4f28c9] mt-1">
                {data.usage.menuItemsCount}
              </div>
            </div>
            <div className="rounded-2xl bg-white border border-[#e6e0d4] p-5">
              <div className="text-[11px] font-bold uppercase text-[#7a7468]">Orders Processed</div>
              <div className="font-heading text-2xl font-extrabold text-emerald-700 mt-1">
                {data.usage.ordersCount}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Staff Details Modal */}
      {selectedStaff && (
        <div className="fixed inset-0 z-50 bg-[#100f23]/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-white border border-[#e6e0d4] shadow-2xl overflow-hidden">
            <div className="px-6 py-4 bg-[#fbfaf7] border-b border-[#e6e0d4] flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-extrabold text-[#100f23]">
                <UserCog className="w-4 h-4 text-[#c99b3b]" /> Staff Details
              </div>
              <button
                type="button"
                onClick={() => setSelectedStaff(null)}
                className="p-1.5 rounded-lg text-[#7a7468] hover:bg-[#e6e0d4]/50 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-5 text-xs">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#161332] to-[#4f28c9] text-[#f3d893] font-extrabold text-sm flex items-center justify-center shrink-0">
                  {selectedStaff.user.name
                    .split(" ")
                    .map((p) => p[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase() || "ST"}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-heading text-base font-extrabold text-[#100f23] truncate">
                    {selectedStaff.user.name}
                  </div>
                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                    <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${ROLE_COLORS[selectedStaff.role] || ROLE_COLORS.STAFF}`}>
                      {selectedStaff.role}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${
                        STATUS_COLORS[selectedStaff.status] || STATUS_COLORS.ACTIVE
                      }`}
                    >
                      {selectedStaff.status}
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 rounded-2xl bg-[#fbfaf7] border border-[#e6e0d4] p-4">
                <div className="flex items-center gap-2.5 text-[#100f23]">
                  <Mail className="w-3.5 h-3.5 text-[#7a7468] shrink-0" />
                  <span className="font-semibold text-[#7a7468] w-16">Email:</span>
                  <span className="font-bold truncate">{selectedStaff.user.email || "Not set"}</span>
                </div>
                <div className="flex items-center gap-2.5 text-[#100f23]">
                  <Phone className="w-3.5 h-3.5 text-[#7a7468] shrink-0" />
                  <span className="font-semibold text-[#7a7468] w-16">Mobile:</span>
                  <span className="font-bold">{selectedStaff.user.phone || "Not set"}</span>
                </div>
                <div className="flex items-center gap-2.5 text-[#100f23]">
                  <Building2 className="w-3.5 h-3.5 text-[#7a7468] shrink-0" />
                  <span className="font-semibold text-[#7a7468] w-16">Outlet:</span>
                  <span className="font-bold">{selectedStaff.branch?.name || "All Outlets"}</span>
                </div>
                <div className="flex items-center gap-2.5 text-[#100f23]">
                  <Calendar className="w-3.5 h-3.5 text-[#7a7468] shrink-0" />
                  <span className="font-semibold text-[#7a7468] w-16">Joined:</span>
                  <span className="font-bold">
                    {selectedStaff.createdAt
                      ? new Date(selectedStaff.createdAt).toLocaleDateString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })
                      : "Active Member"}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#7a7468]">
                  Role Permissions
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(ROLE_PERMISSIONS[selectedStaff.role] || ROLE_PERMISSIONS.STAFF).map((perm) => (
                    <span
                      key={perm}
                      className="px-2.5 py-1 rounded-lg bg-[#f3f0ff] text-[#4f28c9] text-[11px] font-bold"
                    >
                      {perm}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-[#f3f0e9]">
                {selectedStaff.role !== "OWNER" && (
                  <>
                    <button
                      type="button"
                      onClick={() => void toggleStaffStatus(selectedStaff)}
                      className="h-9 px-3 rounded-xl border border-[#dfd9cb] bg-white text-xs font-bold text-[#100f23] hover:bg-[#fbfaf7] flex items-center gap-1.5 cursor-pointer"
                    >
                      {selectedStaff.status === "ACTIVE" ? (
                        <>
                          <UserX className="w-3.5 h-3.5 text-amber-600" /> Suspend
                        </>
                      ) : (
                        <>
                          <UserCheck className="w-3.5 h-3.5 text-emerald-600" /> Activate
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingStaff(selectedStaff)}
                      className="h-9 px-3 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const target = selectedStaff;
                    setSelectedStaff(null);
                    openEditStaff(target);
                  }}
                  className="h-9 px-4 rounded-xl bg-gradient-to-r from-[#161332] to-[#4f28c9] text-[#f3d893] text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" /> Edit Details
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Staff Modal */}
      {editingStaff && (
        <div className="fixed inset-0 z-50 bg-[#100f23]/55 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={saveEditStaff}
            className="w-full max-w-md rounded-3xl bg-white border border-[#e6e0d4] shadow-2xl overflow-hidden"
          >
            <div className="px-6 py-4 bg-[#fbfaf7] border-b border-[#e6e0d4] flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-extrabold text-[#100f23]">
                <Edit3 className="w-4 h-4 text-[#4f28c9]" /> Edit Staff Details
              </div>
              <button
                type="button"
                onClick={() => setEditingStaff(null)}
                className="p-1.5 rounded-lg text-[#7a7468] hover:bg-[#e6e0d4]/50 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-3.5 text-xs">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[#7a7468]">Full Name *</label>
                <input
                  required
                  value={staffEditForm.name}
                  onChange={(e) => setStaffEditForm((p) => ({ ...p, name: e.target.value }))}
                  className="w-full h-9.5 px-3 rounded-xl border border-[#dfd9cb] bg-[#fbfaf7] font-bold text-[#100f23] focus:border-[#4f28c9] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-[#7a7468]">Email Address</label>
                  <input
                    type="email"
                    value={staffEditForm.email}
                    onChange={(e) => setStaffEditForm((p) => ({ ...p, email: e.target.value }))}
                    placeholder="staff@restaurant.com"
                    className="w-full h-9.5 px-3 rounded-xl border border-[#dfd9cb] bg-[#fbfaf7] font-semibold text-[#100f23] focus:border-[#4f28c9] focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-[#7a7468]">Mobile Number</label>
                  <input
                    value={staffEditForm.phone}
                    onChange={(e) => setStaffEditForm((p) => ({ ...p, phone: e.target.value }))}
                    placeholder="+91 98765 43210"
                    className="w-full h-9.5 px-3 rounded-xl border border-[#dfd9cb] bg-[#fbfaf7] font-semibold text-[#100f23] focus:border-[#4f28c9] focus:outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-[#7a7468]">Role</label>
                  <select
                    disabled={editingStaff.role === "OWNER"}
                    value={staffEditForm.role}
                    onChange={(e) => setStaffEditForm((p) => ({ ...p, role: e.target.value }))}
                    className="w-full h-9.5 px-2.5 rounded-xl border border-[#dfd9cb] bg-white font-bold text-[#100f23] disabled:opacity-60"
                  >
                    {editingStaff.role === "OWNER" && <option value="OWNER">Owner</option>}
                    <option value="MANAGER">Manager</option>
                    <option value="CASHIER">Cashier</option>
                    <option value="WAITER">Waiter</option>
                    <option value="KITCHEN">Kitchen</option>
                    <option value="STAFF">Staff</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-[#7a7468]">Status</label>
                  <select
                    disabled={editingStaff.role === "OWNER"}
                    value={staffEditForm.status}
                    onChange={(e) => setStaffEditForm((p) => ({ ...p, status: e.target.value }))}
                    className="w-full h-9.5 px-2.5 rounded-xl border border-[#dfd9cb] bg-white font-bold text-[#100f23] disabled:opacity-60"
                  >
                    <option value="ACTIVE">Active</option>
                    <option value="SUSPENDED">Suspended</option>
                    <option value="INVITED">Invited</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-[#7a7468]">Outlet</label>
                  <select
                    value={staffEditForm.branchId}
                    onChange={(e) => setStaffEditForm((p) => ({ ...p, branchId: e.target.value }))}
                    className="w-full h-9.5 px-2.5 rounded-xl border border-[#dfd9cb] bg-white font-bold text-[#100f23]"
                  >
                    <option value="">All Outlets</option>
                    {branches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#f3f0e9]">
                <button
                  type="button"
                  onClick={() => setEditingStaff(null)}
                  className="h-9 px-3.5 rounded-xl border border-[#dfd9cb] bg-white text-xs font-bold text-[#5a5449] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingStaff}
                  className="h-9 px-4 rounded-xl bg-gradient-to-r from-[#161332] to-[#4f28c9] text-[#f3d893] text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" /> {savingStaff ? "Saving..." : "Save Staff"}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Delete Staff Confirmation Modal */}
      {deletingStaff && (
        <div className="fixed inset-0 z-50 bg-[#100f23]/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white border border-[#e6e0d4] shadow-2xl p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-heading text-base font-extrabold text-[#100f23]">
                  Remove Staff Member?
                </h3>
                <p className="text-xs text-[#7a7468] mt-0.5">
                  This will revoke POS &amp; outlet access immediately.
                </p>
              </div>
            </div>
            <div className="p-3 rounded-2xl bg-[#fbfaf7] border border-[#e6e0d4] text-xs">
              <div className="font-bold text-[#100f23]">{deletingStaff.user.name}</div>
              <div className="text-[#7a7468]">
                {deletingStaff.role} · {deletingStaff.user.email || deletingStaff.user.phone || "No contact"}
              </div>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeletingStaff(null)}
                className="h-9 px-3.5 rounded-xl border border-[#dfd9cb] bg-white text-xs font-bold text-[#5a5449] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void confirmDeleteStaff()}
                className="h-9 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold cursor-pointer"
              >
                Yes, Remove Staff
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Outlet Branch Modal */}
      {editingBranch && (
        <div className="fixed inset-0 z-50 bg-[#100f23]/55 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={saveEditBranch}
            className="w-full max-w-sm rounded-3xl bg-white border border-[#e6e0d4] shadow-2xl overflow-hidden"
          >
            <div className="px-6 py-4 bg-[#fbfaf7] border-b border-[#e6e0d4] flex items-center justify-between">
              <div className="text-sm font-extrabold text-[#100f23]">Edit Outlet Branch</div>
              <button
                type="button"
                onClick={() => setEditingBranch(null)}
                className="p-1.5 rounded-lg text-[#7a7468] hover:bg-[#e6e0d4]/50 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-3 text-xs">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[#7a7468]">Branch Name *</label>
                <input
                  required
                  value={branchEditForm.name}
                  onChange={(e) => setBranchEditForm((p) => ({ ...p, name: e.target.value }))}
                  className="w-full h-9.5 px-3 rounded-xl border border-[#dfd9cb] bg-[#fbfaf7] font-bold text-[#100f23]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[#7a7468]">Address</label>
                <input
                  value={branchEditForm.address}
                  onChange={(e) => setBranchEditForm((p) => ({ ...p, address: e.target.value }))}
                  className="w-full h-9.5 px-3 rounded-xl border border-[#dfd9cb] bg-[#fbfaf7] font-semibold text-[#100f23]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[#7a7468]">Phone</label>
                <input
                  value={branchEditForm.phone}
                  onChange={(e) => setBranchEditForm((p) => ({ ...p, phone: e.target.value }))}
                  className="w-full h-9.5 px-3 rounded-xl border border-[#dfd9cb] bg-[#fbfaf7] font-semibold text-[#100f23]"
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingBranch(null)}
                  className="h-9 px-3.5 rounded-xl border border-[#dfd9cb] bg-white text-xs font-bold text-[#5a5449] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-9 px-4 rounded-xl bg-[#100f23] text-[#f3d893] text-xs font-extrabold cursor-pointer"
                >
                  Save Branch
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Delete Outlet Branch Confirmation Modal */}
      {deletingBranch && (
        <div className="fixed inset-0 z-50 bg-[#100f23]/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white border border-[#e6e0d4] shadow-2xl p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-heading text-base font-extrabold text-[#100f23]">
                  Delete Outlet Branch?
                </h3>
                <p className="text-xs text-[#7a7468] mt-0.5">
                  Remove <strong>{deletingBranch.name}</strong> from your outlets?
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeletingBranch(null)}
                className="h-9 px-3.5 rounded-xl border border-[#dfd9cb] bg-white text-xs font-bold text-[#5a5449] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void confirmDeleteBranch()}
                className="h-9 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold cursor-pointer"
              >
                Delete Branch
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
