"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Bell, CheckCircle2, ImagePlus, Pause, Play, Send, Trash2 } from "lucide-react";
import { BANNER_THEMES, extractThemeFromTitle } from "@/lib/banner-themes";

interface NotificationRow {
  id: string;
  title: string;
  message: string;
  type: "INFO" | "UPDATE" | "WARNING" | "PROMO" | "FESTIVAL" | "AD";
  targetVertical: string;
  targetProfileId: string | null;
  targetBusinessName: string | null;
  ctaLabel: string | null;
  ctaUrl: string | null;
  active: boolean;
  readCount: number;
  createdAt: string;
}

interface TenantOption {
  id: string;
  businessName: string;
  vertical: string;
}

const TYPE_STYLE: Record<string, string> = {
  UPDATE: "bg-indigo-50 text-indigo-700 border-indigo-200",
  INFO: "bg-blue-50 text-blue-700 border-blue-200",
  WARNING: "bg-amber-50 text-amber-800 border-amber-200",
  PROMO: "bg-emerald-50 text-emerald-700 border-emerald-200",
  FESTIVAL: "bg-orange-50 text-orange-800 border-orange-200",
  AD: "bg-violet-50 text-violet-800 border-violet-200",
};

function NotificationsContent() {
  const searchParams = useSearchParams();
  const presetTenant = searchParams.get("tenant") || "";
  const presetVertical = searchParams.get("vertical") || "ALL";

  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [tenants, setTenants] = useState<TenantOption[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const [form, setForm] = useState({
    title: "",
    message: "",
    type: "UPDATE" as NotificationRow["type"],
    audience: presetTenant ? "TENANT" : presetVertical === "restaurant" ? "restaurant" : "ALL",
    targetProfileId: presetTenant,
    ctaLabel: "",
    ctaUrl: "",
    imageUrl: "",
    startsAt: "",
    expiresAt: "",
  });
  const [uploadingImg, setUploadingImg] = useState(false);

  const load = async () => {
    const res = await fetch("/api/admin/notifications", { cache: "no-store" });
    if (!res.ok) return;
    const d = await res.json();
    setNotifications(d.notifications || []);
    setTenants(d.tenants || []);
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2800);
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      const finalMessage =
        (form.type === "FESTIVAL" || form.type === "AD") && form.imageUrl.trim()
          ? `[img:${form.imageUrl.trim()}] ${form.message.trim()}`
          : form.message;
      const res = await fetch("/api/admin/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: form.title,
          message: finalMessage,
          type: form.type,
          targetVertical: form.audience === "TENANT" ? "ALL" : form.audience,
          targetProfileId: form.audience === "TENANT" ? form.targetProfileId || null : null,
          ctaLabel: form.ctaLabel || null,
          ctaUrl: form.ctaUrl || null,
          startsAt: form.startsAt || null,
          expiresAt: form.expiresAt || null,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Failed to send");
      }
      setForm((p) => ({
        ...p,
        title: "",
        message: "",
        ctaLabel: "",
        ctaUrl: "",
        imageUrl: "",
        startsAt: "",
        expiresAt: "",
      }));
      await load();
      notify("Notification pushed live to tenant bell!");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Error sending notification");
    } finally {
      setSending(false);
    }
  };

  const toggleActive = async (id: string, active: boolean) => {
    await fetch("/api/admin/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, active: !active }),
    });
    await load();
  };

  const deleteNotification = async (id: string) => {
    await fetch(`/api/admin/notifications?id=${id}`, { method: "DELETE" });
    await load();
    notify("Notification deleted");
  };

  const handleBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/upload-banner", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Upload failed");
      setForm((p) => ({ ...p, imageUrl: data.url }));
      notify("Banner image uploaded!");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Image upload failed");
    } finally {
      setUploadingImg(false);
    }
  };

  const previewThemeMeta = extractThemeFromTitle(form.title || "Festive Campaign", form.type);
  const previewTheme = BANNER_THEMES[previewThemeMeta.theme] || BANNER_THEMES.clean;

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-2xl bg-slate-900 text-amber-300 text-xs font-bold shadow-2xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {toast}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Composer */}
        <form
          onSubmit={handleSend}
          className="lg:col-span-5 rounded-3xl bg-white border border-slate-200 p-6 shadow-xs space-y-4"
        >
          <div className="flex items-center gap-2.5 pb-2 border-b border-slate-100">
            <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#161332] to-[#4f28c9] text-[#f3d893] flex items-center justify-center">
              <Send className="w-4 h-4" />
            </span>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">Send Update / Alert</h2>
              <p className="text-[11px] text-slate-500">Appears instantly in tenant notification bells</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block font-bold text-slate-600 mb-1">Type</label>
              <select
                value={form.type}
                onChange={(e) => setForm((p) => ({ ...p, type: e.target.value as NotificationRow["type"] }))}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white font-bold"
              >
                <option value="UPDATE">Feature Update</option>
                <option value="INFO">Announcement</option>
                <option value="WARNING">Billing / Alert</option>
                <option value="PROMO">Plan Offer</option>
                <option value="FESTIVAL">Festival Animated Banner</option>
                <option value="AD">Sponsored Ad Banner</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">Audience</label>
              <select
                value={form.audience}
                onChange={(e) => setForm((p) => ({ ...p, audience: e.target.value }))}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white font-bold"
              >
                <option value="ALL">All Businesses</option>
                <option value="restaurant">Restaurant POS Only</option>
                <option value="TENANT">Specific Tenant</option>
              </select>
            </div>
          </div>

          {form.audience === "TENANT" && (
            <div className="text-xs">
              <label className="block font-bold text-slate-600 mb-1">Select Tenant</label>
              <select
                required
                value={form.targetProfileId}
                onChange={(e) => setForm((p) => ({ ...p, targetProfileId: e.target.value }))}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white font-bold"
              >
                <option value="">Choose business...</option>
                {tenants.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.businessName} ({t.vertical})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="text-xs">
            <label className="block font-bold text-slate-600 mb-1">Title *</label>
            <input
              required
              placeholder={
                form.type === "FESTIVAL"
                  ? "e.g. [diwali] Happy Diwali! Flat 20% Off Annual Plans"
                  : form.type === "AD"
                  ? "e.g. [sponsored_ad] Print GST Bills Faster with Thermal Printer"
                  : "e.g. New Best Seller Tag & Photo Menu Live!"
              }
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              className="w-full h-10 px-3.5 rounded-xl border border-slate-200 text-sm font-semibold focus:border-indigo-500 focus:outline-none"
            />
          </div>

          {(form.type === "FESTIVAL" || form.type === "AD") && (
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-600 mb-1">
                  Banner Image (Upload or URL)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="https://... or /banners/..."
                    value={form.imageUrl}
                    onChange={(e) => setForm((p) => ({ ...p, imageUrl: e.target.value }))}
                    className="flex-1 h-10 px-3.5 rounded-xl border border-slate-200 text-xs font-medium focus:border-indigo-500 focus:outline-none"
                  />
                  <label className="h-10 px-3 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0">
                    <ImagePlus className="w-3.5 h-3.5" />
                    <span>{uploadingImg ? "..." : "Upload"}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      onChange={handleBannerUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Schedule Start (Optional)</label>
                  <input
                    type="datetime-local"
                    value={form.startsAt}
                    onChange={(e) => setForm((p) => ({ ...p, startsAt: e.target.value }))}
                    className="w-full h-9 px-2.5 rounded-xl border border-slate-200 text-[11px] font-semibold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Auto-Expire (Optional)</label>
                  <input
                    type="datetime-local"
                    value={form.expiresAt}
                    onChange={(e) => setForm((p) => ({ ...p, expiresAt: e.target.value }))}
                    className="w-full h-9 px-2.5 rounded-xl border border-slate-200 text-[11px] font-semibold"
                  />
                </div>
              </div>

              {/* Live Client Hero Preview */}
              <div className="space-y-1">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                  Live Client Hero Preview
                </span>
                <div className={`relative overflow-hidden rounded-2xl border p-4 ${previewTheme.containerClass}`}>
                  {form.imageUrl && (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={form.imageUrl}
                        alt="Preview"
                        className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-35"
                      />
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0f172a]/90 via-[#1e1b4b]/70 to-transparent" />
                    </>
                  )}
                  <div className="relative z-10 space-y-1">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[9.5px] font-extrabold uppercase ${previewTheme.accentBadgeClass}`}>
                      <span>{previewTheme.emoji}</span>
                      {previewThemeMeta.cleanTitle || "Festive Banner"}
                    </span>
                    <div className="text-sm font-extrabold">Client Business Name</div>
                    <p className="text-[11px] text-white/85 line-clamp-2">
                      {form.message || "Your festive greeting or ad message will appear here."}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="text-xs">
            <label className="block font-bold text-slate-600 mb-1">Message *</label>
            <textarea
              required
              rows={4}
              placeholder="Write your update, maintenance notice, or subscription reminder..."
              value={form.message}
              onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))}
              className="w-full p-3.5 rounded-xl border border-slate-200 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <input
              placeholder="Button label (optional)"
              value={form.ctaLabel}
              onChange={(e) => setForm((p) => ({ ...p, ctaLabel: e.target.value }))}
              className="h-9.5 px-3 rounded-xl border border-slate-200"
            />
            <input
              placeholder="Link (/restaurant/menu)"
              value={form.ctaUrl}
              onChange={(e) => setForm((p) => ({ ...p, ctaUrl: e.target.value }))}
              className="h-9.5 px-3 rounded-xl border border-slate-200"
            />
          </div>

          <button
            type="submit"
            disabled={sending}
            className="w-full h-11 rounded-xl bg-gradient-to-r from-[#161332] to-[#4f28c9] text-[#f3d893] text-sm font-extrabold shadow-md cursor-pointer disabled:opacity-50"
          >
            {sending ? "Sending..." : "Push Notification Live"}
          </button>
        </form>

        {/* Sent History */}
        <div className="lg:col-span-7 rounded-3xl bg-white border border-slate-200 overflow-hidden shadow-xs">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <Bell className="w-4 h-4 text-indigo-600" /> Broadcast &amp; Update History
            </h2>
            <span className="text-xs font-semibold text-slate-400">
              {notifications.length} total
            </span>
          </div>
          <div className="divide-y divide-slate-100">
            {notifications.length === 0 ? (
              <p className="p-10 text-center text-xs text-slate-400">
                No notifications sent yet. Use the form on the left to announce updates.
              </p>
            ) : (
              notifications.map((n) => (
                <div key={n.id} className={`p-5 space-y-2 ${n.active ? "" : "opacity-55"}`}>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className={`px-2 py-0.5 rounded-md border text-[10px] font-bold uppercase ${TYPE_STYLE[n.type] || TYPE_STYLE.INFO}`}>
                          {n.type}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-bold">
                          {n.targetBusinessName
                            ? `To: ${n.targetBusinessName}`
                            : n.targetVertical === "ALL"
                            ? "All Businesses"
                            : `Vertical: ${n.targetVertical}`}
                        </span>
                        <span className="text-[10.5px] text-slate-400 font-semibold">
                          {n.readCount} read(s)
                        </span>
                      </div>
                      <h3 className="text-sm font-extrabold text-slate-900">{n.title}</h3>
                      <p className="text-xs text-slate-600 leading-relaxed">{n.message}</p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => void toggleActive(n.id, n.active)}
                        title={n.active ? "Pause" : "Activate"}
                        className="h-8 w-8 rounded-lg border border-slate-200 hover:bg-slate-50 flex items-center justify-center cursor-pointer"
                      >
                        {n.active ? <Pause className="w-3.5 h-3.5 text-amber-600" /> : <Play className="w-3.5 h-3.5 text-emerald-600" />}
                      </button>
                      <button
                        onClick={() => void deleteNotification(n.id)}
                        title="Delete"
                        className="h-8 w-8 rounded-lg hover:bg-rose-50 text-rose-500 flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AdminNotificationsPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-sm text-slate-500">Loading...</div>}>
      <NotificationsContent />
    </Suspense>
  );
}
