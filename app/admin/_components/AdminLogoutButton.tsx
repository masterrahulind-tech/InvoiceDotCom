"use client";

import { useState } from "react";
import { LogOut, Loader2 } from "lucide-react";

export function AdminLogoutButton({ collapsed = false }: { collapsed?: boolean }) {
  const [loading, setLoading] = useState(false);

  const handleLogout = async () => {
    setLoading(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      window.location.href = "/login";
    } catch {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleLogout}
      disabled={loading}
      title={collapsed ? "Sign Out" : undefined}
      className={`group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-rose-300/90 hover:text-rose-200 hover:bg-rose-500/15 border border-transparent hover:border-rose-500/20 transition-all cursor-pointer disabled:opacity-60 ${
        collapsed ? "justify-center px-2" : ""
      }`}
    >
      {loading ? (
        <Loader2 className="w-4 h-4 shrink-0 animate-spin" />
      ) : (
        <LogOut className="w-4 h-4 shrink-0 transition-transform group-hover:-translate-x-0.5" />
      )}
      {!collapsed && <span>{loading ? "Signing out..." : "Sign Out"}</span>}
    </button>
  );
}
