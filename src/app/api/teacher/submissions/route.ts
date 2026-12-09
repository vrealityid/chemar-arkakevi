import { NextResponse } from "next/server";

const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://lsaqzkxdcgqknpeqfxap.supabase.co";
const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  "sb_publishable_tcjIQ3uZ-UF96DFIKjwn6g_2kUgQT9r";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const pin = String(body.pin || "").trim();
    if (!pin) {
      return NextResponse.json({ error: "PIN guru wajib diisi." }, { status: 400 });
    }

    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/chemar_ws_teacher_list`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      },
      body: JSON.stringify({ pin_input: pin }),
    });

    if (!res.ok) {
      const txt = await res.text();
      if (res.status === 401 || res.status === 403 || txt.includes("42501") || txt.includes("Invalid teacher PIN")) {
        return NextResponse.json({ error: "PIN guru salah." }, { status: 401 });
      }
      return NextResponse.json({ error: "Gagal mengambil data jawaban.", detail: txt }, { status: 502 });
    }

    const rows = await res.json();
    return NextResponse.json({ rows });
  } catch (err) {
    return NextResponse.json({ error: "Permintaan tidak valid.", detail: String(err) }, { status: 400 });
  }
}
