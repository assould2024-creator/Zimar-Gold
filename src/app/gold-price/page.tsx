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
import { createClient } from "@/lib/supabase/client";
import { GOLD_TYPES, goldTypeFromDbKarat } from "@/lib/gold";

export default function GoldPricePage() {
  const {
    t,
    language,
    currentUzbPrice,
    currentTurkPrice,
    goldPrices,
    profile,
    formatPrice,
    refreshAll,
  } = useApp();
  const supabase = useMemo(() => createClient(), []);

  const [uzbPrice, setUzbPrice] = useState(String(currentUzbPrice));
  const [turkPrice, setTurkPrice] = useState(String(currentTurkPrice));
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    setUzbPrice(String(currentUzbPrice));
    setTurkPrice(String(currentTurkPrice));
  }, [currentUzbPrice, currentTurkPrice]);

  async function handleUpdate(e: React.FormEvent) {
    e.preventDefault();
    setMessage("");
    setError("");

    const numUzb = Number(uzbPrice);
    const numTurk = Number(turkPrice);
    if (!numUzb || numUzb <= 0 || !numTurk || numTurk <= 0) {
      setError("Invalid price");
      return;
    }

    setSaving(true);
    try {
      const encodedNote = JSON.stringify({
        turk: numTurk,
        prevTurk: currentTurkPrice,
        text: note.trim() || null,
      });

      const { error: insertError } = await supabase.from("gold_prices").insert({
        price_per_gram_24k: numUzb,
        previous_price: currentUzbPrice,
        changed_by: profile?.nickname ?? "Ngold",
        note: encodedNote,
      });

      if (insertError) {
        setError(insertError.message);
        setSaving(false);
        return;
      }

      // Recalculate all auto_price products
      const { data: autoProducts } = await supabase
        .from("products")
        .select("id, weight_grams, karat, making_fee")
        .eq("auto_price", true);

      if (autoProducts && autoProducts.length > 0) {
        await Promise.all(
          autoProducts.map((p) => {
            const gType = goldTypeFromDbKarat(Number(p.karat));
            const rate = gType === "turk" ? numTurk : numUzb;
            const nextSale = Number(
              (Number(p.weight_grams) * rate + Number(p.making_fee)).toFixed(2)
            );
            return supabase
              .from("products")
              .update({
                purity: 585,
                sale_price: nextSale,
                updated_at: new Date().toISOString(),
              })
              .eq("id", p.id);
          })
        );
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
          {/* Input form */}
          <div className="rounded-2xl border border-[#D4AF37]/40 bg-gradient-to-br from-white to-[#FAF6EB] dark:from-[#141418] dark:to-[#1B1810] p-6">
            <div className="flex items-start justify-between mb-6 gap-3">
              <div className="space-y-2">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    {t.goldPrice.currentUzbPrice}
                  </p>
                  <p className="text-xl font-bold text-[#B59024] dark:text-[#D4AF37]">
                    {formatPrice(currentUzbPrice)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    {t.goldPrice.currentTurkPrice}
                  </p>
                  <p className="text-xl font-bold text-[#B59024] dark:text-[#D4AF37]">
                    {formatPrice(currentTurkPrice)}
                  </p>
                </div>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-[#D4AF37]/15 flex items-center justify-center shrink-0">
                <TrendingUp className="w-6 h-6 text-[#D4AF37]" />
              </div>
            </div>

            <form onSubmit={handleUpdate} className="space-y-4">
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
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 mb-1.5">
                  {t.goldPrice.uzbPriceLabel}
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={uzbPrice}
                  onChange={(e) => setUzbPrice(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-white dark:bg-[#111115] border border-[#E5DFD2] dark:border-zinc-800 text-sm font-semibold focus:outline-none focus:border-[#D4AF37]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 mb-1.5">
                  {t.goldPrice.turkPriceLabel}
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={turkPrice}
                  onChange={(e) => setTurkPrice(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-white dark:bg-[#111115] border border-[#E5DFD2] dark:border-zinc-800 text-sm font-semibold focus:outline-none focus:border-[#D4AF37]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 mb-1.5">
                  {t.goldPrice.noteLabel}
                </label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder={t.goldPrice.notePlaceholder}
                  className="w-full px-4 py-3 rounded-xl bg-white dark:bg-[#111115] border border-[#E5DFD2] dark:border-zinc-800 text-sm focus:outline-none focus:border-[#D4AF37]"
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

          {/* 585 Proba Table (Only Uzb & Turk) */}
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
                    <th className="py-3 text-right">{t.goldPrice.pricePerGram}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5DFD2] dark:divide-zinc-800/70">
                  {GOLD_TYPES.map((spec) => {
                    const price =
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
                        <td className="py-4 text-right font-bold text-base">
                          {formatPrice(price)}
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
