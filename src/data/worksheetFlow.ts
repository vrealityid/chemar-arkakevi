import type { BilingualText } from "@/data/modules";

export interface ChallengeQuestion {
  id: string;
  prompt: BilingualText;
  type: "single" | "multi";
  options: { id: string; text: BilingualText }[];
  correctIds: string[];
  explanation: BilingualText;
}

export const TRIGGER_DATA = {
  title: {
    id: "Pemicu Baru Hujan Asam (Trigger)",
    en: "The New Rising Trigger of Acid Rain (Trigger)",
  },
  reading: {
    id: "Emisi SO₂ dan NOₓ dari pembakaran bahan bakar fosil membentuk asam sulfat (H₂SO₄) dan asam nitrat (HNO₃) di air hujan. Meski emisi SO₂ dan NOₓ mulai menurun di AS (turun 88% & 59%) dan Eropa (turun 85% & 53%), hujan asam tetap terjadi karena asam organik bermassa molekul rendah seperti asam asetat (CH₃COOH) dan asam format (HCOOH) dari pembakaran biomassa serta oksidasi isoprena tumbuhan.",
    en: "SO₂ and NOₓ emissions from fossil fuels form sulfuric acid (H₂SO₄) and nitric acid (HNO₃) in rainwater. Even as SO₂ and NOₓ declined in the US (down 88% & 59%) and Europe (down 85% & 53%), acid rain persists due to low-molecular-weight organic acids such as acetic acid (CH₃COOH) and formic acid (HCOOH) from biomass burning and plant isoprene oxidation.",
  },
  evidenceOptions: [
    {
      id: "reaction_type",
      text: {
        id: "Jenis reaksi ionisasi ketika senyawa asam larut dalam air",
        en: "The type of ionization reaction when the compound dissolves in water",
      },
    },
    {
      id: "color_diff",
      text: {
        id: "Perbedaan warna air hujan yang mengandung asam berbeda",
        en: "The difference in rainwater color containing different acids",
      },
    },
    {
      id: "ph_value",
      text: {
        id: "Nilai pH air hujan yang mengandung asam berbeda",
        en: "The pH value of rainwater containing different acids",
      },
    },
  ],
  blank1Options: [
    { id: "how_completely", text: { id: "seberapa sempurna", en: "how completely" } },
    { id: "how_slowly", text: { id: "seberapa lambat", en: "how slowly" } },
  ],
  blank2Options: [
    { id: "amount_h", text: { id: "jumlah ion H⁺ yang dilepaskan", en: "amount of H⁺ ions released" } },
    { id: "temp_change", text: { id: "perubahan suhu", en: "temperature change" } },
  ],
  acidGuessOptions: [
    { id: "H2SO4", label: "H₂SO₄" },
    { id: "HNO3", label: "HNO₃" },
    { id: "CH3COOH", label: "CH₃COOH" },
  ],
};

