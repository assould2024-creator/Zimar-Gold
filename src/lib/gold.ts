import type { Currency, GoldType, Language, ProductCategory } from "@/types/database";

export interface GoldTypeSpec {
  type: GoldType;
  purity: number;
  dbKaratCode: number; // internal DB mapping: 14 = uzb, 18 = turk
  label: Record<Language, string>;
  shortLabel: Record<Language, string>;
}

export const GOLD_TYPES: GoldTypeSpec[] = [
  {
    type: "uzb",
    purity: 585,
    dbKaratCode: 14,
    label: {
      uz: "O'zbek tilla (585 proba)",
      ru: "Узбекское золото (585 проба)",
    },
    shortLabel: {
      uz: "O'zbek tilla",
      ru: "Узбекское",
    },
  },
  {
    type: "turk",
    purity: 585,
    dbKaratCode: 18,
    label: {
      uz: "Turk tilla (585 proba)",
      ru: "Турецкое золото (585 проба)",
    },
    shortLabel: {
      uz: "Turk tilla",
      ru: "Турецкое",
    },
  },
];

export const PRODUCT_CATEGORIES: ProductCategory[] = [
  "uzuklar",
  "sirgalar",
  "bilaguzuklar",
  "zanjirlar",
  "kolyelar",
  "toplamlar",
  "boshqa",
];

export function goldTypeFromDbKarat(dbKarat: number): GoldType {
  return dbKarat === 18 ? "turk" : "uzb";
}

export function dbKaratFromGoldType(goldType: GoldType): number {
  return goldType === "turk" ? 18 : 14;
}

export function getGoldTypeSpec(goldType: GoldType): GoldTypeSpec {
  return GOLD_TYPES.find((g) => g.type === goldType) ?? GOLD_TYPES[0];
}

export function parseGoldPriceNote(rawNote: string | null, fallbackPrice: number) {
  if (!rawNote) {
    return {
      turkPrice: fallbackPrice,
      uzbBuyPrice: fallbackPrice,
      turkBuyPrice: fallbackPrice,
      prevTurkPrice: null as number | null,
      text: null as string | null,
    };
  }
  try {
    if (rawNote.startsWith("{")) {
      const parsed = JSON.parse(rawNote) as {
        turk?: number;
        uzbBuy?: number;
        turkBuy?: number;
        prevTurk?: number | null;
        text?: string | null;
      };
      const turkSell = Number(parsed.turk ?? fallbackPrice);
      return {
        turkPrice: turkSell,
        uzbBuyPrice: Number(parsed.uzbBuy ?? fallbackPrice),
        turkBuyPrice: Number(parsed.turkBuy ?? turkSell),
        prevTurkPrice:
          parsed.prevTurk !== undefined && parsed.prevTurk !== null
            ? Number(parsed.prevTurk)
            : null,
        text: parsed.text ?? null,
      };
    }
  } catch {
    // Plain text note
  }
  return {
    turkPrice: fallbackPrice,
    uzbBuyPrice: fallbackPrice,
    turkBuyPrice: fallbackPrice,
    prevTurkPrice: null as number | null,
    text: rawNote,
  };
}

export function calculatePureGoldValue(
  weightGrams: number,
  pricePerGram585: number
): number {
  return Number((weightGrams * pricePerGram585).toFixed(2));
}

export function calculateFinalProductPrice(
  weightGrams: number,
  pricePerGram585: number,
  makingFee = 0
): number {
  return Number(
    (calculatePureGoldValue(weightGrams, pricePerGram585) + makingFee).toFixed(2)
  );
}

export function calculateGramsFromPrice(
  targetPrice: number,
  pricePerGram585: number,
  makingFee = 0
): number {
  const netGoldBudget = Math.max(0, targetPrice - makingFee);
  if (pricePerGram585 <= 0) return 0;
  return Number((netGoldBudget / pricePerGram585).toFixed(3));
}

export function formatMoney(
  amountUsd: number,
  _currency: Currency = "USD",
  _usdRate = 1
): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amountUsd || 0);
}

export function formatGrams(grams: number): string {
  return `${Number(grams).toFixed(2)} g`;
}
