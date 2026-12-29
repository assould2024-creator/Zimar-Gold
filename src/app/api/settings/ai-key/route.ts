import { NextResponse } from "next/server";
import fs from "node:fs/promises";
import path from "node:path";
import { createClient } from "@/lib/supabase/server";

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
    const apiKey = String(body?.apiKey ?? "").trim();

    if (!apiKey || apiKey.length < 10) {
      return NextResponse.json(
        { error: "Valid Gemini API key is required" },
        { status: 400 }
      );
    }

    const envPath = path.join(process.cwd(), ".env.local");
    let content = "";
    try {
      content = await fs.readFile(envPath, "utf8");
    } catch {
      content = "";
    }

    const lines = content.split(/\r?\n/);
    let found = false;
    const updatedLines = lines.map((line) => {
      if (line.startsWith("GEMINI_API_KEY=")) {
        found = true;
        return `GEMINI_API_KEY=${apiKey}`;
      }
      return line;
    });

    if (!found) {
      updatedLines.push(`GEMINI_API_KEY=${apiKey}`);
    }

    await fs.writeFile(
      envPath,
      updatedLines.filter((l, i, a) => i < a.length - 1 || l !== "").join("\n") + "\n",
      "utf8"
    );

    process.env.GEMINI_API_KEY = apiKey;

    return NextResponse.json({ ok: true, aiConfigured: true });
  } catch {
    return NextResponse.json(
      { error: "Failed to save Gemini API key" },
      { status: 500 }
    );
  }
}
