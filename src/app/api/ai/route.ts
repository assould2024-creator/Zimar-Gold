import { NextResponse } from "next/server";
import { GoogleGenAI, Type, type FunctionDeclaration } from "@google/genai";
import { createClient } from "@/lib/supabase/server";
import {
  calculateFinalProductPrice,
  calculatePureGoldValue,
  dbKaratFromGoldType,
  goldTypeFromDbKarat,
  parseGoldPriceNote,
} from "@/lib/gold";
import type { GoldType, ProductCategory } from "@/types/database";

export interface PendingAiAction {
  type: "ADD_PRODUCT" | "DELETE_PRODUCT";
  summary: string;
  payload: Record<string, unknown>;
}

const toolDeclarations: FunctionDeclaration[] = [
  {
    name: "get_inventory_summary",
    description:
      "Get real-time summary of the gold shop inventory: total product types, total items, total weight in grams, total inventory value in UZS, low-stock items, and breakdown by category.",
    parameters: {
      type: Type.OBJECT,
      properties: {},
    },
  },
  {
    name: "search_products",
    description:
      "Search gold products in the database by keyword, category, or gold_type ('uzb' or 'turk', both 585 proba).",
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: { type: Type.STRING, description: "Search text in product name or description" },
        category: {
          type: Type.STRING,
          description:
            "Optional category: uzuklar, sirgalar, bilaguzuklar, zanjirlar, kolyelar, toplamlar, boshqa",
        },
        gold_type: { type: Type.STRING, description: "Optional gold_type: 'uzb' or 'turk' (both 585 proba)" },
      },
    },
  },
  {
    name: "get_sales_and_profit",
    description:
      "Get real sales, purchases, revenue, profit, and top-performing products for a time period.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        period: {
          type: Type.STRING,
          description: "Period: today, week, month, or all",
        },
      },
      required: ["period"],
    },
  },
  {
    name: "get_gold_price_info",
    description:
      "Get current daily 1g 585 proba prices for Uzbek gold (uzb) and Turkish gold (turk), and recent price change history.",
    parameters: {
      type: Type.OBJECT,
      properties: {},
    },
  },
  {
    name: "calculate_gold_price",
    description:
      "Calculate gold value for a specific weight in grams and gold_type ('uzb' or 'turk', both 585 proba) using the current daily gold price.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        weight_grams: { type: Type.NUMBER, description: "Weight in grams" },
        gold_type: { type: Type.STRING, description: "'uzb' or 'turk' (both 585 proba)" },
        making_fee: { type: Type.NUMBER, description: "Optional making fee in UZS" },
      },
      required: ["weight_grams"],
    },
  },
  {
    name: "propose_add_product",
    description:
      "Propose adding a new 585 proba gold product to the database. Requires admin confirmation before execution.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        name: { type: Type.STRING, description: "Product name" },
        category: {
          type: Type.STRING,
          description:
            "uzuklar, sirgalar, bilaguzuklar, zanjirlar, kolyelar, toplamlar, or boshqa",
        },
        weight_grams: { type: Type.NUMBER, description: "Weight in grams" },
        gold_type: { type: Type.STRING, description: "'uzb' or 'turk' (585 proba)" },
        making_fee: { type: Type.NUMBER, description: "Making fee in UZS" },
        purchase_price: { type: Type.NUMBER, description: "Purchase price in UZS" },
        quantity: { type: Type.NUMBER, description: "Stock quantity" },
        description: { type: Type.STRING, description: "Optional description" },
      },
      required: ["name", "category", "weight_grams", "gold_type"],
    },
  },
  {
    name: "propose_delete_product",
    description:
      "Propose deleting a product from the database by product ID or exact name. Requires admin confirmation before execution.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        product_id: { type: Type.STRING, description: "Product UUID if known" },
        product_name: { type: Type.STRING, description: "Product name to match" },
      },
    },
  },
];

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      {
        error: "GEMINI_API_KEY_MISSING",
        message:
          "GEMINI_API_KEY .env.local faylida sozlanmagan. Iltimos, Settings sahifasidagi ko'rsatmaga amal qiling.",
      },
      { status: 400 }
    );
  }

  try {
    const body = await request.json();
    const message = String(body?.message ?? "").trim();
    const language = body?.language === "ru" ? "ru" : "uz";
    const history = Array.isArray(body?.history) ? body.history : [];

    if (!message) {
      return NextResponse.json({ error: "Message is required" }, { status: 400 });
    }

    const ai = new GoogleGenAI({ apiKey });
    let pendingAction: PendingAiAction | null = null;

    const getLatestPrices = async () => {
      const { data } = await supabase
        .from("gold_prices")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(10);
      const rows = (data ?? []).map((row) => {
        const uzb = Number(row.price_per_gram_24k);
        const parsed = parseGoldPriceNote(row.note, uzb);
        return {
          date: row.created_at,
          uzb_price_585: uzb,
          turk_price_585: parsed.turkPrice,
          changed_by: row.changed_by,
          note: parsed.text,
        };
      });
      return {
        currentUzb585: rows[0]?.uzb_price_585 ?? 70,
        currentTurk585: rows[0]?.turk_price_585 ?? 75,
        history: rows,
      };
    };

    const executeTool = async (name: string, args: Record<string, unknown>) => {
      if (name === "get_inventory_summary") {
        const [{ data: products }, prices] = await Promise.all([
          supabase.from("products").select("*"),
          getLatestPrices(),
        ]);
        const items = products ?? [];
        const totalTypes = items.length;
        const totalQuantity = items.reduce((acc, p) => acc + Number(p.quantity), 0);
        const totalGrams = items.reduce(
          (acc, p) => acc + Number(p.weight_grams) * Number(p.quantity),
          0
        );
        const totalValue = items.reduce(
          (acc, p) => acc + Number(p.sale_price) * Number(p.quantity),
          0
        );
        const lowStock = items
          .filter((p) => Number(p.quantity) <= Number(p.low_stock_threshold ?? 2))
          .map((p) => ({
            id: p.id,
            name: p.name,
            quantity: p.quantity,
            threshold: p.low_stock_threshold,
            gold_type: goldTypeFromDbKarat(Number(p.karat)),
            purity: 585,
            weight_grams: Number(p.weight_grams),
          }));

        const byCategory: Record<string, { count: number; grams: number; value: number }> = {};
        for (const p of items) {
          if (!byCategory[p.category]) {
            byCategory[p.category] = { count: 0, grams: 0, value: 0 };
          }
          byCategory[p.category].count += Number(p.quantity);
          byCategory[p.category].grams += Number(p.weight_grams) * Number(p.quantity);
          byCategory[p.category].value += Number(p.sale_price) * Number(p.quantity);
        }

        return {
          current_uzb_585_price_usd: prices.currentUzb585,
          current_turk_585_price_usd: prices.currentTurk585,
          total_product_types: totalTypes,
          total_items_in_stock: totalQuantity,
          total_gold_grams: Number(totalGrams.toFixed(3)),
          total_inventory_value_usd: Number(totalValue.toFixed(2)),
          low_stock_products: lowStock,
          by_category: byCategory,
        };
      }

      if (name === "search_products") {
        let q = supabase.from("products").select("*");
        if (args.category) q = q.eq("category", String(args.category));
        if (args.gold_type) {
          const gt = String(args.gold_type) === "turk" ? "turk" : "uzb";
          q = q.eq("karat", dbKaratFromGoldType(gt));
        }
        const { data } = await q.order("created_at", { ascending: false });
        let list = data ?? [];
        if (args.query) {
          const term = String(args.query).toLowerCase();
          list = list.filter(
            (p) =>
              p.name.toLowerCase().includes(term) ||
              (p.description ?? "").toLowerCase().includes(term)
          );
        }
        return {
          count: list.length,
          products: list.slice(0, 20).map((p) => ({
            id: p.id,
            name: p.name,
            category: p.category,
            weight_grams: Number(p.weight_grams),
            gold_type: goldTypeFromDbKarat(Number(p.karat)),
            purity: 585,
            making_fee: Number(p.making_fee),
            purchase_price: Number(p.purchase_price),
            sale_price: Number(p.sale_price),
            quantity: p.quantity,
          })),
        };
      }

      if (name === "get_sales_and_profit") {
        const period = String(args.period ?? "all");
        const now = new Date();
        let since: string | null = null;
        if (period === "today") {
          const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
          since = d.toISOString();
        } else if (period === "week") {
          const d = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          since = d.toISOString();
        } else if (period === "month") {
          const d = new Date(now.getFullYear(), now.getMonth(), 1);
          since = d.toISOString();
        }

        let salesQ = supabase.from("sales").select("*").order("sold_at", { ascending: false });
        let purchasesQ = supabase
          .from("purchases")
          .select("*")
          .order("purchased_at", { ascending: false });

        if (since) {
          salesQ = salesQ.gte("sold_at", since);
          purchasesQ = purchasesQ.gte("purchased_at", since);
        }

        const [{ data: salesData }, { data: purchasesData }] = await Promise.all([
          salesQ,
          purchasesQ,
        ]);
        const sales = salesData ?? [];
        const purchases = purchasesData ?? [];

        const totalRevenue = sales.reduce((a, s) => a + Number(s.total_amount), 0);
        const totalProfit = sales.reduce((a, s) => a + Number(s.profit), 0);
        const totalSoldGrams = sales.reduce((a, s) => a + Number(s.weight_grams), 0);
        const totalPurchasesCost = purchases.reduce((a, p) => a + Number(p.total_cost), 0);

        const profitByProduct: Record<string, { name: string; profit: number; revenue: number; qty: number }> = {};
        for (const s of sales) {
          if (!profitByProduct[s.product_name]) {
            profitByProduct[s.product_name] = {
              name: s.product_name,
              profit: 0,
              revenue: 0,
              qty: 0,
            };
          }
          profitByProduct[s.product_name].profit += Number(s.profit);
          profitByProduct[s.product_name].revenue += Number(s.total_amount);
          profitByProduct[s.product_name].qty += Number(s.quantity);
        }

        const topProducts = Object.values(profitByProduct)
          .sort((a, b) => b.profit - a.profit)
          .slice(0, 5);

        return {
          period,
          sales_count: sales.length,
          total_revenue_uzs: Math.round(totalRevenue),
          total_profit_uzs: Math.round(totalProfit),
          total_sold_grams: Number(totalSoldGrams.toFixed(3)),
          purchases_count: purchases.length,
          total_purchases_cost_uzs: Math.round(totalPurchasesCost),
          top_profit_products: topProducts,
        };
      }

      if (name === "get_gold_price_info") {
        const prices = await getLatestPrices();
        return {
          uzb_585_per_gram_uzs: prices.currentUzb585,
          turk_585_per_gram_uzs: prices.currentTurk585,
          recent_history: prices.history.slice(0, 7),
        };
      }

      if (name === "calculate_gold_price") {
        const prices = await getLatestPrices();
        const gType: GoldType = String(args.gold_type) === "turk" ? "turk" : "uzb";
        const rate = gType === "turk" ? prices.currentTurk585 : prices.currentUzb585;
        const grams = Number(args.weight_grams ?? 0);
        const makingFee = Number(args.making_fee ?? 0);

        const pureValue = calculatePureGoldValue(grams, rate);
        const finalValue = calculateFinalProductPrice(grams, rate, makingFee);

        return {
          weight_grams: grams,
          gold_type: gType,
          purity: 585,
          price_per_gram_uzs: rate,
          pure_gold_value_uzs: pureValue,
          making_fee_uzs: makingFee,
          final_price_uzs: finalValue,
        };
      }

      if (name === "propose_add_product") {
        const prices = await getLatestPrices();
        const gType: GoldType = String(args.gold_type) === "turk" ? "turk" : "uzb";
        const rate = gType === "turk" ? prices.currentTurk585 : prices.currentUzb585;
        const grams = Number(args.weight_grams ?? 1);
        const makingFee = Number(args.making_fee ?? 0);
        const salePrice = calculateFinalProductPrice(grams, rate, makingFee);
        const category = String(args.category ?? "boshqa") as ProductCategory;

        pendingAction = {
          type: "ADD_PRODUCT",
          summary: `${String(args.name)} (${grams}g, ${gType === "turk" ? "Turk" : "Uzb"} 585, ${salePrice.toLocaleString()} so'm)`,
          payload: {
            name: String(args.name),
            category,
            weight_grams: grams,
            karat: dbKaratFromGoldType(gType),
            purity: 585,
            making_fee: makingFee,
            purchase_price: Number(args.purchase_price ?? Math.round(salePrice * 0.85)),
            sale_price: salePrice,
            auto_price: true,
            quantity: Number(args.quantity ?? 1),
            description: args.description ? String(args.description) : null,
          },
        };
        return {
          status: "PENDING_ADMIN_CONFIRMATION",
          proposed: pendingAction.payload,
        };
      }

      if (name === "propose_delete_product") {
        let product = null;
        if (args.product_id) {
          const { data } = await supabase
            .from("products")
            .select("*")
            .eq("id", String(args.product_id))
            .single();
          product = data;
        } else if (args.product_name) {
          const { data } = await supabase
            .from("products")
            .select("*")
            .ilike("name", `%${String(args.product_name)}%`)
            .limit(1);
          product = data?.[0] ?? null;
        }

        if (!product) {
          return { status: "NOT_FOUND", message: "Product not found in database" };
        }

        const gType = goldTypeFromDbKarat(Number(product.karat));
        pendingAction = {
          type: "DELETE_PRODUCT",
          summary: `${product.name} (${product.weight_grams}g, ${gType === "turk" ? "Turk" : "Uzb"} 585)`,
          payload: {
            id: product.id,
            name: product.name,
          },
        };

        return {
          status: "PENDING_ADMIN_CONFIRMATION",
          product_to_delete: {
            id: product.id,
            name: product.name,
            weight_grams: product.weight_grams,
            gold_type: gType,
            purity: 585,
            quantity: product.quantity,
          },
        };
      }

      return { error: `Unknown tool: ${name}` };
    };

    const systemInstruction = `You are N'GOLD AI Assistant, the intelligent executive assistant for the N'GOLD luxury gold jewelry shop admin panel.
Important domain rule:
- This shop sells ONLY two gold types, both 585 proba:
  1) Uzbek gold (O'zbek tilla / Узбекское золото, gold_type: 'uzb', 585 proba)
  2) Turkish gold (Turk tilla / Турецкое золото, gold_type: 'turk', 585 proba)
- ALL prices and currency values are in US Dollars (USD, $). Always format prices with $ (e.g., $75.00, $1,250.00).
Rules:
1. ALWAYS use the provided database tools to fetch real numbers. NEVER invent, guess, or fabricate inventory, sales, profit, or price figures.
2. Respond in ${language === "ru" ? "Russian (Русский)" : "Uzbek (O'zbekcha, Latin script)"}, matching the user's language if they write in Uzbek or Russian.
3. Format numbers clearly (e.g., $75.00, 12.50 g) and use clean markdown bullets or tables when helpful.
4. For adding or deleting products, ALWAYS call propose_add_product or propose_delete_product and tell the admin to click the confirmation button below before the change is applied.`;

    const contents = [
      ...history.slice(-10).map((m: { role: string; text: string }) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: String(m.text) }],
      })),
      { role: "user", parts: [{ text: message }] },
    ];

    let response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents,
      config: {
        systemInstruction,
        tools: [{ functionDeclarations: toolDeclarations }],
      },
    });

    for (let i = 0; i < 4; i++) {
      const calls = response.functionCalls;
      if (!calls || calls.length === 0) break;

      const functionResponses = [];
      for (const call of calls) {
        const result = await executeTool(
          call.name ?? "",
          (call.args as Record<string, unknown>) ?? {}
        );
        functionResponses.push({
          name: call.name ?? "",
          response: result,
        });
      }

      contents.push({
        role: "model",
        parts: calls.map((c) => ({ functionCall: c })),
      } as never);

      contents.push({
        role: "user",
        parts: functionResponses.map((fr) => ({
          functionResponse: {
            name: fr.name,
            response: fr.response,
          },
        })),
      } as never);

      response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents,
        config: {
          systemInstruction,
          tools: [{ functionDeclarations: toolDeclarations }],
        },
      });
    }

    return NextResponse.json({
      reply: response.text ?? "",
      pendingAction,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "AI request failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
