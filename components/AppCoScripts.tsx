"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const APPCO_SCRIPTS = [
  "/assets/jquery-3.6.1.min.js",
  "/assets/popper.min.js",
  "/assets/bootstrap.min.js",
  "/assets/jquery.easing.min.js",
  "/assets/jquery.magnific-popup.min.js",
  "/assets/owl.carousel.min.js",
  "/assets/jquery.countdown.min.js",
  "/assets/validator.min.js",
  "/assets/wow.min.js",
  "/assets/scripts.js",
];

export function AppCoScripts() {
  const pathname = usePathname();

  useEffect(() => {
    // Only load legacy AppCo landing-page scripts on the landing route
    if (pathname !== "/") return;

    let cancelled = false;
    const loaded: HTMLScriptElement[] = [];

    const loadSequentially = (index: number) => {
      if (cancelled || index >= APPCO_SCRIPTS.length) return;

      const src = APPCO_SCRIPTS[index];
      const existing = document.querySelector(`script[src="${src}"]`);
      if (existing) {
        loadSequentially(index + 1);
        return;
      }

      const script = document.createElement("script");
      script.src = src;
      script.async = false;
      script.dataset.appco = "true";
      script.onload = () => loadSequentially(index + 1);
      script.onerror = () => loadSequentially(index + 1);
      document.body.appendChild(script);
      loaded.push(script);
    };

    loadSequentially(0);

    return () => {
      cancelled = true;
    };
  }, [pathname]);

  return null;
}
