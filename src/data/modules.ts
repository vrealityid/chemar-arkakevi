export type Lang = "id" | "en";

export interface BilingualText {
  id: string;
  en: string;
}

export interface ProcessStage {
  id: string;
  timeSeconds: number;
  label: BilingualText;
  description: BilingualText;
  cameraOrbit?: string;
  cameraTarget?: string;
  cameraLabel?: BilingualText;
}

export interface AtomLegendItem {
  symbol: string;
  color: string;
  label: BilingualText;
}

export interface QuickCheckItem {
  question: BilingualText;
  options: { id: string; text: BilingualText }[];
  correctId: string;
  explanation: BilingualText;
}

export interface ChemistryModule {
  id: "ar1" | "ar2" | "ar3" | "ar4";
  code: string;
  shortTitle: BilingualText;
  title: BilingualText;
  subtitle: BilingualText;
  durationSeconds: number;
  glbPath: string;
  spaceFillingGlbPath?: string;
  usdzPath: string;
  cameraOrbit: string;
  cameraTarget: string;
  macro: BilingualText;
  submicro: BilingualText;
  symbolicEquations: (string | BilingualText)[];
  notes?: BilingualText[];
  stages: ProcessStage[];
  atomLegend: AtomLegendItem[];
  quickCheck: QuickCheckItem;
}

