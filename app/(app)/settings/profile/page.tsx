"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

export default function ProfileSettingsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [isLocked, setIsLocked] = useState(true);

  const [profileId, setProfileId] = useState<string | null>(null);
  // Form state
  const [businessType, setBusinessType] = useState<string>("individual");
  const [businessName, setBusinessName] = useState("");
  const [vertical, setVertical] = useState("");

  // Localization state
  const [country, setCountry] = useState("India");
  const [currency, setCurrency] = useState("INR");

  // Tax and payment details
  const [gstin, setGstin] = useState("");
  const [pan, setPan] = useState("");
  const [upiId, setUpiId] = useState("");
  const [logoUrl, setLogoUrl] = useState("");

  const [catReqOpen, setCatReqOpen] = useState(false);
  const [requestedVertical, setRequestedVertical] = useState("restaurant");
  const [catReason, setCatReason] = useState("");
  const [catSubmitting, setCatSubmitting] = useState(false);

  const submitCategoryRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setCatSubmitting(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await fetch("/api/settings/category-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestedVertical,
          reason: catReason.trim() || null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to submit request");
      setCatReqOpen(false);
      setCatReason("");
      setSuccessMsg("Category change request sent to Super Admin for approval!");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit request");
    } finally {
      setCatSubmitting(false);
    }
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 1024 * 1024) {
        setError("Logo must be less than 1MB");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setLogoUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Check for existing profile
  useEffect(() => {
    async function checkProfile() {
      try {
        const res = await fetch("/api/business-profiles");
        const data = await res.json();
        if (data.profiles && data.profiles.length > 0) {
          const profile = data.profiles[0];
          setProfileId(profile.id || null);
          setBusinessType(profile.businessType || "individual");
          setBusinessName(profile.businessName || "");
          setVertical(profile.vertical || "");
          setCountry(profile.country || "India");
          setCurrency(profile.currency || "INR");
          setGstin(profile.gstin || "");
          setPan(profile.pan || "");
          setLogoUrl(profile.logoUrl || "");
          if (profile.upiId) {
            setUpiId(profile.upiId);
          } else if (profile.paymentMethods?.length > 0) {
            const pm = profile.paymentMethods.find((p: { isDefault: boolean }) => p.isDefault) || profile.paymentMethods[0];
            setUpiId(pm.value);
          }
        }
      } catch (err) {
        console.error(err);
      } finally {
        setFetching(false);
      }
    }
    checkProfile();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setLoading(true);

    try {
      const res = profileId
        ? await fetch("/api/business-profiles", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              id: profileId,
              businessName,
              businessType,
              country,
              currency,
              gstin: gstin || null,
              pan: pan || null,
              upiId: upiId || null,
              logoUrl: logoUrl || null,
            }),
          })
        : await fetch("/api/business-profiles", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              businessProfile: {
                businessName,
                businessType,
                vertical,
                country,
                currency,
                gstin: gstin || null,
                pan: pan || null,
                upiId: upiId || null,
                logoUrl: logoUrl || null,
              },
              paymentMethod: upiId
                ? { type: "upi", value: upiId, isDefault: true }
                : undefined,
            }),
          });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to save profile");
        return;
      }

      setSuccessMsg("Profile updated successfully!");
      setIsLocked(true); // Re-lock after saving

      // Auto-hide success message
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (fetching) {
    return <div className="p-8 text-center text-gray-500">Loading profile...</div>;
  }

  return (
    <div className="w-full max-w-3xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight" style={{ color: '#1f2029' }}>Organization Profile</h1>
        <p className="mt-1 text-sm text-gray-600">
          Manage your business details, tax information, and primary currency.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8 bg-white p-6 md:p-8 rounded-xl border border-gray-200 shadow-sm">

        {/* Section 1: Basic Info */}
        <div>
          <div className="flex items-center justify-between border-b pb-2 mb-4">
            <h2 className="text-lg font-semibold" style={{ color: '#1f2029' }}>Basic Details</h2>
            <button
              type="button"
              onClick={() => setIsLocked(!isLocked)}
              className="text-sm flex items-center gap-1 text-gray-500 hover:text-gray-800 transition-colors"
            >
              {isLocked ? (
                <>
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
                  Unlock to edit
                </>
              ) : (
                <>
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 9.9-1"></path></svg>
                  Lock
                </>
              )}
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">Business Name *</label>
              <input
                type="text"
                required
                disabled={isLocked}
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                className={`w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary ${isLocked ? 'bg-gray-50 text-gray-500 cursor-not-allowed' : ''}`}
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Industry / Vertical
              </label>
              <select
                value={vertical}
                disabled={Boolean(vertical)}
                onChange={(e) => setVertical(e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary disabled:bg-slate-100 disabled:text-slate-600 disabled:cursor-not-allowed"
              >
                <option value="">Select industry</option>
                <option value="retail">Retail / Shop</option>
                <option value="wholesale">Wholesale</option>
                <option value="freelance">Freelance / Services</option>
                <option value="school">School / Education</option>
                <option value="restaurant">Restaurant / F&amp;B</option>
                <option value="realestate">Real Estate &amp; Property</option>
                <option value="real_estate">Real Estate &amp; Property</option>
                <option value="logistics">Logistics / Transport</option>
                <option value="healthcare">Healthcare</option>
                <option value="tech">Technology</option>
                <option value="other">Other</option>
              </select>
              {vertical && (
                <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[11px] font-medium text-slate-500">
                    Locked after registration · Contact Support Admin to change business category.
                  </p>
                  <button
                    type="button"
                    onClick={() => setCatReqOpen(true)}
                    className="text-[11px] font-bold text-[#6730e3] hover:underline cursor-pointer"
                  >
                    Request Change →
                  </button>
                </div>
              )}
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">Business Type</label>
              <select
                value={businessType}
                disabled={isLocked}
                onChange={(e) => setBusinessType(e.target.value as "individual" | "registered")}
                className={`w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary ${isLocked ? 'bg-gray-50 text-gray-500 cursor-not-allowed' : ''}`}
              >
                <option value="individual">Individual (Freelancer, Vendor)</option>
                <option value="registered">Registered Business (LLP, Pvt Ltd)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Section 1.5: Branding */}
        <div>
          <h2 className="text-lg font-semibold border-b pb-2 mb-4" style={{ color: '#1f2029' }}>Business Branding</h2>
          <div className="flex items-center gap-6">
            <div className="w-24 h-24 rounded-xl border border-gray-200 bg-gray-50 flex items-center justify-center overflow-hidden flex-shrink-0">
              {logoUrl ? (
                <img src={logoUrl} alt="Business Logo" loading="lazy" decoding="async" className="w-full h-full object-contain" />
              ) : (
                <span className="text-xs text-gray-400">No Logo</span>
              )}
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">Upload Business Logo (PNG/JPG)</label>
              <input
                type="file"
                accept="image/png, image/jpeg"
                onChange={handleLogoUpload}
                disabled={isLocked}
                className="text-sm file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-primary/10 file:text-primary hover:file:bg-primary/20 cursor-pointer"
              />
              <p className="mt-1.5 text-xs text-gray-500">Maximum file size: 1MB. Recommended ratio 1:1.</p>
            </div>
          </div>
        </div>

        {/* Section 2: Localization */}
        <div>
          <h2 className="text-lg font-semibold border-b pb-2 mb-4" style={{ color: '#1f2029' }}>Localization & Currency</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">Country</label>
              <select
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
              >
                <option value="India">India</option>
                <option value="United States">United States</option>
                <option value="United Kingdom">United Kingdom</option>
                <option value="UAE">UAE</option>
                <option value="Australia">Australia</option>
                <option value="Singapore">Singapore</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">Base Currency</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
              >
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="AED">AED (د.إ)</option>
                <option value="GBP">GBP (£)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Section 3: Tax & Payment */}
        <div>
          <h2 className="text-lg font-semibold border-b pb-2 mb-4" style={{ color: '#1f2029' }}>Tax & Payments</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">GSTIN / VAT Number</label>
              <input
                type="text"
                placeholder="Tax registration number"
                value={gstin}
                onChange={(e) => setGstin(e.target.value.toUpperCase())}
                className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm uppercase focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">UPI ID (Default Payment)</label>
              <input
                type="text"
                placeholder="yourname@upi"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>
          </div>
        </div>

        {error && <div className="text-sm text-red-600 bg-red-50 p-3 rounded-lg border border-red-100"><i className="ti-alert mr-1"></i> {error}</div>}
        {successMsg && <div className="text-sm text-green-600 bg-green-50 p-3 rounded-lg border border-green-100"><i className="ti-check-box mr-1"></i> {successMsg}</div>}

        <div className="flex justify-end pt-4 border-t">
          <button
            type="submit"
            disabled={loading || !businessName}
            className="rounded-lg bg-primary px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-primary-dark disabled:opacity-50 shadow-sm"
            style={{ backgroundColor: '#6730e3' }}
          >
            {loading ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </form>

      {catReqOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <form
            onSubmit={submitCategoryRequest}
            className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 p-6 space-y-4"
          >
            <h3 className="text-base font-extrabold text-slate-900">Request Category Change</h3>
            <p className="text-xs text-slate-500">
              Your request will be reviewed by Super Admin. Current category:{" "}
              <strong className="uppercase text-slate-800">{vertical}</strong>
            </p>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">New Category *</label>
              <select
                value={requestedVertical}
                onChange={(e) => setRequestedVertical(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm bg-white"
              >
                <option value="retail">Retail / Shop</option>
                <option value="wholesale">Wholesale</option>
                <option value="freelance">Freelance / Services</option>
                <option value="school">School / Education</option>
                <option value="restaurant">Restaurant / F&amp;B</option>
                <option value="realestate">Real Estate &amp; Property</option>
                <option value="real_estate">Real Estate &amp; Property</option>
                <option value="logistics">Logistics / Transport</option>
                <option value="healthcare">Healthcare</option>
                <option value="tech">Technology</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Reason (Optional)</label>
              <textarea
                rows={3}
                value={catReason}
                onChange={(e) => setCatReason(e.target.value)}
                placeholder="Explain why you need to switch business category..."
                className="w-full p-3 rounded-xl border border-slate-200 text-xs"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCatReqOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={catSubmitting}
                className="px-5 py-2 rounded-xl bg-[#6730e3] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                {catSubmitting ? "Submitting..." : "Submit Request"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
