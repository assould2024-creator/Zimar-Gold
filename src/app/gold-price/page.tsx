"use client";

import React, { useEffect, useMemo, useState } from "react";
import { TrendingUp, CheckCircle2 } from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/context/AppContext";
import { GOLD_TYPES } from "@/lib/gold";

export default function GoldPricePage() {
  const {
    t,
    language,
    currentUzbBuyPrice,
    currentTurkBuyPrice,
    currentUzbPrice,
    currentTurkPrice,
    goldPrices,
    profile,
    formatPrice,
    refreshAll,
  } = useApp();

  const [uzbBuy, setUzbBuy] = useState(String(currentUzbBuyPrice));
  const [turkBuy, setTurkBuy] = useState(String(currentTurkBuyPrice));
  const [uzbSell, setUzbSell] = useState(String(currentUzbPrice));
  const [turkSell, setTurkSell] = useState(String(currentTurkPrice));
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    setUzbBuy(String(currentUzbBuyPrice));
    setTurkBuy(String(currentTurkBuyPrice));
    setUzbSell(String(currentUzbPrice));
    setTurkSell(String(currentTurkPrice));
  }, [
    currentUzbBuyPrice,
    currentTurkBuyPrice,
    currentUzbPrice,
    currentTurkPrice,
  ]);

  async function handleUpdate(e: React.FormEvent) {
    e.preventDefault();
    setMessage("");
    setError("");

    const numUzbBuy = Number(uzbBuy);
    const numTurkBuy = Number(turkBuy);
    const numUzbSell = Number(uzbSell);
    const numTurkSell = Number(turkSell);

    if (
      !numUzbBuy ||
      numUzbBuy <= 0 ||
      !numTurkBuy ||
      numTurkBuy <= 0 ||
      !numUzbSell ||
      numUzbSell <= 0 ||
      !numTurkSell ||
      numTurkSell <= 0
    ) {
      setError("Invalid price");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/gold-price", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          uzbBuy: numUzbBuy,
          turkBuy: numTurkBuy,
          uzbSell: numUzbSell,
          turkSell: numTurkSell,
          changedBy: profile?.nickname ?? "Ngold",
          note: note.trim() || null,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Update failed");
        setSaving(false);
        return;
      }

      setNote("");
      setMessage(t.goldPrice.successMsg);
      await refreshAll();
    } finally {
      setSaving(false);
    }
  }

  const chartData = useMemo(() => {
    return [...goldPrices]
      .reverse()
      .slice(-20)
      .map((item) => ({
        date: new Date(item.created_at).toLocaleDateString(),
        uzb: item.uzb_price_585,
        turk: item.turk_price_585,
      }));
  }, [goldPrices]);

  return (
    <AppShell>
      <div className="space-y-8">
        <div>
          <h1 className="font-serif-luxury text-3xl sm:text-4xl font-bold tracking-wide text-zinc-900 dark:text-white">
            {t.goldPrice.title}
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            {t.goldPrice.subtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* 4-row Input form */}
          <div className="rounded-2xl border border-[#D4AF37]/40 bg-gradient-to-br from-white to-[#FAF6EB] dark:from-[#141418] dark:to-[#1B1810] p-6">
            <div className="flex items-start justify-between mb-5 gap-3">
              <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 flex-1">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    {t.goldPrice.currentUzbBuyPrice}
                  </p>
                  <p className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                    {formatPrice(currentUzbBuyPrice)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    {t.goldPrice.currentTurkBuyPrice}
                  </p>
                  <p className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                    {formatPrice(currentTurkBuyPrice)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    {t.goldPrice.currentUzbPrice}
                  </p>
                  <p className="text-base font-bold text-[#B59024] dark:text-[#D4AF37]">
                    {formatPrice(currentUzbPrice)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    {t.goldPrice.currentTurkPrice}
                  </p>
                  <p className="text-base font-bold text-[#B59024] dark:text-[#D4AF37]">
                    {formatPrice(currentTurkPrice)}
                  </p>
                </div>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-[#D4AF37]/15 flex items-center justify-center shrink-0">
                <TrendingUp className="w-5 h-5 text-[#D4AF37]" />
              </div>
            </div>

            <form onSubmit={handleUpdate} className="space-y-3.5">
              {message && (
                <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-emerald-500/12 border border-emerald-500/30 text-xs text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{message}</span>
                </div>
              )}
              {error && (
                <div className="px-4 py-3 rounded-xl bg-red-500/12 border border-red-500/30 text-xs text-red-500">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 mb-1">
                  {t.goldPrice.uzbBuyLabel}
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={uzbBuy}
                  onChange={(e) => setUzbBuy(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-white dark:bg-[#111115] border border-[#E5DFD2] dark:border-zinc-800 text-sm font-semibold focus:outline-none focus:border-[#D4AF37]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 mb-1">
                  {t.goldPrice.turkBuyLabel}
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={turkBuy}
                  onChange={(e) => setTurkBuy(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-white dark:bg-[#111115] border border-[#E5DFD2] dark:border-zinc-800 text-sm font-semibold focus:outline-none focus:border-[#D4AF37]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#B59024] dark:text-[#D4AF37] mb-1">
                  {t.goldPrice.uzbPriceLabel}
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={uzbSell}
                  onChange={(e) => setUzbSell(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-white dark:bg-[#111115] border border-[#D4AF37]/40 text-sm font-semibold focus:outline-none focus:border-[#D4AF37]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#B59024] dark:text-[#D4AF37] mb-1">
                  {t.goldPrice.turkPriceLabel}
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={turkSell}
                  onChange={(e) => setTurkSell(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-white dark:bg-[#111115] border border-[#D4AF37]/40 text-sm font-semibold focus:outline-none focus:border-[#D4AF37]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 mb-1">
                  {t.goldPrice.noteLabel}
                </label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder={t.goldPrice.notePlaceholder}
                  className="w-full px-4 py-2.5 rounded-xl bg-white dark:bg-[#111115] border border-[#E5DFD2] dark:border-zinc-800 text-sm focus:outline-none focus:border-[#D4AF37]"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full py-3.5 rounded-xl gold-btn text-sm cursor-pointer"
              >
                {saving ? t.goldPrice.updating : t.goldPrice.updateBtn}
              </button>
            </form>
          </div>

          {/* 585 Proba Table (Buy & Sell for Uzb & Turk) */}
          <div className="lg:col-span-2 rounded-2xl border border-[#E5DFD2] dark:border-zinc-800/80 bg-white dark:bg-[#111115] p-6">
            <h2 className="text-base font-semibold text-zinc-900 dark:text-white mb-4">
              {t.goldPrice.goldTableTitle}
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[#E5DFD2] dark:border-zinc-800 text-left text-xs uppercase tracking-wider text-zinc-500">
                    <th className="py-3 pr-4">{t.goldPrice.goldType}</th>
                    <th className="py-3 pr-4">{t.goldPrice.purity}</th>
                    <th className="py-3 pr-4 text-right">{t.goldPrice.buyPerGram}</th>
                    <th className="py-3 text-right">{t.goldPrice.sellPerGram}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5DFD2] dark:divide-zinc-800/70">
                  {GOLD_TYPES.map((spec) => {
                    const buyPrice =
                      spec.type === "turk"
                        ? currentTurkBuyPrice
                        : currentUzbBuyPrice;
                    const sellPrice =
                      spec.type === "turk" ? currentTurkPrice : currentUzbPrice;
                    return (
                      <tr
                        key={spec.type}
                        className="hover:bg-zinc-50 dark:hover:bg-zinc-900/40"
                      >
                        <td className="py-4 pr-4 font-bold text-[#B59024] dark:text-[#D4AF37]">
                          {spec.shortLabel[language]}
                        </td>
                        <td className="py-4 pr-4 font-medium">{spec.purity}</td>
                        <td className="py-4 pr-4 text-right font-semibold">
                          {formatPrice(buyPrice)}
                        </td>
                        <td className="py-4 text-right font-bold text-base text-[#B59024] dark:text-[#D4AF37]">
                          {formatPrice(sellPrice)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Trend Chart */}
        <div className="rounded-2xl border border-[#E5DFD2] dark:border-zinc-800/80 bg-white dark:bg-[#111115] p-6">
          <h2 className="text-base font-semibold text-zinc-900 dark:text-white mb-4">
            {t.goldPrice.trendTitle}
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272A" opacity={0.25} />
                <XAxis dataKey="date" stroke="#71717A" fontSize={12} />
                <YAxis stroke="#71717A" fontSize={12} width={80} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#18181D",
                    borderColor: "#D4AF37",
                    borderRadius: "12px",
                    color: "#fff",
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="uzb"
                  name={t.goldPrice.uzbPriceCol}
                  stroke="#D4AF37"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: "#D4AF37" }}
                />
                <Line
                  type="monotone"
                  dataKey="turk"
                  name={t.goldPrice.turkPriceCol}
                  stroke="#10B981"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: "#10B981" }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* History Table */}
        <div className="rounded-2xl border border-[#E5DFD2] dark:border-zinc-800/80 bg-white dark:bg-[#111115] p-6">
          <h2 className="text-base font-semibold text-zinc-900 dark:text-white mb-4">
            {t.goldPrice.historyTitle}
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#E5DFD2] dark:border-zinc-800 text-left text-xs uppercase tracking-wider text-zinc-500">
                  <th className="py-3 pr-4">{t.goldPrice.date}</th>
                  <th className="py-3 pr-4">{t.goldPrice.currentUzbBuyPrice}</th>
                  <th className="py-3 pr-4">{t.goldPrice.currentTurkBuyPrice}</th>
                  <th className="py-3 pr-4">{t.goldPrice.uzbPriceCol}</th>
                  <th className="py-3 pr-4">{t.goldPrice.turkPriceCol}</th>
                  <th className="py-3 pr-4">{t.goldPrice.changedBy}</th>
                  <th className="py-3">{t.goldPrice.note}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5DFD2] dark:divide-zinc-800/70">
                {goldPrices.map((row) => (
                  <tr
                    key={row.id}
                    className="hover:bg-zinc-50 dark:hover:bg-zinc-900/40"
                  >
                    <td className="py-3.5 pr-4 whitespace-nowrap text-zinc-500">
                      {new Date(row.created_at).toLocaleString()}
                    </td>
                    <td className="py-3.5 pr-4 font-medium">
                      {formatPrice(row.uzb_buy_585)}
                    </td>
                    <td className="py-3.5 pr-4 font-medium">
                      {formatPrice(row.turk_buy_585)}
                    </td>
                    <td className="py-3.5 pr-4 font-semibold text-[#B59024] dark:text-[#D4AF37]">
                      {formatPrice(row.uzb_price_585)}
                    </td>
                    <td className="py-3.5 pr-4 font-semibold text-emerald-500">
                      {formatPrice(row.turk_price_585)}
                    </td>
                    <td className="py-3.5 pr-4 font-medium">@{row.changed_by}</td>
                    <td className="py-3.5 text-zinc-500">{row.note || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
