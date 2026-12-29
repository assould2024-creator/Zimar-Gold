"use client";

import React, { useMemo, useState } from "react";
import { Plus, ShoppingBag, ArrowDownToLine, X } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/context/AppContext";
import { createClient } from "@/lib/supabase/client";
import { formatGrams } from "@/lib/gold";

export default function SalesPage() {
  const { t, products, sales, purchases, profile, formatPrice, refreshAll } =
    useApp();
  const supabase = useMemo(() => createClient(), []);

  const [tab, setTab] = useState<"sales" | "purchases">("sales");
  const [saleModal, setSaleModal] = useState(false);
  const [purchaseModal, setPurchaseModal] = useState(false);

  // Sale form
  const [saleProductId, setSaleProductId] = useState("");
  const [saleQty, setSaleQty] = useState("1");
  const [saleDiscount, setSaleDiscount] = useState("0");
  const [saleNote, setSaleNote] = useState("");
  const [saleError, setSaleError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Purchase form
  const [purProductId, setPurProductId] = useState("");
  const [purSupplier, setPurSupplier] = useState("");
  const [purQty, setPurQty] = useState("1");
  const [purWeight, setPurWeight] = useState("5");
  const [purPrice, setPurPrice] = useState("300");
  const [purNote, setPurNote] = useState("");
  const [purError, setPurError] = useState("");

  const selectedSaleProduct = products.find((p) => p.id === saleProductId);
  const saleQtyNum = Math.max(1, Number(saleQty) || 1);
  const saleDiscountNum = Math.max(0, Number(saleDiscount) || 0);
  const saleTotal = selectedSaleProduct
    ? Math.max(0, selectedSaleProduct.sale_price * saleQtyNum - saleDiscountNum)
    : 0;
  const saleProfit = selectedSaleProduct
    ? saleTotal - selectedSaleProduct.purchase_price * saleQtyNum
    : 0;

  async function handleRecordSale(e: React.FormEvent) {
    e.preventDefault();
    setSaleError("");
    if (!selectedSaleProduct) return;

    if (selectedSaleProduct.quantity < saleQtyNum) {
      setSaleError(t.sales.insufficientStock);
      return;
    }

    setSubmitting(true);
    const { error } = await supabase.rpc("record_sale", {
      p_product_id: selectedSaleProduct.id,
      p_quantity: saleQtyNum,
      p_discount: saleDiscountNum,
      p_sold_by: profile?.nickname ?? "Ngold",
      p_note: saleNote.trim() || null,
    });

    if (error) {
      setSaleError(error.message);
      setSubmitting(false);
      return;
    }

    setSaleModal(false);
    setSaleNote("");
    setSaleDiscount("0");
    await refreshAll();
    setSubmitting(false);
  }

  async function handleRecordPurchase(e: React.FormEvent) {
    e.preventDefault();
    setPurError("");
    if (!purProductId || !purSupplier.trim()) return;

    setSubmitting(true);
    const { error } = await supabase.rpc("record_purchase", {
      p_product_id: purProductId,
      p_supplier: purSupplier.trim(),
      p_quantity: Math.max(1, Number(purQty) || 1),
      p_weight_grams: Math.max(0.01, Number(purWeight) || 1),
      p_purchase_price: Math.max(0, Number(purPrice) || 0),
      p_received_by: profile?.nickname ?? "Ngold",
      p_note: purNote.trim() || null,
    });

    if (error) {
      setPurError(error.message);
      setSubmitting(false);
      return;
    }

    setPurchaseModal(false);
    setPurSupplier("");
    setPurNote("");
    await refreshAll();
    setSubmitting(false);
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-serif-luxury text-3xl sm:text-4xl font-bold tracking-wide text-zinc-900 dark:text-white">
              {t.sales.title}
            </h1>
            <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
              {t.sales.subtitle}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                setSaleProductId(products[0]?.id ?? "");
                setSaleError("");
                setSaleModal(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl gold-btn text-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{t.sales.newSaleBtn}</span>
            </button>
            <button
              onClick={() => {
                setPurProductId(products[0]?.id ?? "");
                setPurError("");
                setPurchaseModal(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#D4AF37]/50 text-[#B59024] dark:text-[#D4AF37] hover:bg-[#D4AF37]/10 text-sm font-semibold cursor-pointer"
            >
              <ArrowDownToLine className="w-4 h-4" />
              <span>{t.sales.newPurchaseBtn}</span>
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="inline-flex p-1 rounded-xl bg-white dark:bg-[#111115] border border-[#E5DFD2] dark:border-zinc-800">
          <button
            onClick={() => setTab("sales")}
            className={`inline-flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-semibold cursor-pointer ${
              tab === "sales" ? "bg-[#D4AF37] text-zinc-950" : "text-zinc-500"
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            <span>
              {t.sales.tabSales} ({sales.length})
            </span>
          </button>
          <button
            onClick={() => setTab("purchases")}
            className={`inline-flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-semibold cursor-pointer ${
              tab === "purchases"
                ? "bg-[#D4AF37] text-zinc-950"
                : "text-zinc-500"
            }`}
          >
            <ArrowDownToLine className="w-4 h-4" />
            <span>
              {t.sales.tabPurchases} ({purchases.length})
            </span>
          </button>
        </div>

        {/* Tables */}
        <div className="rounded-2xl border border-[#E5DFD2] dark:border-zinc-800/80 bg-white dark:bg-[#111115] overflow-hidden">
          {tab === "sales" ? (
            sales.length === 0 ? (
              <p className="p-12 text-center text-sm text-zinc-500">
                {t.sales.noSales}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-[#E5DFD2] dark:border-zinc-800 text-left text-xs uppercase tracking-wider text-zinc-500">
                      <th className="py-3.5 px-4">{t.sales.date}</th>
                      <th className="py-3.5 px-4">{t.products.name}</th>
                      <th className="py-3.5 px-4">{t.sales.quantity}</th>
                      <th className="py-3.5 px-4">{t.sales.weight}</th>
                      <th className="py-3.5 px-4">{t.sales.discount}</th>
                      <th className="py-3.5 px-4">{t.sales.totalAmount}</th>
                      <th className="py-3.5 px-4">{t.sales.profit}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5DFD2] dark:divide-zinc-800/70">
                    {sales.map((s) => (
                      <tr key={s.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-900/40">
                        <td className="py-3.5 px-4 text-zinc-500 whitespace-nowrap">
                          {new Date(s.sold_at).toLocaleString()}
                        </td>
                        <td className="py-3.5 px-4 font-semibold">{s.product_name}</td>
                        <td className="py-3.5 px-4">{s.quantity}</td>
                        <td className="py-3.5 px-4">{formatGrams(s.weight_grams)}</td>
                        <td className="py-3.5 px-4">{formatPrice(s.discount)}</td>
                        <td className="py-3.5 px-4 font-bold text-[#B59024] dark:text-[#D4AF37]">
                          {formatPrice(s.total_amount)}
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-emerald-500">
                          {formatPrice(s.profit)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          ) : purchases.length === 0 ? (
            <p className="p-12 text-center text-sm text-zinc-500">
              {t.sales.noPurchases}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[#E5DFD2] dark:border-zinc-800 text-left text-xs uppercase tracking-wider text-zinc-500">
                    <th className="py-3.5 px-4">{t.sales.date}</th>
                    <th className="py-3.5 px-4">{t.products.name}</th>
                    <th className="py-3.5 px-4">{t.sales.supplier}</th>
                    <th className="py-3.5 px-4">{t.sales.quantity}</th>
                    <th className="py-3.5 px-4">{t.sales.weight}</th>
                    <th className="py-3.5 px-4">{t.sales.totalCost}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5DFD2] dark:divide-zinc-800/70">
                  {purchases.map((p) => (
                    <tr key={p.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-900/40">
                      <td className="py-3.5 px-4 text-zinc-500 whitespace-nowrap">
                        {new Date(p.purchased_at).toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4 font-semibold">{p.product_name}</td>
                      <td className="py-3.5 px-4">{p.supplier}</td>
                      <td className="py-3.5 px-4">{p.quantity}</td>
                      <td className="py-3.5 px-4">{formatGrams(p.weight_grams)}</td>
                      <td className="py-3.5 px-4 font-bold text-[#B59024] dark:text-[#D4AF37]">
                        {formatPrice(p.total_cost)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* New Sale Modal */}
      {saleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl border border-[#E5DFD2] dark:border-zinc-800 bg-white dark:bg-[#111115] p-6 sm:p-8 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-serif-luxury text-2xl font-bold">
                {t.sales.newSaleBtn}
              </h2>
              <button
                onClick={() => setSaleModal(false)}
                className="p-2 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRecordSale} className="space-y-4">
              {saleError && (
                <div className="px-4 py-3 rounded-xl bg-red-500/12 border border-red-500/30 text-xs text-red-500">
                  {saleError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                  {t.sales.selectProduct}
                </label>
                <select
                  value={saleProductId}
                  onChange={(e) => setSaleProductId(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F5] dark:bg-[#18181D] border border-[#E5DFD2] dark:border-zinc-800 text-sm"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.gold_type === "turk" ? "Turk" : "Uzb"} 585 · {formatGrams(p.weight_grams)} · {p.quantity} {t.dashboard.pcs})
                    </option>
                  ))}
                </select>
              </div>

              {selectedSaleProduct && (
                <div className="p-3.5 rounded-xl bg-[#FAF8F5] dark:bg-[#18181D] border border-[#E5DFD2] dark:border-zinc-800 text-xs flex justify-between">
                  <span>
                    {t.sales.availableStock}:{" "}
                    <strong>{selectedSaleProduct.quantity}</strong>
                  </span>
                  <span>
                    {t.sales.unitPrice}:{" "}
                    <strong>{formatPrice(selectedSaleProduct.sale_price)}</strong>
                  </span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                    {t.sales.quantity}
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={saleQty}
                    onChange={(e) => setSaleQty(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F5] dark:bg-[#18181D] border border-[#E5DFD2] dark:border-zinc-800 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                    {t.sales.discount}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={saleDiscount}
                    onChange={(e) => setSaleDiscount(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F5] dark:bg-[#18181D] border border-[#E5DFD2] dark:border-zinc-800 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                  {t.sales.note}
                </label>
                <input
                  type="text"
                  value={saleNote}
                  onChange={(e) => setSaleNote(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F5] dark:bg-[#18181D] border border-[#E5DFD2] dark:border-zinc-800 text-sm"
                />
              </div>

              <div className="p-4 rounded-xl bg-[#D4AF37]/10 border border-[#D4AF37]/30 flex justify-between items-center">
                <div>
                  <p className="text-xs text-zinc-500">{t.sales.totalAmount}</p>
                  <p className="text-xl font-bold text-[#B59024] dark:text-[#D4AF37]">
                    {formatPrice(saleTotal)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-zinc-500">{t.sales.profit}</p>
                  <p className="text-sm font-bold text-emerald-500">
                    {formatPrice(saleProfit)}
                  </p>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || !selectedSaleProduct}
                className="w-full py-3 rounded-xl gold-btn text-sm cursor-pointer"
              >
                {t.sales.confirmSale}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* New Purchase Modal */}
      {purchaseModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl border border-[#E5DFD2] dark:border-zinc-800 bg-white dark:bg-[#111115] p-6 sm:p-8 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-serif-luxury text-2xl font-bold">
                {t.sales.newPurchaseBtn}
              </h2>
              <button
                onClick={() => setPurchaseModal(false)}
                className="p-2 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRecordPurchase} className="space-y-4">
              {purError && (
                <div className="px-4 py-3 rounded-xl bg-red-500/12 border border-red-500/30 text-xs text-red-500">
                  {purError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                  {t.sales.selectProduct}
                </label>
                <select
                  value={purProductId}
                  onChange={(e) => setPurProductId(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F5] dark:bg-[#18181D] border border-[#E5DFD2] dark:border-zinc-800 text-sm"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.gold_type === "turk" ? "Turk" : "Uzb"} 585 · {p.quantity} {t.dashboard.pcs})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                  {t.sales.supplier} *
                </label>
                <input
                  type="text"
                  required
                  value={purSupplier}
                  onChange={(e) => setPurSupplier(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F5] dark:bg-[#18181D] border border-[#E5DFD2] dark:border-zinc-800 text-sm"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                    {t.sales.quantity}
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={purQty}
                    onChange={(e) => setPurQty(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#FAF8F5] dark:bg-[#18181D] border border-[#E5DFD2] dark:border-zinc-800 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                    {t.sales.weight}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={purWeight}
                    onChange={(e) => setPurWeight(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#FAF8F5] dark:bg-[#18181D] border border-[#E5DFD2] dark:border-zinc-800 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                    {t.sales.purchasePrice}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={purPrice}
                    onChange={(e) => setPurPrice(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#FAF8F5] dark:bg-[#18181D] border border-[#E5DFD2] dark:border-zinc-800 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                  {t.sales.note}
                </label>
                <input
                  type="text"
                  value={purNote}
                  onChange={(e) => setPurNote(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F5] dark:bg-[#18181D] border border-[#E5DFD2] dark:border-zinc-800 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={submitting || !purProductId}
                className="w-full py-3 rounded-xl gold-btn text-sm cursor-pointer"
              >
                {t.sales.confirmPurchase}
              </button>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
