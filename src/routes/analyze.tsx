import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import {
  Upload,
  RefreshCw,
  ImageIcon,
  AlertTriangle,
  ShieldCheck,
  CheckCircle2,
  Camera,
  VideoOff,
  Printer,
  Info,
  ThermometerSnowflake,
  Clock,
  Award,
  Layers,
  BarChart3,
  FileText,
  ChevronLeft,
  ChevronRight,
  ScanLine,
} from "lucide-react";
import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from "recharts";
import { SEAFOOD_TYPES, type SeafoodTypeId, type FreshnessGrade } from "@/data/freshscan_taxonomy";
import {
  analyzeImage,
  InvalidSeafoodImageError,
  LOW_CONFIDENCE_THRESHOLD,
  type AnalyzeResult,
} from "@/lib/freshnessAnalyzer";
import { prepareImageForAnalysis, formatBytes } from "@/lib/imageResize";
import { Navbar, MobileBottomNav } from "@/components/layout";
import { SeafoodCategoryIcon } from "@/components/FreshScanIcons";
import { useTheme } from "@/hooks/use-theme";
import sampleFishImg from "@/assets/fish-sample.jpg";

export const Route = createFileRoute("/analyze")({
  validateSearch: (search: Record<string, unknown>): { type?: SeafoodTypeId } => {
    const valid: SeafoodTypeId[] = ["fish", "shrimp", "shellfish", "squid"];
    const t = search.type as SeafoodTypeId;
    return {
      type: valid.includes(t) ? t : undefined,
    };
  },
  head: () => ({
    meta: [
      { title: "ห้องสแกน AI · FreshScan" },
      {
        name: "description",
        content: "วิเคราะห์ความสดอาหารทะเลตามมาตรฐาน QIM รองรับกล้องสดและกราฟสถิติ",
      },
    ],
  }),
  component: AnalyzePage,
});

const GRADE_HEX: Record<FreshnessGrade, string> = {
  A: "#059669",
  B: "#0284C7",
  C: "#D97706",
  D: "#DC2626",
};

const GRADE_BOX_CLASS: Record<FreshnessGrade, string> = {
  A: "bg-emerald-50 border-emerald-200 text-emerald-900 dark:bg-emerald-950/40 dark:border-emerald-500/40 dark:text-emerald-200",
  B: "bg-sky-50 border-sky-200 text-sky-900 dark:bg-sky-950/40 dark:border-sky-500/40 dark:text-sky-200",
  C: "bg-amber-50 border-amber-200 text-amber-900 dark:bg-amber-950/40 dark:border-amber-500/40 dark:text-amber-200",
  D: "bg-red-50 border-red-200 text-red-900 dark:bg-red-950/40 dark:border-red-500/40 dark:text-red-200",
};

