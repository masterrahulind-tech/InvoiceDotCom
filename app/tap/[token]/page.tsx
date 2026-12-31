"use client";

import { use, useEffect, useState } from "react";
import { BookOpen, CheckCircle2, ExternalLink, Gift, Star, UtensilsCrossed } from "lucide-react";

interface TapPayload {
  card: { label: string; targetType: string; tableLabel: string | null };
  business: {
    name: string;
    address: string | null;
    googleReviewUrl: string;
    loyaltyEnabled: boolean;
    pointsPer100: number;
    pointValueInr: number;
  };
  categories: Array<{
    id: string;
    name: string;
    items: Array<{
      id: string;
      name: string;
      description: string | null;
      foodType: string;
      imageUrl?: string | null;
      price: number;
      isBestSeller?: boolean;
      bestSellerRank?: number | null;
    }>;
  }>;
}

export default function NfcTapPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const [data, setData] = useState<TapPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<"REVIEW" | "MENU" | "LOYALTY">("REVIEW");

  // Feedback state
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [submitted, setSubmitted] = useState(false);

  // Loyalty check state
  const [lookupPhone, setLookupPhone] = useState("");
  const [loyaltyResult, setLoyaltyResult] = useState<{ points: number; visits: number; value: number } | null>(null);

  useEffect(() => {
    fetch(`/api/tap/${token}`, { cache: "no-store" })
      .then(async (r) => {
        if (!r.ok) throw new Error("This NFC/QR card is inactive or invalid.");
        const d = (await r.json()) as TapPayload;
        setData(d);
        if (d.card.targetType === "MENU") setTab("MENU");
        else if (d.card.targetType === "LOYALTY") setTab("LOYALTY");
        else setTab("REVIEW");
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"));
  }, [token]);

  const submitReview = async (redirectToGoogle: boolean) => {
    if (rating < 1) return;
    await fetch(`/api/tap/${token}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        rating,
        comment,
        customerName: guestName,
        customerPhone: guestPhone,
        redirectedToGoogle: redirectToGoogle,
      }),
    });
    setSubmitted(true);
    if (redirectToGoogle && data?.business.googleReviewUrl) {
      window.open(data.business.googleReviewUrl, "_blank", "noopener,noreferrer");
    }
  };

  const checkLoyalty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (lookupPhone.trim().length < 7) return;
    const r = await fetch(`/api/tap/${token}?phone=${encodeURIComponent(lookupPhone.trim())}`);
    if (r.ok) {
      const d = await r.json();
      const pts = d.account?.pointsBalance || 0;
      setLoyaltyResult({
        points: pts,
        visits: d.account?.visitCount || 0,
        value: pts * (d.pointValueInr || 1),
      });
    }
  };

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6 text-center font-sans">
        <div className="max-w-sm bg-white rounded-3xl border border-slate-200 p-8 shadow-lg space-y-2">
          <h1 className="text-lg font-extrabold text-slate-900">Card Unavailable</h1>
          <p className="text-sm text-slate-500">{error}</p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#1e0b4b] to-[#1d4ed8] text-white font-sans">
        <p className="text-sm font-bold">Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-violet-50 via-white to-sky-50 font-sans pb-12">
      {/* Header */}
      <header className="bg-gradient-to-br from-[#1e0b4b] via-[#311b92] to-[#1d4ed8] text-white px-5 pt-8 pb-10 rounded-b-[2rem] shadow-xl">
        <div className="max-w-md mx-auto text-center space-y-2">
          <div className="w-14 h-14 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center mx-auto">
            <UtensilsCrossed className="w-7 h-7 text-white" />
          </div>
          <h1 className="font-heading text-2xl font-extrabold">{data.business.name}</h1>
          {data.card.tableLabel && (
            <span className="inline-block px-3 py-0.5 rounded-full bg-white/15 text-[11px] font-bold">
              Table {data.card.tableLabel}
            </span>
          )}
          {data.business.address && (
            <p className="text-xs text-indigo-100/85">{data.business.address}</p>
          )}
        </div>
      </header>

      {/* Tabs */}
      <div className="max-w-md mx-auto px-4 -mt-5">
        <div className="grid grid-cols-3 gap-1.5 bg-white p-1.5 rounded-2xl shadow-lg border border-slate-200">
          {[
            { id: "REVIEW" as const, label: "Review", Icon: Star },
            { id: "MENU" as const, label: "Menu", Icon: BookOpen },
            { id: "LOYALTY" as const, label: "Rewards", Icon: Gift },
          ].map(({ id, label, Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-extrabold cursor-pointer ${
                tab === id
                  ? "bg-gradient-to-r from-[#6730e3] to-[#2563eb] text-white shadow-sm"
                  : "text-slate-600"
              }`}
            >
              <Icon className="w-3.5 h-3.5" /> {label}
            </button>
          ))}
        </div>

        <div className="mt-5">
          {tab === "REVIEW" && (
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-5 text-center">
              {submitted ? (
                <div className="py-6 space-y-3">
                  <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
                  <h2 className="font-heading text-xl font-extrabold text-slate-900">
                    Thank you for your feedback!
                  </h2>
                  <p className="text-sm text-slate-500">
                    We appreciate you visiting {data.business.name}.
                  </p>
                </div>
              ) : (
                <>
                  <div>
                    <h2 className="font-heading text-xl font-extrabold text-slate-900">
                      How was your experience?
                    </h2>
                    <p className="text-xs text-slate-500 mt-1">
                      Tap a star below to rate us
                    </p>
                  </div>

                  <div className="flex items-center justify-center gap-2">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <button
                        key={s}
                        onClick={() => setRating(s)}
                        className="p-1.5 transition-transform hover:scale-110 cursor-pointer"
                      >
                        <Star
                          className={`w-10 h-10 ${
                            rating >= s
                              ? "fill-amber-400 text-amber-400"
                              : "text-slate-200"
                          }`}
                        />
                      </button>
                    ))}
                  </div>

                  {rating >= 4 && (
                    <div className="space-y-3 pt-2">
                      <p className="text-xs font-bold text-emerald-700 bg-emerald-50 p-3 rounded-xl border border-emerald-200">
                        We&rsquo;re glad you loved it! Would you share your review on Google?
                      </p>
                      <button
                        onClick={() => submitReview(true)}
                        className="w-full h-12 rounded-xl bg-gradient-to-r from-[#6730e3] to-[#2563eb] text-white text-sm font-extrabold flex items-center justify-center gap-2 shadow-lg cursor-pointer"
                      >
                        Post on Google Reviews <ExternalLink className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                  {rating >= 1 && rating <= 3 && (
                    <div className="space-y-3 text-left pt-2">
                      <p className="text-xs font-semibold text-amber-800 bg-amber-50 p-3 rounded-xl border border-amber-200">
                        We&rsquo;re sorry we fell short! Tell our manager directly so we can make it right.
                      </p>
                      <input
                        type="text"
                        placeholder="Your name (optional)"
                        value={guestName}
                        onChange={(e) => setGuestName(e.target.value)}
                        className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm"
                      />
                      <input
                        type="tel"
                        placeholder="Phone number (optional)"
                        value={guestPhone}
                        onChange={(e) => setGuestPhone(e.target.value)}
                        className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm"
                      />
                      <textarea
                        rows={3}
                        placeholder="What could we improve?"
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        className="w-full p-3 rounded-xl border border-slate-200 text-sm"
                      />
                      <button
                        onClick={() => submitReview(false)}
                        className="w-full h-11 rounded-xl bg-slate-900 text-white text-sm font-bold cursor-pointer"
                      >
                        Send Private Feedback
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {tab === "MENU" && (
            <div className="space-y-4">
              {data.categories.length === 0 ? (
                <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center text-sm text-slate-500">
                  Menu coming soon!
                </div>
              ) : (
                data.categories.map((cat) => (
                  <div key={cat.id} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5 shadow-xs">
                    <h2 className="font-heading text-base font-extrabold text-slate-900 border-b border-slate-100 pb-2">
                      {cat.name}
                    </h2>
                    {cat.items.map((item) => (
                      <div key={item.id} className="flex items-start justify-between gap-3 py-1.5">
                        <div className="flex items-start gap-2.5 min-w-0">
                          {item.imageUrl && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={item.imageUrl}
                              alt={item.name}
                              className="w-12 h-12 rounded-xl object-cover shrink-0 border border-slate-100"
                            />
                          )}
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`w-3 h-3 rounded-[2px] border flex items-center justify-center shrink-0 ${
                                  item.foodType === "NON_VEG"
                                    ? "border-rose-600"
                                    : item.foodType === "EGG"
                                    ? "border-amber-600"
                                    : item.foodType === "VEGAN"
                                    ? "border-green-700"
                                    : "border-emerald-600"
                                }`}
                              >
                                <span
                                  className={`w-1.5 h-1.5 rounded-full ${
                                    item.foodType === "NON_VEG"
                                      ? "bg-rose-600"
                                      : item.foodType === "EGG"
                                      ? "bg-amber-600"
                                      : item.foodType === "VEGAN"
                                      ? "bg-green-700"
                                      : "bg-emerald-600"
                                  }`}
                                />
                              </span>
                              <span className="text-sm font-bold text-slate-900">{item.name}</span>
                              {item.isBestSeller && (
                                <span className="px-1.5 py-0.5 rounded bg-amber-50 border border-amber-300 text-amber-800 text-[9.5px] font-extrabold">
                                  ★ Best Seller
                                </span>
                              )}
                            </div>
                            {item.description && (
                              <p className="text-xs text-slate-500 mt-0.5">{item.description}</p>
                            )}
                          </div>
                        </div>
                        <span className="font-heading text-sm font-extrabold text-[#6730e3] shrink-0">
                          ₹{item.price}
                        </span>
                      </div>
                    ))}
                  </div>
                ))
              )}
            </div>
          )}

          {tab === "LOYALTY" && (
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
              <div className="text-center">
                <Gift className="w-10 h-10 text-[#6730e3] mx-auto mb-2" />
                <h2 className="font-heading text-xl font-extrabold text-slate-900">
                  Check Your Rewards
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Earn {data.business.pointsPer100} points for every ₹100 spent!
                </p>
              </div>
              <form onSubmit={checkLoyalty} className="flex gap-2">
                <input
                  type="tel"
                  required
                  placeholder="Enter your mobile number"
                  value={lookupPhone}
                  onChange={(e) => setLookupPhone(e.target.value)}
                  className="flex-1 h-11 px-3.5 rounded-xl border border-slate-200 text-sm"
                />
                <button
                  type="submit"
                  className="h-11 px-4 rounded-xl bg-gradient-to-r from-[#6730e3] to-[#2563eb] text-white text-xs font-bold cursor-pointer"
                >
                  Check
                </button>
              </form>
              {loyaltyResult && (
                <div className="rounded-2xl bg-gradient-to-r from-violet-50 to-emerald-50 border border-emerald-200 p-5 text-center space-y-1">
                  <div className="font-heading text-3xl font-extrabold text-[#6730e3]">
                    {loyaltyResult.points.toFixed(0)} pts
                  </div>
                  <div className="text-xs font-bold text-emerald-700">
                    Worth ₹{loyaltyResult.value.toFixed(0)} discount on your next bill!
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {loyaltyResult.visits} visit(s) recorded
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <p className="text-center text-[10px] font-bold text-slate-400 mt-8">
        Powered by InvoiceDotCom (IDC)
      </p>
    </div>
  );
}
