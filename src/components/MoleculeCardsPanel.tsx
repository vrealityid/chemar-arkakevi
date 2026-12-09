"use client";

import type { Lang } from "@/data/modules";

interface MoleculeCardsPanelProps {
  currentTime: number;
  lang: Lang;
}

interface CardSpec {
  id: string;
  glb: string;
  formula: string;
  geometry: { id: string; en: string };
  badge?: { id: string; en: string };
  highlightClass: string;
}

const CARDS: Record<string, CardSpec> = {
  h3o: {
    id: "h3o",
    glb: "/models/ar4_mol_h3o.glb",
    formula: "H₃O⁺",
    geometry: { id: "Piramida trigonal · ~113° · O–H 0,98 Å", en: "Trigonal pyramidal · ~113° · O–H 0.98 Å" },
    badge: { id: "Donor H⁺", en: "H⁺ Donor" },
    highlightClass: "border-orange-200 bg-orange-50/40",
  },
  no3: {
    id: "no3",
    glb: "/models/ar4_mol_no3.glb",
    formula: "NO₃⁻",
    geometry: { id: "Segitiga datar · 120° · N–O 1,25 Å (resonansi)", en: "Trigonal planar · 120° · N–O 1.25 Å (resonance)" },
    badge: { id: "Spektator", en: "Spectator" },
    highlightClass: "border-blue-200 bg-blue-50/40",
  },
  oh: {
    id: "oh",
    glb: "/models/ar4_mol_oh.glb",
    formula: "OH⁻",
    geometry: { id: "Linear (2 atom) · O–H 0,96 Å", en: "Linear (diatomic) · O–H 0.96 Å" },
    badge: { id: "Akseptor H⁺", en: "H⁺ Acceptor" },
    highlightClass: "border-emerald-200 bg-emerald-50/40",
  },
  h2o: {
    id: "h2o",
    glb: "/models/ar4_mol_h2o.glb",
    formula: "H₂O",
    geometry: { id: "Bengkok · 104,5° · O–H 0,96 Å", en: "Bent · 104.5° · O–H 0.96 Å" },
    badge: { id: "Produk netral", en: "Neutral product" },
    highlightClass: "border-sky-200 bg-sky-50/40",
  },
  hin: {
    id: "hin",
    glb: "/models/ar4_mol_hin.glb",
    formula: "HIn (BTB)",
    geometry: { id: "Disederhanakan · Gugus –OH utuh", en: "Simplified · Intact –OH group" },
    badge: { id: "Bentuk Kuning", en: "Yellow Form" },
    highlightClass: "border-amber-300 bg-amber-50/50",
  },
  in: {
    id: "in",
    glb: "/models/ar4_mol_in.glb",
    formula: "In⁻ (BTB)",
    geometry: { id: "Disederhanakan · –O⁻ & konjugasi berubah", en: "Simplified · –O⁻ & shifted conjugation" },
    badge: { id: "Penyebab Biru", en: "Causes Blue" },
    highlightClass: "border-blue-300 bg-blue-50/60",
  },
};

