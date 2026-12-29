"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { translations, type TranslationDict } from "@/lib/i18n";
import { formatMoney, goldTypeFromDbKarat, parseGoldPriceNote } from "@/lib/gold";
import type {
  AdminProfile,
  AppSettings,
  Currency,
  GoldPriceRecord,
  GoldType,
  Language,
  Product,
  PurchaseRecord,
  SaleRecord,
  Theme,
} from "@/types/database";

interface AppContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: TranslationDict;
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
  profile: AdminProfile | null;
  settings: AppSettings;
  currentUzbBuyPrice: number;
  currentTurkBuyPrice: number;
  currentUzbPrice: number;
  currentTurkPrice: number;
  getBuyPriceByType: (goldType: GoldType) => number;
  getGoldPriceByType: (goldType: GoldType) => number;
  goldPrices: GoldPriceRecord[];
  products: Product[];
  sales: SaleRecord[];
  purchases: PurchaseRecord[];
  loading: boolean;
  aiConfigured: boolean;
  refreshAll: () => Promise<void>;
  formatPrice: (amountUzs: number) => string;
  updateSettingsState: (patch: Partial<AppSettings>) => Promise<void>;
}

const DEFAULT_SETTINGS: AppSettings = {
  id: 1,
  currency: "USD",
  usd_rate: 1,
  default_language: "uz",
  default_theme: "dark",
  shop_name: "N'GOLD",
  updated_at: new Date().toISOString(),
};

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const supabase = useMemo(() => createClient(), []);

  const [language, setLanguageState] = useState<Language>("uz");
  const [theme, setThemeState] = useState<Theme>("dark");
  const [profile, setProfile] = useState<AdminProfile | null>(null);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [goldPrices, setGoldPrices] = useState<GoldPriceRecord[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [sales, setSales] = useState<SaleRecord[]>([]);
  const [purchases, setPurchases] = useState<PurchaseRecord[]>([]);
  const [aiConfigured, setAiConfigured] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const savedLang = localStorage.getItem("ngold_lang") as Language | null;
    if (savedLang === "uz" || savedLang === "ru") {
      setLanguageState(savedLang);
    }
    const savedTheme = localStorage.getItem("ngold_theme") as Theme | null;
    if (savedTheme === "dark" || savedTheme === "light") {
      setThemeState(savedTheme);
      document.documentElement.classList.toggle("dark", savedTheme === "dark");
    } else {
      document.documentElement.classList.add("dark");
    }
  }, []);

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem("ngold_lang", lang);
  }, []);

  const setTheme = useCallback((nextTheme: Theme) => {
    setThemeState(nextTheme);
    localStorage.setItem("ngold_theme", nextTheme);
    document.documentElement.classList.toggle("dark", nextTheme === "dark");
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(theme === "dark" ? "light" : "dark");
  }, [theme, setTheme]);

  const refreshAll = useCallback(async () => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setLoading(false);
        return;
      }

      const [
        profileRes,
        settingsRes,
        pricesRes,
        productsRes,
        salesRes,
        purchasesRes,
      ] = await Promise.all([
        fetch("/api/auth/profile").then((r) => (r.ok ? r.json() : null)),
        supabase.from("app_settings").select("*").eq("id", 1).single(),
        supabase
          .from("gold_prices")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(100),
        supabase
          .from("products")
          .select("*")
          .order("created_at", { ascending: false }),
        supabase
          .from("sales")
          .select("*")
          .order("sold_at", { ascending: false })
          .limit(500),
        supabase
          .from("purchases")
          .select("*")
          .order("purchased_at", { ascending: false })
          .limit(500),
      ]);

      if (profileRes?.profile) {
        setProfile(profileRes.profile);
        setAiConfigured(Boolean(profileRes.aiConfigured));
      }
      if (settingsRes.data) {
        setSettings(settingsRes.data as AppSettings);
      }
      if (pricesRes.data) {
        setGoldPrices(
          pricesRes.data.map((row) => {
            const uzb = Number(row.price_per_gram_24k);
            const parsed = parseGoldPriceNote(row.note, uzb);
            return {
              id: row.id,
              uzb_buy_585: parsed.uzbBuyPrice,
              turk_buy_585: parsed.turkBuyPrice,
              uzb_price_585: uzb,
              turk_price_585: parsed.turkPrice,
              prev_uzb_price_585:
                row.previous_price !== null ? Number(row.previous_price) : null,
              prev_turk_price_585: parsed.prevTurkPrice,
              changed_by: row.changed_by,
              note: parsed.text,
              created_at: row.created_at,
            };
          })
        );
      }
      if (productsRes.data) {
        setProducts(
          productsRes.data.map((p) => ({
            ...p,
            gold_type: goldTypeFromDbKarat(Number(p.karat)),
            purity: 585,
            weight_grams: Number(p.weight_grams),
            making_fee: Number(p.making_fee),
            purchase_price: Number(p.purchase_price),
            sale_price: Number(p.sale_price),
          }))
        );
      }
      if (salesRes.data) {
        setSales(
          salesRes.data.map((s) => ({
            ...s,
            weight_grams: Number(s.weight_grams),
            unit_price: Number(s.unit_price),
            purchase_cost: Number(s.purchase_cost),
            discount: Number(s.discount),
            total_amount: Number(s.total_amount),
            profit: Number(s.profit),
          }))
        );
      }
      if (purchasesRes.data) {
        setPurchases(
          purchasesRes.data.map((p) => ({
            ...p,
            weight_grams: Number(p.weight_grams),
            purchase_price: Number(p.purchase_price),
            total_cost: Number(p.total_cost),
          }))
        );
      }
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    refreshAll();

    const channel = supabase
      .channel("ngold-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "products" },
        () => refreshAll()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "gold_prices" },
        () => refreshAll()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "sales" },
        () => refreshAll()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "purchases" },
        () => refreshAll()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "app_settings" },
        () => refreshAll()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [refreshAll, supabase]);

  const currentUzbBuyPrice = goldPrices[0]?.uzb_buy_585 ?? 85;
  const currentTurkBuyPrice = goldPrices[0]?.turk_buy_585 ?? 95;
  const currentUzbPrice = goldPrices[0]?.uzb_price_585 ?? 85;
  const currentTurkPrice = goldPrices[0]?.turk_price_585 ?? 95;

  const getBuyPriceByType = useCallback(
    (goldType: GoldType) =>
      goldType === "turk" ? currentTurkBuyPrice : currentUzbBuyPrice,
    [currentTurkBuyPrice, currentUzbBuyPrice]
  );

  const getGoldPriceByType = useCallback(
    (goldType: GoldType) =>
      goldType === "turk" ? currentTurkPrice : currentUzbPrice,
    [currentTurkPrice, currentUzbPrice]
  );

  const formatPrice = useCallback(
    (amountUsd: number) => formatMoney(amountUsd, "USD", 1),
    []
  );

  const updateSettingsState = useCallback(
    async (patch: Partial<AppSettings>) => {
      const { data, error } = await supabase
        .from("app_settings")
        .update({ ...patch, updated_at: new Date().toISOString() })
        .eq("id", 1)
        .select("*")
        .single();
      if (!error && data) {
        setSettings(data as AppSettings);
      }
    },
    [supabase]
  );

  const value: AppContextValue = {
    language,
    setLanguage,
    t: translations[language] as TranslationDict,
    theme,
    setTheme,
    toggleTheme,
    profile,
    settings,
    currentUzbBuyPrice,
    currentTurkBuyPrice,
    currentUzbPrice,
    currentTurkPrice,
    getBuyPriceByType,
    getGoldPriceByType,
    goldPrices,
    products,
    sales,
    purchases,
    loading,
    aiConfigured,
    refreshAll,
    formatPrice,
    updateSettingsState,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