export const ASSEMBLE_DATA = {
  ionBank: ["H⁺", "2 H⁺", "SO₄²⁻", "NO₃⁻", "CH₃COO⁻", "HCOO⁻", "NO₂⁻", "SO₃²⁻", "OH⁻"],
  equations: [
    {
      id: "eq_h2so4",
      formula: "H₂SO₄(aq) →",
      correctCation: "2 H⁺",
      correctAnion: "SO₄²⁻",
      note: {
        id: "Kunci worksheet: 2 H⁺ + SO₄²⁻ (Catatan ilmiah: tahap 1 sempurna H₂SO₄ → H⁺ + HSO₄⁻, tahap 2 parsial HSO₄⁻ ⇌ H⁺ + SO₄²⁻, Ka₂ ≈ 1,2×10⁻²).",
        en: "Worksheet key: 2 H⁺ + SO₄²⁻ (Scientific note: step 1 complete H₂SO₄ → H⁺ + HSO₄⁻, step 2 partial HSO₄⁻ ⇌ H⁺ + SO₄²⁻, Ka₂ ≈ 1.2×10⁻²).",
      },
    },
    {
      id: "eq_hno3",
      formula: "HNO₃(aq) →",
      correctCation: "H⁺",
      correctAnion: "NO₃⁻",
      note: {
        id: "Asam kuat monoprotik: terionisasi sempurna (panah tunggal →).",
        en: "Monoprotic strong acid: ionizes completely (single arrow →).",
      },
    },
    {
      id: "eq_ch3cooh",
      formula: "CH₃COOH(aq) ⇌",
      correctCation: "H⁺",
      correctAnion: "CH₃COO⁻",
      note: {
        id: "Asam lemah: terionisasi sebagian (panah bolak-balik ⇌, Ka = 1,8×10⁻⁵).",
        en: "Weak acid: ionizes partially (reversible arrow ⇌, Ka = 1.8×10⁻⁵).",
      },
    },
  ],
  blanks: [
    {
      id: "rev_acid",
      prompt: {
        id: "Manakah dari 3 asam di atas yang mengalami reaksi REVERSIBEL (⇌)?",
        en: "Which of the 3 acids above undergoes a REVERSIBLE reaction (⇌)?",
      },
      options: ["H₂SO₄", "HNO₃", "CH₃COOH"],
      correct: "CH₃COOH",
    },
    {
      id: "rev_h_amount",
      prompt: {
        id: "Karena reaksinya reversibel, jumlah ion H⁺ bebas di larutan CH₃COOH relatif...",
        en: "Because the reaction is reversible, the number of free H⁺ ions in CH₃COOH solution is relatively...",
      },
      options: [
        { id: "small", text: { id: "Kecil (sedikit)", en: "Small" } },
        { id: "large", text: { id: "Besar (banyak)", en: "Large" } },
      ],
      correct: "small",
    },
    {
      id: "bl_donor",
      prompt: {
        id: "Pada reaksi HNO₃(l) + H₂O(l) → NO₃⁻(aq) + H₃O⁺(aq), donor proton (Asam Brønsted–Lowry) adalah...",
        en: "In HNO₃(l) + H₂O(l) → NO₃⁻(aq) + H₃O⁺(aq), the proton donor (Brønsted–Lowry Acid) is...",
      },
      options: ["HNO₃", "H₂O"],
      correct: "HNO₃",
    },
    {
      id: "bl_acceptor",
      prompt: {
        id: "Sedangkan akseptor proton (Basa Brønsted–Lowry) adalah...",
        en: "Whereas the proton acceptor (Brønsted–Lowry Base) is...",
      },
      options: ["HNO₃", "H₂O"],
      correct: "H₂O",
    },
  ],
};

export const CHALLENGE_QUESTIONS: ChallengeQuestion[] = [
  {
    id: "ch1_strong",
    type: "multi",
    prompt: {
      id: "1. Data stasiun pemantauan hujan (konsentrasi sama): Senin H₂SO₄ (pH 4,6), Selasa HCl (pH 4,8), Rabu HNO₃ (pH 4,8), Kamis H₂CO₃ (pH 5,6), Jumat HCOOH (pH 5,4). Pilih SEMUA yang termasuk ASAM KUAT:",
      en: "1. Rainwater monitoring data (equal concentration): Mon H₂SO₄ (pH 4.6), Tue HCl (pH 4.8), Wed HNO₃ (pH 4.8), Thu H₂CO₃ (pH 5.6), Fri HCOOH (pH 5.4). Select ALL STRONG ACIDS:",
    },
    options: [
      { id: "H2SO4", text: { id: "H₂SO₄ (pH 4,6)", en: "H₂SO₄ (pH 4.6)" } },
      { id: "HCl", text: { id: "HCl (pH 4,8)", en: "HCl (pH 4.8)" } },
      { id: "HNO3", text: { id: "HNO₃ (pH 4,8)", en: "HNO₃ (pH 4.8)" } },
      { id: "H2CO3", text: { id: "H₂CO₃ (pH 5,6)", en: "H₂CO₃ (pH 5.6)" } },
      { id: "HCOOH", text: { id: "HCOOH (pH 5,4)", en: "HCOOH (pH 5.4)" } },
    ],
    correctIds: ["H2SO4", "HCl", "HNO3"],
    explanation: {
      id: "H₂SO₄, HCl, dan HNO₃ terionisasi sempurna sehingga menghasilkan [H⁺] tinggi dan pH lebih rendah (4,6–4,8). H₂CO₃ dan HCOOH adalah asam lemah (pH 5,4–5,6).",
      en: "H₂SO₄, HCl, and HNO₃ ionize completely, producing higher [H⁺] and lower pH (4.6–4.8). H₂CO₃ and HCOOH are weak acids (pH 5.4–5.6).",
    },
  },
  {
    id: "ch2_bronsted",
    type: "multi",
    prompt: {
      id: "2. Berdasarkan definisi Brønsted–Lowry, pilih SEMUA persamaan ionisasi asam dalam air yang BENAR (ejaan ion format dikoreksi menjadi HCOO⁻):",
      en: "2. Under the Brønsted–Lowry definition, select ALL CORRECT acid ionization equations in water (formate ion corrected to HCOO⁻):",
    },
    options: [
      { id: "hcl_strong", text: { id: "HCl(l) + H₂O(l) → Cl⁻(aq) + H₃O⁺(aq)", en: "HCl(l) + H₂O(l) → Cl⁻(aq) + H₃O⁺(aq)" } },
      { id: "hcl_rev", text: { id: "HCl(l) + H₂O(l) ⇌ Cl⁻(aq) + H₃O⁺(aq)", en: "HCl(l) + H₂O(l) ⇌ Cl⁻(aq) + H₃O⁺(aq)" } },
      { id: "hcooh_strong", text: { id: "HCOOH(l) + H₂O(l) → HCOO⁻(aq) + H₃O⁺(aq)", en: "HCOOH(l) + H₂O(l) → HCOO⁻(aq) + H₃O⁺(aq)" } },
      { id: "hcooh_rev", text: { id: "HCOOH(l) + H₂O(l) ⇌ HCOO⁻(aq) + H₃O⁺(aq)", en: "HCOOH(l) + H₂O(l) ⇌ HCOO⁻(aq) + H₃O⁺(aq)" } },
    ],
    correctIds: ["hcl_strong", "hcooh_rev"],
    explanation: {
      id: "HCl adalah asam kuat sehingga memakai panah tunggal (→). HCOOH (asam format) adalah asam lemah sehingga memakai panah bolak-balik (⇌) membentuk HCOO⁻ + H₃O⁺.",
      en: "HCl is a strong acid so it uses a single arrow (→). HCOOH (formic acid) is a weak acid so it uses a reversible arrow (⇌) forming HCOO⁻ + H₃O⁺.",
    },
  },
];

