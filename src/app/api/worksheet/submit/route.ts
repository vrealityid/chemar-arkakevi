import { NextResponse } from "next/server";

const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://lsaqzkxdcgqknpeqfxap.supabase.co";
const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  "sb_publishable_tcjIQ3uZ-UF96DFIKjwn6g_2kUgQT9r";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const studentName = String(body.studentName || "").trim();
    const studentNis = String(body.studentNis || "").trim();
    const className = String(body.className || "").trim();
    const lang = body.lang === "en" ? "en" : "id";

    if (!studentName || !studentNis) {
      return NextResponse.json(
        { error: "Nama dan NIS siswa wajib diisi." },
        { status: 400 }
      );
    }

    const payload = {
      variant: "worksheet",
      student_name: studentName.slice(0, 120),
      student_nis: studentNis.slice(0, 40),
      class_name: className.slice(0, 40),
      lang,
      trigger_prediction: body.triggerPrediction ?? {},
      assemble_answers: body.assembleAnswers ?? {},
      challenge_answers: body.challengeAnswers ?? {},
      establish_answers: body.establishAnswers ?? {},
      score_total: Number.isFinite(Number(body.scoreTotal)) ? Math.max(0, Math.round(Number(body.scoreTotal))) : 0,
      score_max: Number.isFinite(Number(body.scoreMax)) ? Math.max(0, Math.round(Number(body.scoreMax))) : 0,
      duration_seconds: Number.isFinite(Number(body.durationSeconds))
        ? Math.max(0, Math.round(Number(body.durationSeconds)))
        : 0,
    };

    const res = await fetch(`${SUPABASE_URL}/rest/v1/chemar_ws_submissions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        Prefer: "return=minimal",
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const errText = await res.text();
      return NextResponse.json(
        { error: "Gagal menyimpan jawaban ke database.", detail: errText },
        { status: 502 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: "Permintaan tidak valid.", detail: String(err) },
      { status: 400 }
    );
  }
}