function AnalyzePage() {
  const search = Route.useSearch();
  const [type, setType] = useState<SeafoodTypeId>(search.type || "fish");
  const [image, setImage] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<"idle" | "compressing" | "analyzing" | "done" | "error">(
    "idle",
  );
  const [result, setResult] = useState<AnalyzeResult | null>(null);
  const [errorInfo, setErrorInfo] = useState<{ title: string; message: string } | null>(null);
  const [inputMode, setInputMode] = useState<"upload" | "camera">("upload");
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [mobilePanel, setMobilePanel] = useState<"input" | "result">("input");
  const [resultTab, setResultTab] = useState<"summary" | "criteria" | "charts">("summary");
  const [mobileCriteriaPage, setMobileCriteriaPage] = useState(0);
  const [resizeInfo, setResizeInfo] = useState<{
    wasResized: boolean;
    originalSize: number;
    finalSize: number;
    originalDimensions: { width: number; height: number };
    finalDimensions: { width: number; height: number };
  } | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const isMountedRef = useRef(true);
  const isCameraRequestedRef = useRef(false);
  const analysisRunIdRef = useRef(0);

  const stopCamera = () => {
    isCameraRequestedRef.current = false;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (isMountedRef.current) {
      setCameraActive(false);
    }
  };

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      analysisRunIdRef.current += 1;
      stopCamera();
    };
  }, []);

  const startCamera = async () => {
    setCameraError(null);
    stopCamera();
    isCameraRequestedRef.current = true;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
        audio: false,
      });
      if (!isMountedRef.current || !isCameraRequestedRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      if (isMountedRef.current && isCameraRequestedRef.current) {
        setCameraActive(true);
      }
    } catch (err: unknown) {
      if (!isMountedRef.current || !isCameraRequestedRef.current) return;
      const msg = err instanceof Error ? err.message : "เปิดกล้องไม่สำเร็จ";
      setCameraError(msg + " — กรุณาอนุญาตการใช้กล้อง");
      setCameraActive(false);
    }
  };

  const capturePhoto = async () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      async (blob) => {
        if (!blob || !isMountedRef.current) return;
        const capturedFile = new File([blob], `scan-${Date.now()}.jpg`, {
          type: "image/jpeg",
        });
        stopCamera();
        setInputMode("upload");
        await handleFile(capturedFile);
      },
      "image/jpeg",
      0.92,
    );
  };

  const handleFile = async (f?: File, overrideType?: SeafoodTypeId) => {
    const activeType = overrideType ?? type;
    if (!f || !activeType) return;
    const runId = ++analysisRunIdRef.current;
    setStatus("compressing");
    setResult(null);
    setErrorInfo(null);
    setResizeInfo(null);
    setMobilePanel("result");
    try {
      const prepared = await prepareImageForAnalysis(f);
      if (!isMountedRef.current || analysisRunIdRef.current !== runId) return;
      setFile(prepared.file);
      setImage(prepared.dataUrl);
      setResizeInfo({
        wasResized: prepared.wasResized,
        originalSize: prepared.originalSize,
        finalSize: prepared.finalSize,
        originalDimensions: prepared.originalDimensions,
        finalDimensions: prepared.finalDimensions,
      });
      setStatus("analyzing");
      const analyzed = await analyzeImage(activeType, prepared.file, {
        imageWasResized: prepared.wasResized,
      });
      if (!isMountedRef.current || analysisRunIdRef.current !== runId) return;
      setResult(analyzed);
      setResultTab("summary");
      setMobileCriteriaPage(0);
      setStatus("done");
    } catch (err) {
      if (!isMountedRef.current || analysisRunIdRef.current !== runId) return;
      setStatus("error");
      if (err instanceof InvalidSeafoodImageError) {
        setErrorInfo({ title: err.title, message: err.message });
      } else {
        setErrorInfo({
          title: "ไม่สามารถวิเคราะห์ภาพได้",
          message: "กรุณาอัปโหลดภาพ ปลา กุ้ง หมึก หรือหอย ที่คมชัด",
        });
      }
    }
  };

  const loadSample = async () => {
    const runId = ++analysisRunIdRef.current;
    try {
      setStatus("compressing");
      const resp = await fetch(sampleFishImg);
      const blob = await resp.blob();
      if (!isMountedRef.current || analysisRunIdRef.current !== runId) return;
      const sampleFile = new File([blob], "sample-mackerel.jpg", { type: "image/jpeg" });
      setType("fish");
      await handleFile(sampleFile, "fish");
    } catch {
      if (isMountedRef.current && analysisRunIdRef.current === runId) {
        setStatus("idle");
      }
    }
  };

  const reset = () => {
    analysisRunIdRef.current += 1;
    stopCamera();
    setImage(null);
    setFile(null);
    setResult(null);
    setErrorInfo(null);
    setResizeInfo(null);
    setStatus("idle");
    setMobilePanel("input");
  };

  const selectedType = SEAFOOD_TYPES.find((t) => t.id === type)!;

  return (
    <div className="print-allow h-[100dvh] w-full overflow-hidden flex flex-col bg-sky-aura text-[#0B1F3A] dark:text-slate-100">
      <Navbar activeRoute="/analyze" />

      <main className="print-allow flex-1 min-h-0 overflow-hidden px-3 py-2.5 sm:px-6 sm:py-4">
        <div className="animate-panel-in mx-auto max-w-7xl h-full flex flex-col gap-2.5 sm:gap-3.5 min-h-0">
          {/* Top Bar */}
          <div className="no-print shrink-0 flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs sm:text-sm font-bold flex items-center gap-1.5 truncate">
                <ScanLine className="size-4 text-sky-600 dark:text-sky-400 shrink-0" />
                <span>ห้องสแกน AI & กราฟสถิติ</span>
              </span>
              <button
                onClick={loadSample}
                className="px-2.5 py-1.5 rounded-lg border border-sky-200 dark:border-sky-500/30 bg-white dark:bg-[#0B1322] hover:bg-sky-50 dark:hover:bg-[#101F36] text-[11px] sm:text-xs font-medium text-sky-700 dark:text-sky-300 flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors"
              >
                <ImageIcon className="size-3.5" />
                <span>ภาพตัวอย่าง</span>
              </button>
            </div>

            <div className="grid grid-cols-4 gap-1.5 sm:gap-2.5">
              {SEAFOOD_TYPES.map((t) => {
                const active = type === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => {
                      setType(t.id);
                      if (file) handleFile(file, t.id);
                    }}
                    className={`px-2 py-1.5 sm:px-3 sm:py-2 rounded-xl border text-left flex items-center gap-2 cursor-pointer transition-all ${
                      active
                        ? "bg-gradient-to-r from-sky-600 to-sky-500 border-sky-500 text-white shadow-sm shadow-sky-500/25"
                        : "bg-white dark:bg-[#0B1322] border-sky-100 dark:border-sky-500/20 hover:border-sky-400"
                    }`}
                  >
                    <SeafoodCategoryIcon
                      type={t.id}
                      className={`size-4 shrink-0 ${
                        active ? "text-white" : "text-sky-600 dark:text-sky-400"
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="text-[11px] sm:text-xs font-semibold truncate leading-tight">
                        {t.labelTh.split("และ")[0]}
                      </div>
                      <div
                        className={`hidden sm:block text-[9px] truncate ${
                          active ? "text-sky-100" : "text-slate-500 dark:text-slate-400"
                        }`}
                      >
                        {t.standardDoc.split(" &")[0]}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Mobile 2-Panel Switch */}
            <div className="lg:hidden grid grid-cols-2 gap-1 p-1 rounded-xl bg-sky-100/80 dark:bg-[#0D182C] border border-sky-200 dark:border-sky-500/20">
              <button
                onClick={() => setMobilePanel("input")}
                className={`py-1.5 px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                  mobilePanel === "input"
                    ? "bg-white dark:bg-sky-600 text-[#0B1F3A] dark:text-white shadow-xs"
                    : "text-slate-600 dark:text-slate-400"
                }`}
              >
                <Camera className="size-3.5" />
                <span>1. นำเข้าภาพ</span>
              </button>
              <button
                onClick={() => setMobilePanel("result")}
                className={`py-1.5 px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                  mobilePanel === "result"
                    ? "bg-white dark:bg-sky-600 text-[#0B1F3A] dark:text-white shadow-xs"
                    : "text-slate-600 dark:text-slate-400"
                }`}
              >
                <BarChart3 className="size-3.5" />
                <span>2. ผลตรวจ{result ? ` (${result.grade})` : ""}</span>
              </button>
            </div>
          </div>

          {/* 2-Column Workspace */}
          <div className="flex-1 min-h-0 grid lg:grid-cols-12 gap-3 sm:gap-4">
            {/* LEFT PANEL */}
            <div
              className={`no-print lg:col-span-5 bg-white dark:bg-[#0B1322] border border-sky-100 dark:border-sky-500/20 rounded-2xl p-3 sm:p-4 flex-col justify-between gap-2.5 min-h-0 shadow-sm shadow-sky-900/5 ${
                mobilePanel === "input" ? "flex" : "hidden lg:flex"
              }`}
            >
              <div className="shrink-0 flex items-center justify-between gap-2">
                <span className="text-xs font-bold">ภาพตัวอย่าง</span>
                <div className="flex p-0.5 rounded-xl bg-sky-50 dark:bg-[#0D182C] border border-sky-100 dark:border-sky-500/20">
                  <button
                    onClick={() => {
                      stopCamera();
                      setInputMode("upload");
                    }}
                    className={`px-2.5 py-1 text-[11px] rounded-lg font-medium cursor-pointer transition-colors ${
                      inputMode === "upload"
                        ? "bg-sky-600 text-white"
                        : "text-slate-600 dark:text-slate-400"
                    }`}
                  >
                    อัปโหลด
                  </button>
                  <button
                    onClick={() => {
                      setInputMode("camera");
                      startCamera();
                    }}
                    className={`px-2.5 py-1 text-[11px] rounded-lg font-medium flex items-center gap-1 cursor-pointer transition-colors ${
                      inputMode === "camera"
                        ? "bg-sky-600 text-white"
                        : "text-slate-600 dark:text-slate-400"
                    }`}
                  >
                    <Camera className="size-3" />
                    <span>กล้องสด</span>
                  </button>
                </div>
              </div>

              {inputMode === "camera" ? (
                <div className="relative flex-1 min-h-0 rounded-xl overflow-hidden bg-slate-950 border border-sky-300 dark:border-sky-500/30 flex items-center justify-center">
                  <video
                    ref={videoRef}
                    playsInline
                    autoPlay
                    muted
                    className="size-full object-cover"
                  />
                  <div className="absolute inset-6 border border-sky-400/50 rounded-xl pointer-events-none flex flex-col justify-between p-2">
                    <div className="flex justify-between text-[10px] font-mono text-sky-300">
                      <span>QIM SCAN</span>
                      <span>HD</span>
                    </div>
                    <div className="text-center text-[10px] text-white bg-black/60 py-1 px-2 rounded-lg">
                      เล็งให้เห็นตา เหงือก หรือลำตัวชัดเจน
                    </div>
                  </div>

                  {cameraError && (
                    <div className="absolute inset-0 bg-white dark:bg-[#0B1322] p-4 flex flex-col items-center justify-center text-center">
                      <VideoOff className="size-8 text-amber-600 mb-2" />
                      <div className="text-xs font-semibold">{cameraError}</div>
                      <button
                        onClick={startCamera}
                        className="mt-3 px-3 py-1.5 rounded-lg bg-sky-600 text-white text-xs font-medium cursor-pointer"
                      >
                        ลองเปิดกล้องใหม่
                      </button>
                    </div>
                  )}

                  {cameraActive && (
                    <div className="absolute bottom-3 inset-x-0 flex justify-center">
                      <button
                        onClick={capturePhoto}
                        className="px-4 py-2 rounded-full bg-sky-500 hover:bg-sky-400 text-white text-xs font-bold shadow-lg shadow-sky-500/40 cursor-pointer transition-colors"
                      >
                        ถ่ายภาพเพื่อตรวจ
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    handleFile(e.dataTransfer.files?.[0]);
                  }}
                  onClick={() => inputRef.current?.click()}
                  className="relative flex-1 min-h-0 rounded-xl border-2 border-dashed border-sky-200 dark:border-sky-500/30 bg-sky-50/50 dark:bg-[#070D19] overflow-hidden flex items-center justify-center cursor-pointer hover:border-sky-400 transition-colors"
                >
                  {image ? (
                    <>
                      <img
                        src={image}
                        alt="Seafood sample"
                        className="size-full object-contain bg-slate-950"
                      />
                      {(status === "compressing" || status === "analyzing") && (
                        <div className="animate-scan-sweep absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-sky-400 to-transparent shadow-[0_0_16px_rgba(56,189,248,1)] pointer-events-none" />
                      )}
                    </>
                  ) : (
                    <div className="text-center px-4">
                      <div className="mx-auto size-11 rounded-xl bg-white dark:bg-[#0D182C] border border-sky-200 dark:border-sky-500/30 flex items-center justify-center text-sky-600 dark:text-sky-400 mb-2.5 shadow-sm">
                        <Upload className="size-5" />
                      </div>
                      <div className="text-xs sm:text-sm font-bold">
                        ลากรูปมาวาง หรือคลิกเลือกภาพ
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                        รองรับ JPEG, PNG, WebP
                      </div>
                    </div>
                  )}
                </div>
              )}

              <input
                ref={inputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  handleFile(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />

              <div className="shrink-0 space-y-2">
                <div className="flex gap-2">
                  <button
                    onClick={() => inputRef.current?.click()}
                    className="flex-1 py-2 px-3 rounded-xl bg-gradient-to-r from-sky-600 to-sky-500 hover:from-sky-500 hover:to-sky-400 text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm shadow-sky-500/20 cursor-pointer transition-all"
                  >
                    <ImageIcon className="size-3.5" />
                    <span>เลือกรูป</span>
                  </button>
                  {image && (
                    <button
                      onClick={reset}
                      className="px-3 py-2 rounded-xl border border-sky-200 dark:border-sky-500/30 bg-white dark:bg-[#0D182C] hover:bg-sky-50 dark:hover:bg-[#13223D] text-xs font-medium flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <RefreshCw className="size-3.5 text-sky-600 dark:text-sky-400" />
                      <span>ล้าง</span>
                    </button>
                  )}
                </div>

                <div className="p-2.5 rounded-xl bg-sky-50/60 dark:bg-[#070D19] border border-sky-100 dark:border-sky-500/20 text-[11px] text-slate-600 dark:text-slate-300 flex items-start gap-2">
                  <Info className="size-3.5 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <span className="font-semibold">
                      จุดตรวจ ({selectedType.labelTh.split("และ")[0]}):{" "}
                    </span>
                    <span className="truncate">
                      {selectedType.qimCriteria.map((c) => c.labelTh).join(" · ")}
                    </span>
                    {resizeInfo?.wasResized && (
                      <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                        ย่อภาพอัตโนมัติ: {formatBytes(resizeInfo.originalSize)} →{" "}
                        {formatBytes(resizeInfo.finalSize)}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT PANEL */}
            <div
              className={`lg:col-span-7 bg-white dark:bg-[#0B1322] border border-sky-100 dark:border-sky-500/20 rounded-2xl p-3 sm:p-5 flex-col justify-between min-h-0 shadow-sm shadow-sky-900/5 ${
                mobilePanel === "result" ? "flex" : "hidden lg:flex"
              }`}
            >
              {status === "idle" && (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-4">
                  <div className="size-12 rounded-2xl bg-sky-50 dark:bg-sky-500/15 border border-sky-200 dark:border-sky-500/30 flex items-center justify-center text-sky-600 dark:text-sky-400 mb-3">
                    <FileText className="size-6" />
                  </div>
                  <h2 className="text-sm sm:text-base font-bold">พร้อมวิเคราะห์ความสด</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mt-1">
                    ใส่รูปภาพด้านซ้ายเพื่อดูเกรดคุณภาพ คะแนน QIM และกราฟสถิติ
                  </p>
                </div>
              )}

              {(status === "compressing" || status === "analyzing") && (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-4">
                  <RefreshCw className="size-8 text-sky-500 animate-spin mb-3" />
                  <h3 className="text-sm sm:text-base font-bold">
                    {status === "compressing" ? "กำลังปรับขนาดภาพ..." : "กำลังคำนวณความสด QIM..."}
                  </h3>
                  <div className="mt-3 w-48 h-1.5 rounded-full bg-sky-100 dark:bg-slate-800 overflow-hidden relative">
                    <div className="animate-shimmer absolute inset-y-0 w-1/2 rounded-full bg-gradient-to-r from-sky-400 via-sky-500 to-cyan-400" />
                  </div>
                </div>
              )}

              {status === "error" && errorInfo && (
                <div className="animate-panel-in flex-1 flex flex-col items-center justify-center text-center p-4">
                  <div className="size-12 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-500/30 text-red-600 dark:text-red-400 flex items-center justify-center mb-3">
                    <AlertTriangle className="size-6" />
                  </div>
                  <h3 className="text-sm sm:text-base font-bold">{errorInfo.title}</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 max-w-md mt-1">
                    {errorInfo.message}
                  </p>
                  <button
                    onClick={() => {
                      setMobilePanel("input");
                      inputRef.current?.click();
                    }}
                    className="mt-4 px-4 py-2 rounded-xl bg-sky-600 text-white text-xs font-semibold cursor-pointer"
                  >
                    เลือกรูปใหม่
                  </button>
                </div>
              )}

              {status === "done" && result && (
                <div className="animate-panel-in flex-1 flex flex-col justify-between gap-2.5 min-h-0">
                  <div className="no-print shrink-0 flex items-center justify-between gap-2">
                    <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-sky-50 dark:bg-[#0D182C] border border-sky-100 dark:border-sky-500/20 text-[11px] sm:text-xs flex-1">
                      <button
                        onClick={() => setResultTab("summary")}
                        className={`py-1.5 px-2 rounded-lg font-medium flex items-center justify-center gap-1 cursor-pointer ${
                          resultTab === "summary"
                            ? "bg-sky-600 text-white"
                            : "text-slate-600 dark:text-slate-400"
                        }`}
                      >
                        <Award className="size-3.5" />
                        <span>สรุปผล</span>
                      </button>
                      <button
                        onClick={() => setResultTab("criteria")}
                        className={`py-1.5 px-2 rounded-lg font-medium flex items-center justify-center gap-1 cursor-pointer ${
                          resultTab === "criteria"
                            ? "bg-sky-600 text-white"
                            : "text-slate-600 dark:text-slate-400"
                        }`}
                      >
                        <Layers className="size-3.5" />
                        <span>รายจุดตรวจ</span>
                      </button>
                      <button
                        onClick={() => setResultTab("charts")}
                        className={`py-1.5 px-2 rounded-lg font-medium flex items-center justify-center gap-1 cursor-pointer ${
                          resultTab === "charts"
                            ? "bg-sky-600 text-white"
                            : "text-slate-600 dark:text-slate-400"
                        }`}
                      >
                        <BarChart3 className="size-3.5" />
                        <span>กราฟ</span>
                      </button>
                    </div>

                    <button
                      onClick={() => window.print()}
                      className="px-2.5 py-2 rounded-xl border border-sky-200 dark:border-sky-500/30 bg-white dark:bg-[#0D182C] hover:bg-sky-50 dark:hover:bg-[#13223D] text-xs font-medium flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      <Printer className="size-3.5 text-sky-600 dark:text-sky-400" />
                      <span className="hidden sm:inline">พิมพ์</span>
                    </button>
                  </div>

                  {resultTab === "summary" && <AnalyzeSummaryView result={result} />}
                  {resultTab === "criteria" && (
                    <AnalyzeCriteriaView
                      result={result}
                      page={mobileCriteriaPage}
                      setPage={setMobileCriteriaPage}
                    />
                  )}
                  {resultTab === "charts" && <AnalyzeChartsView result={result} />}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      <MobileBottomNav activeRoute="/analyze" />
    </div>
  );
}

function AnalyzeSummaryView({ result }: { result: AnalyzeResult }) {
  const lowConf = result.confidence < LOW_CONFIDENCE_THRESHOLD;
  const remainingDaysOnIce = Math.max(0, Math.round((20 - result.totalDemerit) * 0.7));

  return (
    <div className="flex-1 flex flex-col justify-between gap-2.5 min-h-0">
      <div
        className={`p-3 sm:p-4 rounded-xl border flex items-center justify-between gap-3 ${
          GRADE_BOX_CLASS[result.grade]
        }`}
      >
        <div className="min-w-0">
          <div className="text-[10px] sm:text-xs font-mono opacity-80 truncate">
            {result.seafoodTypeTh.split("และ")[0]} · {result.speciesGuess.commonTh}
          </div>
          <div className="text-base sm:text-2xl font-bold mt-0.5 truncate">
            {result.gradeTh.split(" (")[0]}
          </div>
          <div className="flex items-center gap-3 text-[11px] mt-1 flex-wrap opacity-90">
            <span className="flex items-center gap-1 font-medium tabular-nums">
              <Award className="size-3.5" /> {result.totalDemerit}/{result.maxDemerit} แต้ม
            </span>
            <span className="flex items-center gap-1 font-medium tabular-nums">
              <ThermometerSnowflake className="size-3.5" /> {result.freshnessIndex}%
            </span>
            <span className="flex items-center gap-1 font-medium tabular-nums">
              <Clock className="size-3.5" /> ~{remainingDaysOnIce} วัน
            </span>
          </div>
        </div>

        <div
          className="size-14 sm:size-16 rounded-xl text-white font-display font-bold text-2xl sm:text-3xl grid place-items-center shrink-0 shadow-sm"
          style={{ backgroundColor: GRADE_HEX[result.grade] }}
        >
          {result.grade}
        </div>
      </div>

      <div className="p-3 rounded-xl bg-sky-50/60 dark:bg-[#070D19] border border-sky-100 dark:border-sky-500/20 text-xs leading-relaxed">
        <div className="font-bold flex items-center gap-1.5 mb-1">
          <ShieldCheck className="size-4 text-sky-600 dark:text-sky-400" />
          <span>คำแนะนำการใช้งาน</span>
        </div>
        <p className="text-slate-700 dark:text-slate-300 line-clamp-2">{result.recommendationTh}</p>
        <p className="text-slate-600 dark:text-slate-400 mt-1 truncate">
          <strong className="text-[#0B1F3A] dark:text-white">เมนูแนะนำ:</strong>{" "}
          {result.culinaryUseTh}
        </p>
      </div>

      {(result.safetyWarning || lowConf) && (
        <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-500/30 text-[11px] text-amber-900 dark:text-amber-200 flex items-start gap-2">
          <AlertTriangle className="size-4 shrink-0 mt-0.5" />
          <span className="line-clamp-2">
            {result.safetyWarning ??
              "ความเชื่อมั่นต่ำ แนะนำให้ถ่ายใกล้ขึ้นในที่สว่างและเช็กกลิ่นร่วมด้วย"}
          </span>
        </div>
      )}

      <div className="p-3 rounded-xl bg-sky-50/60 dark:bg-[#070D19] border border-sky-100 dark:border-sky-500/20 text-xs space-y-1.5">
        <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
          จุดสังเกตที่ตรวจพบ
        </div>
        {result.biologicalCues.slice(0, 2).map((c, i) => (
          <div key={i} className="flex items-start gap-2 text-[11px]">
            <CheckCircle2 className="size-3.5 shrink-0 mt-0.5 text-sky-600 dark:text-sky-400" />
            <span className="line-clamp-1">
              <strong>{c.titleTh}:</strong> {c.descriptionTh}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function AnalyzeCriteriaView({
  result,
  page,
  setPage,
}: {
  result: AnalyzeResult;
  page: number;
  setPage: React.Dispatch<React.SetStateAction<number>>;
}) {
  const totalPages = Math.ceil(result.criteriaScores.length / 3);
  return (
    <div className="flex-1 flex flex-col justify-between gap-2 min-h-0">
      <div className="hidden sm:grid grid-cols-1 gap-2 overflow-hidden">
        {result.criteriaScores.map((c) => {
          const demeritRatio = (c.demeritPoints / c.maxDemerit) * 100;
          return (
            <div
              key={c.id}
              className="p-2.5 rounded-xl bg-sky-50/50 dark:bg-[#070D19] border border-sky-100 dark:border-sky-500/20 text-xs"
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-semibold">{c.labelTh}</span>
                <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                  {c.demeritPoints} / {c.maxDemerit}
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-sky-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${demeritRatio}%`,
                    backgroundColor:
                      c.demeritPoints === 0
                        ? "#059669"
                        : c.demeritPoints === c.maxDemerit
                          ? "#DC2626"
                          : "#0284C7",
                  }}
                />
              </div>
              <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-1 truncate">
                {c.noteTh.split(" (")[0]}
              </div>
            </div>
          );
        })}
      </div>

      <div className="sm:hidden flex-1 flex flex-col justify-between gap-2">
        <div className="space-y-2">
          {result.criteriaScores.slice(page * 3, page * 3 + 3).map((c) => {
            const demeritRatio = (c.demeritPoints / c.maxDemerit) * 100;
            return (
              <div
                key={c.id}
                className="p-2.5 rounded-xl bg-sky-50/50 dark:bg-[#070D19] border border-sky-100 dark:border-sky-500/20 text-xs"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-semibold truncate">{c.labelTh}</span>
                  <span className="font-mono text-[11px] text-sky-600 dark:text-sky-400 tabular-nums">
                    {c.demeritPoints}/{c.maxDemerit}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-sky-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${demeritRatio}%`,
                      backgroundColor: c.demeritPoints === 0 ? "#059669" : "#0284C7",
                    }}
                  />
                </div>
                <div className="text-[10px] text-slate-600 dark:text-slate-400 mt-1 truncate">
                  {c.noteTh.split(" (")[0]}
                </div>
              </div>
            );
          })}
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between pt-1 border-t border-sky-100 dark:border-sky-500/15 text-xs">
            <button
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              disabled={page === 0}
              className="px-2.5 py-1 rounded-lg border border-sky-200 dark:border-sky-500/30 disabled:opacity-40 flex items-center gap-1"
            >
              <ChevronLeft className="size-3.5" /> ก่อนหน้า
            </button>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              {page + 1} / {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              disabled={page >= totalPages - 1}
              className="px-2.5 py-1 rounded-lg border border-sky-200 dark:border-sky-500/30 disabled:opacity-40 flex items-center gap-1"
            >
              ถัดไป <ChevronRight className="size-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function AnalyzeChartsView({ result }: { result: AnalyzeResult }) {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const color = GRADE_HEX[result.grade];

  const gridStroke = isDark ? "#1e3a5f" : "#cbd5e1";
  const tickFill = isDark ? "#93abc7" : "#475569";

  const radarData = [
    { metric: "ความสด", v: result.freshnessIndex },
    { metric: "ความแม่น", v: Math.round(result.confidence * 100) },
    { metric: "ความใสตา", v: Math.max(10, 100 - result.totalDemerit * 4.5) },
    { metric: "สีเหงือก", v: Math.max(15, 95 - result.totalDemerit * 4) },
    { metric: "ปลอดภัย", v: result.grade === "A" ? 98 : result.grade === "B" ? 75 : 25 },
  ];

  const probData = result.gradeProbabilities.map((p) => ({
    name: `เกรด ${p.grade}`,
    score: p.prob,
    grade: p.grade,
  }));

  return (
    <div className="flex-1 grid sm:grid-cols-2 gap-3 min-h-0">
      <div className="rounded-xl border border-sky-100 dark:border-sky-500/20 bg-sky-50/40 dark:bg-[#070D19] p-3 flex flex-col min-h-0">
        <div className="text-xs font-semibold mb-1">เรดาร์โปรไฟล์คุณภาพ</div>
        <div className="flex-1 min-h-[160px]">
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart data={radarData}>
              <PolarGrid stroke={gridStroke} />
              <PolarAngleAxis dataKey="metric" tick={{ fontSize: 10, fill: tickFill }} />
              <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
              <Radar dataKey="v" stroke={color} fill={color} fillOpacity={0.28} />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-xl border border-sky-100 dark:border-sky-500/20 bg-sky-50/40 dark:bg-[#070D19] p-3 flex flex-col min-h-0">
        <div className="text-xs font-semibold mb-1">ความน่าจะเป็นรายเกรด (%)</div>
        <div className="flex-1 min-h-[160px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={probData} layout="vertical" margin={{ left: 6, right: 16 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} horizontal={false} />
              <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 10, fill: tickFill }} />
              <YAxis
                dataKey="name"
                type="category"
                tick={{ fontSize: 10, fill: tickFill }}
                width={52}
              />
              <Tooltip
                contentStyle={{
                  background: isDark ? "#0b1322" : "#ffffff",
                  border: `1px solid ${isDark ? "#192d4a" : "#cbd5e1"}`,
                  borderRadius: 8,
                  fontSize: 12,
                  color: isDark ? "#f1f7ff" : "#0b1f3a",
                }}
              />
              <Bar dataKey="score" radius={[0, 6, 6, 0]}>
                {probData.map((p, i) => (
                  <Cell key={i} fill={GRADE_HEX[p.grade]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