export const CHEMISTRY_MODULES: ChemistryModule[] = [
  {
    id: "ar1",
    code: "AR 1",
    shortTitle: {
      id: "Ionisasi & Elektrolit",
      en: "Ionization & Bulb",
    },
    title: {
      id: "Ionisasi Asam Kuat vs Asam Lemah & Uji Elektrolit",
      en: "Strong vs Weak Acid Ionization & Electrolyte Test",
    },
    subtitle: {
      id: "Rantai sebab-akibat: masuk air → ionisasi (10:10 vs 8:2) → migrasi ion → arus → nyala lampu.",
      en: "Cause-and-effect chain: entering water → ionization (10:10 vs 8:2) → ion migration → current → bulb glow.",
    },
    durationSeconds: 28,
    glbPath: "/models/ar1_acid_dissociation.glb",
    usdzPath: "/models/ar1_acid_dissociation.usdz",
    cameraOrbit: "0deg 74deg 0.96m",
    cameraTarget: "0m 0.15m 0m",
    macro: {
      id: "Pada konsentrasi sama (0,1 M), larutan asam kuat HNO₃ menyalakan lampu alat uji elektrolit hingga 100% terang, sedangkan larutan asam lemah CH₃COOH hanya menyalakan lampu redup (~20%, sebanding dengan pasangan ion bebas ÷ 10).",
      en: "At equal concentration (0.1 M), strong acid HNO₃ lights up the electrolyte tester bulb brightly (100%), whereas weak acid CH₃COOH produces only a dim glow (~20%, proportional to free ion pairs ÷ 10).",
    },
    submicro: {
      id: "Dari 10 molekul HNO₃ (kiri), seluruh 10 molekul terionisasi sempurna menghasilkan 10 pasang ion bebas (H⁺ dan NO₃⁻) yang bermigrasi ke elektroda berlawanan. Pada CH₃COOH (kanan), 8 molekul tetap utuh dan hanya ~2 pasang (berfluktuasi 1–3) terionisasi secara kesetimbangan dinamis (⇌), sehingga arus jauh lebih kecil.",
      en: "Out of 10 HNO₃ molecules (left), all 10 ionize completely to yield 10 free ion pairs (H⁺ and NO₃⁻) migrating toward opposite electrodes. In CH₃COOH (right), 8 molecules stay intact and only ~2 pairs (fluctuating 1–3) ionize in dynamic equilibrium (⇌), producing much weaker current.",
    },
    symbolicEquations: [
      {
        id: "HNO₃(aq) → H⁺(aq) + NO₃⁻(aq)   [10 molekul → 10 pasang ion bebas]",
        en: "HNO₃(aq) → H⁺(aq) + NO₃⁻(aq)   [10 molecules → 10 free ion pairs]",
      },
      "H₂SO₄(aq) → H⁺(aq) + HSO₄⁻(aq)  ;  HSO₄⁻(aq) ⇌ H⁺(aq) + SO₄²⁻(aq)",
      {
        id: "CH₃COOH(aq) ⇌ CH₃COO⁻(aq) + H⁺(aq)   [model terskala 8 utuh : 2 terionisasi]",
        en: "CH₃COOH(aq) ⇌ CH₃COO⁻(aq) + H⁺(aq)   [scaled model 8 intact : 2 ionized]",
      },
    ],
    notes: [
      {
        id: "Model partikel 8:2 adalah skala visual; pada CH₃COOH 0,1 M sebenarnya hanya sekitar ~1,3% molekul yang terionisasi.",
        en: "The 8:2 ratio is a scaled particle model; in real 0.1 M CH₃COOH, only ~1.3% of molecules actually ionize.",
      },
      {
        id: "Ion H⁺(aq) di dalam air sebenarnya berada sebagai ion hidronium H₃O⁺(aq).",
        en: "In aqueous solution, H⁺(aq) actually exists bound to water as hydronium ions H₃O⁺(aq).",
      },
      {
        id: "Penguji elektrolit di laboratorium umumnya memakai arus bolak-balik (AC); label kutub (+) dan (−) merupakan penyederhanaan visual untuk arah migrasi kation dan anion.",
        en: "Lab electrolyte testers typically use alternating current (AC); the (+) and (−) electrode poles here are a visual simplification to show cation and anion migration.",
      },
    ],
    stages: [
      {
        id: "ar1-s1",
        timeSeconds: 0,
        label: { id: "1. Masuk Air & Gerak Brown", en: "1. Entering Water & Brownian Motion" },
        description: {
          id: "0–7 dtk: 10 molekul HNO₃ dan 10 molekul CH₃COOH masuk pelan ke larutan dan bergerak acak (Brown). Bohlam masih mati (0 ion bebas).",
          en: "0–7 s: 10 HNO₃ and 10 CH₃COOH molecules gently enter the solution with Brownian motion. Both bulbs stay off (0 free ions).",
        },
        cameraOrbit: "0deg 76deg 0.66m",
        cameraTarget: "0m 0.11m 0m",
        cameraLabel: { id: "Zoom 2 Gelas", en: "Zoom Both Beakers" },
      },
      {
        id: "ar1-s2",
        timeSeconds: 7,
        label: { id: "2. Ionisasi & Migrasi ke Elektroda", en: "2. Ionization & Electrode Migration" },
        description: {
          id: "7–12 dtk: Ke-10 HNO₃ terionisasi satu per satu sedangkan CH₃COOH hanya 2 pasang. Kation H⁺ ke (−) & anion ke (+); lampu menyala seiring jumlah ion.",
          en: "7–12 s: All 10 HNO₃ ionize one by one while only 2 CH₃COOH pairs ionize. H⁺ migrates to (−) and anions to (+); bulb brightness scales with ion count.",
        },
        cameraOrbit: "-8deg 76deg 0.44m",
        cameraTarget: "-0.155m 0.10m 0m",
        cameraLabel: { id: "Zoom HNO₃", en: "Zoom HNO₃" },
      },
      {
        id: "ar1-s3",
        timeSeconds: 16,
        label: { id: "3. Arus Stabil & Kesetimbangan (⇌)", en: "3. Steady Current & Equilibrium (⇌)" },
        description: {
          id: "16–28 dtk: HNO₃ tetap 10 pasang ion tersebar (terang 100%). CH₃COOH mengalami kesetimbangan bolak-balik perlahan, ion bebas ~2 pasang (berfluktuasi 1–3, redup ~20%).",
          en: "16–28 s: HNO₃ stays at 10 spread ion pairs (100% bright). CH₃COOH undergoes slow reversible equilibrium, maintaining ~2 free ion pairs (fluctuating 1–3, ~20% dim).",
        },
        cameraOrbit: "8deg 76deg 0.44m",
        cameraTarget: "0.155m 0.10m 0m",
        cameraLabel: { id: "Zoom CH₃COOH", en: "Zoom CH₃COOH" },
      },
    ],
    atomLegend: [
      { symbol: "H⁺ / H₃O⁺", color: "#ff660f", label: { id: "Ion Hidrogen / Hidronium bebas", en: "Free Hydrogen / Hydronium Ion" } },
      { symbol: "H", color: "#b8dcf9", label: { id: "H terikat kovalen", en: "Covalently bonded H" } },
      { symbol: "N", color: "#2e6bf2", label: { id: "Nitrogen (N)", en: "Nitrogen (N)" } },
      { symbol: "O", color: "#e0292e", label: { id: "Oksigen pada asam (O)", en: "Oxygen in acid (O)" } },
      { symbol: "O (H₂O)", color: "#1aa8d9", label: { id: "Molekul air pelarut (H₂O)", en: "Solvent water molecule (H₂O)" } },
      { symbol: "C", color: "#333842", label: { id: "Karbon (C)", en: "Carbon (C)" } },
    ],
    quickCheck: {
      question: {
        id: "Mengapa larutan HNO₃ 0,1 M membuat bohlam menyala jauh lebih terang daripada CH₃COOH 0,1 M?",
        en: "Why does 0.1 M HNO₃ light up the bulb much brighter than 0.1 M CH₃COOH?",
      },
      options: [
        {
          id: "a",
          text: {
            id: "HNO₃ terionisasi sempurna sehingga menghasilkan jumlah ion bebas penghantar arus jauh lebih banyak.",
            en: "HNO₃ ionizes completely, producing a much larger number of free charge-carrying ions.",
          },
        },
        {
          id: "b",
          text: {
            id: "Molekul CH₃COOH lebih berat sehingga tidak bisa bergerak di dalam air.",
            en: "CH₃COOH molecules are heavier so they cannot move inside water.",
          },
        },
      ],
      correctId: "a",
      explanation: {
        id: "Tepat! Terang lampu sebanding dengan banyaknya ion bebas yang bermigrasi ke elektroda. Asam kuat terionisasi sempurna (→), sedangkan asam lemah hanya terionisasi sebagian dalam kesetimbangan (⇌).",
        en: "Correct! Bulb brightness scales with the number of free ions migrating to electrodes. Strong acids ionize completely (→), whereas weak acids ionize only partially in equilibrium (⇌).",
      },
    },
  },
  {
    id: "ar2",
    code: "AR 2",
    shortTitle: {
      id: "Transfer Proton",
      en: "Proton Transfer",
    },
    title: {
      id: "Transfer Proton Brønsted–Lowry (HNO₃ + H₂O)",
      en: "Brønsted–Lowry Proton Transfer (HNO₃ + H₂O)",
    },
    subtitle: {
      id: "Visualisasi donor proton (asam) dan akseptor proton (basa) membentuk ion hidronium H₃O⁺.",
      en: "Visualizing proton donor (acid) and proton acceptor (base) forming the hydronium ion H₃O⁺.",
    },
    durationSeconds: 12,
    glbPath: "/models/ar2_bronsted_lowry.glb",
    usdzPath: "/models/ar2_bronsted_lowry.usdz",
    cameraOrbit: "0deg 68deg 0.42m",
    cameraTarget: "0m 0.10m 0m",
    macro: {
      id: "Di dalam air, ion H⁺ tidak berdiri sendiri secara bebas, melainkan langsung berikatan dengan molekul air membentuk ion hidronium (H₃O⁺) yang menyebabkan sifat asam larutan.",
      en: "In aqueous solution, H⁺ ions do not exist isolated; they immediately bond to water molecules to form hydronium ions (H₃O⁺), giving the solution its acidic properties.",
    },
    submicro: {
      id: "Molekul HNO₃ mendonorkan proton (H⁺ berwarna oranye terang) sehingga berperan sebagai Asam Brønsted–Lowry dan berubah menjadi anion NO₃⁻. Molekul H₂O menerima proton tersebut sehingga berperan sebagai Basa Brønsted–Lowry dan berubah menjadi kation H₃O⁺.",
      en: "The HNO₃ molecule donates a proton (bright orange H⁺), acting as a Brønsted–Lowry Acid and becoming NO₃⁻. The H₂O molecule accepts the proton, acting as a Brønsted–Lowry Base and becoming H₃O⁺.",
    },
    symbolicEquations: [
      "HNO₃(l) + H₂O(l) → NO₃⁻(aq) + H₃O⁺(aq)",
      "Asam / Acid (Donor H⁺): HNO₃   |   Basa / Base (Akseptor H⁺): H₂O",
    ],
    stages: [
      {
        id: "ar2-s1",
        timeSeconds: 0.5,
        label: { id: "1. Reaktan Mendekat", en: "1. Reactants Approach" },
        description: {
          id: "HNO₃ (kiri) mendekati molekul air H₂O (kanan).",
          en: "HNO₃ (left) approaches a water molecule H₂O (right).",
        },
      },
      {
        id: "ar2-s2",
        timeSeconds: 4.5,
        label: { id: "2. Transfer Proton (H⁺)", en: "2. Proton (H⁺) Transfer" },
        description: {
          id: "Proton H⁺ (oranye) berpindah dari HNO₃ menuju atom oksigen milik H₂O.",
          en: "The H⁺ proton (orange) transfers from HNO₃ to the oxygen atom of H₂O.",
        },
      },
      {
        id: "ar2-s3",
        timeSeconds: 8.5,
        label: { id: "3. Produk NO₃⁻ & H₃O⁺", en: "3. NO₃⁻ & H₃O⁺ Products" },
        description: {
          id: "Terbentuk anion nitrat (NO₃⁻) dan kation hidronium (H₃O⁺).",
          en: "Nitrate anion (NO₃⁻) and hydronium cation (H₃O⁺) are formed.",
        },
      },
    ],
    atomLegend: [
      { symbol: "H⁺", color: "#fa6b2e", label: { id: "Proton yang ditransfer (H⁺)", en: "Transferred Proton (H⁺)" } },
      { symbol: "N", color: "#2e6bf2", label: { id: "Nitrogen pada HNO₃ (N)", en: "Nitrogen in HNO₃ (N)" } },
      { symbol: "O", color: "#e0292e", label: { id: "Oksigen pada HNO₃ (O)", en: "Oxygen in HNO₃ (O)" } },
      { symbol: "O (H₂O)", color: "#1aa8d9", label: { id: "Oksigen pada Air (H₂O)", en: "Oxygen in Water (H₂O)" } },
      { symbol: "H", color: "#f0f5fc", label: { id: "Atom Hidrogen pada Air", en: "Hydrogen atoms in Water" } },
    ],
    quickCheck: {
      question: {
        id: "Pada reaksi HNO₃(l) + H₂O(l) → NO₃⁻(aq) + H₃O⁺(aq), manakah yang bertindak sebagai Basa Brønsted–Lowry?",
        en: "In HNO₃(l) + H₂O(l) → NO₃⁻(aq) + H₃O⁺(aq), which species acts as the Brønsted–Lowry Base?",
      },
      options: [
        { id: "a", text: { id: "HNO₃ (karena melepas H⁺)", en: "HNO₃ (because it loses H⁺)" } },
        { id: "b", text: { id: "H₂O (karena menerima H⁺)", en: "H₂O (because it accepts H⁺)" } },
      ],
      correctId: "b",
      explanation: {
        id: "Benar! Menurut Brønsted–Lowry, basa adalah akseptor (penerima) proton H⁺, sehingga H₂O menjadi H₃O⁺.",
        en: "Right! Under the Brønsted–Lowry definition, a base is a proton (H⁺) acceptor, so H₂O accepts H⁺ to become H₃O⁺.",
      },
    },
  },
  {
    id: "ar3",
    code: "AR 3",
    shortTitle: {
      id: "Reaksi CaCO₃",
      en: "CaCO₃ Reaction",
    },
    title: {
      id: "Reaksi Asam dengan CaCO₃ (Laju Gelembung CO₂)",
      en: "Acid Reaction with CaCO₃ (CO₂ Bubble Rate)",
    },
    subtitle: {
      id: "Perbandingan pembentukan gelembung gas CO₂ saat 1 g CaCO₃ direaksikan dengan asam kuat vs asam lemah 0,1 M.",
      en: "Comparing CO₂ gas bubble evolution when 1 g CaCO₃ reacts with 0.1 M strong vs weak acid.",
    },
    durationSeconds: 14,
    glbPath: "/models/ar3_caco3_reaction.glb",
    usdzPath: "/models/ar3_caco3_reaction.usdz",
    cameraOrbit: "0deg 74deg 0.48m",
    cameraTarget: "0m 0.09m 0m",
    macro: {
      id: "Tabung reaksi berisi asam kuat (kiri) menghasilkan gelembung gas CO₂ sangat cepat dan melimpah, sedangkan asam lemah (kanan) menghasilkan gelembung jauh lebih sedikit dan lambat (terkait pelapukan batu kapur/marmer oleh hujan asam).",
      en: "The strong acid tube (left) produces rapid, abundant CO₂ bubbles, while the weak acid tube (right) bubbles much more slowly (linking to acid rain corrosion of limestone/marble).",
    },
    submicro: {
      id: "Asam kuat menyediakan konsentrasi ion H⁺ bebas yang jauh lebih tinggi pada molaritas yang sama (0,1 M), sehingga tumbukan antara ion H⁺ dengan padatan CaCO₃ jauh lebih sering terjadi.",
      en: "At the same 0.1 M concentration, the strong acid provides far more free H⁺ ions, resulting in much more frequent collisions with solid CaCO₃.",
    },
    symbolicEquations: [
      "CaCO₃(s) + 2 H⁺(aq) → Ca²⁺(aq) + H₂O(l) + CO₂(g)↑",
      "CaCO₃(s) + 2 CH₃COOH(aq) → Ca(CH₃COO)₂(aq) + H₂O(l) + CO₂(g)↑",
    ],
    stages: [
      {
        id: "ar3-s1",
        timeSeconds: 0.5,
        label: { id: "1. Penambahan 1 g CaCO₃", en: "1. Adding 1 g CaCO₃" },
        description: {
          id: "Padatan CaCO₃ dimasukkan bersamaan ke tabung asam kuat (kiri) dan asam lemah (kanan).",
          en: "Solid CaCO₃ is dropped simultaneously into the strong acid (left) and weak acid (right) tubes.",
        },
      },
      {
        id: "ar3-s2",
        timeSeconds: 3.5,
        label: { id: "2. Laju Pembentukan Gelembung CO₂", en: "2. CO₂ Bubble Formation Rate" },
        description: {
          id: "Gelembung CO₂ pada tabung asam kuat naik deras, sedangkan pada asam lemah jauh lebih jarang.",
          en: "CO₂ bubbles rise rapidly in the strong acid tube, while bubbling is sparse in the weak acid tube.",
        },
      },
      {
        id: "ar3-s3",
        timeSeconds: 9.5,
        label: { id: "3. Sisa Padatan CaCO₃", en: "3. Remaining Solid CaCO₃" },
        description: {
          id: "Padatan CaCO₃ pada asam kuat cepat habis bereaksi dibanding pada asam lemah.",
          en: "Solid CaCO₃ dissolves much faster in the strong acid than in the weak acid.",
        },
      },
    ],
    atomLegend: [
      { symbol: "CaCO₃", color: "#edeae0", label: { id: "Padatan Kalsium Karbonat", en: "Solid Calcium Carbonate" } },
      { symbol: "CO₂", color: "#d6f5ff", label: { id: "Gelembung Gas CO₂", en: "CO₂ Gas Bubbles" } },
    ],
    quickCheck: {
      question: {
        id: "Apa penyebab gelembung CO₂ terbentuk lebih cepat pada reaksi CaCO₃ dengan HNO₃ 0,1 M dibanding CH₃COOH 0,1 M?",
        en: "Why do CO₂ bubbles form faster when CaCO₃ reacts with 0.1 M HNO₃ compared to 0.1 M CH₃COOH?",
      },
      options: [
        {
          id: "a",
          text: {
            id: "Konsentrasi ion H⁺ bebas di HNO₃ lebih tinggi karena disosiasi sempurna.",
            en: "Free H⁺ ion concentration is higher in HNO₃ due to complete dissociation.",
          },
        },
        {
          id: "b",
          text: {
            id: "CH₃COOH tidak bereaksi sama sekali dengan CaCO₃.",
            en: "CH₃COOH does not react with CaCO₃ at all.",
          },
        },
      ],
      correctId: "a",
      explanation: {
        id: "Benar! Baik asam kuat maupun asam lemah bereaksi dengan CaCO₃, tetapi konsentrasi H⁺ bebas yang tinggi pada asam kuat mempercepat laju pembentukan gas CO₂.",
        en: "Correct! Both strong and weak acids react with CaCO₃, but the higher free H⁺ concentration in strong acids drives a faster CO₂ evolution rate.",
      },
    },
  },
  {
    id: "ar4",
    code: "AR 4",
    shortTitle: {
      id: "Titrasi BTB",
      en: "BTB Titration",
    },
    title: {
      id: "Titrasi Asam–Basa dengan Indikator Bromtimol Biru",
      en: "Acid–Base Titration with Bromothymol Blue",
    },
    subtitle: {
      id: "Visualisasi spesies molekul (H₃O⁺, NO₃⁻, Na⁺, OH⁻, H₂O, HIn/In⁻) dan perubahan warna larutan di 4 tahap.",
      en: "Molecular species (H₃O⁺, NO₃⁻, Na⁺, OH⁻, H₂O, HIn/In⁻) and indicator color shift across 4 stages.",
    },
    durationSeconds: 28,
    glbPath: "/models/ar4_titration_btb.glb",
    spaceFillingGlbPath: "/models/ar4_titration_sf.glb",
    usdzPath: "/models/ar4_titration_btb.usdz",
    cameraOrbit: "18deg 75deg 0.96m",
    cameraTarget: "0m 0.18m 0m",
    macro: {
      id: "Penambahan tetes demi tetes NaOH dari buret ke dalam larutan HNO₃ + indikator Bromtimol biru (BTB) mengubah warna larutan bertahap: Kuning (asam) → Hijau (titik ekuivalen, pH ≈ 7) → Biru (kelebihan basa).",
      en: "Adding NaOH dropwise from a burette into HNO₃ + Bromothymol Blue (BTB) shifts solution color sequentially: Yellow (acidic) → Green (equivalence point, pH ≈ 7) → Blue (excess base).",
    },
    submicro: {
      id: "HNO₃ terionisasi sempurna menjadi H₃O⁺ dan NO₃⁻ (tidak ada HNO₃ utuh). Saat NaOH masuk, OH⁻ menerima proton dari H₃O⁺ membentuk 2 H₂O (Na⁺ & NO₃⁻ sebagai ion spektator). Pada pH 6,0–7,6 (pKa ≈ 7), HIn : In⁻ ≈ 1:1 tampak hijau. Kelebihan 2 OH⁻ mengubah HIn (–OH) menjadi In⁻ (–O⁻) dengan konjugasi berubah sehingga larutan berwarna biru.",
      en: "HNO₃ is completely ionized into H₃O⁺ and NO₃⁻ (no intact HNO₃). As NaOH enters, OH⁻ accepts a proton from H₃O⁺ forming 2 H₂O (Na⁺ & NO₃⁻ remain spectators). At pH 6.0–7.6 (pKa ≈ 7), ~1:1 HIn : In⁻ appears green. Excess 2 OH⁻ converts HIn (–OH) to conjugated In⁻ (–O⁻), producing the blue color.",
    },
    symbolicEquations: [
      {
        id: "Persamaan molekuler: HNO₃(aq) + NaOH(aq) → NaNO₃(aq) + H₂O(l)",
        en: "Molecular equation: HNO₃(aq) + NaOH(aq) → NaNO₃(aq) + H₂O(l)",
      },
      {
        id: "Ionik bersih: H₃O⁺(aq) + OH⁻(aq) → 2 H₂O(l)",
        en: "Net ionic: H₃O⁺(aq) + OH⁻(aq) → 2 H₂O(l)",
      },
      {
        id: "Indikator BTB: HIn(aq, kuning) + OH⁻(aq) ⇌ In⁻(aq, biru) + H₂O(l)",
        en: "BTB indicator: HIn(aq, yellow) + OH⁻(aq) ⇌ In⁻(aq, blue) + H₂O(l)",
      },
    ],
    notes: [
      {
        id: "Di dalam air, ion H⁺(aq) tidak berdiri bebas melainkan terikat pada air sebagai ion hidronium H₃O⁺(aq).",
        en: "In water, H⁺(aq) does not exist isolated; it binds to water as hydronium ions H₃O⁺(aq).",
      },
      {
        id: "Bromtimol biru berubah warna pada rentang pH 6,0–7,6 (pKa ≈ 7), sehingga warna hijau muncul tepat di sekitar titik ekuivalen.",
        en: "Bromothymol Blue transitions across pH 6.0–7.6 (pKa ≈ 7), so the green color appears right at the equivalence point.",
      },
      {
        id: "Model, bukan bentuk atom sebenarnya (awan elektron). Struktur BTB pada animasi & kartu molekul disederhanakan (dua cincin aromatik + gugus sulfonat, menyoroti –OH → –O⁻).",
        en: "Models, not true atomic shapes (electron clouds). The BTB indicator structure is simplified (two aromatic rings + sulfonate group, highlighting –OH → –O⁻).",
      },
      {
        id: "Jumlah OH⁻ yang dipakai indikator BTB sangat sedikit (konsentrasi runut), sehingga tidak digambar terpisah dan tidak mengurangi hitungan 2 OH⁻ berlebih.",
        en: "The amount of OH⁻ consumed by the BTB indicator is negligible (trace concentration), so it is not drawn separately and does not reduce the 2 excess OH⁻ count.",
      },
    ],
    stages: [
      {
        id: "ar4-s1",
        timeSeconds: 0,
        label: { id: "A. Asam — Kuning", en: "A. Acidic — Yellow" },
        description: {
          id: "0–7 dtk: 4 H₃O⁺ & 4 NO₃⁻ bergerak acak (Brown); tidak ada HNO₃ utuh. HIn berwarna kuning.",
          en: "0–7 s: 4 H₃O⁺ & 4 NO₃⁻ move randomly (Brownian); no intact HNO₃. HIn is yellow.",
        },
        cameraOrbit: "14deg 76deg 0.44m",
        cameraTarget: "0m 0.068m 0m",
        cameraLabel: { id: "Zoom Asam", en: "Zoom Acid" },
      },
      {
        id: "ar4-s2",
        timeSeconds: 7,
        label: { id: "B. Netralisasi", en: "B. Neutralization" },
        description: {
          id: "7–15 dtk: OH⁻ & Na⁺ masuk. Tiap H₃O⁺ mentransfer 1 H ke OH⁻ perlahan (~0,8 dtk) membentuk 2 H₂O tersebar (total 8 H₂O).",
          en: "7–15 s: OH⁻ & Na⁺ enter. Each H₃O⁺ slowly transfers 1 H to OH⁻ (~0.8 s) forming 2 well-spaced H₂O (8 H₂O total).",
        },
        cameraOrbit: "10deg 74deg 0.42m",
        cameraTarget: "0m 0.072m 0m",
        cameraLabel: { id: "Zoom Netralisasi", en: "Zoom Neutralization" },
      },
      {
        id: "ar4-s3",
        timeSeconds: 15,
        label: { id: "C. Ekuivalen — Hijau", en: "C. Equivalence — Green" },
        description: {
          id: "15–20 dtk: Tidak ada H₃O⁺ atau OH⁻ bebas; tersisa H₂O, Na⁺, NO₃⁻ (pH ≈ 7, HIn & In⁻ tampil bersama 1:1).",
          en: "15–20 s: No free H₃O⁺ or OH⁻; only H₂O, Na⁺, NO₃⁻ remain (pH ≈ 7, HIn & In⁻ shown together 1:1).",
        },
        cameraOrbit: "0deg 78deg 0.36m",
        cameraTarget: "0m 0.095m 0.04m",
        cameraLabel: { id: "Zoom BTB 1:1", en: "Zoom BTB 1:1" },
      },
      {
        id: "ar4-s4",
        timeSeconds: 20,
        label: { id: "D. Basa Berlebih — Biru", en: "D. Excess Base — Blue" },
        description: {
          id: "20–28 dtk: Tersisa 2 OH⁻ bebas; indikator HIn berubah menjadi In⁻ terkonjugasi (warna biru).",
          en: "20–28 s: 2 free OH⁻ remain; indicator HIn converts to conjugated In⁻ (blue color).",
        },
        cameraOrbit: "0deg 78deg 0.36m",
        cameraTarget: "0m 0.095m 0.04m",
        cameraLabel: { id: "Zoom In⁻ Biru", en: "Zoom Blue In⁻" },
      },
    ],
    atomLegend: [
      { symbol: "H₃O⁺", color: "#ff660f", label: { id: "Ion Hidronium (O piramida + 3 H)", en: "Hydronium Ion (pyramidal O + 3 H)" } },
      { symbol: "OH⁻", color: "#19d68a", label: { id: "Ion Hidroksida (O–H linear)", en: "Hydroxide Ion (linear O–H)" } },
      { symbol: "H₂O", color: "#e02429", label: { id: "Air hasil netralisasi (O bengkok 104,5°)", en: "Neutralization Water (bent O 104.5°)" } },
      { symbol: "H", color: "#f5f7ff", label: { id: "H terikat kovalen (CPK)", en: "Covalently bonded H (CPK)" } },
      { symbol: "Na⁺", color: "#9e47eb", label: { id: "Ion Natrium (Na⁺)", en: "Sodium Ion (Na⁺)" } },
      { symbol: "NO₃⁻", color: "#245cf2", label: { id: "Ion Nitrat (N biru + 3 O, 120°)", en: "Nitrate Ion (blue N + 3 O, 120°)" } },
      { symbol: "HIn / In⁻", color: "#f5c219", label: { id: "Indikator BTB (kuning → biru, disederhanakan)", en: "BTB Indicator (yellow → blue, simplified)" } },
    ],
    quickCheck: {
      question: {
        id: "Pada tahap D saat warna larutan berubah menjadi BIRU, apa penyebab perubahan warna tersebut di level molekul?",
        en: "In Stage D when the solution turns BLUE, what causes the color change at the molecular level?",
      },
      options: [
        {
          id: "a",
          text: {
            id: "Kelebihan OH⁻ melepas proton dari HIn menjadi In⁻ (–O⁻) dengan struktur konjugasi yang berubah.",
            en: "Excess OH⁻ deprotonates HIn into In⁻ (–O⁻) with a shifted conjugated structure.",
          },
        },
        {
          id: "b",
          text: {
            id: "Ion Na⁺ bereaksi langsung dengan NO₃⁻ membentuk endapan biru.",
            en: "Na⁺ ions react directly with NO₃⁻ to form a blue precipitate.",
          },
        },
      ],
      correctId: "a",
      explanation: {
        id: "Tepat! Kelebihan OH⁻ menggeser kesetimbangan indikator BTB ke bentuk In⁻ yang memiliki konjugasi berbeda sehingga menyerap/memantulkan warna biru.",
        en: "Correct! Excess OH⁻ shifts the BTB indicator equilibrium to the In⁻ form whose altered conjugation produces the blue color.",
      },
    },
  },
];
