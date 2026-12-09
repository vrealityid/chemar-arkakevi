"use client";

import { useState } from "react";
import { Download, Lock, RefreshCw, ShieldCheck } from "lucide-react";

interface SubmissionRow {
  id: string;
  created_at: string;
  student_name: string;
  student_nis: string;
  class_name: string;
  lang: string;
  score_total: number;
  score_max: number;
  duration_seconds: number;
  trigger_prediction: Record<string, unknown>;
  assemble_answers: Record<string, unknown>;
  challenge_answers: Record<string, unknown>;
  establish_answers: Record<string, unknown>;
}

export default function TeacherDashboardPage() {
  const [pin, setPin] = useState("");
  const [rows, setRows] = useState<SubmissionRow[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadSubmissions = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/teacher/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal memuat data.");
        setRows(null);
      } else {
        setRows(Array.isArray(data.rows) ? data.rows : []);
      }
    } catch {
      setError("Koneksi gagal. Coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  const exportCsv = () => {
    if (!rows || rows.length === 0) return;
    const headers = [
      "Waktu",
      "Nama Siswa",
      "NIS",
      "Kelas",
      "Bahasa",
      "Skor",
      "Skor Maks",
      "Durasi (dtk)",
      "Trigger",
      "Assemble",
      "Challenge",
      "Establish",
    ];
    const esc = (v: unknown) => {
      const s = typeof v === "string" ? v : JSON.stringify(v ?? "");
      return `"${s.replace(/"/g, '""')}"`;
    };
    const lines = [
      headers.join(","),
      ...rows.map((r) =>
        [
          r.created_at,
          r.student_name,
          r.student_nis,
          r.class_name,
          r.lang,
          r.score_total,
          r.score_max,
          r.duration_seconds,
          r.trigger_prediction,
          r.assemble_answers,
          r.challenge_answers,
          r.establish_answers,
        ]
          .map(esc)
          .join(",")
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `chemar_worksheet_submissions_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-dvh bg-[#f4f7f6] p-4 text-[#102a24] sm:p-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#d5e2df] bg-white p-5 shadow-sm">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-[#0d6e5c] uppercase">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>ChemAR Worksheet · Halaman Guru</span>
            </div>
            <h1 className="mt-1 text-xl font-bold">Rekap Jawaban Siswa &amp; Ekspor CSV</h1>
            <p className="text-xs text-[#4a6660]">
              Data hanya dapat diakses guru menggunakan PIN. Siswa tidak dapat melihat jawaban siswa lain.
            </p>
          </div>
          {rows && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => loadSubmissions()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#d5e2df] bg-[#f8fbfa] px-3 py-2 text-xs font-semibold hover:bg-[#e6f4f1]"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Muat Ulang</span>
              </button>
              <button
                type="button"
                onClick={exportCsv}
                disabled={rows.length === 0}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0d6e5c] px-4 py-2 text-xs font-semibold text-white hover:bg-[#095446] disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Ekspor CSV ({rows.length})</span>
              </button>
            </div>
          )}
        </header>

        {!rows ? (
          <form
            onSubmit={loadSubmissions}
            className="mx-auto max-w-md space-y-4 rounded-2xl border border-[#d5e2df] bg-white p-6 shadow-sm"
          >
            <div className="flex items-center gap-2 text-sm font-bold">
              <Lock className="h-4 w-4 text-[#0d6e5c]" aria-hidden="true" />
              <span>Masukkan PIN Guru</span>
            </div>
            <input
              type="password"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="Masukkan PIN..."
              className="w-full rounded-xl border border-[#d5e2df] px-3.5 py-2.5 text-sm focus:border-[#0d6e5c] focus:outline-none"
              required
            />
            {error && (
              <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-[#0d6e5c] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#095446] disabled:opacity-50"
            >
              {loading ? "Memverifikasi..." : "Buka Rekap Jawaban"}
            </button>
          </form>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-[#d5e2df] bg-white shadow-sm">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#d5e2df] bg-[#f8fbfa] text-[#4a6660] uppercase">
                <tr>
                  <th className="px-4 py-3">Waktu</th>
                  <th className="px-4 py-3">Nama</th>
                  <th className="px-4 py-3">NIS</th>
                  <th className="px-4 py-3">Kelas</th>
                  <th className="px-4 py-3">Skor</th>
                  <th className="px-4 py-3">Durasi</th>
                  <th className="px-4 py-3">Prediksi Trigger</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#d5e2df]">
                {rows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-[#4a6660]">
                      Belum ada jawaban siswa yang masuk.
                    </td>
                  </tr>
                ) : (
                  rows.map((r) => (
                    <tr key={r.id} className="hover:bg-[#f8fbfa]">
                      <td className="whitespace-nowrap px-4 py-3 font-mono">
                        {new Date(r.created_at).toLocaleString("id-ID")}
                      </td>
                      <td className="px-4 py-3 font-semibold">{r.student_name}</td>
                      <td className="px-4 py-3 font-mono">{r.student_nis}</td>
                      <td className="px-4 py-3">{r.class_name || "—"}</td>
                      <td className="px-4 py-3 font-mono font-bold text-[#0d6e5c]">
                        {r.score_total} / {r.score_max}
                      </td>
                      <td className="px-4 py-3 font-mono">{r.duration_seconds} dtk</td>
                      <td className="px-4 py-3 font-mono text-[11px] text-[#4a6660]">
                        {String((r.trigger_prediction as { acidGuess?: string })?.acidGuess || "—")}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