export function MoleculeCardsPanel({ currentTime, lang }: MoleculeCardsPanelProps) {
  const stage: "A" | "B" | "C" | "D" =
    currentTime < 7 ? "A" : currentTime < 15 ? "B" : currentTime < 20 ? "C" : "D";

  const stageMeta = {
    A: {
      heading: { id: "Kartu Molekul · Tahap A (Asam — Kuning)", en: "Molecule Cards · Stage A (Acid — Yellow)" },
      summary: {
        id: "HNO₃ terionisasi sempurna (tidak ada HNO₃ utuh). Hanya H₃O⁺, NO₃⁻, dan indikator HIn kuning.",
        en: "HNO₃ is completely ionized (no intact HNO₃). Only H₃O⁺, NO₃⁻, and yellow HIn indicator exist.",
      },
      cards: [CARDS.h3o, CARDS.no3, CARDS.hin],
    },
    B: {
      heading: { id: "Kartu Molekul · Tahap B (Netralisasi)", en: "Molecule Cards · Stage B (Neutralization)" },
      summary: {
        id: "Transfer proton: H₃O⁺ + OH⁻ → 2 H₂O (satu H berpindah dari H₃O⁺ ke OH⁻).",
        en: "Proton transfer: H₃O⁺ + OH⁻ → 2 H₂O (one H transfers from H₃O⁺ to OH⁻).",
      },
      cards: [CARDS.h3o, CARDS.oh, CARDS.h2o],
    },
    C: {
      heading: { id: "Kartu Molekul · Tahap C (Ekuivalen — Hijau, pH ≈ 7)", en: "Molecule Cards · Stage C (Equivalence — Green, pH ≈ 7)" },
      summary: {
        id: "Tidak ada H₃O⁺/OH⁻ bebas. Campuran indikator HIn : In⁻ ≈ 1 : 1 (pKa ≈ 7) tampak hijau.",
        en: "No free H₃O⁺/OH⁻ remain. A ~1:1 mixture of HIn and In⁻ (pKa ≈ 7) appears green.",
      },
      cards: [CARDS.hin, CARDS.in, CARDS.h2o],
    },
    D: {
      heading: { id: "Kartu Molekul · Tahap D (Basa Berlebih — Biru)", en: "Molecule Cards · Stage D (Excess Base — Blue)" },
      summary: {
        id: "Tersisa 2 OH⁻ bebas. Perubahan HIn → In⁻ mengubah konjugasi cincin (–OH → –O⁻) dan menyebabkan warna biru.",
        en: "2 free OH⁻ remain. HIn → In⁻ changes ring conjugation (–OH → –O⁻), producing the blue color.",
      },
      cards: [CARDS.hin, CARDS.in, CARDS.oh],
    },
  }[stage];

  return (
    <div className="rounded-2xl border border-[#d5e2df] bg-white p-3.5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-bold tracking-wide text-[#0d6e5c] uppercase">
          {stageMeta.heading[lang]}
        </h3>
        <span className="rounded-full bg-[#e6f4f1] px-2.5 py-0.5 text-[10px] font-semibold text-[#0d6e5c]">
          {lang === "id" ? "Putar tiap molekul 3D" : "Rotate each 3D model"}
        </span>
      </div>

      <p className="mt-1 text-xs leading-relaxed text-[#4a6660]">
        {stageMeta.summary[lang]}
      </p>

      {stage === "B" && (
        <div className="mt-2 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 rounded-xl border border-orange-200 bg-orange-50 px-3 py-1.5 text-center font-mono text-xs font-bold text-orange-900">
          <span>H₃O⁺</span>
          <span aria-hidden="true">── H⁺ ──▶</span>
          <span>OH⁻</span>
          <span aria-hidden="true">＝</span>
          <span className="text-sky-800">2 H₂O</span>
        </div>
      )}

      {stage === "D" && (
        <div className="mt-2 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 text-center font-mono text-xs font-bold text-blue-900">
          <span className="text-amber-700">HIn (–OH)</span>
          <span aria-hidden="true">+ OH⁻ ──▶</span>
          <span className="text-blue-700">In⁻ (–O⁻, konjugasi biru)</span>
          <span>+ H₂O</span>
        </div>
      )}

      <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
        {stageMeta.cards.map((card) => (
          <div
            key={`${stage}-${card.id}`}
            className={`flex flex-col overflow-hidden rounded-xl border p-2 ${card.highlightClass}`}
          >
            <div className="flex items-center justify-between gap-1">
              <span className="text-xs font-bold text-[#102a24]">{card.formula}</span>
              {card.badge && (
                <span className="rounded bg-white/90 px-1.5 py-0.5 text-[10px] font-semibold text-[#0d6e5c] shadow-xs">
                  {card.badge[lang]}
                </span>
              )}
            </div>

            <div className="mt-1 h-28 w-full overflow-hidden rounded-lg bg-white/80">
              <model-viewer
                src={card.glb}
                alt={card.formula}
                camera-controls
                auto-rotate
                shadow-intensity="0.4"
                exposure="1.1"
                touch-action="pan-y"
              />
            </div>

            <p className="mt-1.5 text-[11px] leading-snug text-[#4a6660]">
              {card.geometry[lang]}
            </p>
          </div>
        ))}
      </div>

      <p className="mt-2.5 text-[11px] text-[#4a6660]">
        {lang === "id"
          ? "Model, bukan bentuk atom sebenarnya (awan elektron). Struktur indikator BTB disederhanakan untuk memperjelas gugus –OH → –O⁻."
          : "Models, not true atomic shapes (electron clouds). The BTB indicator structure is simplified to highlight the –OH → –O⁻ transition."}
      </p>
    </div>
  );
}
