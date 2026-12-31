"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Building2,
  Camera,
  CheckCircle2,
  Crown,
  Edit3,
  Globe,
  Plus,
  Save,
  ShieldCheck,
  Store,
  Trash2,
  UserCog,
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
  isMain: boolean;
}

interface MemberRow {
  id: string;
  role: string;
  status: string;
  user: { id: string; name: string; email: string | null; phone: string | null };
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
  const [staffForm, setStaffForm] = useState({
    name: "",
    identifier: "",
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
    }
  };

  const addStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/restaurant/staff", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "staff", ...staffForm, branchId: staffForm.branchId || null }),
    });
    if (res.ok) {
      setStaffForm({ name: "", identifier: "", role: "MANAGER", branchId: "" });
      await loadData();
      notify("Staff member added!");
    }
  };

  const updateRole = async (id: string, role: string) => {
    await fetch("/api/restaurant/staff", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, role }),
    });
    await loadData();
  };

  const removeStaff = async (id: string) => {
    await fetch(`/api/restaurant/staff?id=${id}`, { method: "DELETE" });
    await loadData();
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
                    <img src={form.logoUrl} alt="Outlet logo" className="w-full h-full object-cover" />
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
                {renderField("UPI ID", "upiId", "name@upi")}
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
            <h2 className="font-heading text-base font-extrabold text-[#100f23] flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[#c99b3b]" /> Outlets / Branches
            </h2>
            <div className="space-y-2">
              {branches.map((b) => (
                <div
                  key={b.id}
                  className="p-3 rounded-xl border border-[#e6e0d4] bg-[#fbfaf7] flex items-center justify-between text-xs"
                >
                  <div>
                    <div className="font-bold text-[#100f23]">{b.name}</div>
                    {b.address && <div className="text-[#7a7468]">{b.address}</div>}
                  </div>
                  {b.isMain && (
                    <span className="px-2 py-0.5 rounded-full bg-[#100f23] text-[#f3d893] text-[10px] font-bold">
                      Main
                    </span>
                  )}
                </div>
              ))}
            </div>
            <form onSubmit={addOutlet} className="space-y-2 pt-2 border-t border-[#f3f0e9]">
              <input
                placeholder="New outlet name"
                value={outletName}
                onChange={(e) => setOutletName(e.target.value)}
                className="w-full h-9 px-3 rounded-xl border border-[#dfd9cb] text-xs font-semibold"
              />
              <input
                placeholder="Address (optional)"
                value={outletAddress}
                onChange={(e) => setOutletAddress(e.target.value)}
                className="w-full h-9 px-3 rounded-xl border border-[#dfd9cb] text-xs"
              />
              <button
                type="submit"
                className="w-full h-9.5 rounded-xl bg-[#100f23] text-[#f3d893] text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Outlet
              </button>
            </form>
          </section>

          {/* Staff Permissions Column */}
          <section className="lg:col-span-7 rounded-3xl bg-white border border-[#e6e0d4] p-6 space-y-4">
            <h2 className="font-heading text-base font-extrabold text-[#100f23] flex items-center gap-2">
              <UserCog className="w-4 h-4 text-[#c99b3b]" /> Staff &amp; Permissions
            </h2>
            <div className="divide-y divide-[#f3f0e9]">
              {members.map((m) => (
                <div key={m.id} className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="font-bold text-[#100f23]">{m.user.name}</div>
                    <div className="text-[#7a7468]">
                      {m.user.email || m.user.phone || "No contact"}
                      {m.branch ? ` · ${m.branch.name}` : ""}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {m.role === "OWNER" ? (
                      <span className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold ${ROLE_COLORS.OWNER}`}>
                        OWNER
                      </span>
                    ) : (
                      <>
                        <select
                          value={m.role}
                          onChange={(e) => void updateRole(m.id, e.target.value)}
                          className={`h-8 px-2 rounded-lg text-[10.5px] font-bold border border-transparent cursor-pointer ${ROLE_COLORS[m.role] || ROLE_COLORS.STAFF}`}
                        >
                          <option value="MANAGER">MANAGER</option>
                          <option value="CASHIER">CASHIER</option>
                          <option value="WAITER">WAITER</option>
                          <option value="KITCHEN">KITCHEN</option>
                          <option value="STAFF">STAFF</option>
                        </select>
                        <button
                          onClick={() => void removeStaff(m.id)}
                          className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
            <form onSubmit={addStaff} className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-3 border-t border-[#f3f0e9]">
              <input
                required
                placeholder="Staff name"
                value={staffForm.name}
                onChange={(e) => setStaffForm((p) => ({ ...p, name: e.target.value }))}
                className="h-9 px-3 rounded-xl border border-[#dfd9cb] text-xs font-semibold"
              />
              <input
                required
                placeholder="Email or mobile"
                value={staffForm.identifier}
                onChange={(e) => setStaffForm((p) => ({ ...p, identifier: e.target.value }))}
                className="h-9 px-3 rounded-xl border border-[#dfd9cb] text-xs font-semibold"
              />
              <select
                value={staffForm.role}
                onChange={(e) => setStaffForm((p) => ({ ...p, role: e.target.value }))}
                className="h-9 px-2.5 rounded-xl border border-[#dfd9cb] bg-white text-xs font-bold"
              >
                <option value="MANAGER">Manager</option>
                <option value="CASHIER">Cashier</option>
                <option value="WAITER">Waiter</option>
                <option value="KITCHEN">Kitchen</option>
                <option value="STAFF">Staff</option>
              </select>
              <button
                type="submit"
                className="h-9 rounded-xl bg-gradient-to-r from-[#161332] to-[#4f28c9] text-[#f3d893] text-xs font-extrabold cursor-pointer"
              >
                + Add Staff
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
    </div>
  );
}
