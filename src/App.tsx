import React, { useState, useRef, useEffect } from "react";
import { Link } from "@tanstack/react-router";
import {
  Camera,
  Upload,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Eye,
  Activity,
  Layers,
  ShieldCheck,
  FileText,
  Printer,
  ArrowRight,
  Scale,
  ThermometerSnowflake,
  Table as TableIcon,
  LayoutGrid,
  Award,
  Home,
  BookOpen,
  Database,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Image as ImageIcon,
  BarChart3,
  ScanLine,
} from "lucide-react";
import {
  analyzeImage,
  InvalidSeafoodImageError,
  type AnalyzeResult,
} from "@/lib/freshnessAnalyzer";
import { prepareImageForAnalysis } from "@/lib/imageResize";
import {
  SEAFOOD_TYPES,
  FRESHNESS_GRADES,
  type SeafoodTypeId,
  type FreshnessGrade,
} from "@/data/freshscan_taxonomy";
import { FreshScanSeal, SeafoodCategoryIcon } from "@/components/FreshScanIcons";
import { ThemeToggleButton } from "@/components/ThemeProvider";
import sampleFishImg from "@/assets/fish-sample.jpg";

// =========================================================================
// CONCISE 5-DIMENSION QIM CRITERIA (20-POINT SCALE)
// =========================================================================
interface QIMCriterionSpec {
  id: string;
  shortTh: string;
  nameTh: string;
  nameEn: string;
  icon: typeof Eye;
  maxDemerit: number;
  gradeA: { title: string; summary: string; points: number; status: string };
  gradeB: { title: string; summary: string; points: number; status: string };
  gradeC: { title: string; summary: string; points: number; status: string };
}

const QIM_CRITERIA: QIMCriterionSpec[] = [
  {
    id: "eyes",
    shortTh: "ดวงตา",
    nameTh: "ความใสของเลนส์ตา",
    nameEn: "Corneal Clarity",
    icon: Eye,
    maxDemerit: 4,
    gradeA: {
      title: "ตานูนใส ม่านตาดำคม",
      summary: "กระจกตาโปร่งใส ไม่มีฝ้าขุ่นหรือรอยบุบ",
      points: 0,
      status: "ดีเยี่ยม",
    },
    gradeB: {
      title: "ตาเริ่มแบน มีฝ้าจาง",
      summary: "กระจกตาเริ่มขุ่นเล็กน้อย แต่ยังเห็นม่านตา",
      points: 2,
      status: "ปรุงสุกได้",
    },
    gradeC: {
      title: "ตาบุ๋มลึก ขุ่นขาวทึบ",
      summary: "ตาบุบชัดเจน ขุ่นหนาหรือมีรอยเลือดคั่ง",
      points: 4,
      status: "ไม่ควรบริโภค",
    },
  },
  {
    id: "gills",
    shortTh: "เหงือก",
    nameTh: "สีเหงือกและเมือก",
    nameEn: "Gill Erythema",
    icon: Activity,
    maxDemerit: 4,
    gradeA: {
      title: "สีแดงสด เมือกใสบาง",
      summary: "ซี่เหงือกเรียงสวย กลิ่นไอทะเลธรรมชาติ",
      points: 0,
      status: "ดีเยี่ยม",
    },
    gradeB: {
      title: "สีชมพูซีด น้ำตาลแดง",
      summary: "สีเริ่มซีดลง เมือกเริ่มขุ่นเล็กน้อย",
      points: 2,
      status: "ปรุงสุกได้",
    },
    gradeC: {
      title: "คล้ำเทา เมือกเหนียวหนา",
      summary: "สีคล้ำจัด กลิ่นคาวฉุนหรือแอมโมเนีย",
      points: 4,
      status: "ไม่ควรบริโภค",
    },
  },
  {
    id: "skin",
    shortTh: "ผิวเกล็ด",
    nameTh: "ผิวหนังและเกล็ด",
    nameEn: "Skin & Luster",
    icon: Layers,
    maxDemerit: 4,
    gradeA: {
      title: "เกล็ดแน่น เงาวาวสดใส",
      summary: "เกล็ดยึดติดแน่น สะท้อนแสง เม็ดสีชัดเจน",
      points: 0,
      status: "ดีเยี่ยม",
    },
    gradeB: {
      title: "ผิวมัวลง เกล็ดหลุดบ้าง",
      summary: "ความเงาวาวลดลง สีผิวเริ่มซีดจาง",
      points: 2,
      status: "ปรุงสุกได้",
    },
    gradeC: {
      title: "ผิวซีดด่าง เมือกขุ่นหนา",
      summary: "เกล็ดหลุดร่วงง่าย เมือกสีเหลืองขุ่น",
      points: 4,
      status: "ไม่ควรบริโภค",
    },
  },
  {
    id: "flesh",
    shortTh: "เนื้อ",
    nameTh: "ความแน่นกล้ามเนื้อ",
    nameEn: "Flesh Firmness",
    icon: ShieldCheck,
    maxDemerit: 4,
    gradeA: {
      title: "เนื้อแน่น กดเด้งคืนทันที",
      summary: "กล้ามเนื้อยืดหยุ่นสูง ไม่ทิ้งรอยบุ๋ม",
      points: 0,
      status: "ดีเยี่ยม",
    },
    gradeB: {
      title: "เริ่มนิ่ม คืนตัวช้าลง",
      summary: "กดแล้วยังคืนรูปได้ช้า ๆ เนื้อไม่เละ",
      points: 2,
      status: "ปรุงสุกได้",
    },
    gradeC: {
      title: "เนื้อเละ บุ๋มไม่คืนรูป",
      summary: "เส้นใยเนื้อยุ่ย กดแล้วบุ๋มถาวร",
      points: 4,
      status: "ไม่ควรบริโภค",
    },
  },
  {
    id: "belly",
    shortTh: "ช่องท้อง",
    nameTh: "ความสมบูรณ์ช่องท้อง",
    nameEn: "Belly Cavity",
    icon: Scale,
    maxDemerit: 4,
    gradeA: {
      title: "ท้องแน่นตึง ไม่ช้ำไม่แตก",
      summary: "โครงสร้างช่องท้องแข็งแรง ไร้รอยฉีกขาด",
      points: 0,
      status: "ดีเยี่ยม",
    },
    gradeB: {
      title: "ผนังท้องนิ่ม ยังไม่แตก",
      summary: "เริ่มอ่อนตัวเล็กน้อย แต่ภายในไม่ไหลออก",
      points: 2,
      status: "ปรุงสุกได้",
    },
    gradeC: {
      title: "ท้องแตก ช้ำและเปื่อยยุ่ย",
      summary: "ผนังช่องท้องฉีกขาด กลิ่นเน่าเสียชัด",
      points: 4,
      status: "ไม่ควรบริโภค",
    },
  },
];

type MainView = "overview" | "scanner" | "criteria" | "grades";

const GRADE_STYLE: Record<FreshnessGrade, { badge: string; box: string }> = {
  A: {
    badge:
      "bg-emerald-50 border-emerald-200 text-emerald-900 dark:bg-emerald-950/40 dark:border-emerald-500/40 dark:text-emerald-200",
    box: "bg-emerald-600 text-white border-emerald-700 shadow-sm shadow-emerald-600/30",
  },
  B: {
    badge:
      "bg-sky-50 border-sky-200 text-sky-900 dark:bg-sky-950/40 dark:border-sky-500/40 dark:text-sky-200",
    box: "bg-sky-600 text-white border-sky-700 shadow-sm shadow-sky-600/30",
  },
  C: {
    badge:
      "bg-amber-50 border-amber-200 text-amber-900 dark:bg-amber-950/40 dark:border-amber-500/40 dark:text-amber-200",
    box: "bg-amber-600 text-white border-amber-700 shadow-sm shadow-amber-600/30",
  },
  D: {
    badge:
      "bg-red-50 border-red-200 text-red-900 dark:bg-red-950/40 dark:border-red-500/40 dark:text-red-200",
    box: "bg-red-600 text-white border-red-700 shadow-sm shadow-red-600/30",
  },
};

