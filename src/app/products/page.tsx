"use client";

import React, { useMemo, useState } from "react";
import {
  Plus,
  Search,
  LayoutGrid,
  List,
  Pencil,
  Trash2,
  X,
  Gem,
  ShoppingBag,
  CheckCircle2,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/context/AppContext";
import { createClient } from "@/lib/supabase/client";
import { CATEGORY_LABELS } from "@/lib/i18n";
import {
  calculateFinalProductPrice,
  calculatePureGoldValue,
  dbKaratFromGoldType,
  formatGrams,
  getGoldTypeSpec,
  GOLD_TYPES,
  PRODUCT_CATEGORIES,
} from "@/lib/gold";
import type { GoldType, Product, ProductCategory } from "@/types/database";

type SortKey = "newest" | "price_desc" | "price_asc" | "weight_desc" | "stock_asc";

export default function ProductsPage() {
  const {
    t,
    language,
    products,
    profile,
    getBuyPriceByType,
    getGoldPriceByType,
    formatPrice,
    refreshAll,
  } = useApp();
  const supabase = useMemo(() => createClient(), []);

  const [viewMode, setViewMode] = useState<"cards" | "table">("cards");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [goldTypeFilter, setGoldTypeFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<SortKey>("newest");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);

  // Form states
  const [itemNumber, setItemNumber] = useState("");
  const [category, setCategory] = useState<ProductCategory>("uzuklar");
  const [weightGrams, setWeightGrams] = useState("3.5");
  const [goldType, setGoldType] = useState<GoldType>("uzb");
  const [purchasePerGram, setPurchasePerGram] = useState("65");
  const [salePerGram, setSalePerGram] = useState("");
  const [autoPrice, setAutoPrice] = useState(true);
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [sellingId, setSellingId] = useState<string | null>(null);
  const [soldToast, setSoldToast] = useState("");

  const activeRate = getGoldPriceByType(goldType);
  const numericWeight = Math.max(0, Number(weightGrams) || 0);
  const effectiveSalePerGram = autoPrice
    ? activeRate
    : Math.max(0, Number(salePerGram) || 0);
  const computedTotalPurchase = Number(
    (numericWeight * Math.max(0, Number(purchasePerGram) || 0)).toFixed(2)
  );
  const computedPureValue = calculatePureGoldValue(numericWeight, activeRate);
  const computedFinalPrice = calculateFinalProductPrice(
    numericWeight,
    effectiveSalePerGram,
    0
  );

  const filteredProducts = useMemo(() => {
    let list = [...products];
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.description ?? "").toLowerCase().includes(q)
      );
    }
    if (categoryFilter !== "all") {
      list = list.filter((p) => p.category === categoryFilter);
    }
    if (goldTypeFilter !== "all") {
      list = list.filter((p) => p.gold_type === goldTypeFilter);
    }

    list.sort((a, b) => {
      if (sortBy === "price_desc") return b.sale_price - a.sale_price;
      if (sortBy === "price_asc") return a.sale_price - b.sale_price;
      if (sortBy === "weight_desc") return b.weight_grams - a.weight_grams;
      if (sortBy === "stock_asc") return a.quantity - b.quantity;
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });

    return list;
  }, [products, search, categoryFilter, goldTypeFilter, sortBy]);

  function openCreateModal() {
    setEditingProduct(null);
    let saved: {
      category?: ProductCategory;
      goldType?: GoldType;
      purchasePerGram?: string;
      salePerGram?: string;
      autoPrice?: boolean;
      weightGrams?: string;
    } = {};
    try {
      const raw = localStorage.getItem("ngold_product_form_defaults");
      if (raw) saved = JSON.parse(raw);
    } catch {
      // ignore
    }

    const nextGoldType = saved.goldType ?? "uzb";
    setItemNumber("");
    setCategory(saved.category ?? "uzuklar");
    setWeightGrams(saved.weightGrams ?? "3.5");
    setGoldType(nextGoldType);
    setPurchasePerGram(String(getBuyPriceByType(nextGoldType)));
    setSalePerGram(String(getGoldPriceByType(nextGoldType)));
    setAutoPrice(saved.autoPrice ?? true);
    setDescription("");
    setModalOpen(true);
  }

  function openEditModal(p: Product) {
    setEditingProduct(p);
    setItemNumber(p.name.replace(/^N[:\s]*/i, ""));
    setCategory(p.category);
    setWeightGrams(String(p.weight_grams));
    setGoldType(p.gold_type);
    setPurchasePerGram(
      p.weight_grams > 0
        ? String(Number((p.purchase_price / p.weight_grams).toFixed(2)))
        : "0"
    );
    setSalePerGram(
      p.weight_grams > 0
        ? String(Number((p.sale_price / p.weight_grams).toFixed(2)))
        : String(getGoldPriceByType(p.gold_type))
    );
    setAutoPrice(p.auto_price);
    setDescription(p.description ?? "");
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (numericWeight <= 0 || !itemNumber.trim()) return;
    setSaving(true);

    try {
      const cleanNumber = itemNumber.trim().replace(/^N[:\s]*/i, "");
      const payload = {
        name: `N ${cleanNumber}`,
        image_url: null,
        image_path: null,
        category,
        weight_grams: numericWeight,
        karat: dbKaratFromGoldType(goldType),
        purity: 585,
        making_fee: 0,
        purchase_price: computedTotalPurchase,
        sale_price: computedFinalPrice,
        auto_price: autoPrice,
        quantity: editingProduct ? editingProduct.quantity : 1,
        description: description.trim() || null,
        updated_at: new Date().toISOString(),
      };

      if (editingProduct) {
        await supabase.from("products").update(payload).eq("id", editingProduct.id);
      } else {
        await supabase.from("products").insert(payload);
      }

      try {
        localStorage.setItem(
          "ngold_product_form_defaults",
          JSON.stringify({
            category,
            goldType,
            purchasePerGram,
            salePerGram: String(effectiveSalePerGram),
            autoPrice,
            weightGrams,
          })
        );
      } catch {
        // ignore
      }

      setModalOpen(false);
      await refreshAll();
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    if (deleteTarget.image_path) {
      await supabase.storage
        .from("product-images")
        .remove([deleteTarget.image_path]);
    }
    await supabase.from("products").delete().eq("id", deleteTarget.id);
    setDeleteTarget(null);
    await refreshAll();
  }

  async function handleMarkSold(p: Product) {
    if (p.quantity <= 0 || sellingId) return;
    setSellingId(p.id);
    setSoldToast("");
    try {
      const { error } = await supabase.rpc("record_sale", {
        p_product_id: p.id,
        p_quantity: 1,
        p_discount: 0,
        p_sold_by: profile?.nickname ?? "Ngold",
        p_note: null,
      });
      if (!error) {
        setSoldToast(`${p.name} — ${t.products.soldToast}`);
        await refreshAll();
        setTimeout(() => setSoldToast(""), 4000);
      }
    } finally {
      setSellingId(null);
    }
  }

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-serif-luxury text-3xl sm:text-4xl font-bold tracking-wide text-zinc-900 dark:text-white">
              {t.products.title}
            </h1>
            <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
              {t.products.subtitle}
            </p>
          </div>
          <button
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl gold-btn text-sm cursor-pointer shrink-0"
          >
            <Plus className="w-4.5 h-4.5" />
            <span>{t.products.addBtn}</span>
          </button>
        </div>

        {soldToast && (
          <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-emerald-500/12 border border-emerald-500/30 text-sm text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="w-4.5 h-4.5 shrink-0" />
            <span>{soldToast}</span>
          </div>
        )}

        {/* Filters bar */}
        <div className="rounded-2xl border border-[#E5DFD2] dark:border-zinc-800/80 bg-white dark:bg-[#111115] p-4 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
          <div className="flex flex-col sm:flex-row gap-3 flex-1">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.products.searchPlaceholder}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#FAF8F5] dark:bg-[#18181D] border border-[#E5DFD2] dark:border-zinc-800 text-sm focus:outline-none focus:border-[#D4AF37]"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl bg-[#FAF8F5] dark:bg-[#18181D] border border-[#E5DFD2] dark:border-zinc-800 text-sm focus:outline-none focus:border-[#D4AF37]"
            >
              <option value="all">{t.products.allCategories}</option>
              {PRODUCT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {CATEGORY_LABELS[language][cat]}
                </option>
              ))}
            </select>

            <select
              value={goldTypeFilter}
              onChange={(e) => setGoldTypeFilter(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl bg-[#FAF8F5] dark:bg-[#18181D] border border-[#E5DFD2] dark:border-zinc-800 text-sm focus:outline-none focus:border-[#D4AF37]"
            >
              <option value="all">{t.products.allGoldTypes}</option>
              {GOLD_TYPES.map((g) => (
                <option key={g.type} value={g.type}>
                  {g.label[language]}
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="px-3.5 py-2.5 rounded-xl bg-[#FAF8F5] dark:bg-[#18181D] border border-[#E5DFD2] dark:border-zinc-800 text-sm focus:outline-none focus:border-[#D4AF37]"
            >
              <option value="newest">{t.products.sortNewest}</option>
              <option value="price_desc">{t.products.sortPriceDesc}</option>
              <option value="price_asc">{t.products.sortPriceAsc}</option>
              <option value="weight_desc">{t.products.sortWeightDesc}</option>
              <option value="stock_asc">{t.products.sortStockAsc}</option>
            </select>
          </div>

          <div className="flex items-center p-1 rounded-xl bg-[#FAF8F5] dark:bg-[#18181D] border border-[#E5DFD2] dark:border-zinc-800 self-end lg:self-auto">
            <button
              onClick={() => setViewMode("cards")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                viewMode === "cards"
                  ? "bg-[#D4AF37] text-zinc-950"
                  : "text-zinc-500"
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>{t.products.cardView}</span>
            </button>
            <button
              onClick={() => setViewMode("table")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                viewMode === "table"
                  ? "bg-[#D4AF37] text-zinc-950"
                  : "text-zinc-500"
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>{t.products.tableView}</span>
            </button>
          </div>
        </div>

        {/* Empty state */}
        {filteredProducts.length === 0 ? (
          <div className="rounded-2xl border border-[#E5DFD2] dark:border-zinc-800/80 bg-white dark:bg-[#111115] p-16 text-center">
            <Gem className="w-10 h-10 text-[#D4AF37]/60 mx-auto mb-3" />
            <p className="text-sm text-zinc-500">{t.products.empty}</p>
          </div>
        ) : viewMode === "cards" ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {filteredProducts.map((p) => {
              const pureVal = calculatePureGoldValue(
                p.weight_grams,
                getGoldPriceByType(p.gold_type)
              );
              const spec = getGoldTypeSpec(p.gold_type);
              return (
                <div
                  key={p.id}
                  className="group rounded-2xl border border-[#E5DFD2] dark:border-zinc-800/80 bg-white dark:bg-[#111115] overflow-hidden flex flex-col hover:border-[#D4AF37]/50 transition-all duration-200"
                >
                  <div className="px-5 py-4 bg-gradient-to-r from-[#FAF8F5] to-[#F3EDE0] dark:from-[#18181D] dark:to-[#1F1C14] border-b border-[#E5DFD2] dark:border-zinc-800/80 flex items-center justify-between">
                    <span className="font-serif-luxury text-2xl font-bold text-[#B59024] dark:text-[#D4AF37] tracking-wide">
                      {p.name}
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-black/75 text-[#D4AF37] text-xs font-bold">
                      {spec.shortLabel[language]} · 585
                    </span>
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                    <div>
                      <p className="text-[11px] uppercase tracking-wider text-[#B59024] dark:text-[#D4AF37] font-semibold">
                        {CATEGORY_LABELS[language][p.category]}
                      </p>
                      <div className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
                        <span>{t.products.weight}: </span>
                        <strong className="text-zinc-900 dark:text-zinc-200">
                          {formatGrams(p.weight_grams)}
                        </strong>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[#E5DFD2] dark:border-zinc-800/80 space-y-2">
                      <div className="flex items-center justify-between text-xs text-zinc-500">
                        <span>{t.products.pureGoldValue}</span>
                        <span>{formatPrice(pureVal)}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-zinc-500">
                          {t.products.salePrice}
                        </span>
                        <span className="text-base font-bold text-[#B59024] dark:text-[#D4AF37]">
                          {formatPrice(p.sale_price)}
                        </span>
                      </div>

                      <div className="pt-2 flex items-center gap-2">
                        <button
                          onClick={() => handleMarkSold(p)}
                          disabled={p.quantity <= 0 || sellingId === p.id}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl gold-btn text-xs cursor-pointer"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          <span>
                            {p.quantity <= 0
                              ? t.products.soldOut
                              : t.products.markSold}
                          </span>
                        </button>
                        <button
                          onClick={() => openEditModal(p)}
                          className="p-2 rounded-xl border border-[#E5DFD2] dark:border-zinc-800 hover:border-[#D4AF37] text-zinc-500 hover:text-[#D4AF37] cursor-pointer"
                          aria-label={t.products.edit}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(p)}
                          className="p-2 rounded-xl border border-red-500/25 text-red-500 hover:bg-red-500/10 cursor-pointer"
                          aria-label={t.products.delete}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-2xl border border-[#E5DFD2] dark:border-zinc-800/80 bg-white dark:bg-[#111115] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[#E5DFD2] dark:border-zinc-800 text-left text-xs uppercase tracking-wider text-zinc-500">
                    <th className="py-3.5 px-4">{t.products.name}</th>
                    <th className="py-3.5 px-4">{t.products.category}</th>
                    <th className="py-3.5 px-4">{t.products.weight}</th>
                    <th className="py-3.5 px-4">{t.products.goldType}</th>
                    <th className="py-3.5 px-4">{t.products.salePrice}</th>
                    <th className="py-3.5 px-4 text-right">{t.products.actions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5DFD2] dark:divide-zinc-800/70">
                  {filteredProducts.map((p) => {
                    const spec = getGoldTypeSpec(p.gold_type);
                    return (
                      <tr
                        key={p.id}
                        className="hover:bg-zinc-50 dark:hover:bg-zinc-900/40"
                      >
                        <td className="py-3.5 px-4 font-bold text-[#B59024] dark:text-[#D4AF37]">
                          {p.name}
                        </td>
                        <td className="py-3.5 px-4 text-zinc-500">
                          {CATEGORY_LABELS[language][p.category]}
                        </td>
                        <td className="py-3.5 px-4">{formatGrams(p.weight_grams)}</td>
                        <td className="py-3.5 px-4 font-medium">
                          {spec.shortLabel[language]} (585)
                        </td>
                        <td className="py-3.5 px-4 font-bold text-[#B59024] dark:text-[#D4AF37]">
                          {formatPrice(p.sale_price)}
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <button
                            onClick={() => handleMarkSold(p)}
                            disabled={p.quantity <= 0 || sellingId === p.id}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg gold-btn text-xs mr-1.5 cursor-pointer"
                          >
                            <ShoppingBag className="w-3.5 h-3.5" />
                            <span>
                              {p.quantity <= 0
                                ? t.products.soldOut
                                : t.products.markSold}
                            </span>
                          </button>
                          <button
                            onClick={() => openEditModal(p)}
                            className="p-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500 hover:text-[#D4AF37] cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setDeleteTarget(p)}
                            className="p-2 rounded-lg hover:bg-red-500/10 text-zinc-500 hover:text-red-500 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs overflow-y-auto">
          <div className="w-full max-w-2xl rounded-3xl border border-[#E5DFD2] dark:border-zinc-800 bg-white dark:bg-[#111115] p-6 sm:p-8 shadow-2xl my-8">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-serif-luxury text-2xl font-bold text-zinc-900 dark:text-white">
                {editingProduct ? t.products.edit : t.products.addBtn}
              </h2>
              <button
                onClick={() => setModalOpen(false)}
                className="p-2 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                    {t.products.itemNumber} *
                  </label>
                  <input
                    type="text"
                    required
                    value={itemNumber}
                    onChange={(e) => setItemNumber(e.target.value)}
                    placeholder={t.products.itemNumberPlaceholder}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F5] dark:bg-[#18181D] border border-[#E5DFD2] dark:border-zinc-800 text-sm font-bold focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                    {t.products.category}
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ProductCategory)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F5] dark:bg-[#18181D] border border-[#E5DFD2] dark:border-zinc-800 text-sm focus:outline-none focus:border-[#D4AF37]"
                  >
                    {PRODUCT_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {CATEGORY_LABELS[language][cat]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                    {t.products.goldType}
                  </label>
                  <select
                    value={goldType}
                    onChange={(e) => {
                      const nextType = e.target.value as GoldType;
                      setGoldType(nextType);
                      if (autoPrice) {
                        setPurchasePerGram(String(getBuyPriceByType(nextType)));
                        setSalePerGram(String(getGoldPriceByType(nextType)));
                      }
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F5] dark:bg-[#18181D] border border-[#E5DFD2] dark:border-zinc-800 text-sm focus:outline-none focus:border-[#D4AF37]"
                  >
                    {GOLD_TYPES.map((g) => (
                      <option key={g.type} value={g.type}>
                        {g.label[language]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                    {t.products.weight} *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={weightGrams}
                    onChange={(e) => setWeightGrams(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F5] dark:bg-[#18181D] border border-[#E5DFD2] dark:border-zinc-800 text-sm font-semibold focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                    {t.products.purchasePerGram}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={purchasePerGram}
                    onChange={(e) => setPurchasePerGram(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F5] dark:bg-[#18181D] border border-[#E5DFD2] dark:border-zinc-800 text-sm focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                    {t.products.totalPurchasePrice}
                  </label>
                  <div className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-900/70 border border-[#E5DFD2] dark:border-zinc-800 text-sm font-bold text-zinc-900 dark:text-white">
                    {formatPrice(computedTotalPurchase)}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                    {t.products.salePerGram}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    disabled={autoPrice}
                    value={autoPrice ? activeRate : salePerGram}
                    onChange={(e) => setSalePerGram(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F5] dark:bg-[#18181D] border border-[#E5DFD2] dark:border-zinc-800 text-sm font-semibold disabled:opacity-70 focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                    {t.products.totalSalePrice}
                  </label>
                  <div className="w-full px-3.5 py-2.5 rounded-xl bg-[#D4AF37]/10 border border-[#D4AF37]/40 text-sm font-bold text-[#B59024] dark:text-[#D4AF37]">
                    {formatPrice(computedFinalPrice)}
                  </div>
                </div>
              </div>

              <label className="flex items-center gap-2.5 text-xs font-medium text-zinc-600 dark:text-zinc-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoPrice}
                  onChange={(e) => setAutoPrice(e.target.checked)}
                  className="accent-[#D4AF37] w-4 h-4"
                />
                <span>
                  {t.products.autoPrice} ({t.products.pureGoldValue}:{" "}
                  <strong>{formatPrice(computedPureValue)}</strong>)
                </span>
              </label>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                  {t.products.description}
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F5] dark:bg-[#18181D] border border-[#E5DFD2] dark:border-zinc-800 text-sm focus:outline-none focus:border-[#D4AF37]"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl border border-[#E5DFD2] dark:border-zinc-800 text-sm font-medium cursor-pointer"
                >
                  {t.products.cancel}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 rounded-xl gold-btn text-sm cursor-pointer"
                >
                  {t.products.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-[#E5DFD2] dark:border-zinc-800 bg-white dark:bg-[#111115] p-6 space-y-4">
            <h3 className="text-lg font-bold text-zinc-900 dark:text-white">
              {t.products.deleteConfirmTitle}
            </h3>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              {t.products.deleteConfirmDesc}
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl border border-[#E5DFD2] dark:border-zinc-800 text-sm cursor-pointer"
              >
                {t.products.cancel}
              </button>
              <button
                onClick={confirmDelete}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold cursor-pointer"
              >
                {t.products.delete}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
