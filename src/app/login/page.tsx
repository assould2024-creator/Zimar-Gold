"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Crown, Eye, EyeOff, Lock, ShieldCheck, User, Sun, Moon } from "lucide-react";
import { useApp } from "@/context/AppContext";

export default function LoginPage() {
  const router = useRouter();
  const { t, language, setLanguage, theme, toggleTheme, refreshAll } = useApp();

  const [nickname, setNickname] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!nickname.trim() || !password) {
      setError(t.login.errorEmpty);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nickname: nickname.trim(), password }),
      });

      if (!res.ok) {
        setError(t.login.errorInvalid);
        setLoading(false);
        return;
      }

      await refreshAll();
      router.push("/");
      router.refresh();
    } catch {
      setError(t.login.errorInvalid);
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen relative flex items-center justify-center p-4 bg-[#FAF8F5] dark:bg-[#09090B] overflow-hidden">
      {/* Subtle luxury radial glow */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[650px] h-[650px] rounded-full bg-[#D4AF37]/10 blur-[140px]" />
        <div className="absolute -bottom-40 right-1/4 w-[450px] h-[450px] rounded-full bg-[#D4AF37]/8 blur-[120px]" />
      </div>

      {/* Top right controls */}
      <div className="absolute top-6 right-6 flex items-center gap-2.5 z-10">
        <div className="flex items-center p-1 rounded-xl bg-white/80 dark:bg-[#111115]/80 border border-[#E5DFD2] dark:border-zinc-800 backdrop-blur-md">
          <button
            type="button"
            onClick={() => setLanguage("uz")}
            className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              language === "uz"
                ? "bg-[#D4AF37] text-zinc-950"
                : "text-zinc-500 dark:text-zinc-400"
            }`}
          >
            UZ
          </button>
          <button
            type="button"
            onClick={() => setLanguage("ru")}
            className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              language === "ru"
                ? "bg-[#D4AF37] text-zinc-950"
                : "text-zinc-500 dark:text-zinc-400"
            }`}
          >
            RU
          </button>
        </div>

        <button
          type="button"
          onClick={toggleTheme}
          className="p-2.5 rounded-xl bg-white/80 dark:bg-[#111115]/80 border border-[#E5DFD2] dark:border-zinc-800 backdrop-blur-md cursor-pointer"
          aria-label="Toggle theme"
        >
          {theme === "dark" ? (
            <Sun className="w-4 h-4 text-[#D4AF37]" />
          ) : (
            <Moon className="w-4 h-4 text-zinc-700" />
          )}
        </button>
      </div>

      {/* Login Card */}
      <div className="relative z-10 w-full max-w-md rounded-3xl border border-[#E5DFD2] dark:border-zinc-800/90 bg-white/95 dark:bg-[#111115]/95 backdrop-blur-xl p-8 sm:p-10 shadow-2xl shadow-black/10 dark:shadow-black/60">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center mb-8">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#E5C158] via-[#D4AF37] to-[#9E7B1B] flex items-center justify-center shadow-lg shadow-[#D4AF37]/25 mb-5">
            <Crown className="w-8 h-8 text-zinc-950" />
          </div>
          <h1 className="font-serif-luxury text-4xl font-bold tracking-[0.14em] text-zinc-900 dark:text-white">
            N&apos;GOLD
          </h1>
          <p className="text-xs uppercase tracking-[0.22em] text-[#B59024] dark:text-[#D4AF37] mt-1.5 font-medium">
            {t.brandSubtitle}
          </p>
          <div className="mt-6">
            <h2 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100">
              {t.login.title}
            </h2>
            <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
              {t.login.subtitle}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {error && (
            <div className="px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-600 dark:text-red-400 text-center">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 mb-2">
              {t.login.nickname}
            </label>
            <div className="relative">
              <User className="w-4.5 h-4.5 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                autoComplete="username"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder={t.login.nicknamePlaceholder}
                className="w-full pl-11 pr-4 py-3 rounded-xl bg-[#FAF8F5] dark:bg-[#18181D] border border-[#E5DFD2] dark:border-zinc-800 text-sm text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-[#D4AF37] transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 mb-2">
              {t.login.password}
            </label>
            <div className="relative">
              <Lock className="w-4.5 h-4.5 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t.login.passwordPlaceholder}
                className="w-full pl-11 pr-11 py-3 rounded-xl bg-[#FAF8F5] dark:bg-[#18181D] border border-[#E5DFD2] dark:border-zinc-800 text-sm text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-[#D4AF37] transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-[#D4AF37] transition-colors cursor-pointer"
                aria-label="Toggle password visibility"
              >
                {showPassword ? (
                  <EyeOff className="w-4.5 h-4.5" />
                ) : (
                  <Eye className="w-4.5 h-4.5" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl gold-btn text-sm tracking-wide cursor-pointer"
          >
            {loading ? t.login.submitting : t.login.submit}
          </button>
        </form>

        <div className="mt-7 pt-5 border-t border-[#E5DFD2] dark:border-zinc-800/80 flex items-center justify-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
          <ShieldCheck className="w-4 h-4 text-[#D4AF37]" />
          <span>{t.login.securityNote}</span>
        </div>
      </div>
    </div>
  );
}
