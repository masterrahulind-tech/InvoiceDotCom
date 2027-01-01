"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

function getOrCreateVisitorKey(): string {
  if (typeof window === "undefined") return "server";
  const existing = window.localStorage.getItem("idc_visitor_key");
  if (existing && existing.length >= 6) return existing;
  const generated =
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `v-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  window.localStorage.setItem("idc_visitor_key", generated);
  return generated;
}

export function VisitorTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname || pathname.startsWith("/admin")) return;

    const sessionTrackedKey = `idc_tracked_${pathname}`;
    if (window.sessionStorage.getItem(sessionTrackedKey)) return;
    window.sessionStorage.setItem(sessionTrackedKey, "1");

    const visitorKey = getOrCreateVisitorKey();
    const deviceName =
      typeof navigator !== "undefined"
        ? navigator.platform || undefined
        : undefined;

    const sendTrack = (coords?: { latitude: number; longitude: number }) => {
      void fetch("/api/visitors/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          visitorKey,
          pagePath: pathname,
          referrer: typeof document !== "undefined" ? document.referrer || null : null,
          deviceName,
          ...(coords ? { latitude: coords.latitude, longitude: coords.longitude } : {}),
        }),
      }).catch(() => {});
    };

    sendTrack();

    // If user has already granted browser geolocation permission, enrich with exact coordinates
    if (typeof navigator !== "undefined" && "permissions" in navigator && "geolocation" in navigator) {
      navigator.permissions
        .query({ name: "geolocation" })
        .then((perm) => {
          if (perm.state === "granted") {
            navigator.geolocation.getCurrentPosition(
              (pos) => {
                sendTrack({
                  latitude: pos.coords.latitude,
                  longitude: pos.coords.longitude,
                });
              },
              () => {},
              { timeout: 5000, maximumAge: 300000 }
            );
          }
        })
        .catch(() => {});
    }
  }, [pathname]);

  return null;
}
