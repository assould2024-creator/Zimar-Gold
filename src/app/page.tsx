"use client";

import React, { useMemo } from "react";
import {
  Gem,
  Layers,
  Scale,
  Vault,
  ShoppingBag,
  ArrowDownToLine,
  TrendingUp,
  AlertTriangle,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
} from "recharts";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/context/AppContext";
import { CATEGORY_LABELS } from "@/lib/i18n";
import { formatGrams } from "@/lib/gold";
import type { ProductCategory } from "@/types/database";

export default function DashboardPage() {
  const { t, language, products, sales, purchases, formatPrice, loading } =
    useApp();

  const stats = useMemo(() => {
    const totalTypes = products.length;
    const totalItems = products.reduce((a, p) => a + p.quantity, 0);
    const totalGrams = products.reduce(
      (a, p) => a + p.weight_grams * p.quantity,
      0
    );
    const inventoryValue = products.reduce(
      (a, p) => a + p.sale_price * p.quantity,
      0
    );

    const todayStr = new Date().toISOString().slice(0, 10);
    const todaySales = sales
      .filter((s) => s.sold_at.slice(0, 10) === todayStr)
      .reduce((a, s) => a + s.total_amount, 0);
    const todayPurchases = purchases
      .filter((p) => p.purchased_at.slice(0, 10) === todayStr)
      .reduce((a, p) => a + p.total_cost, 0);
    const totalProfit = sales.reduce((a, s) => a + s.profit, 0);

    return {
      totalTypes,
      totalItems,
      totalGrams,
      inventoryValue,
      todaySales,
      todayPurchases,
      totalProfit,
    };
  }, [products, sales, purchases]);

  const chart7Days = useMemo(() => {
    const days: { date: string; label: string; revenue: number; profit: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const iso = d.toISOString().slice(0, 10);
      const daySales = sales.filter((s) => s.sold_at.slice(0, 10) === iso);
      days.push({
        date: iso,
        label: d.toLocaleDateString(language === "ru" ? "ru-RU" : "uz-UZ", {
          day: "2-digit",
          month: "short",
        }),
        revenue: daySales.reduce((a, s) => a + s.total_amount, 0),
        profit: daySales.reduce((a, s) => a + s.profit, 0),
      });
    }
    return days;
  }, [sales, language]);

  const categoryData = useMemo(() => {
    const map: Record<string, { name: string; value: number; grams: number }> = {};
    for (const p of products) {
      const cat = p.category as ProductCategory;
      if (!map[cat]) {
        map[cat] = {
          name: CATEGORY_LABELS[language][cat] ?? cat,
          value: 0,
          grams: 0,
        };
      }
      map[cat].value += p.sale_price * p.quantity;
      map[cat].grams += p.weight_grams * p.quantity;
    }
    return Object.values(map);
  }, [products, language]);

  const recentOperations = useMemo(() => {
    const sOps = sales.slice(0, 8).map((s) => ({
      id: `sale-${s.id}`,
      type: "sale" as const,
      title: s.product_name,
      quantity: s.quantity,
      grams: s.weight_grams,
      amount: s.total_amount,
      date: s.sold_at,
    }));
    const pOps = purchases.slice(0, 8).map((p) => ({
      id: `purchase-${p.id}`,
      type: "purchase" as const,
      title: p.product_name,
      quantity: p.quantity,
      grams: p.weight_grams,
      amount: p.total_cost,
      date: p.purchased_at,
    }));
    return [...sOps, ...pOps]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 8);
  }, [sales, purchases]);

  const lowStockProducts = useMemo(
    () => products.filter((p) => p.quantity <= p.low_stock_threshold),
    [products]
  );

  const kpiCards = [
    {
      label: t.dashboard.totalTypes,
      value: String(stats.totalTypes),
      icon: Layers,
      accent: false,
    },
    {
      label: t.dashboard.totalItems,
      value: `${stats.totalItems} ${t.dashboard.pcs}`,
      icon: Gem,
      accent: false,
    },
    {
      label: t.dashboard.totalGrams,
      value: formatGrams(stats.totalGrams),
      icon: Scale,
      accent: true,
    },
    {
      label: t.dashboard.inventoryValue,
      value: formatPrice(stats.inventoryValue),
      icon: Vault,
      accent: true,
    },
    {
      label: t.dashboard.todaySales,
      value: formatPrice(stats.todaySales),
      icon: ShoppingBag,
      accent: false,
    },
    {
      label: t.dashboard.todayPurchases,
      value: formatPrice(stats.todayPurchases),
      icon: ArrowDownToLine,
      accent: false,
    },
    {
      label: t.dashboard.totalProfit,
      value: formatPrice(stats.totalProfit),
      icon: TrendingUp,
      accent: true,
    },
  ];

  return (
    <AppShell>
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="font-serif-luxury text-3xl sm:text-4xl font-bold tracking-wide text-zinc-900 dark:text-white">
            {t.dashboard.title}
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            {t.dashboard.subtitle}
          </p>
        </div>

        {/* KPI Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {kpiCards.map((card, idx) => {
            const Icon = card.icon;
            return (
              <div
                key={idx}
                className={`rounded-2xl p-5 border transition-all duration-200 ${
                  card.accent
                    ? "bg-gradient-to-br from-white to-[#FAF6EB] dark:from-[#141418] dark:to-[#1B1810] border-[#D4AF37]/35"
                    : "bg-white dark:bg-[#111115] border-[#E5DFD2] dark:border-zinc-800/80"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    {card.label}
                  </span>
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                      card.accent
                        ? "bg-[#D4AF37]/15 text-[#D4AF37]"
                        : "bg-zinc-100 dark:bg-zinc-800/80 text-zinc-600 dark:text-zinc-300"
                    }`}
                  >
                    <Icon className="w-4.5 h-4.5" />
                  </div>
                </div>
                <div className="mt-4 text-xl sm:text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">
                  {loading ? "—" : card.value}
                </div>
              </div>
            );
          })}
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <div className="xl:col-span-2 rounded-2xl border border-[#E5DFD2] dark:border-zinc-800/80 bg-white dark:bg-[#111115] p-6">
            <h2 className="text-base font-semibold text-zinc-900 dark:text-white mb-5">
              {t.dashboard.salesProfitChart}
            </h2>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chart7Days}>
                  <defs>
                    <linearGradient id="goldRev" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#D4AF37" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#D4AF37" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="emeraldProf" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10B981" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272A" opacity={0.25} />
                  <XAxis dataKey="label" stroke="#71717A" fontSize={12} />
                  <YAxis stroke="#71717A" fontSize={12} width={70} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#18181D",
                      borderColor: "#D4AF37",
                      borderRadius: "12px",
                      color: "#fff",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    name={t.dashboard.revenue}
                    stroke="#D4AF37"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#goldRev)"
                  />
                  <Area
                    type="monotone"
                    dataKey="profit"
                    name={t.dashboard.profit}
                    stroke="#10B981"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#emeraldProf)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl border border-[#E5DFD2] dark:border-zinc-800/80 bg-white dark:bg-[#111115] p-6">
            <h2 className="text-base font-semibold text-zinc-900 dark:text-white mb-5">
              {t.dashboard.categoryChart}
            </h2>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272A" opacity={0.25} />
                  <XAxis type="number" stroke="#71717A" fontSize={11} />
                  <YAxis
                    type="category"
                    dataKey="name"
                    stroke="#71717A"
                    fontSize={12}
                    width={90}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#18181D",
                      borderColor: "#D4AF37",
                      borderRadius: "12px",
                      color: "#fff",
                    }}
                  />
                  <Bar dataKey="grams" name="Gramm" fill="#D4AF37" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Recent Operations & Low Stock */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <div className="xl:col-span-2 rounded-2xl border border-[#E5DFD2] dark:border-zinc-800/80 bg-white dark:bg-[#111115] p-6">
            <h2 className="text-base font-semibold text-zinc-900 dark:text-white mb-4">
              {t.dashboard.recentOps}
            </h2>
            {recentOperations.length === 0 ? (
              <p className="text-sm text-zinc-500 py-8 text-center">
                {t.dashboard.noOps}
              </p>
            ) : (
              <div className="divide-y divide-[#E5DFD2] dark:divide-zinc-800/70">
                {recentOperations.map((op) => (
                  <div
                    key={op.id}
                    className="py-3.5 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold shrink-0 ${
                          op.type === "sale"
                            ? "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400"
                            : "bg-[#D4AF37]/15 text-[#B59024] dark:text-[#D4AF37]"
                        }`}
                      >
                        {op.type === "sale"
                          ? t.dashboard.saleTag
                          : t.dashboard.purchaseTag}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-zinc-900 dark:text-white truncate">
                          {op.title}
                        </p>
                        <p className="text-xs text-zinc-500">
                          {op.quantity} {t.dashboard.pcs} · {formatGrams(op.grams)} ·{" "}
                          {new Date(op.date).toLocaleString()}
                        </p>
                      </div>
                    </div>
                    <div className="text-sm font-semibold text-zinc-900 dark:text-white shrink-0">
                      {formatPrice(op.amount)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-[#E5DFD2] dark:border-zinc-800/80 bg-white dark:bg-[#111115] p-6">
            <div className="flex items-center gap-2 mb-4">
              <AlertTriangle className="w-4.5 h-4.5 text-amber-500" />
              <h2 className="text-base font-semibold text-zinc-900 dark:text-white">
                {t.dashboard.lowStockTitle}
              </h2>
            </div>
            {lowStockProducts.length === 0 ? (
              <p className="text-sm text-zinc-500 py-8 text-center">
                {t.dashboard.noLowStock}
              </p>
            ) : (
              <div className="space-y-3">
                {lowStockProducts.map((p) => (
                  <div
                    key={p.id}
                    className="p-3.5 rounded-xl bg-amber-500/8 border border-amber-500/25 flex items-center justify-between"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-zinc-900 dark:text-white truncate">
                        {p.name}
                      </p>
                      <p className="text-xs text-zinc-500">
                        {p.gold_type === "turk" ? "Turk" : "Uzb"} (585) ·{" "}
                        {formatGrams(p.weight_grams)}
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-600 dark:text-amber-400 text-xs font-bold shrink-0">
                      {p.quantity} {t.dashboard.pcs}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
