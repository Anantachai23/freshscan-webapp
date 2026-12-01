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
      { title: "ห้องตรวจวิเคราะห์ความสดอาหารทะเล · FreshScan" },
      {
        name: "description",
        content:
          "วิเคราะห์ความสดอาหารทะเลตามมาตรฐาน Quality Index Method (QIM) และ มกษ. 7001–7004 รองรับกล้องสดและการอัปโหลดภาพ",
      },
    ],
  }),
  component: AnalyzePage,
});

const GRADE_HEX: Record<FreshnessGrade, string> = {
  A: "#047857",
  B: "#0369A1",
  C: "#B45309",
  D: "#B91C1C",
};

const GRADE_BOX_CLASS: Record<FreshnessGrade, string> = {
  A: "bg-emerald-50 border-emerald-200 text-emerald-900",
  B: "bg-sky-50 border-sky-200 text-sky-900",
  C: "bg-amber-50 border-amber-200 text-amber-900",
  D: "bg-red-50 border-red-200 text-red-900",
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
      // Immediately release hardware camera if user switched tabs or unmounted while awaiting permission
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
      const msg = err instanceof Error ? err.message : "ไม่สามารถเข้าถึงกล้องได้";
      setCameraError(msg + " — กรุณาอนุญาตการเข้าถึงกล้องในเบราว์เซอร์");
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
          title: "ไม่สามารถวิเคราะห์ภาพถ่ายได้",
          message:
            "กรุณาอัปโหลดภาพถ่ายอาหารทะเล (ปลา กุ้ง หมึก หอย) ที่มีความคมชัดและแสงสว่างเพียงพอ",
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
    <div className="print-allow h-[100dvh] w-full overflow-hidden flex flex-col bg-[#F7F8FA] text-[#0C1E35]">
      <Navbar activeRoute="/analyze" />

      <main className="print-allow flex-1 min-h-0 overflow-hidden px-3 py-2.5 sm:px-6 sm:py-4">
        <div className="mx-auto max-w-7xl h-full flex flex-col gap-2.5 sm:gap-3.5 min-h-0">
          {/* Top Bar: Species Selector & Sample Action */}
          <div className="no-print shrink-0 flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-xs sm:text-sm font-bold text-[#0C1E35] truncate">
                  ห้องตรวจวิเคราะห์คุณภาพอาหารทะเล (QIM & Statistical View)
                </span>
              </div>
              <button
                onClick={loadSample}
                className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-[11px] sm:text-xs font-medium text-[#0C1E35] flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors"
              >
                <ImageIcon className="size-3.5 text-[#9E7E43]" strokeWidth={1.75} />
                <span>ทดสอบภาพตัวอย่าง</span>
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
                    className={`px-2 py-1.5 sm:px-3 sm:py-2 rounded-lg border text-left flex items-center gap-2 cursor-pointer transition-colors ${
                      active
                        ? "bg-[#0C1E35] border-[#0C1E35] text-white"
                        : "bg-white border-slate-200 hover:border-slate-400 text-[#0C1E35]"
                    }`}
                  >
                    <SeafoodCategoryIcon
                      type={t.id}
                      className={`size-4 shrink-0 ${active ? "text-[#C5A568]" : "text-[#0E5A73]"}`}
                    />
                    <div className="min-w-0">
                      <div className="text-[11px] sm:text-xs font-semibold truncate leading-tight">
                        {t.labelTh.split("และ")[0]}
                      </div>
                      <div
                        className={`hidden sm:block text-[9px] truncate ${
                          active ? "text-slate-300" : "text-slate-500"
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
            <div className="lg:hidden grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-200/70 border border-slate-200">
              <button
                onClick={() => setMobilePanel("input")}
                className={`py-1.5 px-2 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                  mobilePanel === "input" ? "bg-white text-[#0C1E35] shadow-xs" : "text-slate-600"
                }`}
              >
                <Camera className="size-3.5" />
                <span>1. นำเข้าภาพถ่าย</span>
              </button>
              <button
                onClick={() => setMobilePanel("result")}
                className={`py-1.5 px-2 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                  mobilePanel === "result" ? "bg-white text-[#0C1E35] shadow-xs" : "text-slate-600"
                }`}
              >
                <BarChart3 className="size-3.5" />
                <span>2. ผลวิเคราะห์{result ? ` (เกรด ${result.grade})` : ""}</span>
              </button>
            </div>
          </div>

          {/* Main 2-Column Workspace */}
          <div className="flex-1 min-h-0 grid lg:grid-cols-12 gap-3 sm:gap-5">
            {/* LEFT PANEL: Optical Input (5 Cols) */}
            <div
              className={`no-print lg:col-span-5 bg-white border border-slate-200 rounded-xl p-3 sm:p-4 flex-col justify-between gap-2.5 min-h-0 ${
                mobilePanel === "input" ? "flex" : "hidden lg:flex"
              }`}
            >
              <div className="shrink-0 flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#0C1E35]">ป้อนข้อมูลภาพตัวอย่าง</span>
                <div className="flex p-0.5 rounded-lg bg-[#F7F8FA] border border-slate-200">
                  <button
                    onClick={() => {
                      stopCamera();
                      setInputMode("upload");
                    }}
                    className={`px-2.5 py-1 text-[11px] rounded-md font-medium cursor-pointer ${
                      inputMode === "upload" ? "bg-[#0C1E35] text-white" : "text-slate-600"
                    }`}
                  >
                    อัปโหลดไฟล์
                  </button>
                  <button
                    onClick={() => {
                      setInputMode("camera");
                      startCamera();
                    }}
                    className={`px-2.5 py-1 text-[11px] rounded-md font-medium flex items-center gap-1 cursor-pointer ${
                      inputMode === "camera" ? "bg-[#0C1E35] text-white" : "text-slate-600"
                    }`}
                  >
                    <Camera className="size-3" />
                    <span>กล้องสด</span>
                  </button>
                </div>
              </div>

              {/* Camera or Dropzone Viewport */}
              {inputMode === "camera" ? (
                <div className="relative flex-1 min-h-0 rounded-lg overflow-hidden bg-slate-900 border border-slate-300 flex items-center justify-center">
                  <video
                    ref={videoRef}
                    playsInline
                    autoPlay
                    muted
                    className="size-full object-cover"
                  />
                  <div className="absolute inset-6 border border-white/40 rounded-lg pointer-events-none flex flex-col justify-between p-2">
                    <div className="flex justify-between text-[10px] font-mono text-white/80">
                      <span>QIM TARGET</span>
                      <span>1080P</span>
                    </div>
                    <div className="text-center text-[10px] text-white bg-black/60 py-1 px-2 rounded">
                      จัดตำแหน่งให้เห็น ตา เหงือก หรือลำตัวชัดเจน
                    </div>
                  </div>

                  {cameraError && (
                    <div className="absolute inset-0 bg-white p-4 flex flex-col items-center justify-center text-center">
                      <VideoOff className="size-8 text-amber-700 mb-2" />
                      <div className="text-xs font-semibold text-[#0C1E35]">{cameraError}</div>
                      <button
                        onClick={startCamera}
                        className="mt-3 px-3 py-1.5 rounded-lg bg-[#0C1E35] text-white text-xs font-medium cursor-pointer"
                      >
                        เปิดกล้องอีกครั้ง
                      </button>
                    </div>
                  )}

                  {cameraActive && (
                    <div className="absolute bottom-3 inset-x-0 flex justify-center">
                      <button
                        onClick={capturePhoto}
                        className="px-4 py-2 rounded-full bg-white text-[#0C1E35] border-2 border-[#0C1E35] text-xs font-bold shadow cursor-pointer"
                      >
                        บันทึกภาพเพื่อตรวจวัด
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
                  className="relative flex-1 min-h-0 rounded-lg border border-dashed border-slate-300 bg-[#F7F8FA] overflow-hidden flex items-center justify-center cursor-pointer hover:border-[#0C1E35] transition-colors"
                >
                  {image ? (
                    <img
                      src={image}
                      alt="Seafood sample"
                      className="size-full object-contain bg-slate-900"
                    />
                  ) : (
                    <div className="text-center px-4">
                      <div className="mx-auto size-11 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-[#0C1E35] mb-2.5">
                        <Upload className="size-5" strokeWidth={1.75} />
                      </div>
                      <div className="text-xs sm:text-sm font-bold text-[#0C1E35]">
                        ลากไฟล์ภาพมาวาง หรือคลิกเพื่อเลือกรูป
                      </div>
                      <div className="text-[11px] text-slate-500 mt-1">
                        รองรับ JPEG, PNG และ WebP ประมวลผลภายในอุปกรณ์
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

              {/* Action Footer */}
              <div className="shrink-0 space-y-2">
                <div className="flex gap-2">
                  <button
                    onClick={() => inputRef.current?.click()}
                    className="flex-1 py-2 px-3 rounded-lg bg-[#0C1E35] hover:bg-[#163154] text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <ImageIcon className="size-3.5" />
                    <span>เลือกรูปภาพ</span>
                  </button>
                  {image && (
                    <button
                      onClick={reset}
                      className="px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-[#0C1E35] flex items-center gap-1 cursor-pointer"
                    >
                      <RefreshCw className="size-3.5" />
                      <span>ล้างค่า</span>
                    </button>
                  )}
                </div>

                <div className="p-2.5 rounded-lg bg-[#F7F8FA] border border-slate-200 text-[11px] text-slate-600 flex items-start gap-2">
                  <Info className="size-3.5 text-[#9E7E43] shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <span className="font-semibold text-[#0C1E35]">
                      จุดตรวจ ({selectedType.labelTh.split("และ")[0]}):{" "}
                    </span>
                    <span className="truncate">
                      {selectedType.qimCriteria.map((c) => c.labelTh).join(" · ")}
                    </span>
                    {resizeInfo?.wasResized && (
                      <div className="text-[10px] font-mono text-slate-500 mt-0.5">
                        ปรับขนาดอัตโนมัติ: {resizeInfo.originalDimensions.width}x
                        {resizeInfo.originalDimensions.height} (
                        {formatBytes(resizeInfo.originalSize)}) → {resizeInfo.finalDimensions.width}
                        x{resizeInfo.finalDimensions.height} ({formatBytes(resizeInfo.finalSize)})
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT PANEL: Inspection Report & Statistical Charts (7 Cols) */}
            <div
              className={`lg:col-span-7 bg-white border border-slate-200 rounded-xl p-3 sm:p-5 flex-col justify-between min-h-0 ${
                mobilePanel === "result" ? "flex" : "hidden lg:flex"
              }`}
            >
              {status === "idle" && (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-4">
                  <div className="size-12 rounded-xl bg-[#F7F8FA] border border-slate-200 flex items-center justify-center text-slate-400 mb-3">
                    <FileText className="size-6" strokeWidth={1.5} />
                  </div>
                  <h2 className="text-sm sm:text-base font-bold text-[#0C1E35]">
                    พร้อมสำหรับการตรวจวิเคราะห์
                  </h2>
                  <p className="text-xs text-slate-500 max-w-sm mt-1 leading-relaxed">
                    เลือกประเภทสัตว์น้ำและนำเข้าภาพถ่ายทางด้านซ้าย เพื่อคำนวณดัชนีจุดด้อย QIM
                    พร้อมกราฟโปรไฟล์คุณภาพชีวภาพ
                  </p>
                </div>
              )}

              {(status === "compressing" || status === "analyzing") && (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-4">
                  <h3 className="text-sm sm:text-base font-bold text-[#0C1E35]">
                    {status === "compressing"
                      ? "กำลังปรับขนาดและเตรียมภาพถ่าย..."
                      : "กำลังคำนวณดัชนีคุณภาพ QIM..."}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    วิเคราะห์องค์ประกอบสีและพื้นผิวตามเกณฑ์ {selectedType.labelTh}
                  </p>
                </div>
              )}

              {status === "error" && errorInfo && (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-4">
                  <div className="size-12 rounded-xl bg-red-50 border border-red-200 text-red-700 flex items-center justify-center mb-3">
                    <AlertTriangle className="size-6" />
                  </div>
                  <h3 className="text-sm sm:text-base font-bold text-[#0C1E35]">
                    {errorInfo.title}
                  </h3>
                  <p className="text-xs text-slate-600 max-w-md mt-1 leading-relaxed">
                    {errorInfo.message}
                  </p>
                  <button
                    onClick={() => {
                      setMobilePanel("input");
                      inputRef.current?.click();
                    }}
                    className="mt-4 px-4 py-2 rounded-lg bg-[#0C1E35] text-white text-xs font-semibold cursor-pointer"
                  >
                    เลือกภาพถ่ายใหม่
                  </button>
                </div>
              )}

              {status === "done" && result && (
                <div className="flex-1 flex flex-col justify-between gap-2.5 min-h-0">
                  {/* Top Report Tabs + Print */}
                  <div className="no-print shrink-0 flex items-center justify-between gap-2">
                    <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#F7F8FA] border border-slate-200 text-[11px] sm:text-xs flex-1">
                      <button
                        onClick={() => setResultTab("summary")}
                        className={`py-1.5 px-2 rounded-md font-medium flex items-center justify-center gap-1 cursor-pointer ${
                          resultTab === "summary" ? "bg-[#0C1E35] text-white" : "text-slate-600"
                        }`}
                      >
                        <Award className="size-3.5" />
                        <span>สรุปผลตรวจ</span>
                      </button>
                      <button
                        onClick={() => setResultTab("criteria")}
                        className={`py-1.5 px-2 rounded-md font-medium flex items-center justify-center gap-1 cursor-pointer ${
                          resultTab === "criteria" ? "bg-[#0C1E35] text-white" : "text-slate-600"
                        }`}
                      >
                        <Layers className="size-3.5" />
                        <span>เกณฑ์รายมิติ</span>
                      </button>
                      <button
                        onClick={() => setResultTab("charts")}
                        className={`py-1.5 px-2 rounded-md font-medium flex items-center justify-center gap-1 cursor-pointer ${
                          resultTab === "charts" ? "bg-[#0C1E35] text-white" : "text-slate-600"
                        }`}
                      >
                        <BarChart3 className="size-3.5" />
                        <span>กราฟสถิติ</span>
                      </button>
                    </div>

                    <button
                      onClick={() => window.print()}
                      className="px-2.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-[#0C1E35] flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      <Printer className="size-3.5 text-[#9E7E43]" />
                      <span className="hidden sm:inline">พิมพ์ใบตรวจ</span>
                    </button>
                  </div>

                  {/* TAB 1: SUMMARY */}
                  {resultTab === "summary" && <AnalyzeSummaryView result={result} />}

                  {/* TAB 2: CRITERIA & BIOMARKERS */}
                  {resultTab === "criteria" && (
                    <AnalyzeCriteriaView
                      result={result}
                      page={mobileCriteriaPage}
                      setPage={setMobileCriteriaPage}
                    />
                  )}

                  {/* TAB 3: RADAR & BAYESIAN CHARTS */}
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
      {/* Main Grade Banner */}
      <div
        className={`p-3 sm:p-4 rounded-xl border flex items-center justify-between gap-3 ${
          GRADE_BOX_CLASS[result.grade]
        }`}
      >
        <div className="min-w-0">
          <div className="text-[10px] sm:text-xs font-mono text-slate-600 truncate">
            {result.seafoodTypeTh} · {result.speciesGuess.commonTh}
          </div>
          <div className="text-base sm:text-2xl font-bold text-[#0C1E35] mt-0.5 truncate">
            {result.gradeTh}
          </div>
          <div className="flex items-center gap-3 text-[11px] text-slate-700 mt-1 flex-wrap">
            <span className="flex items-center gap-1 font-medium tabular-nums">
              <Award className="size-3.5 text-[#9E7E43]" /> จุดด้อย {result.totalDemerit}/
              {result.maxDemerit}
            </span>
            <span className="flex items-center gap-1 font-medium tabular-nums">
              <ThermometerSnowflake className="size-3.5 text-[#0E5A73]" /> ความสด{" "}
              {result.freshnessIndex}%
            </span>
            <span className="flex items-center gap-1 font-medium tabular-nums">
              <Clock className="size-3.5 text-emerald-700" /> ~{remainingDaysOnIce} วันบนน้ำแข็ง
            </span>
          </div>
        </div>

        <div
          className="size-14 sm:size-16 rounded-xl text-white font-display font-bold text-2xl sm:text-3xl grid place-items-center shrink-0"
          style={{ backgroundColor: GRADE_HEX[result.grade] }}
        >
          {result.grade}
        </div>
      </div>

      {/* Recommendation Box */}
      <div className="p-3 rounded-xl bg-[#F7F8FA] border border-slate-200 text-xs leading-relaxed">
        <div className="font-bold text-[#0C1E35] flex items-center gap-1.5 mb-1">
          <ShieldCheck className="size-4 text-[#0E5A73]" />
          <span>คำแนะนำการนำไปบริโภคและการจัดเก็บ</span>
        </div>
        <p className="text-slate-700 line-clamp-2">{result.recommendationTh}</p>
        <p className="text-slate-600 mt-1 truncate">
          <strong className="text-[#0C1E35]">เมนูแนะนำ:</strong> {result.culinaryUseTh}
        </p>
      </div>

      {/* Warning if applicable */}
      {(result.safetyWarning || lowConf) && (
        <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900 flex items-start gap-2">
          <AlertTriangle className="size-4 shrink-0 mt-0.5 text-amber-700" />
          <span className="line-clamp-2">
            {result.safetyWarning ??
              "ความเชื่อมั่นต่ำกว่าเกณฑ์มาตรฐาน ควรถ่ายภาพใหม่ในระยะใกล้และตรวจสอบกลิ่นร่วมด้วย"}
          </span>
        </div>
      )}

      {/* Biological Cues */}
      <div className="p-3 rounded-xl bg-[#F7F8FA] border border-slate-200 text-xs space-y-1.5">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          คุณลักษณะทางชีวภาพที่ตรวจพบ
        </div>
        {result.biologicalCues.slice(0, 2).map((c, i) => (
          <div key={i} className="flex items-start gap-2 text-[11px] text-slate-700">
            <CheckCircle2 className="size-3.5 shrink-0 mt-0.5 text-[#0E5A73]" />
            <span className="line-clamp-1">
              <strong className="text-[#0C1E35]">{c.titleTh}:</strong> {c.descriptionTh}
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
      {/* Desktop full list */}
      <div className="hidden sm:grid grid-cols-1 gap-2 overflow-hidden">
        {result.criteriaScores.map((c) => {
          const demeritRatio = (c.demeritPoints / c.maxDemerit) * 100;
          return (
            <div
              key={c.id}
              className="p-2.5 rounded-lg bg-[#F7F8FA] border border-slate-200 text-xs"
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-semibold text-[#0C1E35]">{c.labelTh}</span>
                <span className="font-mono text-slate-600 tabular-nums">
                  {c.demeritPoints} / {c.maxDemerit} จุดด้อย
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-slate-200 overflow-hidden">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${demeritRatio}%`,
                    backgroundColor:
                      c.demeritPoints === 0
                        ? "#047857"
                        : c.demeritPoints === c.maxDemerit
                          ? "#B91C1C"
                          : "#0369A1",
                  }}
                />
              </div>
              <div className="text-[11px] text-slate-600 mt-1 truncate">{c.noteTh}</div>
            </div>
          );
        })}
      </div>

      {/* Mobile paginated list */}
      <div className="sm:hidden flex-1 flex flex-col justify-between gap-2">
        <div className="space-y-2">
          {result.criteriaScores.slice(page * 3, page * 3 + 3).map((c) => {
            const demeritRatio = (c.demeritPoints / c.maxDemerit) * 100;
            return (
              <div
                key={c.id}
                className="p-2.5 rounded-lg bg-[#F7F8FA] border border-slate-200 text-xs"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-semibold text-[#0C1E35] truncate">{c.labelTh}</span>
                  <span className="font-mono text-[11px] text-slate-600 tabular-nums">
                    {c.demeritPoints}/{c.maxDemerit}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${demeritRatio}%`,
                      backgroundColor: c.demeritPoints === 0 ? "#047857" : "#0369A1",
                    }}
                  />
                </div>
                <div className="text-[10px] text-slate-600 mt-1 line-clamp-2">{c.noteTh}</div>
              </div>
            );
          })}
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between pt-1 border-t border-slate-200 text-xs">
            <button
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              disabled={page === 0}
              className="px-2.5 py-1 rounded border border-slate-300 disabled:opacity-40 flex items-center gap-1"
            >
              <ChevronLeft className="size-3.5" /> ก่อนหน้า
            </button>
            <span className="text-[11px] text-slate-500">
              หน้า {page + 1} / {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              disabled={page >= totalPages - 1}
              className="px-2.5 py-1 rounded border border-slate-300 disabled:opacity-40 flex items-center gap-1"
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
  const color = GRADE_HEX[result.grade];
  const radarData = [
    { metric: "ความสดรวม", v: result.freshnessIndex },
    { metric: "ความเชื่อมั่น", v: Math.round(result.confidence * 100) },
    { metric: "ความใสของตา", v: Math.max(10, 100 - result.totalDemerit * 4.5) },
    { metric: "สีเหงือก/ผิว", v: Math.max(15, 95 - result.totalDemerit * 4) },
    { metric: "ความปลอดภัย", v: result.grade === "A" ? 98 : result.grade === "B" ? 75 : 25 },
  ];

  const probData = result.gradeProbabilities.map((p) => ({
    name: `เกรด ${p.grade}`,
    score: p.prob,
    grade: p.grade,
  }));

  return (
    <div className="flex-1 grid sm:grid-cols-2 gap-3 min-h-0">
      <div className="rounded-xl border border-slate-200 bg-[#F7F8FA] p-3 flex flex-col min-h-0">
        <div className="text-xs font-semibold text-[#0C1E35] mb-1">โปรไฟล์คุณภาพชีวภาพ (Radar)</div>
        <div className="flex-1 min-h-[160px]">
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart data={radarData}>
              <PolarGrid stroke="#cbd5e1" />
              <PolarAngleAxis dataKey="metric" tick={{ fontSize: 10, fill: "#334155" }} />
              <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
              <Radar
                dataKey="v"
                stroke={color}
                fill={color}
                fillOpacity={0.25}
                isAnimationActive={false}
              />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-[#F7F8FA] p-3 flex flex-col min-h-0">
        <div className="text-xs font-semibold text-[#0C1E35] mb-1">
          ความน่าจะเป็นตามเกรด (Bayesian %)
        </div>
        <div className="flex-1 min-h-[160px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={probData} layout="vertical" margin={{ left: 6, right: 16 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
              <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 10, fill: "#475569" }} />
              <YAxis
                dataKey="name"
                type="category"
                tick={{ fontSize: 10, fill: "#0C1E35" }}
                width={52}
              />
              <Tooltip
                contentStyle={{
                  background: "#ffffff",
                  border: "1px solid #cbd5e1",
                  borderRadius: 8,
                  fontSize: 12,
                  color: "#0C1E35",
                }}
              />
              <Bar dataKey="score" radius={[0, 4, 4, 0]} isAnimationActive={false}>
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
