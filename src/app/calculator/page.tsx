"use client";

import React, { useEffect, useState } from "react";
import { Calculator, ArrowRightLeft, TrendingUp, AlertCircle } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/context/AppContext";
import {
  calculateFinalProductPrice,
  calculateGramsFromPrice,
  calculatePureGoldValue,
  formatGrams,
  getGoldTypeSpec,
  GOLD_TYPES,
} from "@/lib/gold";
import type { GoldType } from "@/types/database";

export default function CalculatorPage() {
  const { t, language, getGoldPriceByType, formatPrice } = useApp();

  const [mode, setMode] = useState<"grams_to_price" | "price_to_grams">(
    "grams_to_price"
  );
  const [grams, setGrams] = useState("5");
  const [targetPrice, setTargetPrice] = useState("350");
  const [goldType, setGoldType] = useState<GoldType>("uzb");
  const [purchasePrice, setPurchasePrice] = useState("280");
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("ngold_calc_state");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.mode) setMode(parsed.mode);
        if (parsed.grams !== undefined) setGrams(parsed.grams);
        if (parsed.targetPrice !== undefined) setTargetPrice(parsed.targetPrice);
        if (parsed.goldType) setGoldType(parsed.goldType);
        if (parsed.purchasePrice !== undefined)
          setPurchasePrice(parsed.purchasePrice);
      }
    } catch {
      // ignore
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(
        "ngold_calc_state",
        JSON.stringify({ mode, grams, targetPrice, goldType, purchasePrice })
      );
    } catch {
      // ignore
    }
  }, [hydrated, mode, grams, targetPrice, goldType, purchasePrice]);

  const selectedSpec = getGoldTypeSpec(goldType);
  const activeRate = getGoldPriceByType(goldType);

  const numericGrams =
    mode === "grams_to_price"
      ? Number(grams) || 0
      : calculateGramsFromPrice(Number(targetPrice) || 0, activeRate, 0);

  const pureGoldValue = calculatePureGoldValue(numericGrams, activeRate);
  const finalSalePrice =
    mode === "grams_to_price"
      ? calculateFinalProductPrice(numericGrams, activeRate, 0)
      : Number(targetPrice) || 0;

  const cost = Number(purchasePrice) || 0;
  const profit = finalSalePrice - cost;
  const marginPct = cost > 0 ? ((profit / cost) * 100).toFixed(1) : "0.0";

  return (
    <AppShell>
      <div className="space-y-8">
        <div>
          <h1 className="font-serif-luxury text-3xl sm:text-4xl font-bold tracking-wide text-zinc-900 dark:text-white">
            {t.calculator.title}
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            {t.calculator.subtitle} · {t.calculator.liveRateNote}{" "}
            <strong className="text-[#B59024] dark:text-[#D4AF37]">
              {formatPrice(activeRate)}
            </strong>
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Controls */}
          <div className="lg:col-span-7 rounded-2xl border border-[#E5DFD2] dark:border-zinc-800/80 bg-white dark:bg-[#111115] p-6 space-y-6">
            <div className="flex p-1 rounded-xl bg-[#FAF8F5] dark:bg-[#18181D] border border-[#E5DFD2] dark:border-zinc-800">
              <button
                onClick={() => setMode("grams_to_price")}
                className={`flex-1 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                  mode === "grams_to_price"
                    ? "bg-[#D4AF37] text-zinc-950"
                    : "text-zinc-500"
                }`}
              >
                {t.calculator.modeGramsToPrice}
              </button>
              <button
                onClick={() => setMode("price_to_grams")}
                className={`flex-1 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                  mode === "price_to_grams"
                    ? "bg-[#D4AF37] text-zinc-950"
                    : "text-zinc-500"
                }`}
              >
                {t.calculator.modePriceToGrams}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {mode === "grams_to_price" ? (
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-2">
                    {t.calculator.weightGrams}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={grams}
                    onChange={(e) => setGrams(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-[#FAF8F5] dark:bg-[#18181D] border border-[#E5DFD2] dark:border-zinc-800 text-base font-bold focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-2">
                    {t.calculator.targetPrice}
                  </label>
                  <input
                    type="number"
                    step="1"
                    min="0"
                    value={targetPrice}
                    onChange={(e) => setTargetPrice(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-[#FAF8F5] dark:bg-[#18181D] border border-[#E5DFD2] dark:border-zinc-800 text-base font-bold focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-2">
                  {t.calculator.goldType}
                </label>
                <select
                  value={goldType}
                  onChange={(e) => setGoldType(e.target.value as GoldType)}
                  className="w-full px-4 py-3 rounded-xl bg-[#FAF8F5] dark:bg-[#18181D] border border-[#E5DFD2] dark:border-zinc-800 text-sm font-semibold focus:outline-none focus:border-[#D4AF37]"
                >
                  {GOLD_TYPES.map((g) => (
                    <option key={g.type} value={g.type}>
                      {g.label[language]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-2">
                  {t.calculator.purchasePrice}
                </label>
                <input
                  type="number"
                  step="1"
                  min="0"
                  value={purchasePrice}
                  onChange={(e) => setPurchasePrice(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-[#FAF8F5] dark:bg-[#18181D] border border-[#E5DFD2] dark:border-zinc-800 text-sm font-semibold focus:outline-none focus:border-[#D4AF37]"
                />
              </div>
            </div>

            {/* Quick gold type chips */}
            <div className="flex flex-wrap gap-2 pt-2">
              {GOLD_TYPES.map((g) => (
                <button
                  key={g.type}
                  type="button"
                  onClick={() => setGoldType(g.type)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                    goldType === g.type
                      ? "bg-[#D4AF37]/15 border-[#D4AF37] text-[#B59024] dark:text-[#D4AF37]"
                      : "border-[#E5DFD2] dark:border-zinc-800 text-zinc-500"
                  }`}
                >
                  {g.label[language]}
                </button>
              ))}
            </div>
          </div>

          {/* Result card */}
          <div className="lg:col-span-5 rounded-2xl border border-[#D4AF37]/40 bg-gradient-to-br from-white to-[#FAF6EB] dark:from-[#141418] dark:to-[#1B1810] p-6 flex flex-col justify-between space-y-6">
            <div>
              <div className="flex items-center justify-between mb-6">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#B59024] dark:text-[#D4AF37]">
                  {t.calculator.resultTitle}
                </span>
                <Calculator className="w-5 h-5 text-[#D4AF37]" />
              </div>

              <div className="space-y-4">
                {mode === "price_to_grams" && (
                  <div className="p-4 rounded-xl bg-white/80 dark:bg-[#111115]/80 border border-[#D4AF37]/30">
                    <p className="text-xs text-zinc-500">
                      {t.calculator.calculatedGrams}
                    </p>
                    <p className="text-3xl font-bold text-[#B59024] dark:text-[#D4AF37] mt-1">
                      {formatGrams(numericGrams)}
                    </p>
                  </div>
                )}

                <div className="flex items-center justify-between py-2 border-b border-[#E5DFD2] dark:border-zinc-800/70 text-sm">
                  <span className="text-zinc-500">
                    {selectedSpec.label[language]}
                  </span>
                  <span className="font-semibold">
                    {formatPrice(activeRate)} / g
                  </span>
                </div>

                <div className="flex items-center justify-between py-2 border-b border-[#E5DFD2] dark:border-zinc-800/70 text-sm">
                  <span className="text-zinc-500">
                    {t.calculator.pureGoldPrice}
                  </span>
                  <span className="font-semibold">{formatPrice(pureGoldValue)}</span>
                </div>

                <div className="pt-2">
                  <p className="text-xs text-zinc-500">
                    {t.calculator.finalSalePrice}
                  </p>
                  <p className="text-3xl font-bold text-zinc-900 dark:text-white mt-1">
                    {formatPrice(finalSalePrice)}
                  </p>
                </div>
              </div>
            </div>

            {/* Profit / Loss */}
            <div
              className={`p-4 rounded-xl border flex items-center justify-between ${
                profit >= 0
                  ? "bg-emerald-500/10 border-emerald-500/30"
                  : "bg-red-500/10 border-red-500/30"
              }`}
            >
              <div className="flex items-center gap-2.5">
                {profit >= 0 ? (
                  <TrendingUp className="w-5 h-5 text-emerald-500" />
                ) : (
                  <AlertCircle className="w-5 h-5 text-red-500" />
                )}
                <div>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    {profit >= 0
                      ? t.calculator.profitAmount
                      : t.calculator.lossWarning}
                  </p>
                  <p
                    className={`text-lg font-bold ${
                      profit >= 0 ? "text-emerald-500" : "text-red-500"
                    }`}
                  >
                    {formatPrice(profit)}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-xs text-zinc-500">{t.calculator.profitMargin}</p>
                <p className="text-sm font-bold flex items-center gap-1 justify-end">
                  <ArrowRightLeft className="w-3.5 h-3.5 text-[#D4AF37]" />
                  {marginPct}%
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
