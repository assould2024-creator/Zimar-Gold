import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { goldTypeFromDbKarat } from "@/lib/gold";

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const uzbBuy = Number(body?.uzbBuy);
    const turkBuy = Number(body?.turkBuy);
    const uzbSell = Number(body?.uzbSell);
    const turkSell = Number(body?.turkSell);
    const changedBy = String(body?.changedBy ?? "Ngold");
    const noteText = body?.note ? String(body.note).trim() : null;

    if (
      !uzbBuy ||
      uzbBuy <= 0 ||
      !turkBuy ||
      turkBuy <= 0 ||
      !uzbSell ||
      uzbSell <= 0 ||
      !turkSell ||
      turkSell <= 0
    ) {
      return NextResponse.json({ error: "Invalid prices" }, { status: 400 });
    }

    const { data: latest } = await supabase
      .from("gold_prices")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(1);

    const prevUzbSell = latest?.[0]?.price_per_gram_24k
      ? Number(latest[0].price_per_gram_24k)
      : null;

    let prevTurkSell: number | null = null;
    try {
      if (latest?.[0]?.note?.startsWith("{")) {
        const parsed = JSON.parse(latest[0].note);
        if (parsed.turk) prevTurkSell = Number(parsed.turk);
      }
    } catch {
      // ignore
    }

    const encodedNote = JSON.stringify({
      turk: turkSell,
      uzbBuy,
      turkBuy,
      prevTurk: prevTurkSell,
      text: noteText,
    });

    const { error: insertError } = await supabase.from("gold_prices").insert({
      price_per_gram_24k: uzbSell,
      previous_price: prevUzbSell,
      changed_by: changedBy,
      note: encodedNote,
    });

    if (insertError) {
      return NextResponse.json({ error: insertError.message }, { status: 400 });
    }

    // Update all auto_price products' purchase_price and sale_price in batches
    const { data: autoProducts } = await supabase
      .from("products")
      .select("id, weight_grams, karat, making_fee")
      .eq("auto_price", true);

    if (autoProducts && autoProducts.length > 0) {
      const nowIso = new Date().toISOString();
      const batchSize = 25;
      for (let i = 0; i < autoProducts.length; i += batchSize) {
        const batch = autoProducts.slice(i, i + batchSize);
        await Promise.all(
          batch.map((p) => {
            const gType = goldTypeFromDbKarat(Number(p.karat));
            const buyRate = gType === "turk" ? turkBuy : uzbBuy;
            const sellRate = gType === "turk" ? turkSell : uzbSell;
            const w = Number(p.weight_grams);
            const fee = Number(p.making_fee) || 0;
            return supabase
              .from("products")
              .update({
                purity: 585,
                purchase_price: Number((w * buyRate).toFixed(2)),
                sale_price: Number((w * sellRate + fee).toFixed(2)),
                updated_at: nowIso,
              })
              .eq("id", p.id);
          })
        );
      }
    }

    return NextResponse.json({
      ok: true,
      updatedCount: autoProducts?.length ?? 0,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to update gold prices" },
      { status: 500 }
    );
  }
}
