"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Moon, ShoppingBag, Store, Sun } from "lucide-react";

export function AppShell({
  children,
  variant = "customer",
}: {
  children: React.ReactNode;
  variant?: "customer" | "partner";
}) {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("ambah_theme");
    const prefersDark =
      saved === "dark" ||
      (!saved && window.matchMedia("(prefers-color-scheme: dark)").matches);
    setDark(prefersDark);
    document.documentElement.classList.toggle("dark", prefersDark);
  }, []);

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("ambah_theme", next ? "dark" : "light");
  };

  const containerWidth = variant === "customer" ? "max-w-md" : "max-w-4xl";

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col transition-colors">
      {/* Compact Header */}
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 shadow-xs">
        <div
          className={`${containerWidth} mx-auto px-3.5 h-14 flex items-center justify-between gap-2`}
        >
          <Link
            href={variant === "customer" ? "/" : "/shopkeeper"}
            className="flex items-center gap-2.5 shrink-0"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 text-white flex items-center justify-center font-extrabold text-base shadow-sm">
              A
            </div>
            <div className="leading-tight">
              <div className="font-extrabold text-sm text-slate-900 dark:text-white tracking-tight">
                {variant === "customer"
                  ? "Ambah Bazar"
                  : "Ambah Shop & Delivery"}
              </div>
              <div className="text-[10px] text-emerald-700 dark:text-emerald-400 font-semibold">
                {variant === "customer"
                  ? "15–30 min Local Delivery"
                  : "Partner & Rider Portal"}
              </div>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            {variant === "customer" ? (
              <Link
                href="/shopkeeper"
                className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
                title="Shopkeeper & Delivery Login"
              >
                <Store className="w-3.5 h-3.5 text-orange-500" />
                <span>Shop Login</span>
              </Link>
            ) : (
              <Link
                href="/"
                className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 transition"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Customer App</span>
              </Link>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle Dark Mode"
              className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center justify-center text-slate-700 dark:text-amber-300 transition"
              title={dark ? "Switch to Light Mode" : "Switch to Dark Mode"}
            >
              {dark ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      </header>

      <main
        className={`flex-1 ${containerWidth} w-full mx-auto px-3.5 py-4 pb-24`}
      >
        {children}
      </main>
    </div>
  );
}
