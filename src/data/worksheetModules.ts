import { CHEMISTRY_MODULES, type ChemistryModule } from "@/data/modules";

const CLASSIC_AR4 = CHEMISTRY_MODULES.find((m) => m.id === "ar4")!;

export const WORKSHEET_MODULES: ChemistryModule[] = [
  {
    id: "ar1",
    code: "AR 1",
    shortTitle: {
      id: "3 Asam & Bohlam",
      en: "3 Acids & Bulbs",
    },
    title: {
      id: "Ionisasi 3 Asam (H₂SO₄, HNO₃, CH₃COOH) & Uji Elektrolit",
      en: "Ionization of 3 Acids (H₂SO₄, HNO₃, CH₃COOH) & Electrolyte Test",
    },
    subtitle: {
      id: "Bandingkan asam kuat diprotik (H₂SO₄), asam kuat monoprotik (HNO₃), dan asam lemah (CH₃COOH) pada 0,1 M.",
      en: "Compare diprotic strong acid (H₂SO₄), monoprotic strong acid (HNO₃), and weak acid (CH₃COOH) at 0.1 M.",
    },
    durationSeconds: 28,
    glbPath: "/models/worksheet/ar1_worksheet.glb",
    usdzPath: "/models/worksheet/ar1_worksheet.usdz",
    cameraOrbit: "0deg 74deg 1.48m",
    cameraTarget: "0m 0.14m 0m",
    macro: {
      id: "Pada konsentrasi 0,1 M, H₂SO₄ dan HNO₃ menyalakan lampu alat uji elektrolit sangat terang (100%), sedangkan CH₃COOH hanya menyalakan lampu redup (~20%, berfluktuasi 10–30%).",
      en: "At 0.1 M concentration, H₂SO₄ and HNO₃ light up the electrolyte tester bulb brightly (100%), whereas CH₃COOH produces only a dim glow (~20%, fluctuating 10–30%).",
    },
    submicro: {
      id: "Dari 10 molekul per gelas: H₂SO₄ (kiri) terionisasi sempurna pada tahap 1 dan sebagian pada tahap 2 menghasilkan ion H⁺ terbanyak (14 H⁺ terskala); HNO₃ (tengah) terionisasi sempurna (10 pasang ion); CH₃COOH (kanan) hanya ~2 pasang (berfluktuasi 1–3) dalam kesetimbangan dinamis (⇌).",
      en: "Out of 10 molecules per beaker: H₂SO₄ (left) ionizes completely in step 1 and partially in step 2 yielding the most H⁺ ions (14 scaled H⁺); HNO₃ (center) ionizes completely (10 ion pairs); CH₃COOH (right) holds only ~2 pairs (fluctuating 1–3) in dynamic equilibrium (⇌).",
    },
    symbolicEquations: [
      {
        id: "Kunci Worksheet — H₂SO₄(aq) → 2 H⁺(aq) + SO₄²⁻(aq)   [Catatan guru: tahap 1 sempurna H₂SO₄ → H⁺ + HSO₄⁻; tahap 2 parsial HSO₄⁻ ⇌ H⁺ + SO₄²⁻, Ka₂ ≈ 1,2×10⁻²]",
        en: "Worksheet Key — H₂SO₄(aq) → 2 H⁺(aq) + SO₄²⁻(aq)   [Teacher note: step 1 complete H₂SO₄ → H⁺ + HSO₄⁻; step 2 partial HSO₄⁻ ⇌ H⁺ + SO₄²⁻, Ka₂ ≈ 1.2×10⁻²]",
      },
      {
        id: "HNO₃(aq) → H⁺(aq) + NO₃⁻(aq)   [10 molekul → 10 pasang ion bebas]",
        en: "HNO₃(aq) → H⁺(aq) + NO₃⁻(aq)   [10 molecules → 10 free ion pairs]",
      },
      {
        id: "CH₃COOH(aq) ⇌ H⁺(aq) + CH₃COO⁻(aq)   [Ka = 1,8×10⁻⁵; model terskala 8 utuh : ~2 terionisasi]",
        en: "CH₃COOH(aq) ⇌ H⁺(aq) + CH₃COO⁻(aq)   [Ka = 1.8×10⁻⁵; scaled model 8 intact : ~2 ionized]",
      },
    ],
    notes: [
      {
        id: "Model 8:2 pada CH₃COOH adalah skala visual; pada 0,1 M sebenarnya hanya ~1,3% molekul yang terionisasi.",
        en: "The 8:2 ratio for CH₃COOH is a visual scale; in real 0.1 M solution only ~1.3% of molecules ionize.",
      },
      {
        id: "Dalam air, ion H⁺(aq) terikat pada molekul air sebagai ion hidronium H₃O⁺(aq).",
        en: "In water, H⁺(aq) exists bound to water molecules as hydronium ions H₃O⁺(aq).",
      },
      {
        id: "Rumus kecerahan bohlam (3D & UI): intensitas = min(1, jumlah H⁺ bebas ÷ 10). Label kutub (+) dan (−) menyederhanakan alat uji AC untuk menunjukkan migrasi ion.",
        en: "Unified bulb formula (3D & UI): intensity = min(1, free H⁺ count ÷ 10). Electrode (+) and (−) labels simplify AC testers to show ion migration.",
      },
    ],
    stages: [
      {
        id: "ar1-ws-s1",
        timeSeconds: 0,
        label: { id: "1. Masuk Air (0–7 dtk)", en: "1. Entering Water (0–7 s)" },
        description: {
          id: "0–7 dtk: 10 molekul H₂SO₄, HNO₃, dan CH₃COOH masuk ke larutan. Bohlam masih mati (0 ion bebas).",
          en: "0–7 s: 10 molecules each of H₂SO₄, HNO₃, and CH₃COOH enter water. All bulbs stay off (0 free ions).",
        },
        cameraOrbit: "0deg 74deg 1.48m",
        cameraTarget: "0m 0.14m 0m",
        cameraLabel: { id: "3 Gelas", en: "3 Beakers" },
      },
      {
        id: "ar1-ws-s2",
        timeSeconds: 7,
        label: { id: "2. Ionisasi (7–13 dtk)", en: "2. Ionization (7–13 s)" },
        description: {
          id: "7–13 dtk: H₂SO₄ (tahap 1 + sebagian tahap 2) & HNO₃ terionisasi sempurna; CH₃COOH hanya ~2 pasang. Bohlam menyala sebanding dengan jumlah H⁺ bebas.",
          en: "7–13 s: H₂SO₄ (step 1 + partial step 2) & HNO₃ ionize completely; CH₃COOH yields only ~2 pairs. Bulbs glow proportionally to free H⁺ count.",
        },
        cameraOrbit: "-10deg 76deg 0.48m",
        cameraTarget: "-0.27m 0.10m 0m",
        cameraLabel: { id: "Zoom H₂SO₄", en: "Zoom H₂SO₄" },
      },
      {
        id: "ar1-ws-s3",
        timeSeconds: 16,
        label: { id: "3. Kesetimbangan & Drift (16–28 dtk)", en: "3. Equilibrium & Drift (16–28 s)" },
        description: {
          id: "16–28 dtk: Ion tetap bergerak termal di dekat elektroda. CH₃COOH berkesetimbangan ~2 pasang (berfluktuasi 1–3, lampu ~20%).",
          en: "16–28 s: Ions continue gentle thermal drift near electrodes. CH₃COOH stays in equilibrium at ~2 pairs (fluctuating 1–3, ~20% bulb).",
        },
        cameraOrbit: "10deg 76deg 0.48m",
        cameraTarget: "0.27m 0.10m 0m",
        cameraLabel: { id: "Zoom CH₃COOH", en: "Zoom CH₃COOH" },
      },
    ],
    atomLegend: [
      { symbol: "H⁺ / H₃O⁺", color: "#ff660f", label: { id: "Ion Hidrogen bebas", en: "Free Hydrogen Ion" } },
      { symbol: "H", color: "#b8dcf9", label: { id: "H terikat kovalen", en: "Covalently bonded H" } },
      { symbol: "S", color: "#f2cc1f", label: { id: "Sulfur pada H₂SO₄ (S)", en: "Sulfur in H₂SO₄ (S)" } },
      { symbol: "N", color: "#2e6bf2", label: { id: "Nitrogen pada HNO₃ (N)", en: "Nitrogen in HNO₃ (N)" } },
      { symbol: "O", color: "#e0292e", label: { id: "Oksigen (O)", en: "Oxygen (O)" } },
      { symbol: "C", color: "#333842", label: { id: "Karbon pada CH₃COOH (C)", en: "Carbon in CH₃COOH (C)" } },
    ],
    quickCheck: CHEMISTRY_MODULES[0].quickCheck,
  },
  {
    id: "ar2",
    code: "AR 2",
    shortTitle: {
      id: "Brønsted–Lowry",
      en: "Brønsted–Lowry",
    },
    title: {
      id: "Transfer Proton Brønsted–Lowry (Geometri Presisi)",
      en: "Brønsted–Lowry Proton Transfer (Precision Geometry)",
    },
    subtitle: {
      id: "HNO₃ (Asam / donor H⁺) + H₂O (Basa / akseptor H⁺) → NO₃⁻ (Basa Konjugat) + H₃O⁺ (Asam Konjugat).",
      en: "HNO₃ (Acid / H⁺ donor) + H₂O (Base / H⁺ acceptor) → NO₃⁻ (Conjugate Base) + H₃O⁺ (Conjugate Acid).",
    },
    durationSeconds: 16,
    glbPath: "/models/worksheet/ar2_worksheet.glb",
    usdzPath: "/models/worksheet/ar2_worksheet.usdz",
    cameraOrbit: "0deg 74deg 0.46m",
    cameraTarget: "0m 0.09m 0m",
    macro: {
      id: "Di dalam air, ion H⁺ tidak berdiri bebas melainkan terikat pada molekul H₂O membentuk ion hidronium (H₃O⁺) yang bertanggung jawab atas sifat asam larutan.",
      en: "In aqueous solution, H⁺ never exists isolated; it binds to H₂O to form the hydronium ion (H₃O⁺) responsible for acidity.",
    },
    submicro: {
      id: "Atom H yang terikat kovalen pada atom O milik HNO₃ dilepaskan sebagai proton H⁺ (oranye) menuju pasangan elektron bebas oksigen pada H₂O (sudut H–O–H = 104,5°). Produk yang terbentuk adalah NO₃⁻ datar trigonal (120°) dan H₃O⁺ piramida trigonal (~113°).",
      en: "The covalently bonded H on HNO₃'s oxygen is donated as an orange H⁺ proton to H₂O (H–O–H angle = 104.5°). Products are trigonal planar NO₃⁻ (120°) and trigonal pyramidal H₃O⁺ (~113°).",
    },
    symbolicEquations: [
      "HNO₃(l) + H₂O(l) → NO₃⁻(aq) + H₃O⁺(aq)",
      {
        id: "Pasangan Konjugat 1: HNO₃ (Asam) / NO₃⁻ (Basa Konjugat)",
        en: "Conjugate Pair 1: HNO₃ (Acid) / NO₃⁻ (Conjugate Base)",
      },
      {
        id: "Pasangan Konjugat 2: H₂O (Basa) / H₃O⁺ (Asam Konjugat)",
        en: "Conjugate Pair 2: H₂O (Base) / H₃O⁺ (Conjugate Acid)",
      },
    ],
    notes: [
      {
        id: "Geometri dihitung dari koordinat: H₂O bengkok 104,5° (O–H 0,96 Å), H₃O⁺ piramida trigonal 113,0° (O–H 0,98 Å), NO₃⁻ datar 120° (N–O 1,25 Å).",
        en: "Coordinate-computed geometry: bent H₂O 104.5° (O–H 0.96 Å), trigonal pyramidal H₃O⁺ 113.0° (O–H 0.98 Å), planar NO₃⁻ 120° (N–O 1.25 Å).",
      },
    ],
    stages: [
      {
        id: "ar2-ws-s1",
        timeSeconds: 0,
        label: { id: "1. Reaktan Mendekat (0–4 dtk)", en: "1. Reactants Approach (0–4 s)" },
        description: {
          id: "HNO₃ (H terikat kovalen biru muda pada O) mendekati molekul air H₂O (sudut 104,5°).",
          en: "HNO₃ (pale-blue covalent H on O) approaches bent H₂O (104.5°).",
        },
        cameraOrbit: "0deg 74deg 0.46m",
        cameraTarget: "0m 0.09m 0m",
        cameraLabel: { id: "Utuh", en: "Overview" },
      },
      {
        id: "ar2-ws-s2",
        timeSeconds: 5,
        label: { id: "2. Transfer Proton H⁺ (4–9 dtk)", en: "2. Proton H⁺ Transfer (4–9 s)" },
        description: {
          id: "Ikatan O–H putus; proton H⁺ (oranye) berpindah dari donor (HNO₃) ke akseptor (H₂O).",
          en: "The O–H bond breaks; orange H⁺ transfers from donor (HNO₃) to acceptor (H₂O).",
        },
        cameraOrbit: "0deg 76deg 0.34m",
        cameraTarget: "0m 0.095m 0m",
        cameraLabel: { id: "Zoom Transfer", en: "Zoom Transfer" },
      },
      {
        id: "ar2-ws-s3",
        timeSeconds: 11,
        label: { id: "3. Pasangan Konjugat (9–16 dtk)", en: "3. Conjugate Pairs (9–16 s)" },
        description: {
          id: "Terbentuk basa konjugat NO₃⁻ (segitiga datar 120°) dan asam konjugat H₃O⁺ (piramida trigonal 113°).",
          en: "Conjugate base NO₃⁻ (120° planar) and conjugate acid H₃O⁺ (113° trigonal pyramidal) separate.",
        },
        cameraOrbit: "18deg 70deg 0.38m",
        cameraTarget: "0.08m 0.09m 0m",
        cameraLabel: { id: "Zoom H₃O⁺", en: "Zoom H₃O⁺" },
      },
    ],
    atomLegend: [
      { symbol: "H⁺", color: "#ff660f", label: { id: "Proton yang ditransfer (H⁺)", en: "Transferred Proton (H⁺)" } },
      { symbol: "H", color: "#b8dcf9", label: { id: "H terikat kovalen", en: "Covalently bonded H" } },
      { symbol: "N", color: "#2e6bf2", label: { id: "Nitrogen (N)", en: "Nitrogen (N)" } },
      { symbol: "O (HNO₃)", color: "#e0292e", label: { id: "Oksigen pada HNO₃", en: "Oxygen in HNO₃" } },
      { symbol: "O (H₂O)", color: "#1aa8d9", label: { id: "Oksigen pada H₂O / H₃O⁺", en: "Oxygen in H₂O / H₃O⁺" } },
    ],
    quickCheck: CHEMISTRY_MODULES[1].quickCheck,
  },
  {
    id: "ar3",
    code: "AR 3",
    shortTitle: {
      id: "CaCO₃ + 3 Asam",
      en: "CaCO₃ + 3 Acids",
    },
    title: {
      id: "Reaksi CaCO₃ + 3 Asam (Laju vs Jumlah & Lapisan Submikro)",
      en: "CaCO₃ + 3 Acids (Rate vs Amount & Submicroscopic Layer)",
    },
    subtitle: {
      id: "Bandingkan H₂SO₄, HNO₃, dan CH₃COOH 0,1 M + 1 g CaCO₃: bedakan LAJU pembentukan CO₂ dari pereaksi pembatas.",
      en: "Compare 0.1 M H₂SO₄, HNO₃, and CH₃COOH + 1 g CaCO₃: distinguish CO₂ formation RATE from limiting reagent.",
    },
    durationSeconds: 20,
    glbPath: "/models/worksheet/ar3_worksheet.glb",
    usdzPath: "/models/worksheet/ar3_worksheet.usdz",
    cameraOrbit: "0deg 76deg 0.78m",
    cameraTarget: "0m 0.10m 0m",
    macro: {
      id: "Pada 0,1 M, tabung H₂SO₄ dan HNO₃ menghasilkan gelembung gas CO₂ jauh lebih cepat daripada CH₃COOH. Karena 1 g CaCO₃ (≈0,01 mol) berlebih dibanding volume kecil asam 0,1 M, sebagian padatan CaCO₃ tetap tersisa di semua tabung saat asam habis.",
      en: "At 0.1 M, H₂SO₄ and HNO₃ evolve CO₂ bubbles much faster than CH₃COOH. Because 1 g CaCO₃ (≈0.01 mol) is in excess relative to small volumes of 0.1 M acid, solid CaCO₃ remains in all tubes when acid is consumed.",
    },
    submicro: {
      id: "Ion H⁺ (oranye) menumbuk permukaan CaCO₃ membentuk ion Ca²⁺ (toska), molekul air H₂O bengkok (104,5°), dan molekul gas CO₂ linear (O=C=O, 180°) yang naik sebagai gelembung. Asam kuat menyediakan konsentrasi H⁺ awal jauh lebih tinggi sehingga laju tumbukan lebih cepat.",
      en: "Orange H⁺ ions collide with CaCO₃ to produce teal Ca²⁺ ions, bent H₂O (104.5°), and linear CO₂ (O=C=O, 180°) rising inside bubbles. Strong acids supply higher initial [H⁺], driving faster collision rates.",
    },
    symbolicEquations: [
      "CaCO₃(s) + 2 H⁺(aq) → Ca²⁺(aq) + H₂O(l) + CO₂(g)↑",
      "CaCO₃(s) + H₂SO₄(aq) → CaSO₄(s/aq) + H₂O(l) + CO₂(g)↑",
      "CaCO₃(s) + 2 HNO₃(aq) → Ca(NO₃)₂(aq) + H₂O(l) + CO₂(g)↑",
      "CaCO₃(s) + 2 CH₃COOH(aq) → Ca(CH₃COO)₂(aq) + H₂O(l) + CO₂(g)↑",
    ],
    notes: [
      {
        id: "Koreksi miskonsepsi: Asam 0,1 M adalah pereaksi pembatas (bukan CaCO₃ 1 g). Asam kuat bereaksi lebih CEPAT, tetapi JUMLAH total CO₂ akan sama jika mol H⁺ ekuivalen (H₂SO₄ diprotik punya mol H⁺ hingga 2× monoprotik pada volume & molaritas sama).",
        en: "Misconception fix: 0.1 M acid is the limiting reagent (not 1 g CaCO₃). Strong acids react FASTER, whereas total CO₂ AMOUNT is equal for equivalent moles of H⁺ (diprotic H₂SO₄ supplies up to 2× H⁺ moles at equal volume & molarity).",
      },
      {
        id: "Catatan H₂SO₄ + CaCO₃: garam CaSO₄ kurang larut dalam air sehingga dapat membentuk lapisan tipis pada permukaan padatan CaCO₃ yang memperlambat reaksi lanjutan.",
        en: "H₂SO₄ + CaCO₃ note: sparingly soluble CaSO₄ can form a thin surface crust on CaCO₃ that slows further reaction.",
      },
    ],
    stages: [
      {
        id: "ar3-ws-s1",
        timeSeconds: 0,
        label: { id: "1. Tumbukan Awal H⁺ (0–4 dtk)", en: "1. Initial H⁺ Collisions (0–4 s)" },
        description: {
          id: "Ion H⁺ bebas di H₂SO₄ & HNO₃ jauh lebih padat dibanding CH₃COOH sehingga langsung menumbuk CaCO₃.",
          en: "Free H⁺ ions in H₂SO₄ & HNO₃ are far denser than in CH₃COOH and immediately collide with CaCO₃.",
        },
        cameraOrbit: "0deg 76deg 0.78m",
        cameraTarget: "0m 0.10m 0m",
        cameraLabel: { id: "3 Tabung", en: "3 Tubes" },
      },
      {
        id: "ar3-ws-s2",
        timeSeconds: 6,
        label: { id: "2. Laju CO₂ & Ion Ca²⁺ (4–14 dtk)", en: "2. CO₂ Rate & Ca²⁺ Release (4–14 s)" },
        description: {
          id: "Molekul CO₂ (linear) naik deras di H₂SO₄ & HNO₃, sedangkan di CH₃COOH pelan. Ion Ca²⁺ & H₂O terbentuk.",
          en: "Linear CO₂ molecules rise rapidly in H₂SO₄ & HNO₃, slowly in CH₃COOH; Ca²⁺ & H₂O enter solution.",
        },
        cameraOrbit: "0deg 78deg 0.38m",
        cameraTarget: "0m 0.08m 0m",
        cameraLabel: { id: "Zoom HNO₃", en: "Zoom HNO₃" },
      },
      {
        id: "ar3-ws-s3",
        timeSeconds: 14,
        label: { id: "3. Pereaksi Pembatas & CaSO₄ (14–20 dtk)", en: "3. Limiting Reagent & CaSO₄ (14–20 s)" },
        description: {
          id: "Asam habis sebagai pereaksi pembatas sehingga CaCO₃ masih tersisa. Pada H₂SO₄ muncul lapisan tipis CaSO₄.",
          en: "Acid is consumed as the limiting reagent so excess CaCO₃ remains; a thin CaSO₄ crust forms in H₂SO₄.",
        },
        cameraOrbit: "-10deg 78deg 0.38m",
        cameraTarget: "-0.20m 0.06m 0m",
        cameraLabel: { id: "Zoom H₂SO₄", en: "Zoom H₂SO₄" },
      },
    ],
    atomLegend: [
      { symbol: "H⁺", color: "#ff660f", label: { id: "Ion Hidrogen (H⁺)", en: "Hydrogen Ion (H⁺)" } },
      { symbol: "Ca²⁺", color: "#33c7b8", label: { id: "Ion Kalsium (Ca²⁺)", en: "Calcium Ion (Ca²⁺)" } },
      { symbol: "CO₂", color: "#d6f5ff", label: { id: "Gelembung & molekul CO₂ (O=C=O)", en: "CO₂ bubbles & molecules (O=C=O)" } },
      { symbol: "H₂O", color: "#1aa8d9", label: { id: "Molekul Air (H₂O)", en: "Water molecule (H₂O)" } },
      { symbol: "CaCO₃", color: "#edeae0", label: { id: "Padatan CaCO₃ (berlebih)", en: "Solid CaCO₃ (excess)" } },
    ],
    quickCheck: CHEMISTRY_MODULES[2].quickCheck,
  },
  CLASSIC_AR4,
];
