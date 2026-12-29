"use client";

import React, { useMemo, useState } from "react";
import { FileDown, FileSpreadsheet, Trash2 } from "lucide-react";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/context/AppContext";
import { createClient } from "@/lib/supabase/client";
import { CATEGORY_LABELS } from "@/lib/i18n";
import { formatGrams } from "@/lib/gold";

type Period = "daily" | "weekly" | "monthly" | "all";
type ReportType = "sales" | "purchases" | "profit_loss" | "inventory";

export default function ReportsPage() {
  const { t, language, products, sales, purchases, formatPrice, refreshAll } =
    useApp();
  const supabase = useMemo(() => createClient(), []);

  const [period, setPeriod] = useState<Period>("monthly");
  const [reportType, setReportType] = useState<ReportType>("sales");
  const [clearModal, setClearModal] = useState(false);
  const [clearing, setClearing] = useState(false);

  async function handleClearReports() {
    setClearing(true);
    try {
      await supabase
        .from("sales")
        .delete()
        .neq("id", "00000000-0000-0000-0000-000000000000");
      await supabase
        .from("purchases")
        .delete()
        .neq("id", "00000000-0000-0000-0000-000000000000");
      await refreshAll();
      setClearModal(false);
    } finally {
      setClearing(false);
    }
  }

  const sinceDate = useMemo(() => {
    const now = new Date();
    if (period === "daily") {
      return new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    }
    if (period === "weekly") {
      return now.getTime() - 7 * 24 * 60 * 60 * 1000;
    }
    if (period === "monthly") {
      return new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    }
    return 0;
  }, [period]);

  const filteredSales = useMemo(
    () => sales.filter((s) => new Date(s.sold_at).getTime() >= sinceDate),
    [sales, sinceDate]
  );

  const filteredPurchases = useMemo(
    () =>
      purchases.filter((p) => new Date(p.purchased_at).getTime() >= sinceDate),
    [purchases, sinceDate]
  );

  const summary = useMemo(() => {
    const revenue = filteredSales.reduce((a, s) => a + s.total_amount, 0);
    const profit = filteredSales.reduce((a, s) => a + s.profit, 0);
    const purchaseCost = filteredPurchases.reduce((a, p) => a + p.total_cost, 0);
    return { revenue, profit, purchaseCost };
  }, [filteredSales, filteredPurchases]);

  const tableRows = useMemo(() => {
    if (reportType === "sales" || reportType === "profit_loss") {
      return {
        headers: [
          t.sales.date,
          t.products.name,
          t.sales.quantity,
          t.sales.weight,
          t.sales.totalAmount,
          t.sales.profit,
        ],
        rows: filteredSales.map((s) => [
          new Date(s.sold_at).toLocaleString(),
          s.product_name,
          String(s.quantity),
          formatGrams(s.weight_grams),
          formatPrice(s.total_amount),
          formatPrice(s.profit),
        ]),
      };
    }

    if (reportType === "purchases") {
      return {
        headers: [
          t.sales.date,
          t.products.name,
          t.sales.supplier,
          t.sales.quantity,
          t.sales.weight,
          t.sales.totalCost,
        ],
        rows: filteredPurchases.map((p) => [
          new Date(p.purchased_at).toLocaleString(),
          p.product_name,
          p.supplier,
          String(p.quantity),
          formatGrams(p.weight_grams),
          formatPrice(p.total_cost),
        ]),
      };
    }

    return {
      headers: [
        t.products.name,
        t.products.category,
        t.products.goldType,
        t.products.weight,
        t.products.quantity,
        t.products.salePrice,
      ],
      rows: products.map((p) => [
        p.name,
        CATEGORY_LABELS[language][p.category],
        `${p.gold_type === "turk" ? "Turk" : "Uzb"} (585)`,
        formatGrams(p.weight_grams),
        String(p.quantity),
        formatPrice(p.sale_price),
      ]),
    };
  }, [
    reportType,
    filteredSales,
    filteredPurchases,
    products,
    t,
    language,
    formatPrice,
  ]);

  function handleExportExcel() {
    const ws = XLSX.utils.aoa_to_sheet([tableRows.headers, ...tableRows.rows]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "NGOLD_Report");
    XLSX.writeFile(wb, `ngold-${reportType}-${period}.xlsx`);
  }

  function handleExportPdf() {
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text("N'GOLD — Admin Report", 14, 18);
    doc.setFontSize(10);
    doc.text(
      `Type: ${reportType.toUpperCase()} | Period: ${period.toUpperCase()} | ${new Date().toLocaleString()}`,
      14,
      26
    );
    autoTable(doc, {
      startY: 32,
      head: [tableRows.headers],
      body: tableRows.rows,
      headStyles: { fillColor: [212, 175, 55], textColor: [9, 9, 11] },
    });
    doc.save(`ngold-${reportType}-${period}.pdf`);
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-serif-luxury text-3xl sm:text-4xl font-bold tracking-wide text-zinc-900 dark:text-white">
              {t.reports.title}
            </h1>
            <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
              {t.reports.subtitle}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => setClearModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-red-500/30 text-red-500 hover:bg-red-500/10 text-sm font-semibold cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>{t.reports.clearReports}</span>
            </button>
            <button
              onClick={handleExportPdf}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#D4AF37]/50 text-[#B59024] dark:text-[#D4AF37] hover:bg-[#D4AF37]/10 text-sm font-semibold cursor-pointer"
            >
              <FileDown className="w-4 h-4" />
              <span>{t.reports.exportPdf}</span>
            </button>
            <button
              onClick={handleExportExcel}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl gold-btn text-sm cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>{t.reports.exportExcel}</span>
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-col md:flex-row gap-3 justify-between">
          <div className="flex flex-wrap p-1 rounded-xl bg-white dark:bg-[#111115] border border-[#E5DFD2] dark:border-zinc-800">
            {(
              [
                ["daily", t.reports.periodDaily],
                ["weekly", t.reports.periodWeekly],
                ["monthly", t.reports.periodMonthly],
                ["all", t.reports.periodAll],
              ] as [Period, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setPeriod(key)}
                className={`px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                  period === key ? "bg-[#D4AF37] text-zinc-950" : "text-zinc-500"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap p-1 rounded-xl bg-white dark:bg-[#111115] border border-[#E5DFD2] dark:border-zinc-800">
            {(
              [
                ["sales", t.reports.typeSales],
                ["purchases", t.reports.typePurchases],
                ["profit_loss", t.reports.typeProfitLoss],
                ["inventory", t.reports.typeInventory],
              ] as [ReportType, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setReportType(key)}
                className={`px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                  reportType === key
                    ? "bg-[#D4AF37] text-zinc-950"
                    : "text-zinc-500"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Summary KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl border border-[#E5DFD2] dark:border-zinc-800 bg-white dark:bg-[#111115] p-5">
            <p className="text-xs uppercase text-zinc-500">
              {t.reports.totalRevenue}
            </p>
            <p className="text-2xl font-bold mt-2">{formatPrice(summary.revenue)}</p>
          </div>
          <div className="rounded-2xl border border-[#E5DFD2] dark:border-zinc-800 bg-white dark:bg-[#111115] p-5">
            <p className="text-xs uppercase text-zinc-500">
              {t.reports.totalCost}
            </p>
            <p className="text-2xl font-bold mt-2">
              {formatPrice(summary.purchaseCost)}
            </p>
          </div>
          <div className="rounded-2xl border border-[#D4AF37]/35 bg-gradient-to-br from-white to-[#FAF6EB] dark:from-[#141418] dark:to-[#1B1810] p-5">
            <p className="text-xs uppercase text-zinc-500">
              {t.reports.netProfit}
            </p>
            <p className="text-2xl font-bold text-emerald-500 mt-2">
              {formatPrice(summary.profit)}
            </p>
          </div>
          <div className="rounded-2xl border border-[#E5DFD2] dark:border-zinc-800 bg-white dark:bg-[#111115] p-5">
            <p className="text-xs uppercase text-zinc-500">
              {t.reports.totalRecords}
            </p>
            <p className="text-2xl font-bold mt-2">{tableRows.rows.length}</p>
          </div>
        </div>

        {/* Table */}
        <div className="rounded-2xl border border-[#E5DFD2] dark:border-zinc-800/80 bg-white dark:bg-[#111115] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#E5DFD2] dark:border-zinc-800 text-left text-xs uppercase tracking-wider text-zinc-500">
                  {tableRows.headers.map((h, i) => (
                    <th key={i} className="py-3.5 px-4">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5DFD2] dark:divide-zinc-800/70">
                {tableRows.rows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-zinc-50 dark:hover:bg-zinc-900/40">
                    {row.map((cell, cIdx) => (
                      <td key={cIdx} className="py-3.5 px-4 whitespace-nowrap">
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {clearModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-[#E5DFD2] dark:border-zinc-800 bg-white dark:bg-[#111115] p-6 space-y-4">
            <h3 className="text-lg font-bold text-zinc-900 dark:text-white">
              {t.reports.clearConfirmTitle}
            </h3>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              {t.reports.clearConfirmDesc}
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setClearModal(false)}
                className="px-4 py-2 rounded-xl border border-[#E5DFD2] dark:border-zinc-800 text-sm cursor-pointer"
              >
                {t.products.cancel}
              </button>
              <button
                onClick={handleClearReports}
                disabled={clearing}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold cursor-pointer"
              >
                {t.reports.clearReports}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
