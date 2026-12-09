"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  FlaskConical,
  Lock,
  Send,
  ShieldCheck,
  Sparkles,
  Unlock,
  XCircle,
} from "lucide-react";
import type { Lang } from "@/data/modules";
import { WORKSHEET_MODULES } from "@/data/worksheetModules";
import {
  ASSEMBLE_DATA,
  CHALLENGE_QUESTIONS,
  ESTABLISH_ENTRIES,
  TRIGGER_DATA,
} from "@/data/worksheetFlow";
import { WebARViewer } from "@/components/WebARViewer";

type StepId = "trigger" | "reveal" | "assemble" | "challenge" | "establish";

const STEPS: { id: StepId; label: { id: string; en: string } }[] = [
  { id: "trigger", label: { id: "1. Trigger", en: "1. Trigger" } },
  { id: "reveal", label: { id: "2. Reveal (AR)", en: "2. Reveal (AR)" } },
  { id: "assemble", label: { id: "3. Assemble", en: "3. Assemble" } },
  { id: "challenge", label: { id: "4. Challenge", en: "4. Challenge" } },
  { id: "establish", label: { id: "5. Establish", en: "5. Establish" } },
];

const PREVIEW_CODE = process.env.NEXT_PUBLIC_PREVIEW_CODE || "";