export const ESTABLISH_ENTRIES = [
  {
    id: "est1",
    prompt: {
      id: "Entri 1 — Asam kuat terionisasi [...] di dalam air, sedangkan asam lemah mengalami reaksi [...].",
      en: "Entry 1 — Strong acids ionize [...] in water, unlike weak acids which undergo a [...] reaction.",
    },
    options: [
      { id: "complete_rev", text: { id: "sempurna · reversibel (sebagian)", en: "completely · reversible (partial)" } },
      { id: "partial_irrev", text: { id: "sebagian · searah (irreversibel)", en: "partially · irreversible" } },
    ],
    correct: "complete_rev",
  },
  {
    id: "est2",
    prompt: {
      id: "Entri 2 — Pada konsentrasi sama, jumlah ion H⁺ yang dilepaskan asam kuat dibanding asam lemah adalah...",
      en: "Entry 2 — At equal concentration, the number of H⁺ ions released by a strong acid compared to a weak acid is...",
    },
    options: [
      { id: "higher", text: { id: "Lebih banyak (lebih tinggi)", en: "Greater (higher)" } },
      { id: "lower", text: { id: "Lebih sedikit (lebih rendah)", en: "Smaller (lower)" } },
    ],
    correct: "higher",
  },
  {
    id: "est3",
    prompt: {
      id: "Entri 3 — Pada konsentrasi atmosfer sama, asam kuat akan [...] pH air hujan secara lebih signifikan dibanding asam lemah.",
      en: "Entry 3 — At equal atmospheric concentration, strong acids will [...] rainwater pH more significantly than weak acids.",
    },
    options: [
      { id: "lower_ph", text: { id: "menurunkan", en: "lower" } },
      { id: "raise_ph", text: { id: "menaikkan", en: "raise" } },
    ],
    correct: "lower_ph",
  },
  {
    id: "est4",
    prompt: {
      id: "Entri 4 — Asam lemah organik (CH₃COOH, HCOOH) tetap bisa mengasamkan hujan apabila konsentrasinya cukup...",
      en: "Entry 4 — Weak organic acids (CH₃COOH, HCOOH) can still acidify rainwater if their concentration is [...] enough.",
    },
    options: [
      { id: "high", text: { id: "tinggi", en: "high" } },
      { id: "zero", text: { id: "nol / sangat rendah", en: "zero / negligible" } },
    ],
    correct: "high",
  },
];
