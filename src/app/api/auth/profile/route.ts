import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: profile } = await supabase
    .from("admin_profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  return NextResponse.json({
    profile: profile ?? {
      id: user.id,
      nickname: "Ngold",
      email: user.email,
      full_name: "N'GOLD Admin",
    },
    aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
  });
}

export async function PATCH(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { nickname, full_name, currentPassword, newPassword } = body;

    if (newPassword) {
      if (!currentPassword) {
        return NextResponse.json(
          { error: "Current password is required" },
          { status: 400 }
        );
      }
      if (String(newPassword).length < 6) {
        return NextResponse.json(
          { error: "New password must be at least 6 characters" },
          { status: 400 }
        );
      }

      const { error: verifyError } = await supabase.auth.signInWithPassword({
        email: user.email!,
        password: String(currentPassword),
      });

      if (verifyError) {
        return NextResponse.json(
          { error: "Current password is incorrect" },
          { status: 400 }
        );
      }

      const { error: pwError } = await supabase.auth.updateUser({
        password: String(newPassword),
      });

      if (pwError) {
        return NextResponse.json({ error: pwError.message }, { status: 400 });
      }
    }

    const updates: Record<string, string> = {
      updated_at: new Date().toISOString(),
    };
    if (nickname && String(nickname).trim()) {
      updates.nickname = String(nickname).trim();
    }
    if (full_name && String(full_name).trim()) {
      updates.full_name = String(full_name).trim();
    }

    const { data: updated, error: profileError } = await supabase
      .from("admin_profiles")
      .update(updates)
      .eq("id", user.id)
      .select("*")
      .single();

    if (profileError) {
      return NextResponse.json(
        { error: profileError.message },
        { status: 400 }
      );
    }

    return NextResponse.json({ profile: updated });
  } catch {
    return NextResponse.json(
      { error: "Failed to update profile" },
      { status: 500 }
    );
  }
}
