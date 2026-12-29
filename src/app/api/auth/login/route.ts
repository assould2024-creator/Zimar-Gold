import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const ADMIN_AUTH_EMAIL = "ngold@ngold-admin.com";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const nickname = String(body?.nickname ?? "").trim();
    const password = String(body?.password ?? "");

    if (!nickname || !password) {
      return NextResponse.json(
        { error: "Nickname and password are required" },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    const { data, error } = await supabase.auth.signInWithPassword({
      email: ADMIN_AUTH_EMAIL,
      password,
    });

    if (error || !data.user) {
      return NextResponse.json(
        { error: "Invalid nickname or password" },
        { status: 401 }
      );
    }

    const { data: profile } = await supabase
      .from("admin_profiles")
      .select("nickname, full_name")
      .eq("id", data.user.id)
      .single();

    const expectedNickname = profile?.nickname ?? "Ngold";
    if (nickname.toLowerCase() !== expectedNickname.toLowerCase()) {
      await supabase.auth.signOut();
      return NextResponse.json(
        { error: "Invalid nickname or password" },
        { status: 401 }
      );
    }

    return NextResponse.json({
      user: {
        id: data.user.id,
        nickname: expectedNickname,
        full_name: profile?.full_name ?? "N'GOLD Admin",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Authentication failed" },
      { status: 500 }
    );
  }
}