export function App() {
  const [activeView, setActiveView] = useState<MainView>("overview");

  // Scanner Workspace State
  const [selectedSpecies, setSelectedSpecies] = useState<SeafoodTypeId>("fish");
  const [mobileScannerStep, setMobileScannerStep] = useState<"input" | "report">("input");
  const [activeReportTab, setActiveReportTab] = useState<"certificate" | "dimensions" | "storage">(
    "certificate",
  );
  const [mobileDimPage, setMobileDimPage] = useState(0);
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanStep, setScanStep] = useState(0);
  const [analyzeResult, setAnalyzeResult] = useState<AnalyzeResult | null>(null);
  const [validationError, setValidationError] = useState<{
    title: string;
    message: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const analysisRunIdRef = useRef(0);
  const stepTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearStepTimers = () => {
    stepTimersRef.current.forEach((t) => clearTimeout(t));
    stepTimersRef.current = [];
  };

  useEffect(() => {
    return () => {
      analysisRunIdRef.current += 1;
      clearStepTimers();
    };
  }, []);

  // QIM Criteria & Grades State
  const [activeGradeTab, setActiveGradeTab] = useState<"A" | "B" | "C">("A");
  const [criteriaViewMode, setCriteriaViewMode] = useState<"cards" | "table">("cards");
  const [mobileCriterionIdx, setMobileCriterionIdx] = useState(0);
  const [selectedGradeInfo, setSelectedGradeInfo] = useState<FreshnessGrade>("A");

  const executeAnalysis = async (imgSrc: string, targetType?: SeafoodTypeId) => {
    const runId = ++analysisRunIdRef.current;
    clearStepTimers();

    setIsScanning(true);
    setScanStep(1);
    setValidationError(null);
    setAnalyzeResult(null);
    setMobileScannerStep("report");

    const typeToAnalyze = targetType ?? selectedSpecies;

    stepTimersRef.current.push(
      setTimeout(() => {
        if (analysisRunIdRef.current === runId) setScanStep(2);
      }, 300),
      setTimeout(() => {
        if (analysisRunIdRef.current === runId) setScanStep(3);
      }, 650),
    );

    try {
      const res = await analyzeImage(imgSrc, typeToAnalyze);
      if (analysisRunIdRef.current !== runId) return;
      clearStepTimers();
      setAnalyzeResult(res);
      if (res.detectedTypeGuess && !targetType && res.detectedTypeGuess !== selectedSpecies) {
        setSelectedSpecies(res.detectedTypeGuess);
      }
      setValidationError(null);
      setActiveReportTab("certificate");
      setMobileDimPage(0);
      setIsScanning(false);
      setScanStep(0);
    } catch (err: unknown) {
      if (analysisRunIdRef.current !== runId) return;
      clearStepTimers();
      setIsScanning(false);
      setScanStep(0);
      setAnalyzeResult(null);
      if (err instanceof InvalidSeafoodImageError) {
        setValidationError({
          title: err.title,
          message: err.message,
        });
      } else {
        setValidationError({
          title: "ไม่พบอาหารทะเลในภาพ",
          message: "กรุณาอัปโหลดภาพ ปลา กุ้ง หมึก หรือหอย ที่เห็นชัดเจน",
        });
      }
    }
  };

  const handleSpeciesSelect = (type: SeafoodTypeId) => {
    setSelectedSpecies(type);
    if (uploadedImage) {
      executeAnalysis(uploadedImage, type);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const prepared = await prepareImageForAnalysis(file);
      setUploadedImage(prepared.dataUrl);
      await executeAnalysis(prepared.dataUrl);
    } catch {
      setValidationError({
        title: "อ่านไฟล์ภาพไม่สำเร็จ",
        message: "กรุณาเลือกไฟล์ JPEG, PNG หรือ WebP อีกครั้ง",
      });
      setMobileScannerStep("report");
    }
  };

  const handleLoadSample = async () => {
    setSelectedSpecies("fish");
    setActiveView("scanner");
    setUploadedImage(sampleFishImg);
    await executeAnalysis(sampleFishImg, "fish");
  };

  const openScannerWithSpecies = (type: SeafoodTypeId) => {
    setSelectedSpecies(type);
    setActiveView("scanner");
    setMobileScannerStep("input");
  };

  const currentTypeDef = SEAFOOD_TYPES.find((t) => t.id === selectedSpecies) ?? SEAFOOD_TYPES[0];
  const currentGradeDetail =
    FRESHNESS_GRADES.find((g) => g.id === selectedGradeInfo) ?? FRESHNESS_GRADES[0];

  return (
    <div className="print-allow h-[100dvh] w-full overflow-hidden flex flex-col bg-sky-aura text-[#0B1F3A] dark:text-slate-100">
      {/* ===================================================================
          TOP BAR (Sky-White / Sky-Black with Light-Dark Switcher)
          =================================================================== */}
      <header className="no-print shrink-0 bg-white/85 dark:bg-[#08101E]/90 backdrop-blur-md border-b border-sky-100 dark:border-sky-500/20 px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-3">
        <button
          onClick={() => setActiveView("overview")}
          className="flex items-center gap-2.5 text-left cursor-pointer min-w-0 group"
        >
          <FreshScanSeal className="size-9 transition-transform duration-200 group-hover:scale-105" />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-display font-bold text-base sm:text-lg tracking-tight text-[#0B1F3A] dark:text-white leading-none">
                FRESH<span className="text-sky-600 dark:text-sky-400">SCAN</span>
              </span>
              <span className="px-1.5 py-0.5 rounded-md text-[9px] font-bold tracking-wider uppercase bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300 border border-sky-200 dark:border-sky-500/30 leading-none">
                AI
              </span>
            </div>
            <span className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 block truncate leading-tight mt-0.5">
              เช็กความสดอาหารทะเล · QIM
            </span>
          </div>
        </button>

        {/* Desktop Pill Nav */}
        <nav className="hidden md:flex items-center gap-1 bg-sky-50/80 dark:bg-[#0D182C] p-1 rounded-xl border border-sky-100 dark:border-sky-500/20">
          <button
            onClick={() => setActiveView("overview")}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer ${
              activeView === "overview"
                ? "bg-gradient-to-r from-sky-600 to-sky-500 text-white shadow-sm shadow-sky-500/30"
                : "text-slate-600 dark:text-slate-300 hover:text-sky-700 dark:hover:text-sky-300 hover:bg-white dark:hover:bg-sky-950/50"
            }`}
          >
            <Home className="size-3.5" strokeWidth={1.85} />
            <span>หน้าหลัก</span>
          </button>
          <button
            onClick={() => setActiveView("scanner")}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer ${
              activeView === "scanner"
                ? "bg-gradient-to-r from-sky-600 to-sky-500 text-white shadow-sm shadow-sky-500/30"
                : "text-slate-600 dark:text-slate-300 hover:text-sky-700 dark:hover:text-sky-300 hover:bg-white dark:hover:bg-sky-950/50"
            }`}
          >
            <Camera className="size-3.5" strokeWidth={1.85} />
            <span>สแกนตรวจ</span>
          </button>
          <button
            onClick={() => setActiveView("criteria")}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer ${
              activeView === "criteria"
                ? "bg-gradient-to-r from-sky-600 to-sky-500 text-white shadow-sm shadow-sky-500/30"
                : "text-slate-600 dark:text-slate-300 hover:text-sky-700 dark:hover:text-sky-300 hover:bg-white dark:hover:bg-sky-950/50"
            }`}
          >
            <Scale className="size-3.5" strokeWidth={1.85} />
            <span>เกณฑ์ QIM</span>
          </button>
          <button
            onClick={() => setActiveView("grades")}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer ${
              activeView === "grades"
                ? "bg-gradient-to-r from-sky-600 to-sky-500 text-white shadow-sm shadow-sky-500/30"
                : "text-slate-600 dark:text-slate-300 hover:text-sky-700 dark:hover:text-sky-300 hover:bg-white dark:hover:bg-sky-950/50"
            }`}
          >
            <ShieldCheck className="size-3.5" strokeWidth={1.85} />
            <span>เกรด A–D</span>
          </button>
        </nav>

        {/* Right Controls: Theme Toggle + Route Links + Scan CTA */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <ThemeToggleButton />
          <Link
            to="/species"
            className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-sky-200 dark:border-sky-500/25 bg-white dark:bg-[#0B1322] hover:bg-sky-50 dark:hover:bg-[#101F36] text-xs font-medium transition-colors"
          >
            <BookOpen className="size-3.5 text-sky-600 dark:text-sky-400" strokeWidth={1.85} />
            <span>สายพันธุ์</span>
          </Link>
          <Link
            to="/dataset"
            className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-sky-200 dark:border-sky-500/25 bg-white dark:bg-[#0B1322] hover:bg-sky-50 dark:hover:bg-[#101F36] text-xs font-medium transition-colors"
          >
            <Database className="size-3.5 text-sky-600 dark:text-sky-400" strokeWidth={1.85} />
            <span>ฐานข้อมูล</span>
          </Link>
          <button
            onClick={() => {
              setActiveView("scanner");
              setMobileScannerStep("input");
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-4 sm:py-2 rounded-lg text-xs font-semibold text-white bg-gradient-to-r from-sky-600 to-sky-500 hover:from-sky-500 hover:to-sky-400 shadow-sm shadow-sky-500/25 transition-all cursor-pointer"
          >
            <ScanLine className="size-3.5" strokeWidth={2} />
            <span>เริ่มสแกน</span>
          </button>
        </div>
      </header>

      {/* ===================================================================
          MAIN VIEWPORT WORKSPACE
          =================================================================== */}
      <main className="print-allow flex-1 min-h-0 overflow-hidden px-3 py-2.5 sm:px-6 sm:py-4">
        <div className="mx-auto max-w-7xl h-full flex flex-col">
          {/* ---------------------------------------------------------------
              VIEW 1: OVERVIEW (Sleek, Concise, Visual Demo + Species Strip)
              --------------------------------------------------------------- */}
          {activeView === "overview" && (
            <div
              key="overview"
              className="animate-panel-in h-full flex flex-col justify-between gap-2.5 sm:gap-4"
            >
              {/* Top Hero Split */}
              <div className="flex-1 min-h-0 grid lg:grid-cols-12 gap-3 sm:gap-5">
                {/* Left Hero Card */}
                <section className="lg:col-span-7 bg-white/90 dark:bg-[#0B1322]/90 backdrop-blur-sm border border-sky-100 dark:border-sky-500/20 rounded-2xl p-4 sm:p-8 shadow-sm shadow-sky-900/5 flex flex-col justify-center">
                  <div className="inline-flex items-center gap-2 self-start px-3 py-1 rounded-full bg-sky-50 dark:bg-sky-500/10 border border-sky-200 dark:border-sky-500/30 text-[11px] font-semibold text-sky-700 dark:text-sky-300 mb-3">
                    <span className="size-2 rounded-full bg-sky-500 animate-pulse" />
                    <span>FreshScan AI · มาตรฐานสากล QIM</span>
                  </div>

                  <h1 className="text-2xl sm:text-4xl lg:text-[42px] font-bold leading-tight text-[#0B1F3A] dark:text-white">
                    เช็กความสดอาหารทะเล
                    <span className="block text-sky-600 dark:text-sky-400 mt-0.5">
                      แม่นยำในไม่กี่วินาที
                    </span>
                  </h1>

                  <p className="mt-2 sm:mt-3 text-xs sm:text-base text-slate-600 dark:text-slate-300 max-w-xl leading-relaxed">
                    ถ่ายภาพหรืออัปโหลดรูป ปลา กุ้ง หมึก หอย ระบบวิเคราะห์เกรด A–D ทันที
                    พร้อมวิธีเก็บรักษาที่ 0–2°C
                  </p>

                  <div className="mt-4 sm:mt-6 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                    <button
                      onClick={() => {
                        setActiveView("scanner");
                        setMobileScannerStep("input");
                      }}
                      className="px-5 py-2.5 sm:py-3 rounded-xl bg-gradient-to-r from-sky-600 to-sky-500 hover:from-sky-500 hover:to-sky-400 text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 shadow-md shadow-sky-500/25 transition-all cursor-pointer"
                    >
                      <Camera className="size-4" strokeWidth={2} />
                      <span>สแกนตรวจวัดความสด</span>
                      <ArrowRight className="size-4" strokeWidth={2} />
                    </button>

                    <div className="grid grid-cols-2 sm:flex gap-2">
                      <button
                        onClick={handleLoadSample}
                        className="px-3.5 py-2.5 sm:py-3 rounded-xl bg-sky-50 hover:bg-sky-100 dark:bg-sky-950/60 dark:hover:bg-sky-900/60 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-500/30 text-xs sm:text-sm font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <ImageIcon className="size-3.5" strokeWidth={1.85} />
                        <span>ทดลองสแกน</span>
                      </button>
                      <button
                        onClick={() => setActiveView("criteria")}
                        className="px-3.5 py-2.5 sm:py-3 rounded-xl bg-white hover:bg-sky-50 dark:bg-[#0D182C] dark:hover:bg-[#13223D] border border-sky-200 dark:border-sky-500/25 text-xs sm:text-sm font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Scale
                          className="size-3.5 text-sky-600 dark:text-sky-400"
                          strokeWidth={1.85}
                        />
                        <span>เกณฑ์ 5 มิติ</span>
                      </button>
                    </div>
                  </div>

                  {/* Concise Highlights */}
                  <div className="mt-4 sm:mt-6 pt-3 sm:pt-4 border-t border-sky-100 dark:border-sky-500/15 grid grid-cols-3 gap-2 text-xs">
                    <div>
                      <div className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400">
                        คะแนน QIM
                      </div>
                      <div className="text-sm sm:text-base font-bold text-sky-700 dark:text-sky-300 tabular-nums">
                        0–20 แต้ม
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400">
                        แช่เย็นมาตรฐาน
                      </div>
                      <div className="text-sm sm:text-base font-bold text-[#0B1F3A] dark:text-white tabular-nums">
                        0°C – 2°C
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400">
                        ความเป็นส่วนตัว
                      </div>
                      <div className="text-sm sm:text-base font-bold text-sky-700 dark:text-sky-300">
                        AI ในเครื่อง
                      </div>
                    </div>
                  </div>
                </section>

                {/* Right Visual Interactive Optical Preview Card (Desktop / Tablet) */}
                <section className="hidden lg:flex lg:col-span-5 bg-white/90 dark:bg-[#0B1322]/90 backdrop-blur-sm border border-sky-100 dark:border-sky-500/20 rounded-2xl p-4 flex-col justify-between shadow-sm shadow-sky-900/5">
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="font-semibold text-[#0B1F3A] dark:text-white flex items-center gap-1.5">
                      <ScanLine className="size-4 text-sky-500" />
                      <span>ตัวอย่างมุมมองการสแกน</span>
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30 text-[10px] font-semibold">
                      พร้อมตรวจวัด
                    </span>
                  </div>

                  {/* Animated Laser Viewfinder Showcase */}
                  <div className="relative flex-1 min-h-0 rounded-xl overflow-hidden border border-sky-200 dark:border-sky-500/30 bg-slate-950">
                    <img
                      src={sampleFishImg}
                      alt="ตัวอย่างปลาสดสำหรับตรวจประเมิน"
                      className="size-full object-cover opacity-90"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#050A14]/85 via-transparent to-[#050A14]/35 pointer-events-none" />

                    {/* Animated Sky Laser Line */}
                    <div className="animate-scan-sweep absolute inset-x-4 h-0.5 bg-gradient-to-r from-transparent via-sky-400 to-transparent shadow-[0_0_12px_rgba(56,189,248,0.95)] pointer-events-none" />

                    {/* Optical Reticle Corners */}
                    <div className="absolute top-3 left-3 size-4 border-t-2 border-l-2 border-sky-400 pointer-events-none" />
                    <div className="absolute top-3 right-3 size-4 border-t-2 border-r-2 border-sky-400 pointer-events-none" />
                    <div className="absolute bottom-3 left-3 size-4 border-b-2 border-l-2 border-sky-400 pointer-events-none" />
                    <div className="absolute bottom-3 right-3 size-4 border-b-2 border-r-2 border-sky-400 pointer-events-none" />

                    {/* Floating Bio Markers */}
                    <div className="animate-float-subtle absolute top-3 left-1/2 -translate-x-1/2 px-2.5 py-1 rounded-full bg-[#050A14]/80 border border-sky-400/40 text-[10px] text-sky-200 font-medium whitespace-nowrap">
                      ตรวจตา · สีเหงือก · ความเงาเกล็ด
                    </div>

                    {/* Quick Try Bar */}
                    <div className="absolute bottom-3 inset-x-3 flex items-center justify-between gap-2 bg-[#050A14]/85 backdrop-blur-md border border-sky-500/30 rounded-xl px-3 py-2">
                      <div className="text-left">
                        <div className="text-[11px] font-bold text-white">ภาพตัวอย่างปลาทะเล</div>
                        <div className="text-[10px] text-sky-300">กดเพื่อดูผลประเมินจริง</div>
                      </div>
                      <button
                        onClick={handleLoadSample}
                        className="px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-white text-xs font-semibold cursor-pointer transition-colors shrink-0"
                      >
                        ลองสแกนภาพนี้
                      </button>
                    </div>
                  </div>
                </section>
              </div>

              {/* 4 Species Quick-Pick Cards with Hover Glow Effect */}
              <section className="shrink-0">
                <div className="flex items-center justify-between mb-1.5 px-0.5">
                  <span className="text-[11px] sm:text-xs font-semibold text-slate-600 dark:text-slate-300">
                    เลือกชนิดสัตว์น้ำที่ต้องการตรวจ
                  </span>
                  <Link
                    to="/analyze"
                    className="hidden sm:inline-flex items-center gap-1 text-xs font-medium text-sky-600 dark:text-sky-400 hover:underline"
                  >
                    <BarChart3 className="size-3.5" />
                    <span>ห้องสแกนและกราฟสถิติ</span>
                  </Link>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
                  {SEAFOOD_TYPES.map((type) => (
                    <button
                      key={type.id}
                      onClick={() => openScannerWithSpecies(type.id)}
                      className="card-sky-hover bg-white dark:bg-[#0B1322] border border-sky-100 dark:border-sky-500/20 rounded-xl p-2.5 sm:p-3.5 text-left flex items-center gap-2.5 sm:gap-3 cursor-pointer"
                    >
                      <div className="size-9 sm:size-11 rounded-xl bg-sky-50 dark:bg-sky-500/15 border border-sky-200 dark:border-sky-500/30 flex items-center justify-center text-sky-600 dark:text-sky-300 shrink-0">
                        <SeafoodCategoryIcon type={type.id} className="size-4 sm:size-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-bold text-[#0B1F3A] dark:text-white truncate">
                          {type.labelTh.split("และ")[0]}
                        </div>
                        <div className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {type.standardDoc.split(" &")[0]}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* ---------------------------------------------------------------
              VIEW 2: SCANNER STUDIO (Animated Laser Scan + Concise Verdict)
              --------------------------------------------------------------- */}
          {activeView === "scanner" && (
            <div
              key="scanner"
              className="animate-panel-in h-full flex flex-col gap-2.5 sm:gap-3.5 min-h-0"
            >
              {/* Top Species Bar */}
              <div className="no-print shrink-0 flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#0B1F3A] dark:text-white flex items-center gap-1.5">
                    <ScanLine className="size-3.5 text-sky-600 dark:text-sky-400" />
                    <span>เลือกประเภทสัตว์น้ำ</span>
                    {analyzeResult?.detectedTypeGuess && (
                      <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full bg-sky-100 dark:bg-sky-500/20 text-sky-700 dark:text-sky-300 text-[10px] font-semibold">
                        ตรงกับ:{" "}
                        {
                          SEAFOOD_TYPES.find(
                            (t) => t.id === analyzeResult.detectedTypeGuess,
                          )?.labelTh.split("และ")[0]
                        }
                      </span>
                    )}
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={handleLoadSample}
                      className="px-2.5 py-1 rounded-lg border border-sky-200 dark:border-sky-500/30 bg-white dark:bg-[#0B1322] hover:bg-sky-50 dark:hover:bg-[#101F36] text-[11px] font-medium text-sky-700 dark:text-sky-300 flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <ImageIcon className="size-3" />
                      <span>ภาพตัวอย่าง</span>
                    </button>
                    <Link
                      to="/analyze"
                      className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-sky-200 dark:border-sky-500/30 bg-white dark:bg-[#0B1322] hover:bg-sky-50 dark:hover:bg-[#101F36] text-[11px] font-medium text-[#0B1F3A] dark:text-slate-200 transition-colors"
                    >
                      <BarChart3 className="size-3 text-sky-500" />
                      <span>โหมดกราฟและกล้องสด</span>
                    </Link>
                  </div>
                </div>

                {/* 4-Category Selector */}
                <div className="grid grid-cols-4 gap-1.5 sm:gap-2.5">
                  {SEAFOOD_TYPES.map((type) => {
                    const isSelected = selectedSpecies === type.id;
                    return (
                      <button
                        key={type.id}
                        onClick={() => handleSpeciesSelect(type.id)}
                        className={`px-2 py-1.5 sm:px-3 sm:py-2 rounded-xl border text-left flex items-center gap-1.5 sm:gap-2 transition-all cursor-pointer ${
                          isSelected
                            ? "bg-gradient-to-r from-sky-600 to-sky-500 border-sky-500 text-white shadow-sm shadow-sky-500/25"
                            : "bg-white dark:bg-[#0B1322] border-sky-100 dark:border-sky-500/20 hover:border-sky-400 text-[#0B1F3A] dark:text-slate-200"
                        }`}
                      >
                        <SeafoodCategoryIcon
                          type={type.id}
                          className={`size-4 shrink-0 ${
                            isSelected ? "text-white" : "text-sky-600 dark:text-sky-400"
                          }`}
                        />
                        <div className="min-w-0">
                          <span className="text-[11px] sm:text-xs font-semibold block truncate leading-tight">
                            {type.labelTh.split("และ")[0]}
                          </span>
                          <span
                            className={`hidden sm:block text-[9px] truncate ${
                              isSelected ? "text-sky-100" : "text-slate-500 dark:text-slate-400"
                            }`}
                          >
                            {type.standardDoc.split(" &")[0]}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Mobile 2-Step Toggle */}
                <div className="lg:hidden grid grid-cols-2 gap-1 p-1 rounded-xl bg-sky-100/80 dark:bg-[#0D182C] border border-sky-200 dark:border-sky-500/20">
                  <button
                    onClick={() => setMobileScannerStep("input")}
                    className={`py-1.5 px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                      mobileScannerStep === "input"
                        ? "bg-white dark:bg-sky-600 text-[#0B1F3A] dark:text-white shadow-xs"
                        : "text-slate-600 dark:text-slate-400"
                    }`}
                  >
                    <Camera className="size-3.5" />
                    <span>1. ถ่าย / อัปโหลด</span>
                  </button>
                  <button
                    onClick={() => setMobileScannerStep("report")}
                    className={`py-1.5 px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                      mobileScannerStep === "report"
                        ? "bg-white dark:bg-sky-600 text-[#0B1F3A] dark:text-white shadow-xs"
                        : "text-slate-600 dark:text-slate-400"
                    }`}
                  >
                    <FileText className="size-3.5" />
                    <span>
                      2. ผลตรวจ{analyzeResult ? ` (เกรด ${analyzeResult.overallGrade})` : ""}
                    </span>
                  </button>
                </div>
              </div>

              <input
                type="file"
                ref={fileInputRef}
                accept="image/*"
                className="hidden"
                onChange={handleImageUpload}
              />
              <input
                type="file"
                ref={cameraInputRef}
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={handleImageUpload}
              />

              {/* 2-Column Workspace */}
              <div className="flex-1 min-h-0 grid lg:grid-cols-12 gap-3 sm:gap-4">
                {/* LEFT: Image Input & Animated Optical Scan Frame */}
                <div
                  className={`no-print lg:col-span-5 bg-white dark:bg-[#0B1322] border border-sky-100 dark:border-sky-500/20 rounded-2xl p-3 sm:p-4 flex-col justify-between min-h-0 shadow-sm shadow-sky-900/5 ${
                    mobileScannerStep === "input" ? "flex" : "hidden lg:flex"
                  }`}
                >
                  {!uploadedImage ? (
                    <div className="flex-1 flex flex-col items-center justify-center text-center border-2 border-dashed border-sky-200 dark:border-sky-500/30 rounded-xl bg-sky-50/50 dark:bg-[#070D19] p-4 sm:p-6">
                      <div className="size-12 sm:size-14 rounded-2xl bg-white dark:bg-[#0D182C] border border-sky-200 dark:border-sky-500/30 flex items-center justify-center text-sky-600 dark:text-sky-400 mb-3 shadow-sm">
                        <Camera className="size-6" strokeWidth={1.75} />
                      </div>
                      <h2 className="text-sm sm:text-base font-bold">ใส่รูปภาพอาหารทะเล</h2>
                      <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 max-w-xs mt-1">
                        ถ่ายให้เห็นตา เหงือก เปลือก หรือลำตัวชัดเจน
                      </p>

                      <div className="mt-4 flex flex-col sm:flex-row gap-2 w-full max-w-xs">
                        <button
                          onClick={() => cameraInputRef.current?.click()}
                          className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-sky-600 to-sky-500 hover:from-sky-500 hover:to-sky-400 text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 shadow-sm shadow-sky-500/25 cursor-pointer transition-all"
                        >
                          <Camera className="size-4" />
                          <span>ถ่ายภาพ</span>
                        </button>
                        <button
                          onClick={() => fileInputRef.current?.click()}
                          className="flex-1 py-2.5 px-4 rounded-xl bg-white dark:bg-[#0D182C] hover:bg-sky-50 dark:hover:bg-[#13223D] border border-sky-200 dark:border-sky-500/30 text-xs sm:text-sm font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                        >
                          <Upload className="size-4 text-sky-600 dark:text-sky-400" />
                          <span>เลือกรูป</span>
                        </button>
                      </div>

                      <div className="mt-4 pt-3 border-t border-sky-100 dark:border-sky-500/15 w-full max-w-xs text-[11px] text-slate-500 dark:text-slate-400">
                        เกณฑ์ตรวจ: {currentTypeDef.standardDoc.split(" &")[0]}
                      </div>
                    </div>
                  ) : (
                    <div className="flex-1 flex flex-col justify-between gap-2.5 min-h-0">
                      <div className="relative flex-1 min-h-0 rounded-xl overflow-hidden border border-sky-200 dark:border-sky-500/30 bg-slate-950 flex items-center justify-center">
                        <img
                          src={uploadedImage}
                          alt="Seafood specimen"
                          className="w-full h-full object-contain"
                        />

                        {/* Laser Scan Effect during processing */}
                        {isScanning && (
                          <div className="animate-scan-sweep absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-sky-400 to-transparent shadow-[0_0_16px_rgba(56,189,248,1)] pointer-events-none" />
                        )}

                        <div className="absolute top-2.5 left-2.5 size-3.5 border-t-2 border-l-2 border-sky-400 pointer-events-none" />
                        <div className="absolute top-2.5 right-2.5 size-3.5 border-t-2 border-r-2 border-sky-400 pointer-events-none" />
                        <div className="absolute bottom-2.5 left-2.5 size-3.5 border-b-2 border-l-2 border-sky-400 pointer-events-none" />
                        <div className="absolute bottom-2.5 right-2.5 size-3.5 border-b-2 border-r-2 border-sky-400 pointer-events-none" />

                        {validationError && (
                          <div className="absolute inset-x-0 bottom-0 bg-red-600/95 py-1.5 px-3 flex items-center justify-center gap-2 text-[11px] text-white">
                            <AlertTriangle className="size-3.5 shrink-0" />
                            <span className="font-medium">ไม่พบลักษณะอาหารทะเลในภาพ</span>
                          </div>
                        )}
                      </div>

                      <div className="shrink-0 flex items-center justify-between gap-1.5 pt-2 border-t border-sky-100 dark:border-sky-500/15 text-xs">
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => cameraInputRef.current?.click()}
                            className="px-2.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white flex items-center gap-1 cursor-pointer font-medium transition-colors"
                          >
                            <Camera className="size-3.5" />
                            <span>ถ่ายใหม่</span>
                          </button>
                          <button
                            onClick={() => fileInputRef.current?.click()}
                            className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#0D182C] hover:bg-sky-50 dark:hover:bg-[#13223D] border border-sky-200 dark:border-sky-500/25 cursor-pointer font-medium transition-colors"
                          >
                            เปลี่ยนรูป
                          </button>
                          <button
                            onClick={() => executeAnalysis(uploadedImage)}
                            disabled={isScanning}
                            className="px-2.5 py-1.5 rounded-lg bg-sky-50 dark:bg-sky-950/60 hover:bg-sky-100 dark:hover:bg-sky-900/60 border border-sky-200 dark:border-sky-500/25 text-sky-700 dark:text-sky-300 flex items-center gap-1 cursor-pointer disabled:opacity-50 font-medium transition-colors"
                          >
                            <RefreshCw className={`size-3.5 ${isScanning ? "animate-spin" : ""}`} />
                            <span>ตรวจซ้ำ</span>
                          </button>
                        </div>

                        <button
                          onClick={() => {
                            analysisRunIdRef.current += 1;
                            clearStepTimers();
                            setIsScanning(false);
                            setScanStep(0);
                            setUploadedImage(null);
                            setAnalyzeResult(null);
                            setValidationError(null);
                            setMobileScannerStep("input");
                          }}
                          className="text-slate-400 hover:text-red-500 transition-colors cursor-pointer p-1.5 flex items-center gap-1"
                          aria-label="ลบภาพ"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* RIGHT: Concise Assessment Report */}
                <div
                  className={`lg:col-span-7 bg-white dark:bg-[#0B1322] border border-sky-100 dark:border-sky-500/20 rounded-2xl p-3 sm:p-5 flex-col justify-between min-h-0 shadow-sm shadow-sky-900/5 ${
                    mobileScannerStep === "report" ? "flex" : "hidden lg:flex"
                  }`}
                >
                  {isScanning ? (
                    <div className="flex-1 flex flex-col items-center justify-center text-center p-6">
                      <div className="size-12 rounded-2xl bg-sky-50 dark:bg-sky-500/15 border border-sky-200 dark:border-sky-500/30 flex items-center justify-center text-sky-600 dark:text-sky-400 mb-3">
                        <RefreshCw className="size-6 animate-spin" />
                      </div>
                      <h3 className="text-sm sm:text-base font-bold">
                        {scanStep === 1
                          ? "กำลังสแกนลักษณะทางกายภาพ..."
                          : scanStep === 2
                            ? "กำลังวิเคราะห์สีเหงือกและพื้นผิว..."
                            : "กำลังสรุปผลเกรดมาตรฐาน QIM..."}
                      </h3>
                      <div className="mt-3 w-48 h-1.5 rounded-full bg-sky-100 dark:bg-slate-800 overflow-hidden relative">
                        <div className="animate-shimmer absolute inset-y-0 w-1/2 rounded-full bg-gradient-to-r from-sky-400 via-sky-500 to-cyan-400" />
                      </div>
                    </div>
                  ) : validationError ? (
                    <div className="animate-panel-in flex-1 flex flex-col items-center justify-center text-center p-3">
                      <div className="size-12 rounded-2xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-500/30 text-red-600 dark:text-red-400 flex items-center justify-center mb-3">
                        <AlertTriangle className="size-6" />
                      </div>
                      <h3 className="text-base sm:text-lg font-bold">{validationError.title}</h3>
                      <p className="text-xs text-slate-600 dark:text-slate-300 max-w-sm mt-1">
                        {validationError.message}
                      </p>

                      <div className="mt-3 p-3 rounded-xl bg-sky-50/70 dark:bg-[#070D19] border border-sky-100 dark:border-sky-500/20 text-left text-[11px] text-slate-600 dark:text-slate-300 max-w-sm w-full space-y-1">
                        <span className="font-semibold text-[#0B1F3A] dark:text-white block">
                          วิธีถ่ายภาพให้ตรวจผ่านง่าย:
                        </span>
                        <p>• ถ่ายในที่สว่าง ไม่ย้อนแสง</p>
                        <p>• โฟกัสตา เหงือก เปลือก หรือลำตัวชัดเจน</p>
                      </div>

                      <div className="mt-4 flex items-center gap-2">
                        <button
                          onClick={() => cameraInputRef.current?.click()}
                          className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
                        >
                          <Camera className="size-3.5" />
                          <span>ถ่ายใหม่</span>
                        </button>
                        <button
                          onClick={() => fileInputRef.current?.click()}
                          className="px-4 py-2 rounded-xl bg-white dark:bg-[#0D182C] border border-sky-200 dark:border-sky-500/30 text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors"
                        >
                          <Upload className="size-3.5 text-sky-600 dark:text-sky-400" />
                          <span>เลือกภาพอื่น</span>
                        </button>
                      </div>
                    </div>
                  ) : analyzeResult ? (
                    <div className="animate-panel-in flex-1 flex flex-col justify-between gap-2.5 min-h-0">
                      {/* Sub-Tabs */}
                      <div className="no-print shrink-0 grid grid-cols-3 gap-1 p-1 rounded-xl bg-sky-50 dark:bg-[#0D182C] border border-sky-100 dark:border-sky-500/20 text-[11px] sm:text-xs">
                        <button
                          onClick={() => setActiveReportTab("certificate")}
                          className={`py-1.5 px-2 rounded-lg font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                            activeReportTab === "certificate"
                              ? "bg-sky-600 text-white shadow-xs"
                              : "text-slate-600 dark:text-slate-400 hover:text-sky-700 dark:hover:text-sky-300"
                          }`}
                        >
                          <Award className="size-3.5" />
                          <span>สรุปผล</span>
                        </button>
                        <button
                          onClick={() => setActiveReportTab("dimensions")}
                          className={`py-1.5 px-2 rounded-lg font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                            activeReportTab === "dimensions"
                              ? "bg-sky-600 text-white shadow-xs"
                              : "text-slate-600 dark:text-slate-400 hover:text-sky-700 dark:hover:text-sky-300"
                          }`}
                        >
                          <Layers className="size-3.5" />
                          <span>รายจุดตรวจ</span>
                        </button>
                        <button
                          onClick={() => setActiveReportTab("storage")}
                          className={`py-1.5 px-2 rounded-lg font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                            activeReportTab === "storage"
                              ? "bg-sky-600 text-white shadow-xs"
                              : "text-slate-600 dark:text-slate-400 hover:text-sky-700 dark:hover:text-sky-300"
                          }`}
                        >
                          <ShieldCheck className="size-3.5" />
                          <span>การจัดเก็บ</span>
                        </button>
                      </div>

                      {/* TAB 1: CERTIFICATE */}
                      {activeReportTab === "certificate" && (
                        <div className="flex-1 flex flex-col justify-between gap-2.5 min-h-0">
                          <div
                            className={`p-3 sm:p-4 rounded-xl border flex items-center justify-between gap-3 ${
                              GRADE_STYLE[analyzeResult.overallGrade].badge
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div
                                className={`size-12 sm:size-14 rounded-xl flex flex-col items-center justify-center font-bold border shrink-0 ${
                                  GRADE_STYLE[analyzeResult.overallGrade].box
                                }`}
                              >
                                <span className="text-[9px] tracking-wider opacity-90 leading-none">
                                  GRADE
                                </span>
                                <span className="text-xl sm:text-2xl leading-none mt-0.5">
                                  {analyzeResult.overallGrade}
                                </span>
                              </div>
                              <div className="min-w-0">
                                <span className="text-xs sm:text-base font-bold block truncate">
                                  {analyzeResult.gradeTh.split(" (")[0]}
                                </span>
                                <span className="text-[10px] sm:text-xs opacity-80 block truncate">
                                  ความเชื่อมั่น {(analyzeResult.confidence * 100).toFixed(0)}% ·{" "}
                                  {analyzeResult.certificateId}
                                </span>
                              </div>
                            </div>

                            <div className="text-right shrink-0">
                              <span className="text-[10px] opacity-80 block">ความสด</span>
                              <span className="text-xl sm:text-3xl font-bold tabular-nums">
                                {analyzeResult.freshnessIndex}%
                              </span>
                            </div>
                          </div>

                          <div className="p-3 rounded-xl bg-sky-50/60 dark:bg-[#070D19] border border-sky-100 dark:border-sky-500/20 text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                            <span className="font-bold text-[#0B1F3A] dark:text-white block mb-0.5">
                              คำแนะนำ:
                            </span>
                            <p className="line-clamp-2">{analyzeResult.verdict}</p>
                          </div>

                          <div className="grid grid-cols-3 gap-2 text-center">
                            <div className="p-2 sm:p-3 rounded-xl bg-white dark:bg-[#0D182C] border border-sky-100 dark:border-sky-500/20">
                              <span className="text-[10px] text-slate-500 dark:text-slate-400 block">
                                จุดด้อย QIM
                              </span>
                              <span className="text-xs sm:text-base font-bold text-sky-600 dark:text-sky-400 tabular-nums">
                                {analyzeResult.qimScore} / 20
                              </span>
                            </div>
                            <div className="p-2 sm:p-3 rounded-xl bg-white dark:bg-[#0D182C] border border-sky-100 dark:border-sky-500/20">
                              <span className="text-[10px] text-slate-500 dark:text-slate-400 block">
                                อายุบนน้ำแข็ง
                              </span>
                              <span className="text-xs sm:text-sm font-bold truncate block">
                                {analyzeResult.storageDaysRemaining.split(" (")[0]}
                              </span>
                            </div>
                            <div className="p-2 sm:p-3 rounded-xl bg-white dark:bg-[#0D182C] border border-sky-100 dark:border-sky-500/20">
                              <span className="text-[10px] text-slate-500 dark:text-slate-400 block">
                                ความปลอดภัย
                              </span>
                              <span className="text-xs sm:text-sm font-bold text-sky-700 dark:text-sky-300 truncate block">
                                {analyzeResult.hazardRiskLevel.split(" (")[0]}
                              </span>
                            </div>
                          </div>

                          <div className="pt-2 border-t border-sky-100 dark:border-sky-500/15 flex items-center justify-between gap-2 text-[11px] sm:text-xs">
                            <span className="text-slate-500 dark:text-slate-400 truncate">
                              สายพันธุ์:{" "}
                              <strong className="text-[#0B1F3A] dark:text-white">
                                {analyzeResult.speciesGuess.commonTh}
                              </strong>
                            </span>
                            <button
                              onClick={() => window.print()}
                              className="no-print px-3 py-1.5 rounded-lg bg-white dark:bg-[#0D182C] hover:bg-sky-50 dark:hover:bg-[#13223D] border border-sky-200 dark:border-sky-500/30 text-xs font-medium flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
                            >
                              <Printer className="size-3.5 text-sky-600 dark:text-sky-400" />
                              <span>พิมพ์ผล</span>
                            </button>
                          </div>
                        </div>
                      )}

                      {/* TAB 2: DIMENSIONS */}
                      {activeReportTab === "dimensions" && (
                        <div className="flex-1 flex flex-col justify-between gap-2 min-h-0">
                          <div className="hidden sm:grid grid-cols-1 gap-2 overflow-hidden">
                            {analyzeResult.criteriaScores.map((criterion, idx) => {
                              const percent = Math.min(
                                100,
                                Math.max(
                                  0,
                                  ((criterion.maxDemerit - criterion.demeritPoints) /
                                    criterion.maxDemerit) *
                                    100,
                                ),
                              );
                              return (
                                <div
                                  key={criterion.id}
                                  className="p-2.5 rounded-xl bg-sky-50/50 dark:bg-[#070D19] border border-sky-100 dark:border-sky-500/20 text-xs"
                                >
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="font-semibold">
                                      {idx + 1}. {criterion.labelTh}
                                    </span>
                                    <div className="flex items-center gap-2">
                                      <span
                                        className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                                          criterion.status === "optimal"
                                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300"
                                            : criterion.status === "acceptable"
                                              ? "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300"
                                              : "bg-red-100 text-red-800 dark:bg-red-500/20 dark:text-red-300"
                                        }`}
                                      >
                                        {criterion.status === "optimal"
                                          ? "ดีเยี่ยม"
                                          : criterion.status === "acceptable"
                                            ? "ปานกลาง"
                                            : "เสื่อม"}
                                      </span>
                                      <span className="font-mono text-slate-500 dark:text-slate-400 text-[11px] tabular-nums">
                                        {criterion.demeritPoints}/{criterion.maxDemerit}
                                      </span>
                                    </div>
                                  </div>
                                  <div className="w-full h-1.5 rounded-full bg-sky-100 dark:bg-slate-800 overflow-hidden mb-1">
                                    <div
                                      className="h-full rounded-full transition-all duration-300"
                                      style={{
                                        width: `${percent}%`,
                                        backgroundColor:
                                          percent > 70
                                            ? "#059669"
                                            : percent > 40
                                              ? "#D97706"
                                              : "#DC2626",
                                      }}
                                    />
                                  </div>
                                  <p className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
                                    {criterion.noteTh.split(" (")[0]}
                                  </p>
                                </div>
                              );
                            })}
                          </div>

                          {/* Mobile Compact View */}
                          <div className="sm:hidden flex-1 flex flex-col justify-between gap-2">
                            <div className="space-y-2">
                              {analyzeResult.criteriaScores
                                .slice(mobileDimPage * 3, mobileDimPage * 3 + 3)
                                .map((criterion, idx) => {
                                  const actualIdx = mobileDimPage * 3 + idx;
                                  const percent = Math.min(
                                    100,
                                    Math.max(
                                      0,
                                      ((criterion.maxDemerit - criterion.demeritPoints) /
                                        criterion.maxDemerit) *
                                        100,
                                    ),
                                  );
                                  return (
                                    <div
                                      key={criterion.id}
                                      className="p-2.5 rounded-xl bg-sky-50/50 dark:bg-[#070D19] border border-sky-100 dark:border-sky-500/20 text-xs"
                                    >
                                      <div className="flex items-center justify-between mb-1">
                                        <span className="font-semibold truncate pr-2">
                                          {actualIdx + 1}. {criterion.labelTh}
                                        </span>
                                        <span className="font-mono text-sky-600 dark:text-sky-400 text-[11px] shrink-0 tabular-nums">
                                          {criterion.demeritPoints}/{criterion.maxDemerit}
                                        </span>
                                      </div>
                                      <div className="w-full h-1.5 rounded-full bg-sky-100 dark:bg-slate-800 overflow-hidden mb-1">
                                        <div
                                          className="h-full rounded-full"
                                          style={{
                                            width: `${percent}%`,
                                            backgroundColor:
                                              percent > 70
                                                ? "#059669"
                                                : percent > 40
                                                  ? "#D97706"
                                                  : "#DC2626",
                                          }}
                                        />
                                      </div>
                                      <p className="text-[10px] text-slate-600 dark:text-slate-400 truncate">
                                        {criterion.noteTh.split(" (")[0]}
                                      </p>
                                    </div>
                                  );
                                })}
                            </div>

                            {analyzeResult.criteriaScores.length > 3 && (
                              <div className="flex items-center justify-between pt-1 border-t border-sky-100 dark:border-sky-500/15 text-xs">
                                <button
                                  onClick={() => setMobileDimPage((p) => Math.max(0, p - 1))}
                                  disabled={mobileDimPage === 0}
                                  className="px-2.5 py-1 rounded-lg border border-sky-200 dark:border-sky-500/30 disabled:opacity-40 flex items-center gap-1"
                                >
                                  <ChevronLeft className="size-3.5" /> ก่อนหน้า
                                </button>
                                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                                  {mobileDimPage + 1} /{" "}
                                  {Math.ceil(analyzeResult.criteriaScores.length / 3)}
                                </span>
                                <button
                                  onClick={() =>
                                    setMobileDimPage((p) =>
                                      Math.min(
                                        Math.ceil(analyzeResult.criteriaScores.length / 3) - 1,
                                        p + 1,
                                      ),
                                    )
                                  }
                                  disabled={
                                    mobileDimPage >=
                                    Math.ceil(analyzeResult.criteriaScores.length / 3) - 1
                                  }
                                  className="px-2.5 py-1 rounded-lg border border-sky-200 dark:border-sky-500/30 disabled:opacity-40 flex items-center gap-1"
                                >
                                  ถัดไป <ChevronRight className="size-3.5" />
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {/* TAB 3: STORAGE */}
                      {activeReportTab === "storage" && (
                        <div className="flex-1 flex flex-col justify-start gap-2.5 text-xs">
                          <div className="p-3 rounded-xl bg-sky-50/60 dark:bg-[#070D19] border border-sky-100 dark:border-sky-500/20">
                            <div className="flex items-center gap-1.5 text-sky-700 dark:text-sky-300 font-semibold mb-1">
                              <ThermometerSnowflake className="size-4" />
                              <span>วิธีเก็บรักษา (0–2°C)</span>
                            </div>
                            <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                              {analyzeResult.storageRecommendationTh}
                            </p>
                          </div>

                          <div className="p-3 rounded-xl bg-sky-50/60 dark:bg-[#070D19] border border-sky-100 dark:border-sky-500/20">
                            <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300 font-semibold mb-1">
                              <ShieldCheck className="size-4" />
                              <span>เมนูที่เหมาะสม</span>
                            </div>
                            <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                              {analyzeResult.culinaryUseTh}
                            </p>
                          </div>

                          {analyzeResult.safetyWarning && (
                            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-500/30 text-red-800 dark:text-red-200 leading-relaxed flex items-start gap-2">
                              <AlertTriangle className="size-4 shrink-0 mt-0.5" />
                              <span>{analyzeResult.safetyWarning}</span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-center p-4">
                      <div className="size-12 rounded-2xl bg-sky-50 dark:bg-sky-500/15 border border-sky-200 dark:border-sky-500/30 flex items-center justify-center text-sky-600 dark:text-sky-400 mb-3">
                        <FileText className="size-6" strokeWidth={1.6} />
                      </div>
                      <h3 className="text-sm sm:text-base font-bold">รอภาพเพื่อวิเคราะห์ความสด</h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mt-1">
                        อัปโหลดภาพด้านซ้าย หรือกด &quot;ภาพตัวอย่าง&quot; เพื่อดูผลทันที
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ---------------------------------------------------------------
              VIEW 3: QIM 5-DIMENSION STANDARDS (Concise & Scannable)
              --------------------------------------------------------------- */}
          {activeView === "criteria" && (
            <div key="criteria" className="animate-panel-in h-full flex flex-col gap-3 min-h-0">
              <div className="bg-white/95 dark:bg-[#0B1322]/95 border border-sky-100 dark:border-sky-500/20 rounded-2xl p-3.5 sm:p-5 flex-1 flex flex-col min-h-0 shadow-sm shadow-sky-900/5">
                <div className="shrink-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-sky-100 dark:border-sky-500/20 pb-3">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-[10px] sm:text-xs font-semibold text-sky-600 dark:text-sky-400 uppercase tracking-wider">
                      <Scale className="size-3.5" />
                      <span>มาตรฐาน QIM (0–20 คะแนน)</span>
                    </div>
                    <h2 className="text-base sm:text-2xl font-bold">เกณฑ์ตรวจความสด 5 จุดสำคัญ</h2>
                  </div>

                  <div className="hidden md:flex items-center gap-1 p-1 rounded-xl bg-sky-50 dark:bg-[#0D182C] border border-sky-100 dark:border-sky-500/20 self-start">
                    <button
                      onClick={() => setCriteriaViewMode("cards")}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-all ${
                        criteriaViewMode === "cards"
                          ? "bg-sky-600 text-white shadow-xs"
                          : "text-slate-600 dark:text-slate-400"
                      }`}
                    >
                      <LayoutGrid className="size-3.5" />
                      <span>แยกตามเกรด</span>
                    </button>
                    <button
                      onClick={() => setCriteriaViewMode("table")}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-all ${
                        criteriaViewMode === "table"
                          ? "bg-sky-600 text-white shadow-xs"
                          : "text-slate-600 dark:text-slate-400"
                      }`}
                    >
                      <TableIcon className="size-3.5" />
                      <span>ตารางเปรียบเทียบ</span>
                    </button>
                  </div>
                </div>

                {/* Mobile Compact Selector */}
                <div className="md:hidden flex-1 flex flex-col justify-between gap-2.5 pt-3 min-h-0">
                  <div className="grid grid-cols-5 gap-1">
                    {QIM_CRITERIA.map((item, idx) => {
                      const active = mobileCriterionIdx === idx;
                      const IconComp = item.icon;
                      return (
                        <button
                          key={item.id}
                          onClick={() => setMobileCriterionIdx(idx)}
                          className={`py-2 px-1 rounded-xl border text-center flex flex-col items-center justify-center gap-1 cursor-pointer transition-all ${
                            active
                              ? "bg-sky-600 border-sky-500 text-white shadow-xs"
                              : "bg-sky-50/60 dark:bg-[#0D182C] border-sky-100 dark:border-sky-500/20 text-slate-600 dark:text-slate-300"
                          }`}
                        >
                          <IconComp className="size-3.5" />
                          <span className="text-[10px] font-medium truncate max-w-full">
                            {item.shortTh}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {(() => {
                    const item = QIM_CRITERIA[mobileCriterionIdx];
                    const currentSpec =
                      activeGradeTab === "A"
                        ? item.gradeA
                        : activeGradeTab === "B"
                          ? item.gradeB
                          : item.gradeC;
                    return (
                      <div className="flex-1 flex flex-col justify-between gap-2.5 min-h-0">
                        <div className="grid grid-cols-3 gap-1.5">
                          <button
                            onClick={() => setActiveGradeTab("A")}
                            className={`py-2 px-2 rounded-xl border text-center cursor-pointer transition-all ${
                              activeGradeTab === "A"
                                ? "bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-emerald-800 dark:text-emerald-200 font-bold"
                                : "bg-white dark:bg-[#0D182C] border-sky-100 dark:border-sky-500/20 text-slate-600 dark:text-slate-400"
                            }`}
                          >
                            <span className="text-xs block">เกรด A</span>
                            <span className="text-[10px] opacity-80">0–4 แต้ม</span>
                          </button>
                          <button
                            onClick={() => setActiveGradeTab("B")}
                            className={`py-2 px-2 rounded-xl border text-center cursor-pointer transition-all ${
                              activeGradeTab === "B"
                                ? "bg-sky-50 dark:bg-sky-950/50 border-sky-500 text-sky-800 dark:text-sky-200 font-bold"
                                : "bg-white dark:bg-[#0D182C] border-sky-100 dark:border-sky-500/20 text-slate-600 dark:text-slate-400"
                            }`}
                          >
                            <span className="text-xs block">เกรด B</span>
                            <span className="text-[10px] opacity-80">5–9 แต้ม</span>
                          </button>
                          <button
                            onClick={() => setActiveGradeTab("C")}
                            className={`py-2 px-2 rounded-xl border text-center cursor-pointer transition-all ${
                              activeGradeTab === "C"
                                ? "bg-red-50 dark:bg-red-950/50 border-red-500 text-red-800 dark:text-red-200 font-bold"
                                : "bg-white dark:bg-[#0D182C] border-sky-100 dark:border-sky-500/20 text-slate-600 dark:text-slate-400"
                            }`}
                          >
                            <span className="text-xs block">เกรด C/D</span>
                            <span className="text-[10px] opacity-80">10–20 แต้ม</span>
                          </button>
                        </div>

                        <div className="flex-1 rounded-xl bg-sky-50/60 dark:bg-[#070D19] border border-sky-100 dark:border-sky-500/20 p-4 flex flex-col justify-between">
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold">
                                {mobileCriterionIdx + 1}. {item.nameTh}
                              </span>
                              <span className="text-[11px] font-mono text-sky-600 dark:text-sky-400">
                                {currentSpec.points}/{item.maxDemerit}
                              </span>
                            </div>

                            <h3 className="text-base font-bold text-sky-700 dark:text-sky-300 mt-3 mb-1.5">
                              {currentSpec.title}
                            </h3>
                            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                              {currentSpec.summary}
                            </p>
                          </div>

                          <div className="pt-2.5 border-t border-sky-100 dark:border-sky-500/15 flex items-center justify-between text-[11px]">
                            <span className="font-semibold">{currentSpec.status}</span>
                            <button
                              onClick={() => setActiveView("scanner")}
                              className="text-sky-600 dark:text-sky-400 font-semibold flex items-center gap-1"
                            >
                              <span>สแกนตรวจ</span>
                              <ArrowRight className="size-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </div>

                {/* Desktop View */}
                <div className="hidden md:flex flex-1 flex-col pt-3 min-h-0">
                  {criteriaViewMode === "cards" ? (
                    <div className="flex-1 flex flex-col gap-3 min-h-0">
                      <div className="grid grid-cols-3 gap-3 shrink-0">
                        <button
                          onClick={() => setActiveGradeTab("A")}
                          className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                            activeGradeTab === "A"
                              ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500"
                              : "bg-sky-50/40 dark:bg-[#0D182C] border-sky-100 dark:border-sky-500/20 hover:border-sky-300"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-xs text-emerald-700 dark:text-emerald-300">
                              เกรด A · สดพรีเมียม
                            </span>
                            <span className="text-[10px] font-mono bg-white dark:bg-[#050A14] px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300">
                              0–4 แต้ม
                            </span>
                          </div>
                          <span className="text-[11px] text-slate-600 dark:text-slate-300 block mt-0.5">
                            ทานสด ซาซิมิ ได้ปลอดภัย
                          </span>
                        </button>

                        <button
                          onClick={() => setActiveGradeTab("B")}
                          className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                            activeGradeTab === "B"
                              ? "bg-sky-50 dark:bg-sky-950/40 border-sky-500"
                              : "bg-sky-50/40 dark:bg-[#0D182C] border-sky-100 dark:border-sky-500/20 hover:border-sky-300"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-xs text-sky-700 dark:text-sky-300">
                              เกรด B · มาตรฐานทั่วไป
                            </span>
                            <span className="text-[10px] font-mono bg-white dark:bg-[#050A14] px-2 py-0.5 rounded border border-sky-200 dark:border-sky-500/30 text-sky-700 dark:text-sky-300">
                              5–9 แต้ม
                            </span>
                          </div>
                          <span className="text-[11px] text-slate-600 dark:text-slate-300 block mt-0.5">
                            คุณภาพดี เหมาะสำหรับปรุงสุก
                          </span>
                        </button>

                        <button
                          onClick={() => setActiveGradeTab("C")}
                          className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                            activeGradeTab === "C"
                              ? "bg-red-50 dark:bg-red-950/40 border-red-500"
                              : "bg-sky-50/40 dark:bg-[#0D182C] border-sky-100 dark:border-sky-500/20 hover:border-sky-300"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-xs text-red-700 dark:text-red-300">
                              เกรด C/D · เสื่อมสภาพ
                            </span>
                            <span className="text-[10px] font-mono bg-white dark:bg-[#050A14] px-2 py-0.5 rounded border border-red-200 dark:border-red-500/30 text-red-700 dark:text-red-300">
                              10–20 แต้ม
                            </span>
                          </div>
                          <span className="text-[11px] text-slate-600 dark:text-slate-300 block mt-0.5">
                            ความสดต่ำ ไม่แนะนำให้บริโภค
                          </span>
                        </button>
                      </div>

                      <div className="flex-1 grid grid-rows-5 gap-2 min-h-0">
                        {QIM_CRITERIA.map((item, idx) => {
                          const IconComp = item.icon;
                          const spec =
                            activeGradeTab === "A"
                              ? item.gradeA
                              : activeGradeTab === "B"
                                ? item.gradeB
                                : item.gradeC;
                          return (
                            <div
                              key={item.id}
                              className="card-sky-hover px-4 py-2 rounded-xl bg-sky-50/40 dark:bg-[#070D19] border border-sky-100 dark:border-sky-500/20 flex items-center justify-between gap-4"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <div className="size-8 rounded-lg bg-white dark:bg-[#0D182C] border border-sky-200 dark:border-sky-500/30 flex items-center justify-center text-sky-600 dark:text-sky-400 shrink-0">
                                  <IconComp className="size-4" />
                                </div>
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2">
                                    <span className="text-xs font-bold">
                                      {idx + 1}. {item.nameTh}
                                    </span>
                                    <span className="text-xs font-semibold text-sky-700 dark:text-sky-300">
                                      — {spec.title}
                                    </span>
                                  </div>
                                  <p className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
                                    {spec.summary}
                                  </p>
                                </div>
                              </div>
                              <div className="text-right shrink-0 flex items-center gap-3">
                                <span className="text-[11px] font-medium">{spec.status}</span>
                                <span className="px-2 py-0.5 rounded-md bg-white dark:bg-[#0D182C] border border-sky-200 dark:border-sky-500/30 font-mono text-[11px] tabular-nums">
                                  {spec.points}/{item.maxDemerit}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="flex-1 min-h-0 overflow-hidden border border-sky-100 dark:border-sky-500/20 rounded-xl">
                      <table className="w-full h-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="bg-sky-50/80 dark:bg-[#0D182C] border-b border-sky-100 dark:border-sky-500/20">
                            <th className="py-2.5 px-3 font-semibold w-[22%]">จุดตรวจ</th>
                            <th className="py-2.5 px-3 font-semibold text-emerald-700 dark:text-emerald-300 w-[26%]">
                              เกรด A (0–4)
                            </th>
                            <th className="py-2.5 px-3 font-semibold text-sky-700 dark:text-sky-300 w-[26%]">
                              เกรด B (5–9)
                            </th>
                            <th className="py-2.5 px-3 font-semibold text-red-700 dark:text-red-300 w-[26%]">
                              เกรด C/D (10–20)
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-sky-100 dark:divide-sky-500/15">
                          {QIM_CRITERIA.map((item, idx) => (
                            <tr key={item.id}>
                              <td className="py-2 px-3 align-middle">
                                <div className="font-bold">
                                  {idx + 1}. {item.nameTh}
                                </div>
                              </td>
                              <td className="py-2 px-3 align-middle font-medium text-emerald-700 dark:text-emerald-300">
                                {item.gradeA.title}
                              </td>
                              <td className="py-2 px-3 align-middle font-medium text-sky-700 dark:text-sky-300">
                                {item.gradeB.title}
                              </td>
                              <td className="py-2 px-3 align-middle font-medium text-red-700 dark:text-red-300">
                                {item.gradeC.title}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ---------------------------------------------------------------
              VIEW 4: GRADING & COLD-CHAIN (Concise)
              --------------------------------------------------------------- */}
          {activeView === "grades" && (
            <div key="grades" className="animate-panel-in h-full flex flex-col gap-3 min-h-0">
              <div className="bg-white/95 dark:bg-[#0B1322]/95 border border-sky-100 dark:border-sky-500/20 rounded-2xl p-3.5 sm:p-6 flex-1 flex flex-col justify-between gap-3 min-h-0 shadow-sm shadow-sky-900/5">
                <div className="shrink-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-sky-100 dark:border-sky-500/20 pb-3">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-[10px] sm:text-xs font-semibold text-sky-600 dark:text-sky-400 uppercase tracking-wider">
                      <ShieldCheck className="size-3.5" />
                      <span>Freshness Grades A–D</span>
                    </div>
                    <h2 className="text-base sm:text-2xl font-bold">
                      เกณฑ์เกรดคุณภาพและวิธีเก็บรักษา
                    </h2>
                  </div>
                  <button
                    onClick={() => setActiveView("scanner")}
                    className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold cursor-pointer transition-colors"
                  >
                    <Camera className="size-3.5" />
                    <span>สแกนตรวจ</span>
                  </button>
                </div>

                {/* 4-Grade Selector Tabs */}
                <div className="shrink-0 grid grid-cols-4 gap-2">
                  {FRESHNESS_GRADES.map((g) => {
                    const active = selectedGradeInfo === g.id;
                    return (
                      <button
                        key={g.id}
                        onClick={() => setSelectedGradeInfo(g.id)}
                        className={`p-2 sm:p-3 rounded-xl border text-left cursor-pointer transition-all ${
                          active
                            ? "bg-gradient-to-r from-sky-600 to-sky-500 border-sky-500 text-white shadow-sm shadow-sky-500/25"
                            : "bg-sky-50/40 dark:bg-[#0D182C] border-sky-100 dark:border-sky-500/20 hover:border-sky-400"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs sm:text-base font-bold">เกรด {g.id}</span>
                          <span
                            className={`hidden sm:inline text-[10px] font-mono ${
                              active ? "text-sky-100" : "text-slate-500 dark:text-slate-400"
                            }`}
                          >
                            {g.qimDemeritRange[0]}–{g.qimDemeritRange[1]} แต้ม
                          </span>
                        </div>
                        <span
                          className={`text-[10px] sm:text-xs block truncate mt-0.5 ${
                            active ? "text-sky-100" : "text-slate-500 dark:text-slate-400"
                          }`}
                        >
                          {g.scoreRange[0]}–{g.scoreRange[1]}%
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex-1 flex flex-col justify-between gap-2.5 sm:gap-4 min-h-0">
                  <div
                    className={`p-3 sm:p-5 rounded-xl border flex items-center justify-between gap-3 ${
                      GRADE_STYLE[currentGradeDetail.id].badge
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`size-11 sm:size-14 rounded-xl flex items-center justify-center text-xl sm:text-2xl font-bold border ${
                          GRADE_STYLE[currentGradeDetail.id].box
                        }`}
                      >
                        {currentGradeDetail.id}
                      </div>
                      <div>
                        <h3 className="text-sm sm:text-lg font-bold">
                          {currentGradeDetail.labelTh.split(" (")[0]}
                        </h3>
                        <p className="text-[11px] sm:text-xs opacity-80">
                          คะแนน QIM {currentGradeDetail.qimDemeritRange[0]}–
                          {currentGradeDetail.qimDemeritRange[1]} / 20
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-[10px] opacity-80 block">ดัชนีความสด</span>
                      <span className="text-base sm:text-2xl font-bold tabular-nums">
                        {currentGradeDetail.scoreRange[0]}–{currentGradeDetail.scoreRange[1]}%
                      </span>
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-3 gap-2.5 sm:gap-3 flex-1 min-h-0">
                    <div className="card-sky-hover p-3 sm:p-4 rounded-xl bg-sky-50/40 dark:bg-[#070D19] border border-sky-100 dark:border-sky-500/20 flex flex-col justify-center">
                      <div className="flex items-center gap-1.5 text-xs font-bold mb-1">
                        <CheckCircle2 className="size-4 text-sky-600 dark:text-sky-400" />
                        <span>การใช้งาน</span>
                      </div>
                      <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {currentGradeDetail.actionTh}
                      </p>
                    </div>

                    <div className="card-sky-hover p-3 sm:p-4 rounded-xl bg-sky-50/40 dark:bg-[#070D19] border border-sky-100 dark:border-sky-500/20 flex flex-col justify-center">
                      <div className="flex items-center gap-1.5 text-xs font-bold mb-1">
                        <ThermometerSnowflake className="size-4 text-sky-600 dark:text-sky-400" />
                        <span>การเก็บรักษา</span>
                      </div>
                      <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {currentGradeDetail.storageRecommendationTh}
                      </p>
                    </div>

                    <div className="card-sky-hover p-3 sm:p-4 rounded-xl bg-sky-50/40 dark:bg-[#070D19] border border-sky-100 dark:border-sky-500/20 flex flex-col justify-center">
                      <div className="flex items-center gap-1.5 text-xs font-bold mb-1">
                        <ShieldCheck className="size-4 text-sky-600 dark:text-sky-400" />
                        <span>เมนูแนะนำ</span>
                      </div>
                      <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        <strong className="block mb-0.5">
                          {currentGradeDetail.riskTh.split(" (")[0]}
                        </strong>
                        {currentGradeDetail.culinaryUseTh}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* ===================================================================
          MOBILE BOTTOM NAV (Sky-White / Sky-Black)
          =================================================================== */}
      <nav className="no-print md:hidden shrink-0 bg-white/95 dark:bg-[#08101E]/95 backdrop-blur-md border-t border-sky-100 dark:border-sky-500/20 px-1.5 py-1.5 grid grid-cols-5 gap-1">
        <button
          onClick={() => setActiveView("overview")}
          className={`py-1.5 px-1 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium cursor-pointer transition-colors ${
            activeView === "overview"
              ? "bg-sky-600 text-white shadow-xs"
              : "text-slate-600 dark:text-slate-400"
          }`}
        >
          <Home className="size-4" />
          <span>หน้าหลัก</span>
        </button>
        <button
          onClick={() => setActiveView("scanner")}
          className={`py-1.5 px-1 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium cursor-pointer transition-colors ${
            activeView === "scanner"
              ? "bg-sky-600 text-white shadow-xs"
              : "text-slate-600 dark:text-slate-400"
          }`}
        >
          <Camera className="size-4" />
          <span>สแกน</span>
        </button>
        <button
          onClick={() => setActiveView("criteria")}
          className={`py-1.5 px-1 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium cursor-pointer transition-colors ${
            activeView === "criteria"
              ? "bg-sky-600 text-white shadow-xs"
              : "text-slate-600 dark:text-slate-400"
          }`}
        >
          <Scale className="size-4" />
          <span>เกณฑ์ QIM</span>
        </button>
        <button
          onClick={() => setActiveView("grades")}
          className={`py-1.5 px-1 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium cursor-pointer transition-colors ${
            activeView === "grades"
              ? "bg-sky-600 text-white shadow-xs"
              : "text-slate-600 dark:text-slate-400"
          }`}
        >
          <ShieldCheck className="size-4" />
          <span>เกรด A–D</span>
        </button>
        <Link
          to="/species"
          className="py-1.5 px-1 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium text-slate-600 dark:text-slate-400 hover:text-sky-600"
        >
          <BookOpen className="size-4" />
          <span>สายพันธุ์</span>
        </Link>
      </nav>
    </div>
  );
}
