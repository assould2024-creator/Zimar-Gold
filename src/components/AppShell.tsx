"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  TrendingUp,
  Gem,
  Calculator,
  ArrowLeftRight,
  Sparkles,
  FileBarChart,
  Settings,
  LogOut,
  Menu,
  X,
  Sun,
  Moon,
  Crown,
} from "lucide-react";
import { useApp } from "@/context/AppContext";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    t,
    language,
    setLanguage,
    theme,
    toggleTheme,
    currentUzbPrice,
    currentTurkPrice,
    formatPrice,
    profile,
  } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const navItems = [
    { href: "/", label: t.nav.dashboard, icon: LayoutDashboard },
    { href: "/gold-price", label: t.nav.goldPrice, icon: TrendingUp },
    { href: "/products", label: t.nav.products, icon: Gem },
    { href: "/calculator", label: t.nav.calculator, icon: Calculator },
    { href: "/sales", label: t.nav.sales, icon: ArrowLeftRight },
    { href: "/ai-assistant", label: t.nav.aiAssistant, icon: Sparkles },
    { href: "/reports", label: t.nav.reports, icon: FileBarChart },
    { href: "/settings", label: t.nav.settings, icon: Settings },
  ];

  async function handleLogout() {
    setLoggingOut(true);
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen flex bg-[#FAF8F5] dark:bg-[#09090B] text-zinc-900 dark:text-zinc-100">
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-72 shrink-0 flex flex-col border-r border-[#E5DFD2] dark:border-zinc-800/80 bg-white dark:bg-[#111115] transition-transform duration-300 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        {/* Brand */}
        <div className="h-20 px-6 flex items-center justify-between border-b border-[#E5DFD2] dark:border-zinc-800/80">
          <Link href="/" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#D4AF37] to-[#9E7B1B] flex items-center justify-center shadow-md shadow-[#D4AF37]/20">
              <Crown className="w-5 h-5 text-zinc-950" />
            </div>
            <div>
              <div className="font-serif-luxury text-2xl font-bold tracking-wider text-zinc-900 dark:text-white leading-none">
                N&apos;GOLD
              </div>
              <div className="text-[11px] uppercase tracking-[0.18em] text-[#B59024] dark:text-[#D4AF37] mt-1">
                {t.adminOnly}
              </div>
            </div>
          </Link>
          <button
            onClick={() => setMobileOpen(false)}
            className="lg:hidden p-2 rounded-lg text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
            aria-label="Close menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Nav links */}
        <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3.5 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 ${
                  active
                    ? "bg-[#D4AF37]/12 text-[#A8821B] dark:text-[#D4AF37] border border-[#D4AF37]/30 shadow-xs"
                    : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/60 hover:text-zinc-900 dark:hover:text-zinc-100 border border-transparent"
                }`}
              >
                <Icon
                  className={`w-4.5 h-4.5 shrink-0 ${
                    active ? "text-[#D4AF37]" : ""
                  }`}
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Bottom Admin & Logout */}
        <div className="p-4 border-t border-[#E5DFD2] dark:border-zinc-800/80 space-y-3">
          <div className="px-3 py-2.5 rounded-xl bg-[#FAF8F5] dark:bg-[#18181D] border border-[#E5DFD2] dark:border-zinc-800 flex items-center justify-between">
            <div className="min-w-0">
              <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                {profile?.full_name ?? "N'GOLD Admin"}
              </p>
              <p className="text-sm font-semibold text-zinc-900 dark:text-white truncate">
                @{profile?.nickname ?? "Ngold"}
              </p>
            </div>
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
          </div>

          <button
            onClick={handleLogout}
            disabled={loggingOut}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-500/10 border border-red-500/20 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>{t.nav.logout}</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navbar */}
        <header className="sticky top-0 z-30 h-20 px-4 sm:px-8 flex items-center justify-between border-b border-[#E5DFD2] dark:border-zinc-800/80 bg-white/85 dark:bg-[#111115]/85 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2.5 rounded-xl border border-[#E5DFD2] dark:border-zinc-800 text-zinc-700 dark:text-zinc-300"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <Link
              href="/gold-price"
              className="inline-flex items-center gap-3 px-3.5 py-2 rounded-xl bg-[#FAF8F5] dark:bg-[#18181D] border border-[#D4AF37]/35 hover:border-[#D4AF37] transition-colors"
            >
              <span className="w-2 h-2 rounded-full bg-[#D4AF37] animate-pulse shrink-0" />
              <div className="flex items-center gap-2 text-xs sm:text-sm">
                <span className="text-zinc-500 dark:text-zinc-400">
                  {t.nav.liveGoldUzb}:
                </span>
                <span className="font-bold text-[#B59024] dark:text-[#D4AF37]">
                  {formatPrice(currentUzbPrice)}
                </span>
                <span className="text-zinc-400 hidden sm:inline">|</span>
                <span className="text-zinc-500 dark:text-zinc-400 hidden sm:inline">
                  {t.nav.liveGoldTurk}:
                </span>
                <span className="font-bold text-[#B59024] dark:text-[#D4AF37] hidden sm:inline">
                  {formatPrice(currentTurkPrice)}
                </span>
              </div>
            </Link>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Language switcher */}
            <div className="flex items-center p-1 rounded-xl bg-[#FAF8F5] dark:bg-[#18181D] border border-[#E5DFD2] dark:border-zinc-800">
              <button
                onClick={() => setLanguage("uz")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  language === "uz"
                    ? "bg-[#D4AF37] text-zinc-950 shadow-xs"
                    : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
                }`}
              >
                UZ
              </button>
              <button
                onClick={() => setLanguage("ru")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  language === "ru"
                    ? "bg-[#D4AF37] text-zinc-950 shadow-xs"
                    : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
                }`}
              >
                RU
              </button>
            </div>

            {/* Theme toggle */}
            <button
              onClick={toggleTheme}
              title={theme === "dark" ? t.nav.lightMode : t.nav.darkMode}
              className="p-2.5 rounded-xl bg-[#FAF8F5] dark:bg-[#18181D] border border-[#E5DFD2] dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:border-[#D4AF37]/50 transition-colors cursor-pointer"
            >
              {theme === "dark" ? (
                <Sun className="w-4.5 h-4.5 text-[#D4AF37]" />
              ) : (
                <Moon className="w-4.5 h-4.5 text-zinc-700" />
              )}
            </button>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
