export type GoldType = "uzb" | "turk";

export type ProductCategory =
  | "uzuklar"
  | "sirgalar"
  | "bilaguzuklar"
  | "zanjirlar"
  | "kolyelar"
  | "toplamlar"
  | "boshqa";

export type Language = "uz" | "ru";
export type Theme = "dark" | "light";
export type Currency = "UZS" | "USD";

export interface AdminProfile {
  id: string;
  nickname: string;
  email: string;
  full_name: string;
  created_at: string;
  updated_at: string;
}

export interface GoldPriceRecord {
  id: string;
  uzb_buy_585: number;
  turk_buy_585: number;
  uzb_price_585: number;
  turk_price_585: number;
  prev_uzb_price_585: number | null;
  prev_turk_price_585: number | null;
  changed_by: string;
  note: string | null;
  created_at: string;
}

export interface Product {
  id: string;
  name: string;
  image_url: string | null;
  image_path: string | null;
  category: ProductCategory;
  weight_grams: number;
  gold_type: GoldType;
  purity: number;
  making_fee: number;
  purchase_price: number;
  sale_price: number;
  auto_price: boolean;
  quantity: number;
  low_stock_threshold: number;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface SaleRecord {
  id: string;
  product_id: string | null;
  product_name: string;
  quantity: number;
  weight_grams: number;
  unit_price: number;
  purchase_cost: number;
  discount: number;
  total_amount: number;
  profit: number;
  sold_by: string;
  note: string | null;
  sold_at: string;
}

export interface PurchaseRecord {
  id: string;
  product_id: string | null;
  product_name: string;
  supplier: string;
  quantity: number;
  weight_grams: number;
  purchase_price: number;
  total_cost: number;
  received_by: string;
  note: string | null;
  purchased_at: string;
}

export interface AppSettings {
  id: number;
  currency: Currency;
  usd_rate: number;
  default_language: Language;
  default_theme: Theme;
  shop_name: string;
  updated_at: string;
}
