"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Download, Shield, Sparkles } from "lucide-react";
import * as XLSX from "xlsx";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/context/AppContext";
import type { Currency, Language, Theme } from "@/types/database";

export default function SettingsPage() {
  const {
    t,
    profile,
    settings,
    language,
    setLanguage,
    theme,
    setTheme,
    aiConfigured,
    products,
    sales,
    purchases,
    goldPrices,
    updateSettingsState,
    refreshAll,
  } = useApp();

  const [nickname, setNickname] = useState(profile?.nickname ?? "Ngold");
  const [fullName, setFullName] = useState(profile?.full_name ?? "N'GOLD Admin");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [currency, setCurrency] = useState<Currency>(settings.currency);
  const [usdRate, setUsdRate] = useState(String(settings.usd_rate));
  const [geminiKey, setGeminiKey] = useState("");
  const [savingKey, setSavingKey] = useState(false);
  const [toast, setToast] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (profile) {
      setNickname(profile.nickname);
      setFullName(profile.full_name);
    }
    setCurrency(settings.currency);
    setUsdRate(String(settings.usd_rate));
  }, [profile, settings]);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setToast("");
    setError("");
    setSaving(true);

    const res = await fetch("/api/auth/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nickname,
        full_name: fullName,
        currentPassword: currentPassword || undefined,
        newPassword: newPassword || undefined,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Update failed");
      setSaving(false);
      return;
    }

    setCurrentPassword("");
    setNewPassword("");
    await refreshAll();
    setToast(t.settings.savedToast);
    setSaving(false);
  }

  async function handleSavePreferences(e: React.FormEvent) {
    e.preventDefault();
    setToast("");
    await updateSettingsState({
      currency,
      usd_rate: Number(usdRate) || 12800,
      default_language: language,
      default_theme: theme,
    });
    setToast(t.settings.savedToast);
  }

  async function handleSaveGeminiKey(e: React.FormEvent) {
    e.preventDefault();
    setToast("");
    setError("");
    if (!geminiKey.trim()) return;
    setSavingKey(true);
    try {
      const res = await fetch("/api/settings/ai-key", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKey: geminiKey.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save API key");
      } else {
        setGeminiKey("");
        await refreshAll();
        setToast(t.settings.savedToast);
      }
    } finally {
      setSavingKey(false);
    }
  }

  function handleExportAllBackup() {
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(products),
      "Products"
    );
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(sales), "Sales");
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(purchases),
      "Purchases"
    );
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(goldPrices),
      "GoldPrices"
    );
    XLSX.writeFile(
      wb,
      `ngold-full-backup-${new Date().toISOString().slice(0, 10)}.xlsx`
    );
  }

  return (
    <AppShell>
      <div className="space-y-8 max-w-4xl">
        <div>
          <h1 className="font-serif-luxury text-3xl sm:text-4xl font-bold tracking-wide text-zinc-900 dark:text-white">
            {t.settings.title}
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            {t.settings.subtitle}
          </p>
        </div>

        {toast && (
          <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-emerald-500/12 border border-emerald-500/30 text-sm text-emerald-500">
            <CheckCircle2 className="w-4 h-4" />
            <span>{toast}</span>
          </div>
        )}
        {error && (
          <div className="px-4 py-3 rounded-xl bg-red-500/12 border border-red-500/30 text-sm text-red-500">
            {error}
          </div>
        )}

        {/* Profile & Security */}
        <form
          onSubmit={handleSaveProfile}
          className="rounded-2xl border border-[#E5DFD2] dark:border-zinc-800/80 bg-white dark:bg-[#111115] p-6 space-y-5"
        >
          <div className="flex items-center gap-2.5">
            <Shield className="w-5 h-5 text-[#D4AF37]" />
            <h2 className="text-base font-semibold">{t.settings.profileSection}</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                {t.settings.nickname}
              </label>
              <input
                type="text"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F5] dark:bg-[#18181D] border border-[#E5DFD2] dark:border-zinc-800 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                {t.settings.fullName}
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F5] dark:bg-[#18181D] border border-[#E5DFD2] dark:border-zinc-800 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                {t.settings.currentPassword}
              </label>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F5] dark:bg-[#18181D] border border-[#E5DFD2] dark:border-zinc-800 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                {t.settings.newPassword}
              </label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F5] dark:bg-[#18181D] border border-[#E5DFD2] dark:border-zinc-800 text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-xl gold-btn text-sm cursor-pointer"
          >
            {t.settings.saveProfile}
          </button>
        </form>

        {/* Preferences */}
        <form
          onSubmit={handleSavePreferences}
          className="rounded-2xl border border-[#E5DFD2] dark:border-zinc-800/80 bg-white dark:bg-[#111115] p-6 space-y-5"
        >
          <h2 className="text-base font-semibold">
            {t.settings.preferencesSection}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                {t.settings.language}
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as Language)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F5] dark:bg-[#18181D] border border-[#E5DFD2] dark:border-zinc-800 text-sm"
              >
                <option value="uz">O&apos;zbekcha</option>
                <option value="ru">Русский</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                {t.settings.theme}
              </label>
              <select
                value={theme}
                onChange={(e) => setTheme(e.target.value as Theme)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F5] dark:bg-[#18181D] border border-[#E5DFD2] dark:border-zinc-800 text-sm"
              >
                <option value="dark">{t.nav.darkMode}</option>
                <option value="light">{t.nav.lightMode}</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                {t.settings.currency}
              </label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as Currency)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F5] dark:bg-[#18181D] border border-[#E5DFD2] dark:border-zinc-800 text-sm"
              >
                <option value="UZS">UZS (so&apos;m)</option>
                <option value="USD">USD ($)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                {t.settings.usdRate}
              </label>
              <input
                type="number"
                min="1"
                value={usdRate}
                onChange={(e) => setUsdRate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F5] dark:bg-[#18181D] border border-[#E5DFD2] dark:border-zinc-800 text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl gold-btn text-sm cursor-pointer"
          >
            {t.settings.savePrefs}
          </button>
        </form>

        {/* System & Backup */}
        <div className="rounded-2xl border border-[#E5DFD2] dark:border-zinc-800/80 bg-white dark:bg-[#111115] p-6 space-y-4">
          <h2 className="text-base font-semibold">{t.settings.systemSection}</h2>

          <div className="p-4 rounded-xl bg-[#FAF8F5] dark:bg-[#18181D] border border-[#E5DFD2] dark:border-zinc-800 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Sparkles className="w-5 h-5 text-[#D4AF37]" />
                <div>
                  <p className="text-sm font-semibold">{t.settings.aiStatus}</p>
                  <p className="text-xs text-zinc-500">
                    {aiConfigured ? t.settings.aiReady : t.settings.aiMissing}
                  </p>
                </div>
              </div>
              <span
                className={`px-3 py-1 rounded-full text-xs font-bold self-start sm:self-auto ${
                  aiConfigured
                    ? "bg-emerald-500/15 text-emerald-500"
                    : "bg-amber-500/15 text-amber-500"
                }`}
              >
                {aiConfigured ? "ACTIVE" : "SETUP REQUIRED"}
              </span>
            </div>

            <form onSubmit={handleSaveGeminiKey} className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="password"
                value={geminiKey}
                onChange={(e) => setGeminiKey(e.target.value)}
                placeholder="AIzaSy... (GEMINI_API_KEY)"
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#111115] border border-[#E5DFD2] dark:border-zinc-800 text-sm focus:outline-none focus:border-[#D4AF37]"
              />
              <button
                type="submit"
                disabled={savingKey || !geminiKey.trim()}
                className="px-5 py-2.5 rounded-xl gold-btn text-sm cursor-pointer shrink-0"
              >
                {t.products.save}
              </button>
            </form>
          </div>

          <button
            onClick={handleExportAllBackup}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-[#D4AF37]/50 text-[#B59024] dark:text-[#D4AF37] hover:bg-[#D4AF37]/10 text-sm font-semibold cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>{t.settings.backupBtn}</span>
          </button>
        </div>
      </div>
    </AppShell>
  );
}
