"use client";

import { useEffect, useRef, useState } from "react";
import {
  Camera,
  CameraOff,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Smartphone,
  ZoomIn,
} from "lucide-react";
import type { ChemistryModule, Lang } from "@/data/modules";
import type { ModelViewerElement } from "@/types/model-viewer";
import { MoleculeCardsPanel } from "@/components/MoleculeCardsPanel";

interface WebARViewerProps {
  moduleData: ChemistryModule;
  lang: Lang;
}

export function WebARViewer({ moduleData, lang }: WebARViewerProps) {
  const viewerRef = useRef<ModelViewerElement | null>(null);
  const stageContainerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [mvReady, setMvReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [autoRotate, setAutoRotate] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(moduleData.durationSeconds);
  const [cameraMode, setCameraMode] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [displayMode, setDisplayMode] = useState<"ball-stick" | "space-filling">("ball-stick");
  const [playbackSpeed, setPlaybackSpeed] = useState<0.5 | 0.75 | 1>(1);
  const [activeCameraPreset, setActiveCameraPreset] = useState<string>("full");
  const pendingSeekRef = useRef<number | null>(null);

  // Client-only import of <model-viewer>
  useEffect(() => {
    let active = true;
    import("@google/model-viewer")
      .then(() => {
        if (active) setMvReady(true);
      })
      .catch(() => {
        if (active) setMvReady(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Reset playback state when switching modules
  useEffect(() => {
    setCurrentTime(0);
    setDuration(moduleData.durationSeconds);
    setIsPlaying(true);
    setDisplayMode("ball-stick");
    setActiveCameraPreset("full");
    pendingSeekRef.current = null;
    const el = viewerRef.current;
    if (el) {
      el.currentTime = 0;
      el.setAttribute("camera-orbit", moduleData.cameraOrbit);
      el.setAttribute("camera-target", moduleData.cameraTarget);
      el.setAttribute("field-of-view", "auto");
      el.play?.();
    }
  }, [moduleData.id, moduleData.durationSeconds, moduleData.cameraOrbit, moduleData.cameraTarget]);

  // Sync playback speed to model-viewer timeScale
  useEffect(() => {
    const el = viewerRef.current;
    if (el && mvReady) {
      el.timeScale = playbackSpeed;
    }
  }, [playbackSpeed, mvReady, displayMode, moduleData.id]);

  // Restore animation timestamp after toggling Bola-Batang <-> Ruang-Penuh
  useEffect(() => {
    const el = viewerRef.current;
    if (!el || !mvReady) return;
    const handleLoad = () => {
      el.timeScale = playbackSpeed;
      if (pendingSeekRef.current !== null) {
        el.currentTime = pendingSeekRef.current;
        setCurrentTime(pendingSeekRef.current);
        pendingSeekRef.current = null;
      }
    };
    el.addEventListener("load", handleLoad);
    return () => el.removeEventListener("load", handleLoad);
  }, [mvReady, displayMode, moduleData.id, playbackSpeed]);

  // Poll model-viewer currentTime smoothly for scrubber & stage highlight
  useEffect(() => {
    if (!mvReady) return;
    const interval = setInterval(() => {
      const el = viewerRef.current;
      if (!el) return;
      if (typeof el.duration === "number" && el.duration > 0) {
        setDuration(el.duration);
      }
      if (typeof el.currentTime === "number") {
        setCurrentTime(el.currentTime);
      }
      if (typeof el.paused === "boolean") {
        setIsPlaying(!el.paused);
      }
    }, 150);
    return () => clearInterval(interval);
  }, [mvReady]);

  // Manage webcam stream for "Mode Kamera" fallback
  useEffect(() => {
    if (!cameraMode) {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
      return;
    }

    let cancelled = false;
    const startCamera = async () => {
      setCameraError(null);
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch {
        if (!cancelled) {
          setCameraMode(false);
          setCameraError(
            lang === "id"
              ? "Kamera tidak dapat diakses. Pastikan izin kamera aktif dan halaman dibuka lewat HTTPS atau tab penuh."
              : "Camera unavailable. Please allow camera permission and open over HTTPS or a full browser tab."
          );
        }
      }
    };

    startCamera();
    return () => {
      cancelled = true;
    };
  }, [cameraMode, lang]);

  // Listen for native fullscreen exit
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const togglePlay = () => {
    const el = viewerRef.current;
    if (!el) return;
    if (el.paused) {
      el.play();
      setIsPlaying(true);
    } else {
      el.pause();
      setIsPlaying(false);
    }
  };

  const replayAnimation = () => {
    const el = viewerRef.current;
    if (!el) return;
    el.currentTime = 0;
    el.play();
    setCurrentTime(0);
    setIsPlaying(true);
  };

  const seekTo = (seconds: number) => {
    const el = viewerRef.current;
    if (!el) return;
    el.currentTime = seconds;
    setCurrentTime(seconds);
  };

  const handleZoomIn = () => {
    const el = viewerRef.current;
    if (!el) return;
    // Gently narrow camera-orbit radius or field-of-view
    el.setAttribute("field-of-view", "28deg");
  };

  const applyCameraPreset = (presetId: string, orbit: string, target: string) => {
    const el = viewerRef.current;
    setActiveCameraPreset(presetId);
    if (!el) return;
    el.setAttribute("camera-orbit", orbit);
    el.setAttribute("camera-target", target);
    el.setAttribute("field-of-view", "auto");
  };

  const handleResetCamera = () => {
    const el = viewerRef.current;
    setActiveCameraPreset("full");
    if (!el) return;
    el.setAttribute("camera-orbit", moduleData.cameraOrbit);
    el.setAttribute("camera-target", moduleData.cameraTarget);
    el.setAttribute("field-of-view", "auto");
    el.resetTurntableRotation?.();
  };

  const toggleFullscreen = async () => {
    const container = stageContainerRef.current;
    if (!container) return;
    if (!document.fullscreenElement) {
      try {
        await container.requestFullscreen();
      } catch {
        setIsFullscreen((prev) => !prev);
      }
    } else {
      await document.exitFullscreen();
    }
  };

  const handleActivateAR = async () => {
    const el = viewerRef.current;
    if (!el) return;
    // In AR, always ensure Ball-and-Stick mode so USDZ stays lightweight
    if (displayMode !== "ball-stick") {
      pendingSeekRef.current = currentTime;
      setDisplayMode("ball-stick");
    }
    try {
      await el.activateAR();
    } catch {
      // On desktop browsers without AR, model-viewer falls back cleanly; suggest Mode Kamera
      setCameraMode(true);
    }
  };

  const handleToggleDisplayMode = (nextMode: "ball-stick" | "space-filling") => {
    if (nextMode === displayMode) return;
    pendingSeekRef.current = viewerRef.current?.currentTime ?? currentTime;
    setDisplayMode(nextMode);
  };

  const activeGlbSrc =
    displayMode === "space-filling" && moduleData.spaceFillingGlbPath
      ? moduleData.spaceFillingGlbPath
      : moduleData.glbPath;

  const formatTime = (sec: number) => {
    const s = Math.max(0, Math.floor(sec));
    const mins = Math.floor(s / 60);
    const rem = s % 60;
    return `${mins}:${rem.toString().padStart(2, "0")}`;
  };

  // Determine which stage is currently active
  const activeStageIndex = moduleData.stages.reduce((acc, st, idx) => {
    return currentTime >= st.timeSeconds ? idx : acc;
  }, 0);

  const isAr1Worksheet = moduleData.id === "ar1" && moduleData.glbPath.includes("ar1_worksheet");
  const isAr2Worksheet = moduleData.id === "ar2" && moduleData.glbPath.includes("ar2_worksheet");
  const isAr3Worksheet = moduleData.id === "ar3" && moduleData.glbPath.includes("ar3_worksheet");

  // Live ion-pair counter & bulb intensity for AR 1 (web-only HUD & billboards, 28 s timeline)
  // UNIFIED FORMULA (identical to blender/generate_chemistry_ar.py & generate_worksheet_models.py):
  //   intensity = min(1, freeHPlus / 10)
  //   3D glow/halo scale = max(0.001, intensity)
  //   UI bulb percentage = Math.round(intensity * 100)
  const ar1Metrics = (() => {
    if (moduleData.id !== "ar1") return null;
    const t = currentTime;
    const strongIonTimes = [168, 182, 196, 210, 224, 238, 252, 266, 280, 294].map((f) => f / 24);
    const h2so4Times = [168, 180, 192, 204, 216, 228, 240, 252, 264, 264, 276, 282, 300, 318].map((f) => f / 24);
    const weakEvents: [number, number][] = [
      [192 / 24, 1],
      [252 / 24, 2],
      [426 / 24, 3],
      [452 / 24, 2],
      [510 / 24, 3],
      [536 / 24, 2],
      [576 / 24, 1],
      [588 / 24, 2],
    ];

    const h2so4HPlus = h2so4Times.filter((st) => t >= st).length;
    const strongPairs = strongIonTimes.filter((st) => t >= st).length;
    let weakPairs = 0;
    for (const [et, count] of weakEvents) {
      if (t >= et) weakPairs = count;
    }

    const h2so4Intensity = Math.min(1, h2so4HPlus / 10);
    const strongIntensity = strongPairs / 10;
    const weakIntensity = weakPairs / 10;
    const h2so4BulbPct = Math.round(h2so4Intensity * 100);
    const strongBulbPct = Math.round(strongIntensity * 100);
    const weakBulbPct = Math.round(weakIntensity * 100);
    const inEquilibrium = t >= 16;
    return { h2so4HPlus, h2so4BulbPct, strongPairs, weakPairs, strongBulbPct, weakBulbPct, inEquilibrium };
  })();

  // Live species counts for AR 4 (frame-synced to blender/generate_ar4_titration.py @ 24 fps)
  // Charge-balance invariant at every t: (h3o + na) - (no3 + oh) === 0
  const ar4Metrics = (() => {
    if (moduleData.id !== "ar4") return null;
    const t = currentTime;
    const enterTimes = [168 / 24, 212 / 24, 256 / 24, 300 / 24, 492 / 24, 528 / 24];
    const reactTimes = [192 / 24, 236 / 24, 280 / 24, 324 / 24];
    const na = enterTimes.filter((et) => t >= et).length;
    const done = reactTimes.filter((rt) => t >= rt).length;
    const h3o = 4 - done;
    const oh = na - done;
    const h2o = done * 2;
    const no3 = 4;

    if (t < 7) {
      return { stage: "A", colorLabel: { id: "Kuning (Asam)", en: "Yellow (Acid)" }, badgeClass: "bg-amber-100 text-amber-900", h3o, oh, h2o, na, no3, ind: "HIn (100%)" };
    }
    if (t < 15) {
      return { stage: "B", colorLabel: { id: "Kuning → Hijau", en: "Yellow → Green" }, badgeClass: "bg-lime-100 text-lime-900", h3o, oh, h2o, na, no3, ind: "HIn" };
    }
    if (t < 20) {
      return { stage: "C", colorLabel: { id: "Hijau (Ekuivalen, pH ≈ 7)", en: "Green (Equivalence, pH ≈ 7)" }, badgeClass: "bg-emerald-100 text-emerald-900", h3o, oh, h2o, na, no3, ind: "HIn : In⁻ (1:1)" };
    }
    const isBlueInOnly = t >= 524 / 24; // 21.833 s (0.25 s after Blue at 21.583 s)
    return {
      stage: "D",
      colorLabel: { id: "Biru (Basa Berlebih)", en: "Blue (Excess Base)" },
      badgeClass: "bg-blue-100 text-blue-900",
      h3o,
      oh,
      h2o,
      na,
      no3,
      ind: isBlueInOnly ? (lang === "id" ? "In⁻ (Biru)" : "In⁻ (Blue)") : "HIn : In⁻ (1:1)",
    };
  })();

  return (
    <div className="@container min-w-0 space-y-3 sm:space-y-4">
      <div
        ref={stageContainerRef}
        className={`relative w-full max-w-full overflow-hidden rounded-2xl border border-[#d5e2df] bg-gradient-to-b from-[#eaf4f2] to-[#f8fbfa] shadow-sm ${
          isFullscreen ? "fixed inset-0 z-50 h-dvh w-screen rounded-none" : "h-[340px] sm:h-[440px]"
        }`}
      >
        {/* Webcam fallback video layer behind model-viewer */}
        {cameraMode && (
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="absolute inset-0 h-full w-full object-cover"
          />
        )}

        {/* Top overlay bar: compact module badge + single-row camera/view actions */}
        <div className="pointer-events-none absolute inset-x-3 top-3 z-10 flex items-center justify-between gap-2">
          <div className="pointer-events-auto inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#d5e2df] bg-white/90 px-2.5 py-1 text-xs font-bold text-[#102a24] shadow-sm backdrop-blur">
            <span className="inline-block h-2 w-2 rounded-full bg-[#0d6e5c]" aria-hidden="true" />
            <span>{moduleData.code}</span>
          </div>

          <div className="pointer-events-auto flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setAutoRotate((v) => !v)}
              aria-pressed={autoRotate}
              aria-label={lang === "id" ? "Putar Otomatis" : "Auto Rotate"}
              title={lang === "id" ? "Putar Otomatis" : "Auto Rotate"}
              className={`compact-pill inline-flex h-9 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium shadow-sm backdrop-blur sm:px-3 ${
                autoRotate
                  ? "border-[#0d6e5c] bg-[#0d6e5c] text-white"
                  : "border-[#d5e2df] bg-white/90 text-[#102a24] hover:bg-white"
              }`}
            >
              <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">
                {lang === "id" ? "Putar" : "Rotate"}
              </span>
            </button>

            <button
              type="button"
              onClick={handleZoomIn}
              title={lang === "id" ? "Perbesar" : "Zoom In"}
              className="compact-pill inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#d5e2df] bg-white/90 text-[#102a24] shadow-sm backdrop-blur hover:bg-white"
              aria-label={lang === "id" ? "Perbesar model" : "Zoom in model"}
            >
              <ZoomIn className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={handleResetCamera}
              title={lang === "id" ? "Reset Kamera" : "Reset Camera"}
              className="compact-pill inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#d5e2df] bg-white/90 text-[#102a24] shadow-sm backdrop-blur hover:bg-white"
              aria-label={lang === "id" ? "Reset kamera" : "Reset camera"}
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={
                isFullscreen
                  ? lang === "id"
                    ? "Keluar layar penuh"
                    : "Exit fullscreen"
                  : lang === "id"
                    ? "Layar penuh"
                    : "Fullscreen"
              }
              className="compact-pill inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#d5e2df] bg-white/90 text-[#102a24] shadow-sm backdrop-blur hover:bg-white"
            >
              {isFullscreen ? (
                <Minimize2 className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Maximize2 className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Camera fallback disclaimer banner */}
        {cameraMode && (
          <div className="pointer-events-none absolute inset-x-3 bottom-16 z-10 flex justify-center">
            <p className="rounded-full bg-black/65 px-3 py-1 text-center text-[11px] text-white backdrop-blur">
              {lang === "id"
                ? "Mode Kamera aktif — model melayang di depan kamera (fallback HP tanpa ARCore)."
                : "Camera Mode active — 3D overlay fallback for devices without ARCore/WebXR."}
            </p>
          </div>
        )}

        {/* 3D WebAR Canvas */}
        {mvReady ? (
          <model-viewer
            ref={(node) => {
              viewerRef.current = node;
            }}
            src={activeGlbSrc}
            ios-src={moduleData.usdzPath}
            alt={moduleData.title[lang]}
            ar
            ar-modes="webxr scene-viewer quick-look"
            ar-scale="auto"
            camera-controls
            autoplay
            auto-rotate={autoRotate ? "" : undefined}
            shadow-intensity="1"
            exposure="1.05"
            camera-orbit={moduleData.cameraOrbit}
            camera-target={moduleData.cameraTarget}
            touch-action="pan-y"
          >
            {moduleData.id === "ar1" && ar1Metrics && !isAr1Worksheet && (
              <>
                {/* Electrode polarity billboards */}
                <div
                  slot="hotspot-elec-lp"
                  data-position="-0.229 0.200 0"
                  data-normal="0 0 1"
                  className="pointer-events-none rounded-full bg-rose-600/90 px-1.5 py-0.5 text-[10px] font-bold text-white shadow"
                >
                  +
                </div>
                <div
                  slot="hotspot-elec-ln"
                  data-position="-0.081 0.200 0"
                  data-normal="0 0 1"
                  className="pointer-events-none rounded-full bg-blue-600/90 px-1.5 py-0.5 text-[10px] font-bold text-white shadow"
                >
                  −
                </div>
                <div
                  slot="hotspot-elec-rp"
                  data-position="0.081 0.200 0"
                  data-normal="0 0 1"
                  className="pointer-events-none rounded-full bg-rose-600/90 px-1.5 py-0.5 text-[10px] font-bold text-white shadow"
                >
                  +
                </div>
                <div
                  slot="hotspot-elec-rn"
                  data-position="0.229 0.200 0"
                  data-normal="0 0 1"
                  className="pointer-events-none rounded-full bg-blue-600/90 px-1.5 py-0.5 text-[10px] font-bold text-white shadow"
                >
                  −
                </div>

                {/* Molecule / Charge billboards (distinct keys + display toggle so model-viewer keeps all slots mounted) */}
                <div
                  key="hotspot-mol-left"
                  slot="hotspot-mol-left"
                  data-position="-0.155 0.115 0.098"
                  data-normal="0 0 1"
                  style={{ display: currentTime >= 7 ? "none" : "inline-block" }}
                  className="pointer-events-none rounded-full border border-rose-200 bg-white/95 px-2 py-0.5 text-[10px] font-bold text-rose-800 shadow-sm"
                >
                  {lang === "id" ? "10 molekul HNO₃" : "10 HNO₃ molecules"}
                </div>
                <div
                  key="hotspot-mol-right"
                  slot="hotspot-mol-right"
                  data-position="0.155 0.115 0.098"
                  data-normal="0 0 1"
                  style={{ display: currentTime >= 7 ? "none" : "inline-block" }}
                  className="pointer-events-none rounded-full border border-emerald-200 bg-white/95 px-2 py-0.5 text-[10px] font-bold text-emerald-800 shadow-sm"
                >
                  {lang === "id" ? "10 molekul CH₃COOH" : "10 CH₃COOH molecules"}
                </div>
                <div
                  key="hotspot-charge-no3"
                  slot="hotspot-charge-no3"
                  data-position="-0.205 0.090 0.04"
                  data-normal="0 0 1"
                  style={{ display: currentTime < 7 ? "none" : "inline-block" }}
                  className="pointer-events-none rounded-full border border-blue-200 bg-white/95 px-2 py-0.5 text-[10px] font-bold text-blue-800 shadow-sm"
                >
                  NO₃⁻
                </div>
                <div
                  key="hotspot-charge-hl"
                  slot="hotspot-charge-hl"
                  data-position="-0.105 0.100 0.04"
                  data-normal="0 0 1"
                  style={{ display: currentTime < 7 ? "none" : "inline-block" }}
                  className="pointer-events-none rounded-full border border-orange-300 bg-orange-50/95 px-2 py-0.5 text-[10px] font-bold text-orange-700 shadow-sm"
                >
                  H⁺ (H₃O⁺)
                </div>
                <div
                  key="hotspot-charge-ac"
                  slot="hotspot-charge-ac"
                  data-position="0.105 0.090 0.04"
                  data-normal="0 0 1"
                  style={{ display: currentTime < 7 ? "none" : "inline-block" }}
                  className="pointer-events-none rounded-full border border-slate-300 bg-white/95 px-2 py-0.5 text-[10px] font-bold text-slate-800 shadow-sm"
                >
                  CH₃COO⁻
                </div>
                <div
                  key="hotspot-charge-hr"
                  slot="hotspot-charge-hr"
                  data-position="0.205 0.100 0.04"
                  data-normal="0 0 1"
                  style={{ display: currentTime < 7 ? "none" : "inline-block" }}
                  className="pointer-events-none rounded-full border border-orange-300 bg-orange-50/95 px-2 py-0.5 text-[10px] font-bold text-orange-700 shadow-sm"
                >
                  H⁺ (H₃O⁺)
                </div>
              </>
            )}

            {isAr1Worksheet && (
              <>
                <div
                  key="ws-ar1-h2so4"
                  slot="hotspot-ws-h2so4"
                  data-position="-0.27 0.205 0.05"
                  data-normal="0 0 1"
                  className="pointer-events-none whitespace-nowrap rounded-full border border-amber-300 bg-amber-50/95 px-2 py-0.5 text-[10px] font-bold text-amber-900 shadow-sm"
                >
                  H₂SO₄
                </div>
                <div
                  key="ws-ar1-hno3"
                  slot="hotspot-ws-hno3"
                  data-position="0 0.205 0.05"
                  data-normal="0 0 1"
                  className="pointer-events-none whitespace-nowrap rounded-full border border-rose-200 bg-white/95 px-2 py-0.5 text-[10px] font-bold text-rose-800 shadow-sm"
                >
                  HNO₃
                </div>
                <div
                  key="ws-ar1-ch3cooh"
                  slot="hotspot-ws-ch3cooh"
                  data-position="0.27 0.205 0.05"
                  data-normal="0 0 1"
                  className="pointer-events-none whitespace-nowrap rounded-full border border-emerald-200 bg-white/95 px-2 py-0.5 text-[10px] font-bold text-emerald-800 shadow-sm"
                >
                  CH₃COOH
                </div>
              </>
            )}

            {isAr2Worksheet && (
              <>
                <div
                  key="ws-ar2-left"
                  slot="hotspot-ws-ar2-left"
                  data-position="-0.105 0.155 0"
                  data-normal="0 0 1"
                  className="pointer-events-none rounded-full border border-rose-200 bg-white/95 px-2 py-0.5 text-[10px] font-bold text-rose-800 shadow-sm"
                >
                  {currentTime < 8.8
                    ? lang === "id" ? "HNO₃ (Asam / Donor H⁺)" : "HNO₃ (Acid / H⁺ Donor)"
                    : lang === "id" ? "NO₃⁻ (Basa Konjugat)" : "NO₃⁻ (Conjugate Base)"}
                </div>
                <div
                  key="ws-ar2-right"
                  slot="hotspot-ws-ar2-right"
                  data-position="0.105 0.155 0"
                  data-normal="0 0 1"
                  className="pointer-events-none rounded-full border border-sky-200 bg-white/95 px-2 py-0.5 text-[10px] font-bold text-sky-800 shadow-sm"
                >
                  {currentTime < 8.8
                    ? lang === "id" ? "H₂O (Basa / Akseptor H⁺)" : "H₂O (Base / H⁺ Acceptor)"
                    : lang === "id" ? "H₃O⁺ (Asam Konjugat)" : "H₃O⁺ (Conjugate Acid)"}
                </div>
              </>
            )}

            {isAr3Worksheet && (
              <>
                <div
                  key="ws-ar3-h2so4"
                  slot="hotspot-ws-ar3-h2so4"
                  data-position="-0.20 0.235 0"
                  data-normal="0 0 1"
                  className="pointer-events-none rounded-full border border-amber-300 bg-amber-50/95 px-2 py-0.5 text-[10px] font-bold text-amber-900 shadow-sm"
                >
                  H₂SO₄
                </div>
                <div
                  key="ws-ar3-hno3"
                  slot="hotspot-ws-ar3-hno3"
                  data-position="0 0.235 0"
                  data-normal="0 0 1"
                  className="pointer-events-none rounded-full border border-rose-200 bg-white/95 px-2 py-0.5 text-[10px] font-bold text-rose-800 shadow-sm"
                >
                  HNO₃
                </div>
                <div
                  key="ws-ar3-ch3cooh"
                  slot="hotspot-ws-ar3-ch3cooh"
                  data-position="0.20 0.235 0"
                  data-normal="0 0 1"
                  className="pointer-events-none rounded-full border border-emerald-200 bg-white/95 px-2 py-0.5 text-[10px] font-bold text-emerald-800 shadow-sm"
                >
                  CH₃COOH
                </div>
              </>
            )}
          </model-viewer>
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-[#4a6660]">
            {lang === "id" ? "Memuat penampil 3D WebAR..." : "Loading 3D WebAR viewer..."}
          </div>
        )}

        {/* Primary Launch AR CTA at bottom-right */}
        <div className="pointer-events-none absolute inset-x-3 bottom-3 z-10 flex items-center justify-end gap-2 sm:justify-between">
          <span className="hidden rounded-lg bg-white/85 px-2.5 py-1 text-[11px] text-[#4a6660] backdrop-blur sm:inline-block">
            {lang === "id"
              ? "Seret untuk memutar · Cubit untuk zoom"
              : "Drag to orbit · Pinch to zoom"}
          </span>

          <button
            type="button"
            onClick={handleActivateAR}
            className="pointer-events-auto inline-flex min-h-[40px] items-center gap-2 rounded-full bg-[#0d6e5c] px-4 py-2 text-xs font-semibold whitespace-nowrap text-white shadow-md hover:bg-[#095446]"
          >
            <Smartphone className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="sm:hidden">{lang === "id" ? "Lihat di AR" : "View in AR"}</span>
            <span className="hidden sm:inline">
              {lang === "id" ? "Lihat di AR (Android / iOS)" : "View in AR (Android / iOS)"}
            </span>
          </button>
        </div>
      </div>

      {/* Viewer mode & camera mode bar (outside canvas so 3D view stays unobstructed) */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#d5e2df] bg-white px-3 py-2 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          {moduleData.spaceFillingGlbPath && (
            <div
              role="group"
              aria-label={lang === "id" ? "Mode tampilan molekul" : "Molecular display mode"}
              className="inline-flex min-h-[36px] items-center rounded-full border border-[#d5e2df] bg-[#f4f7f6] p-0.5"
            >
              <button
                type="button"
                onClick={() => handleToggleDisplayMode("ball-stick")}
                aria-pressed={displayMode === "ball-stick"}
                className={`compact-pill rounded-full px-3 py-1 text-xs font-semibold transition ${
                  displayMode === "ball-stick"
                    ? "bg-[#0d6e5c] text-white shadow-xs"
                    : "text-[#4a6660] hover:text-[#102a24]"
                }`}
              >
                {lang === "id" ? "Bola-Batang" : "Ball-Stick"}
              </button>
              <button
                type="button"
                onClick={() => handleToggleDisplayMode("space-filling")}
                aria-pressed={displayMode === "space-filling"}
                className={`compact-pill rounded-full px-3 py-1 text-xs font-semibold transition ${
                  displayMode === "space-filling"
                    ? "bg-[#0d6e5c] text-white shadow-xs"
                    : "text-[#4a6660] hover:text-[#102a24]"
                }`}
              >
                {lang === "id" ? "Ruang-Penuh" : "Space-Fill"}
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setCameraMode((v) => !v)}
            aria-pressed={cameraMode}
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition ${
              cameraMode
                ? "border-[#0d6e5c] bg-[#0d6e5c] text-white"
                : "border-[#d5e2df] bg-[#f8fbfa] text-[#102a24] hover:bg-[#e6f4f1]"
            }`}
          >
            {cameraMode ? (
              <CameraOff className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Camera className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{lang === "id" ? "Mode Kamera" : "Camera Mode"}</span>
          </button>
        </div>

        <span className="text-[11px] text-[#4a6660] sm:hidden">
          {lang === "id" ? "Seret putar · Cubit zoom" : "Drag orbit · Pinch zoom"}
        </span>
      </div>

      {cameraError && (
        <div
          role="alert"
          className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs text-amber-900"
        >
          {cameraError}
        </div>
      )}

      {/* Live Web-Only Ion Pair Counter & Bulb Intensity HUD for AR 1 */}
      {ar1Metrics && (
        <div
          aria-live="polite"
          className={`grid gap-2.5 ${isAr1Worksheet ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}
        >
          {isAr1Worksheet && (
            <div className="rounded-2xl border border-amber-300 bg-white p-3 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-amber-900">
                  {lang === "id" ? "H₂SO₄ (Asam Kuat Diprotik)" : "H₂SO₄ (Diprotic Strong)"}
                </span>
                <span className="shrink-0 whitespace-nowrap rounded-full bg-amber-100 px-2 py-0.5 font-mono text-[11px] font-bold text-amber-900">
                  {lang === "id" ? `Bohlam: ${ar1Metrics.h2so4BulbPct}%` : `Bulb: ${ar1Metrics.h2so4BulbPct}%`}
                </span>
              </div>
              <div className="mt-1.5 flex items-baseline justify-between">
                <span className="text-xs text-[#4a6660]">
                  {lang === "id" ? "Ion H⁺ bebas:" : "Free H⁺ ions:"}
                </span>
                <span className="font-mono text-base font-bold text-[#102a24]">
                  {ar1Metrics.h2so4HPlus} / 10 mol
                </span>
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-amber-100">
                <div
                  className="h-full bg-amber-500 transition-all duration-150"
                  style={{ width: `${ar1Metrics.h2so4BulbPct}%` }}
                />
              </div>
            </div>
          )}
          <div className="rounded-2xl border border-rose-200 bg-white p-3 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-rose-800">
                {lang === "id" ? "HNO₃ (Asam Kuat)" : "HNO₃ (Strong Acid)"}
              </span>
              <span className="shrink-0 whitespace-nowrap rounded-full bg-rose-100 px-2 py-0.5 font-mono text-[11px] font-bold text-rose-900">
                {lang === "id" ? `Bohlam: ${ar1Metrics.strongBulbPct}%` : `Bulb: ${ar1Metrics.strongBulbPct}%`}
              </span>
            </div>
            <div className="mt-1.5 flex items-baseline justify-between">
              <span className="text-xs text-[#4a6660]">
                {lang === "id" ? "Pasangan ion bebas:" : "Free ion pairs:"}
              </span>
              <span className="font-mono text-base font-bold text-[#102a24]">
                {ar1Metrics.strongPairs} / 10
              </span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-rose-100">
              <div
                className="h-full bg-rose-600 transition-all duration-150"
                style={{ width: `${ar1Metrics.strongBulbPct}%` }}
              />
            </div>
          </div>

          <div className="rounded-2xl border border-emerald-200 bg-white p-3 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-emerald-800">
                {lang === "id" ? "CH₃COOH (Asam Lemah)" : "CH₃COOH (Weak Acid)"}
              </span>
              <span className="shrink-0 whitespace-nowrap rounded-full bg-emerald-100 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-900">
                {lang === "id" ? `Bohlam: ${ar1Metrics.weakBulbPct}%` : `Bulb: ${ar1Metrics.weakBulbPct}%`}
              </span>
            </div>
            <div className="mt-1.5 flex items-baseline justify-between gap-2">
              <span className="text-xs text-[#4a6660]">
                {lang === "id" ? "Pasangan ion bebas:" : "Free ion pairs:"}
              </span>
              <div className="flex items-center gap-1.5">
                {ar1Metrics.inEquilibrium && (
                  <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">
                    {lang === "id" ? "⇌ Kesetimbangan" : "⇌ Equilibrium"}
                  </span>
                )}
                <span className="font-mono text-base font-bold text-[#102a24]">
                  {ar1Metrics.weakPairs} / 10
                </span>
              </div>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-emerald-100">
              <div
                className="h-full bg-emerald-600 transition-all duration-150"
                style={{ width: `${ar1Metrics.weakBulbPct}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Live Species Status HUD for AR 4 */}
      {ar4Metrics && (
        <div
          aria-live="polite"
          className="rounded-2xl border border-[#d5e2df] bg-white p-3 shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#102a24]">
              {lang === "id"
                ? `Tahap ${ar4Metrics.stage} · Komposisi Spesies Molekul`
                : `Stage ${ar4Metrics.stage} · Molecular Species Count`}
            </span>
            <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${ar4Metrics.badgeClass}`}>
              {ar4Metrics.colorLabel[lang]}
            </span>
          </div>
          <div className="mt-2 grid grid-cols-3 gap-2 text-center text-xs sm:grid-cols-6">
            <div className="rounded-lg bg-[#f8fbfa] px-2 py-1.5">
              <div className="font-bold text-orange-700">H₃O⁺</div>
              <div className="font-mono font-bold text-[#102a24]">{ar4Metrics.h3o}</div>
            </div>
            <div className="rounded-lg bg-[#f8fbfa] px-2 py-1.5">
              <div className="font-bold text-emerald-700">OH⁻</div>
              <div className="font-mono font-bold text-[#102a24]">{ar4Metrics.oh}</div>
            </div>
            <div className="rounded-lg bg-[#f8fbfa] px-2 py-1.5">
              <div className="font-bold text-sky-700">H₂O</div>
              <div className="font-mono font-bold text-[#102a24]">{ar4Metrics.h2o}</div>
            </div>
            <div className="rounded-lg bg-[#f8fbfa] px-2 py-1.5">
              <div className="font-bold text-purple-700">Na⁺</div>
              <div className="font-mono font-bold text-[#102a24]">{ar4Metrics.na}</div>
            </div>
            <div className="rounded-lg bg-[#f8fbfa] px-2 py-1.5">
              <div className="font-bold text-blue-700">NO₃⁻</div>
              <div className="font-mono font-bold text-[#102a24]">{ar4Metrics.no3}</div>
            </div>
            <div className="rounded-lg bg-[#f8fbfa] px-2 py-1.5">
              <div className="font-bold text-amber-700">BTB</div>
              <div className="font-mono text-[11px] font-bold text-[#102a24]">{ar4Metrics.ind}</div>
            </div>
          </div>
        </div>
      )}

      {/* Per-Stage Camera Zoom Presets (when defined on stages) */}
      {moduleData.stages.some((st) => st.cameraOrbit && st.cameraTarget) && (
        <div
          role="group"
          aria-label={lang === "id" ? "Preset kamera per tahap" : "Per-stage camera presets"}
          className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-[#d5e2df] bg-white px-3 py-2 shadow-sm"
        >
          <span className="mr-1 text-[11px] font-bold tracking-wide text-[#4a6660] uppercase">
            {lang === "id" ? "Kamera:" : "Camera:"}
          </span>
          <button
            type="button"
            onClick={handleResetCamera}
            aria-pressed={activeCameraPreset === "full"}
            className={`compact-pill min-h-[34px] rounded-full px-3 py-1 text-xs font-semibold transition ${
              activeCameraPreset === "full"
                ? "bg-[#0d6e5c] text-white"
                : "border border-[#d5e2df] bg-[#f8fbfa] text-[#102a24] hover:bg-[#e6f4f1]"
            }`}
          >
            {lang === "id" ? "Utuh" : "Full View"}
          </button>
          {moduleData.stages.map((st) =>
            st.cameraOrbit && st.cameraTarget ? (
              <button
                key={`cam-${st.id}`}
                type="button"
                onClick={() => {
                  seekTo(st.timeSeconds);
                  applyCameraPreset(st.id, st.cameraOrbit!, st.cameraTarget!);
                }}
                aria-pressed={activeCameraPreset === st.id}
                className={`compact-pill min-h-[34px] rounded-full px-3 py-1 text-xs font-semibold transition ${
                  activeCameraPreset === st.id
                    ? "bg-[#0d6e5c] text-white"
                    : "border border-[#d5e2df] bg-[#f8fbfa] text-[#102a24] hover:bg-[#e6f4f1]"
                }`}
              >
                {st.cameraLabel ? st.cameraLabel[lang] : st.label[lang]}
              </button>
            ) : null
          )}
        </div>
      )}

      {/* Animation Scrubber & Playback Bar */}
      <div className="rounded-2xl border border-[#d5e2df] bg-white p-3.5 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={togglePlay}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0d6e5c] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#095446]"
          >
            {isPlaying ? (
              <Pause className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{isPlaying ? (lang === "id" ? "Jeda" : "Pause") : lang === "id" ? "Putar" : "Play"}</span>
          </button>

          <button
            type="button"
            onClick={replayAnimation}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#d5e2df] bg-[#f4f7f6] px-3 py-1.5 text-xs font-medium text-[#102a24] hover:bg-[#e6f4f1]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{lang === "id" ? "Ulangi" : "Replay"}</span>
          </button>

          <div
            role="group"
            aria-label={lang === "id" ? "Kecepatan animasi" : "Playback speed"}
            className="inline-flex rounded-lg border border-[#d5e2df] bg-[#f4f7f6] p-0.5"
          >
            {([0.5, 0.75, 1] as const).map((spd) => (
              <button
                key={spd}
                type="button"
                onClick={() => setPlaybackSpeed(spd)}
                aria-pressed={playbackSpeed === spd}
                className={`compact-pill rounded-md px-2.5 py-1.5 font-mono text-[11px] font-bold transition ${
                  playbackSpeed === spd
                    ? "bg-[#0d6e5c] text-white"
                    : "text-[#4a6660] hover:text-[#102a24]"
                }`}
              >
                {spd}×
              </button>
            ))}
          </div>

          <div className="flex min-w-[160px] flex-1 items-center gap-2.5">
            <label htmlFor="anim-scrubber" className="sr-only">
              {lang === "id" ? "Garis waktu animasi" : "Animation timeline"}
            </label>
            <input
              id="anim-scrubber"
              type="range"
              min={0}
              max={duration}
              step={0.1}
              value={Math.min(currentTime, duration)}
              onChange={(e) => seekTo(Number(e.target.value))}
              className="h-2 w-full cursor-pointer accent-[#0d6e5c]"
            />
            <span className="w-20 shrink-0 text-right font-mono text-xs text-[#4a6660]">
              {formatTime(currentTime)} / {formatTime(duration)}
            </span>
          </div>
        </div>

        {/* Clickable Process Stages ("Tahapan Proses") */}
        <div
          className={`mt-3 grid gap-2 ${
            moduleData.stages.length === 4
              ? "grid-cols-1 sm:grid-cols-2 @[720px]:grid-cols-4"
              : "grid-cols-1 sm:grid-cols-2 @[640px]:grid-cols-3"
          }`}
        >
          {moduleData.stages.map((stage, idx) => {
            const active = idx === activeStageIndex;
            return (
              <button
                key={stage.id}
                type="button"
                onClick={() => {
                  seekTo(stage.timeSeconds);
                  if (stage.cameraOrbit && stage.cameraTarget) {
                    applyCameraPreset(stage.id, stage.cameraOrbit, stage.cameraTarget);
                  }
                }}
                className={`rounded-xl border p-2.5 text-left transition ${
                  active
                    ? "border-[#0d6e5c] bg-[#e6f4f1]"
                    : "border-[#d5e2df] bg-[#f8fbfa] hover:bg-[#f4f7f6]"
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-bold text-[#0d6e5c]">
                    {stage.label[lang]}
                  </span>
                  <span className="font-mono text-[11px] text-[#4a6660]">
                    {formatTime(stage.timeSeconds)}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-snug text-[#4a6660]">
                  {stage.description[lang]}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Rotatable Stage-Synced Molecule Cards for AR 4 */}
      {moduleData.id === "ar4" && mvReady && (
        <MoleculeCardsPanel currentTime={currentTime} lang={lang} />
      )}

      {/* Atom / Ion Color Legend */}
      <div className="rounded-2xl border border-[#d5e2df] bg-white p-3.5 shadow-sm">
        <h3 className="text-xs font-bold tracking-wide text-[#4a6660] uppercase">
          {lang === "id" ? "Keterangan Warna Atom & Ion" : "Atom & Ion Color Legend"}
        </h3>
        <ul className="mt-2.5 flex flex-wrap gap-2.5">
          {moduleData.atomLegend.map((item) => (
            <li
              key={item.symbol}
              className="inline-flex items-center gap-2 rounded-full border border-[#d5e2df] bg-[#f8fbfa] px-3 py-1 text-xs"
            >
              <span
                className="inline-block h-3.5 w-3.5 rounded-full border border-black/15"
                style={{ backgroundColor: item.color }}
                aria-hidden="true"
              />
              <span className="font-bold text-[#102a24]">{item.symbol}</span>
              <span className="text-[#4a6660]">{item.label[lang]}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