export function WorksheetApp() {
  const searchParams = useSearchParams();
  const paramLang = searchParams.get("lang");
  const paramAccess = searchParams.get("access");
  const isEmbed = searchParams.get("embed") === "1";

  const [lang, setLang] = useState<Lang>(paramLang === "en" ? "en" : "id");
  const [step, setStep] = useState<StepId>("trigger");
  const [unlocked, setUnlocked] = useState<boolean>(
    !PREVIEW_CODE || paramAccess === PREVIEW_CODE
  );
  const [accessInput, setAccessInput] = useState("");
  const [accessError, setAccessError] = useState(false);

  // Elapsed time tracker
  const startTimeRef = useRef<number>(Date.now());

  // Step 1: Trigger (Locked Prediction)
  const [evidencePicked, setEvidencePicked] = useState<string[]>([]);
  const [blank1, setBlank1] = useState("");
  const [blank2, setBlank2] = useState("");
  const [acidGuess, setAcidGuess] = useState("");
  const [predictionLocked, setPredictionLocked] = useState(false);

  // Step 2: Reveal AR selection
  const [arId, setArId] = useState<"ar1" | "ar2" | "ar3" | "ar4">("ar1");
  const [showAr4Ext, setShowAr4Ext] = useState(false);

  // Step 3: Assemble
  const [eqAnswers, setEqAnswers] = useState<Record<string, { cat: string; an: string }>>({
    eq_h2so4: { cat: "", an: "" },
    eq_hno3: { cat: "", an: "" },
    eq_ch3cooh: { cat: "", an: "" },
  });
  const [blankAnswers, setBlankAnswers] = useState<Record<string, string>>({});
  const [assembleChecked, setAssembleChecked] = useState(false);

  // Step 4: Challenge (max 2 attempts per question)
  const [challengePicks, setChallengePicks] = useState<Record<string, string[]>>({
    ch1_strong: [],
    ch2_bronsted: [],
  });
  const [challengeAttempts, setChallengeAttempts] = useState<Record<string, number>>({
    ch1_strong: 0,
    ch2_bronsted: 0,
  });
  const [challengeSolved, setChallengeSolved] = useState<Record<string, boolean>>({});

  // Step 5: Establish & Submit
  const [establishAnswers, setEstablishAnswers] = useState<Record<string, string>>({});
  const [studentName, setStudentName] = useState("");
  const [studentNis, setStudentNis] = useState("");
  const [className, setClassName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<{ ok: boolean; msg: string } | null>(null);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const activeArModule =
    WORKSHEET_MODULES.find((m) => m.id === arId) ?? WORKSHEET_MODULES[0];

  const canLockPrediction = Boolean(blank1 && blank2 && acidGuess);

  const handleLockPrediction = () => {
    if (!canLockPrediction) return;
    setPredictionLocked(true);
    setStep("reveal");
  };

  const toggleEvidence = (id: string) => {
    if (predictionLocked) return;
    setEvidencePicked((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleChallengeOption = (qid: string, optId: string) => {
    const attempts = challengeAttempts[qid] || 0;
    if (challengeSolved[qid] || attempts >= 2) return;
    setChallengePicks((prev) => {
      const cur = prev[qid] || [];
      return {
        ...prev,
        [qid]: cur.includes(optId) ? cur.filter((x) => x !== optId) : [...cur, optId],
      };
    });
  };

  const checkChallengeQuestion = (qid: string) => {
    const q = CHALLENGE_QUESTIONS.find((item) => item.id === qid);
    if (!q) return;
    const attempts = challengeAttempts[qid] || 0;
    if (challengeSolved[qid] || attempts >= 2) return;

    const picked = [...(challengePicks[qid] || [])].sort().join(",");
    const correct = [...q.correctIds].sort().join(",");
    const nextAttempts = attempts + 1;
    setChallengeAttempts((prev) => ({ ...prev, [qid]: nextAttempts }));
    if (picked === correct) {
      setChallengeSolved((prev) => ({ ...prev, [qid]: true }));
    }
  };

  const computeScore = () => {
    let score = 0;
    let max = 0;
    // Assemble equations (3 pts)
    for (const eq of ASSEMBLE_DATA.equations) {
      max += 1;
      const ans = eqAnswers[eq.id];
      if (ans?.cat === eq.correctCation && ans?.an === eq.correctAnion) score += 1;
    }
    // Assemble blanks (4 pts)
    for (const b of ASSEMBLE_DATA.blanks) {
      max += 1;
      if (blankAnswers[b.id] === b.correct) score += 1;
    }
    // Challenge (2 pts)
    for (const q of CHALLENGE_QUESTIONS) {
      max += 1;
      if (challengeSolved[q.id]) score += 1;
    }
    // Establish (4 pts)
    for (const e of ESTABLISH_ENTRIES) {
      max += 1;
      if (establishAnswers[e.id] === e.correct) score += 1;
    }
    return { score, max };
  };

  const handleSubmitWorksheet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentName.trim() || !studentNis.trim()) return;
    setSubmitting(true);
    setSubmitStatus(null);
    const { score, max } = computeScore();
    const durationSeconds = Math.round((Date.now() - startTimeRef.current) / 1000);

    try {
      const res = await fetch("/api/worksheet/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentName,
          studentNis,
          className,
          lang,
          triggerPrediction: { evidencePicked, blank1, blank2, acidGuess, locked: predictionLocked },
          assembleAnswers: { eqAnswers, blankAnswers },
          challengeAnswers: { challengePicks, challengeAttempts, challengeSolved },
          establishAnswers,
          scoreTotal: score,
          scoreMax: max,
          durationSeconds,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSubmitStatus({
          ok: false,
          msg: data.error || (lang === "id" ? "Gagal mengirim jawaban." : "Failed to submit."),
        });
      } else {
        setSubmitStatus({
          ok: true,
          msg:
            lang === "id"
              ? `Jawaban berhasil disimpan! Skor: ${score}/${max} (${durationSeconds} dtk).`
              : `Answers saved! Score: ${score}/${max} (${durationSeconds} s).`,
        });
      }
    } catch {
      setSubmitStatus({
        ok: false,
        msg: lang === "id" ? "Koneksi bermasalah. Coba lagi." : "Network error. Please retry.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (!unlocked) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#f4f7f6] p-4 text-[#102a24]">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (accessInput.trim() === PREVIEW_CODE) {
              setUnlocked(true);
              setAccessError(false);
            } else {
              setAccessError(true);
            }
          }}
          className="w-full max-w-sm space-y-4 rounded-2xl border border-[#d5e2df] bg-white p-6 shadow-sm"
        >
          <div className="flex items-center gap-2 text-xs font-bold text-[#0d6e5c] uppercase">
            <Lock className="h-4 w-4" aria-hidden="true" />
            <span>ChemAR Worksheet · Preview Access</span>
          </div>
          <h1 className="text-lg font-bold">Masukkan Kode Preview</h1>
          <p className="text-xs text-[#4a6660]">
            Versi Worksheet sedang dalam tahap peninjauan (noindex). Masukkan kode akses untuk melanjutkan.
          </p>
          <input
            type="password"
            value={accessInput}
            onChange={(e) => setAccessInput(e.target.value)}
            placeholder="Kode preview..."
            className="w-full rounded-xl border border-[#d5e2df] px-3.5 py-2.5 text-sm"
            required
          />
          {accessError && (
            <p className="text-xs font-medium text-rose-700">Kode preview salah.</p>
          )}
          <button
            type="submit"
            className="w-full rounded-xl bg-[#0d6e5c] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#095446]"
          >
            Buka Worksheet
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh w-full max-w-full flex-col bg-[#f4f7f6] text-[#102a24]">
      {!isEmbed && (
        <header className="border-b border-[#d5e2df] bg-white">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0d6e5c] text-white shadow-sm">
                <FlaskConical className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-bold tracking-tight">ChemAR · Worksheet Edition</p>
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                    Activity 3
                  </span>
                </div>
                <p className="text-xs text-[#4a6660]">
                  {lang === "id"
                    ? "Trigger → Reveal (AR) → Assemble → Challenge → Establish"
                    : "Trigger → Reveal (AR) → Assemble → Challenge → Establish"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <a
                href="/guru"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#d5e2df] bg-[#f8fbfa] px-3 py-2 text-xs font-semibold text-[#102a24] hover:bg-[#e6f4f1]"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-[#0d6e5c]" aria-hidden="true" />
                <span>{lang === "id" ? "Guru / CSV" : "Teacher / CSV"}</span>
              </a>
              <div className="inline-flex rounded-xl border border-[#d5e2df] bg-[#f4f7f6] p-1">
                {(["id", "en"] as const).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setLang(code)}
                    aria-pressed={lang === code}
                    className={`rounded-lg px-2.5 py-1 text-xs font-bold uppercase ${
                      lang === code ? "bg-[#0d6e5c] text-white" : "text-[#4a6660]"
                    }`}
                  >
                    {code}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </header>
      )}

      {/* 5-Step Pedagogy Progress Nav */}
      <nav
        aria-label={lang === "id" ? "Tahapan Worksheet" : "Worksheet Steps"}
        className="border-b border-[#d5e2df] bg-white/90 backdrop-blur"
      >
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-1.5 px-4 py-2.5 sm:grid-cols-5 sm:px-6">
          {STEPS.map((s) => {
            const locked = s.id !== "trigger" && !predictionLocked;
            const active = step === s.id;
            return (
              <button
                key={s.id}
                type="button"
                disabled={locked}
                onClick={() => setStep(s.id)}
                className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                  active
                    ? "border-[#0d6e5c] bg-[#0d6e5c] text-white"
                    : locked
                      ? "cursor-not-allowed border-[#e2ebe9] bg-[#f4f7f6] text-[#8aa19b]"
                      : "border-[#d5e2df] bg-white text-[#102a24] hover:bg-[#e6f4f1]"
                }`}
              >
                {locked && <Lock className="h-3 w-3" aria-hidden="true" />}
                <span>{s.label[lang]}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-5 sm:px-6">
        {/* STEP 1: TRIGGER */}
        {step === "trigger" && (
          <div className="mx-auto max-w-3xl space-y-5">
            <section className="rounded-2xl border border-[#d5e2df] bg-white p-5 shadow-sm">
              <h1 className="text-lg font-bold text-[#0d6e5c]">{TRIGGER_DATA.title[lang]}</h1>
              <p className="mt-2 text-sm leading-relaxed text-[#102a24]">
                {TRIGGER_DATA.reading[lang]}
              </p>
            </section>

            <section className="space-y-4 rounded-2xl border border-[#d5e2df] bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold">
                  {lang === "id"
                    ? "Prediksi Awal (Dikunci Sebelum Reveal AR)"
                    : "Initial Prediction (Locked Before AR Reveal)"}
                </h2>
                {predictionLocked ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-900">
                    <Lock className="h-3 w-3" aria-hidden="true" />
                    {lang === "id" ? "Terkunci" : "Locked"}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-900">
                    <Unlock className="h-3 w-3" aria-hidden="true" />
                    {lang === "id" ? "Isi lalu Kunci" : "Complete & Lock"}
                  </span>
                )}
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#4a6660]">
                  {lang === "id"
                    ? "1. Bukti apa yang membantu memahami pengaruh asam pada pH air hujan? (Pilih semua yang sesuai)"
                    : "1. What evidence helps understand the effect of acids on rainwater pH? (Tick all that apply)"}
                </p>
                {TRIGGER_DATA.evidenceOptions.map((opt) => (
                  <label
                    key={opt.id}
                    className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[#d5e2df] bg-[#f8fbfa] px-3 py-2 text-xs"
                  >
                    <input
                      type="checkbox"
                      disabled={predictionLocked}
                      checked={evidencePicked.includes(opt.id)}
                      onChange={() => toggleEvidence(opt.id)}
                      className="accent-[#0d6e5c]"
                    />
                    <span>{opt.text[lang]}</span>
                  </label>
                ))}
              </div>

              <div className="space-y-2 rounded-xl border border-[#d5e2df] bg-[#f8fbfa] p-3.5 text-xs leading-relaxed">
                <p className="font-semibold text-[#102a24]">
                  {lang === "id"
                    ? "2. Lengkapi pernyataan prediksi (pilih kata yang tepat):"
                    : "2. Complete the prediction statement (choose the correct words):"}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <span>{lang === "id" ? "“Berdasarkan pola" : "“Using the pattern of"}</span>
                  <select
                    disabled={predictionLocked}
                    value={blank1}
                    onChange={(e) => setBlank1(e.target.value)}
                    className="rounded-lg border border-[#d5e2df] bg-white px-2.5 py-1 font-semibold"
                  >
                    <option value="">{lang === "id" ? "-- pilih --" : "-- choose --"}</option>
                    {TRIGGER_DATA.blank1Options.map((o) => (
                      <option key={o.id} value={o.id}>{o.text[lang]}</option>
                    ))}
                  </select>
                  <span>{lang === "id" ? "suatu asam terionisasi dalam air dan" : "an acid dissociates in water and the"}</span>
                  <select
                    disabled={predictionLocked}
                    value={blank2}
                    onChange={(e) => setBlank2(e.target.value)}
                    className="rounded-lg border border-[#d5e2df] bg-white px-2.5 py-1 font-semibold"
                  >
                    <option value="">{lang === "id" ? "-- pilih --" : "-- choose --"}</option>
                    {TRIGGER_DATA.blank2Options.map((o) => (
                      <option key={o.id} value={o.id}>{o.text[lang]}</option>
                    ))}
                  </select>
                  <span>
                    {lang === "id"
                      ? ", kita dapat memprediksi penurunan pH air hujan.”"
                      : ", we can predict a significant drop in rainwater pH.”"}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#4a6660]">
                  {lang === "id"
                    ? "3. Sebelum eksperimen, buat tebakan terbaikmu: senyawa mana yang paling signifikan menurunkan pH air hujan?"
                    : "3. Before testing anything, make your best guess: which compound lowers rainwater pH most significantly?"}
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {TRIGGER_DATA.acidGuessOptions.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={predictionLocked}
                      onClick={() => setAcidGuess(opt.id)}
                      className={`rounded-xl border px-3 py-2.5 font-mono text-sm font-bold transition ${
                        acidGuess === opt.id
                          ? "border-[#0d6e5c] bg-[#0d6e5c] text-white"
                          : "border-[#d5e2df] bg-white hover:bg-[#e6f4f1]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {!predictionLocked ? (
                <button
                  type="button"
                  disabled={!canLockPrediction}
                  onClick={handleLockPrediction}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0d6e5c] px-4 py-3 text-sm font-bold text-white hover:bg-[#095446] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Lock className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {lang === "id"
                      ? "Kunci Prediksi & Buka Tahap 2: Reveal (AR)"
                      : "Lock Prediction & Unlock Step 2: Reveal (AR)"}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setStep("reveal")}
                  className="w-full rounded-xl bg-[#0d6e5c] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#095446]"
                >
                  {lang === "id" ? "Lanjut ke Reveal (AR) →" : "Continue to Reveal (AR) →"}
                </button>
              )}
            </section>
          </div>
        )}

        {/* STEP 2: REVEAL (HANDS-ON + AR EXPLANATION) */}
        {step === "reveal" && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs leading-relaxed text-amber-950">
              <strong>{lang === "id" ? "Prinsip Eksperimen:" : "Lab Principle:"}</strong>{" "}
              {lang === "id"
                ? "Lakukan pengamatan langsung di laboratorium terlebih dahulu (uji daya hantar listrik & reaksi 1 g CaCO₃ dengan H₂SO₄, HNO₃, CH₃COOH 0,1 M). Gunakan animasi AR di bawah sebagai penjelasan submikroskopik SETELAH pengamatan nyata."
                : "Perform the hands-on lab observation first (conductivity tester & 1 g CaCO₃ reaction with 0.1 M H₂SO₄, HNO₃, CH₃COOH). Use the AR models below as submicroscopic explanations AFTER your direct observation."}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                {(["ar1", "ar2", "ar3"] as const).map((id) => {
                  const mod = WORKSHEET_MODULES.find((m) => m.id === id)!;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setArId(id)}
                      className={`rounded-xl border px-3 py-2 text-xs font-bold ${
                        arId === id
                          ? "border-[#0d6e5c] bg-[#0d6e5c] text-white"
                          : "border-[#d5e2df] bg-white text-[#102a24] hover:bg-[#e6f4f1]"
                      }`}
                    >
                      {mod.code} · {id === "ar1" ? (lang === "id" ? "3 Asam & Bohlam" : "3 Acids & Bulbs") : id === "ar2" ? "Brønsted–Lowry" : "CaCO₃ + 3 Asam"}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => {
                    setShowAr4Ext((v) => !v);
                    if (!showAr4Ext) setArId("ar4");
                    else if (arId === "ar4") setArId("ar1");
                  }}
                  className={`inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-semibold ${
                    arId === "ar4"
                      ? "border-indigo-600 bg-indigo-600 text-white"
                      : "border-dashed border-[#0d6e5c] bg-white text-[#0d6e5c]"
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{lang === "id" ? "Ekstensi: AR 4 Titrasi BTB" : "Extension: AR 4 BTB Titration"}</span>
                </button>
              </div>
              <button
                type="button"
                onClick={() => setStep("assemble")}
                className="rounded-xl bg-[#0d6e5c] px-4 py-2 text-xs font-bold text-white hover:bg-[#095446]"
              >
                {lang === "id" ? "Lanjut ke 3. Assemble →" : "Continue to 3. Assemble →"}
              </button>
            </div>

            <div className="grid min-w-0 gap-6 lg:grid-cols-12">
              <section className="min-w-0 lg:col-span-7">
                <WebARViewer moduleData={activeArModule} lang={lang} />
              </section>
              <aside className="min-w-0 space-y-3 lg:col-span-5">
                <div className="rounded-2xl border border-[#d5e2df] bg-white p-4 shadow-sm">
                  <h2 className="text-xs font-bold text-[#0d6e5c] uppercase">
                    {lang === "id" ? "Level Makroskopik" : "Macroscopic Level"}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed">{activeArModule.macro[lang]}</p>
                </div>
                <div className="rounded-2xl border border-[#d5e2df] bg-white p-4 shadow-sm">
                  <h2 className="text-xs font-bold text-[#0d6e5c] uppercase">
                    {lang === "id" ? "Level Submikroskopik" : "Submicroscopic Level"}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed">{activeArModule.submicro[lang]}</p>
                </div>
                <div className="rounded-2xl border border-[#d5e2df] bg-white p-4 shadow-sm">
                  <h2 className="text-xs font-bold text-[#0d6e5c] uppercase">
                    {lang === "id" ? "Persamaan Simbolik" : "Symbolic Equations"}
                  </h2>
                  <ul className="mt-2 space-y-1.5">
                    {activeArModule.symbolicEquations.map((eq, i) => (
                      <li
                        key={i}
                        className="rounded-lg bg-[#f8fbfa] px-2.5 py-1.5 font-mono text-[11px] leading-relaxed"
                      >
                        {typeof eq === "string" ? eq : eq[lang]}
                      </li>
                    ))}
                  </ul>
                </div>
                {activeArModule.notes && (
                  <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
                    <h3 className="text-xs font-bold text-amber-900 uppercase">
                      {lang === "id" ? "Catatan Ilmiah" : "Scientific Notes"}
                    </h3>
                    <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[11px] leading-relaxed text-amber-950">
                      {activeArModule.notes.map((n, i) => (
                        <li key={i}>{n[lang]}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </aside>
            </div>
          </div>
        )}

        {/* STEP 3: ASSEMBLE */}
        {step === "assemble" && (
          <div className="mx-auto max-w-3xl space-y-5">
            <section className="space-y-4 rounded-2xl border border-[#d5e2df] bg-white p-5 shadow-sm">
              <h2 className="text-base font-bold text-[#0d6e5c]">
                {lang === "id"
                  ? "3A. Susun Persamaan Ionisasi dari Bank Ion"
                  : "3A. Complete Dissociation Equations from the Ion Bank"}
              </h2>
              <div className="flex flex-wrap gap-1.5 rounded-xl bg-[#f8fbfa] p-2.5">
                <span className="text-[11px] font-bold text-[#4a6660]">Ion Bank:</span>
                {ASSEMBLE_DATA.ionBank.map((ion) => (
                  <span
                    key={ion}
                    className="rounded-full border border-[#d5e2df] bg-white px-2 py-0.5 font-mono text-[11px] font-bold"
                  >
                    {ion}
                  </span>
                ))}
              </div>

              {ASSEMBLE_DATA.equations.map((eq) => {
                const cur = eqAnswers[eq.id] || { cat: "", an: "" };
                const ok = cur.cat === eq.correctCation && cur.an === eq.correctAnion;
                return (
                  <div key={eq.id} className="space-y-1.5 rounded-xl border border-[#d5e2df] p-3">
                    <div className="flex flex-wrap items-center gap-2 font-mono text-xs font-bold">
                      <span>{eq.formula}</span>
                      <select
                        value={cur.cat}
                        onChange={(e) =>
                          setEqAnswers((prev) => ({
                            ...prev,
                            [eq.id]: { ...cur, cat: e.target.value },
                          }))
                        }
                        className="rounded-lg border border-[#d5e2df] bg-white px-2 py-1"
                      >
                        <option value="">-- kation --</option>
                        {ASSEMBLE_DATA.ionBank.map((ion) => (
                          <option key={ion} value={ion}>{ion}</option>
                        ))}
                      </select>
                      <span>+</span>
                      <select
                        value={cur.an}
                        onChange={(e) =>
                          setEqAnswers((prev) => ({
                            ...prev,
                            [eq.id]: { ...cur, an: e.target.value },
                          }))
                        }
                        className="rounded-lg border border-[#d5e2df] bg-white px-2 py-1"
                      >
                        <option value="">-- anion --</option>
                        {ASSEMBLE_DATA.ionBank.map((ion) => (
                          <option key={ion} value={ion}>{ion}</option>
                        ))}
                      </select>
                      {assembleChecked && (
                        <span className={ok ? "text-emerald-700" : "text-rose-700"}>
                          {ok ? "✓" : `✗ (${eq.correctCation} + ${eq.correctAnion})`}
                        </span>
                      )}
                    </div>
                    {assembleChecked && (
                      <p className="text-[11px] text-[#4a6660]">{eq.note[lang]}</p>
                    )}
                  </div>
                );
              })}
            </section>

            <section className="space-y-3 rounded-2xl border border-[#d5e2df] bg-white p-5 shadow-sm">
              <h2 className="text-base font-bold text-[#0d6e5c]">
                {lang === "id"
                  ? "3B. Reaksi Reversibel & Konsep Brønsted–Lowry"
                  : "3B. Reversible Reaction & Brønsted–Lowry Concept"}
              </h2>
              {ASSEMBLE_DATA.blanks.map((b) => {
                const picked = blankAnswers[b.id] || "";
                const ok = picked === b.correct;
                return (
                  <div key={b.id} className="space-y-1.5 rounded-xl border border-[#d5e2df] bg-[#f8fbfa] p-3">
                    <p className="text-xs font-semibold">{b.prompt[lang]}</p>
                    <div className="flex flex-wrap gap-2">
                      {b.options.map((o) => {
                        const val = typeof o === "string" ? o : o.id;
                        const label = typeof o === "string" ? o : o.text[lang];
                        return (
                          <button
                            key={val}
                            type="button"
                            onClick={() =>
                              setBlankAnswers((prev) => ({ ...prev, [b.id]: val }))
                            }
                            className={`rounded-lg border px-3 py-1.5 text-xs font-bold ${
                              picked === val
                                ? "border-[#0d6e5c] bg-[#0d6e5c] text-white"
                                : "border-[#d5e2df] bg-white hover:bg-[#e6f4f1]"
                            }`}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                    {assembleChecked && (
                      <p className={`text-[11px] font-semibold ${ok ? "text-emerald-700" : "text-rose-700"}`}>
                        {ok
                          ? lang === "id" ? "✓ Tepat!" : "✓ Correct!"
                          : lang === "id" ? `✗ Jawaban tepat: ${b.correct}` : `✗ Correct answer: ${b.correct}`}
                      </p>
                    )}
                  </div>
                );
              })}

              <div className="flex flex-wrap justify-between gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAssembleChecked(true)}
                  className="rounded-xl border border-[#0d6e5c] bg-white px-4 py-2 text-xs font-bold text-[#0d6e5c] hover:bg-[#e6f4f1]"
                >
                  {lang === "id" ? "Periksa Jawaban Assemble" : "Check Assemble Answers"}
                </button>
                <button
                  type="button"
                  onClick={() => setStep("challenge")}
                  className="rounded-xl bg-[#0d6e5c] px-4 py-2 text-xs font-bold text-white hover:bg-[#095446]"
                >
                  {lang === "id" ? "Lanjut ke 4. Challenge →" : "Continue to 4. Challenge →"}
                </button>
              </div>
            </section>
          </div>
        )}

        {/* STEP 4: CHALLENGE (MAX 2 ATTEMPTS) */}
        {step === "challenge" && (
          <div className="mx-auto max-w-3xl space-y-5">
            {CHALLENGE_QUESTIONS.map((q) => {
              const picks = challengePicks[q.id] || [];
              const attempts = challengeAttempts[q.id] || 0;
              const solved = Boolean(challengeSolved[q.id]);
              const locked = solved || attempts >= 2;

              return (
                <section
                  key={q.id}
                  className="space-y-3 rounded-2xl border border-[#d5e2df] bg-white p-5 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-bold leading-relaxed">{q.prompt[lang]}</p>
                    <span className="shrink-0 rounded-full bg-[#f4f7f6] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#4a6660]">
                      {lang === "id" ? `Percobaan ${attempts}/2` : `Attempt ${attempts}/2`}
                    </span>
                  </div>

                  <div className="space-y-2">
                    {q.options.map((opt) => {
                      const active = picks.includes(opt.id);
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={locked}
                          onClick={() => toggleChallengeOption(q.id, opt.id)}
                          className={`flex w-full items-center gap-2 rounded-xl border p-3 text-left text-xs font-semibold transition ${
                            active
                              ? "border-[#0d6e5c] bg-[#e6f4f1]"
                              : "border-[#d5e2df] bg-[#f8fbfa] hover:bg-[#f4f7f6]"
                          } ${locked ? "opacity-80" : ""}`}
                        >
                          <span className="font-mono">{active ? "☑" : "☐"}</span>
                          <span>{opt.text[lang]}</span>
                        </button>
                      );
                    })}
                  </div>

                  {!locked && (
                    <button
                      type="button"
                      disabled={picks.length === 0}
                      onClick={() => checkChallengeQuestion(q.id)}
                      className="rounded-xl bg-[#0d6e5c] px-4 py-2 text-xs font-bold text-white hover:bg-[#095446] disabled:opacity-50"
                    >
                      {lang === "id" ? "Periksa Jawaban" : "Check Answer"}
                    </button>
                  )}

                  {attempts > 0 && !solved && attempts < 2 && (
                    <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900">
                      <XCircle className="h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
                      <span>
                        {lang === "id"
                          ? "Belum tepat. Kamu masih punya 1 kali kesempatan lagi!"
                          : "Not quite right. You have 1 attempt left!"}
                      </span>
                    </div>
                  )}

                  {locked && (
                    <div
                      className={`flex items-start gap-2 rounded-xl border p-3 text-xs leading-relaxed ${
                        solved
                          ? "border-emerald-300 bg-emerald-50 text-emerald-950"
                          : "border-amber-300 bg-amber-50 text-amber-950"
                      }`}
                    >
                      {solved ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
                      ) : (
                        <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
                      )}
                      <span>{q.explanation[lang]}</span>
                    </div>
                  )}
                </section>
              );
            })}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setStep("establish")}
                className="rounded-xl bg-[#0d6e5c] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#095446]"
              >
                {lang === "id" ? "Lanjut ke 5. Establish & Kirim →" : "Continue to 5. Establish & Submit →"}
              </button>
            </div>
          </div>
        )}

        {/* STEP 5: ESTABLISH + SUBMIT TO SUPABASE */}
        {step === "establish" && (
          <form onSubmit={handleSubmitWorksheet} className="mx-auto max-w-3xl space-y-5">
            <section className="space-y-3 rounded-2xl border border-[#d5e2df] bg-white p-5 shadow-sm">
              <h2 className="text-base font-bold text-[#0d6e5c]">
                {lang === "id"
                  ? "5A. Establish — Ringkasan Konsep Hujan Asam"
                  : "5A. Establish — Acid Rain Concept Summary"}
              </h2>
              {ESTABLISH_ENTRIES.map((e) => (
                <div key={e.id} className="space-y-1.5 rounded-xl border border-[#d5e2df] bg-[#f8fbfa] p-3">
                  <p className="text-xs font-semibold">{e.prompt[lang]}</p>
                  <div className="flex flex-wrap gap-2">
                    {e.options.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          setEstablishAnswers((prev) => ({ ...prev, [e.id]: opt.id }))
                        }
                        className={`rounded-lg border px-3 py-1.5 text-xs font-bold ${
                          establishAnswers[e.id] === opt.id
                            ? "border-[#0d6e5c] bg-[#0d6e5c] text-white"
                            : "border-[#d5e2df] bg-white hover:bg-[#e6f4f1]"
                        }`}
                      >
                        {opt.text[lang]}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </section>

            <section className="space-y-3 rounded-2xl border border-[#d5e2df] bg-white p-5 shadow-sm">
              <h2 className="text-base font-bold text-[#0d6e5c]">
                {lang === "id" ? "5B. Identitas Siswa & Kirim ke Guru" : "5B. Student Info & Submit to Teacher"}
              </h2>
              <div className="grid gap-3 sm:grid-cols-3">
                <input
                  type="text"
                  required
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  placeholder={lang === "id" ? "Nama Lengkap *" : "Full Name *"}
                  className="rounded-xl border border-[#d5e2df] px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  required
                  value={studentNis}
                  onChange={(e) => setStudentNis(e.target.value)}
                  placeholder={lang === "id" ? "NIS / Nomor Absen *" : "Student ID (NIS) *"}
                  className="rounded-xl border border-[#d5e2df] px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                  placeholder={lang === "id" ? "Kelas (mis. XI IPA 1)" : "Class (e.g. 11A)"}
                  className="rounded-xl border border-[#d5e2df] px-3 py-2 text-xs"
                />
              </div>

              {submitStatus && (
                <div
                  role="status"
                  className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
                    submitStatus.ok
                      ? "border-emerald-300 bg-emerald-50 text-emerald-950"
                      : "border-rose-300 bg-rose-50 text-rose-950"
                  }`}
                >
                  {submitStatus.msg}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0d6e5c] px-4 py-3 text-sm font-bold text-white hover:bg-[#095446] disabled:opacity-50"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>
                  {submitting
                    ? lang === "id" ? "Menyimpan..." : "Saving..."
                    : lang === "id" ? "Kirim Jawaban Worksheet" : "Submit Worksheet Answers"}
                </span>
              </button>
            </section>
          </form>
        )}
      </main>
    </div>
  );
}
