"use client";

import React, { useCallback, useEffect, useState } from "react";
import { createRealtimeClient, type SealedLiveQuery } from "@neon/realtime/client";
import { RealtimeProvider, useLiveQuery } from "@neon/realtime-react";
import { Activity, Plus, Radio } from "lucide-react";
import type { LiveFeedRow } from "@/lib/neon-realtime";

function LiveFeedSubscriber({
  sealedQuery,
  refreshQuery,
}: {
  sealedQuery: SealedLiveQuery<LiveFeedRow>;
  refreshQuery: () => Promise<SealedLiveQuery<LiveFeedRow>>;
}) {
  const { data, status, error } = useLiveQuery(sealedQuery, { refreshQuery });
  const [sending, setSending] = useState(false);

  const handleInsertTest = async () => {
    setSending(true);
    try {
      await fetch("/api/realtime/live", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: `Live Activity ${new Date().toLocaleTimeString("en-IN")}`,
          amount: Math.floor(150 + Math.random() * 850),
        }),
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Radio className="w-4 h-4" />
          </span>
          <div>
            <div className="text-xs font-extrabold text-slate-900 flex items-center gap-2">
              Neon Realtime Live Stream
              <span
                className={`px-2 py-0.5 rounded-full text-[9.5px] font-bold uppercase ${
                  status === "error"
                    ? "bg-rose-50 text-rose-600"
                    : "bg-emerald-50 text-emerald-700"
                }`}
              >
                {status}
              </span>
            </div>
            <p className="text-[11px] text-slate-500">
              Server-sealed live SQL subscription (`realtime_live_feed`)
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleInsertTest}
          disabled={sending}
          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-xl bg-[#6730e3] hover:bg-[#5a25d1] text-white text-[11px] font-bold transition active:scale-[0.96] disabled:opacity-50 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> {sending ? "Pushing..." : "Push Live Row"}
        </button>
      </div>

      {status === "error" && error && (
        <div className="text-xs text-rose-600 font-semibold">
          Realtime error: {error.message}
        </div>
      )}

      {!data || data.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-400">
          Waiting for live database rows — click &ldquo;Push Live Row&rdquo; to test instant sync.
        </div>
      ) : (
        <div className="divide-y divide-slate-100 max-h-48 overflow-y-auto">
          {data.map((row) => (
            <div key={row.id} className="py-2 flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-2 font-semibold text-slate-800 truncate">
                <Activity className="w-3.5 h-3.5 text-[#6730e3] shrink-0" />
                <span className="truncate">{row.title}</span>
              </span>
              <span className="font-bold text-emerald-700 tabular-nums shrink-0 ml-2">
                ₹{Number(row.amount || 0).toLocaleString("en-IN")}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function RealtimeLiveFeedCard() {
  const [bundle, setBundle] = useState<{
    client: ReturnType<typeof createRealtimeClient>;
    sealedQuery: SealedLiveQuery<LiveFeedRow>;
  } | null>(null);

  const fetchSealed = useCallback(async () => {
    const res = await fetch("/api/realtime/live", { cache: "no-store" });
    if (!res.ok) throw new Error("Failed to seal query");
    return (await res.json()) as {
      sealedQuery: SealedLiveQuery<LiveFeedRow>;
      realtimeUrl: string;
    };
  }, []);

  useEffect(() => {
    let active = true;
    fetchSealed()
      .then((d) => {
        if (!active || !d.realtimeUrl) return;
        const client = createRealtimeClient({ url: d.realtimeUrl });
        setBundle({ client, sealedQuery: d.sealedQuery });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [fetchSealed]);

  const refreshQuery = useCallback(async () => {
    const d = await fetchSealed();
    return d.sealedQuery;
  }, [fetchSealed]);

  if (!bundle) return null;

  return (
    <RealtimeProvider client={bundle.client}>
      <LiveFeedSubscriber sealedQuery={bundle.sealedQuery} refreshQuery={refreshQuery} />
    </RealtimeProvider>
  );
}
