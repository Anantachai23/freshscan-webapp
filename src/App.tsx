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
  SlidersHorizontal,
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
import sampleFishImg from "@/assets/fish-sample.jpg";

// =========================================================================
// ORGANOLEPTIC QIM CRITERIA DATA (5 DIMENSIONS)
// =========================================================================
interface QIMCriterionSpec {
  id: string;
  shortTh: string;
  nameTh: string;
  nameEn: string;
  icon: typeof Eye;
  maxDemerit: number;
  gradeA: { title: string; description: string; points: number; status: string };
  gradeB: { title: string; description: string; points: number; status: string };
  gradeC: { title: string; description: string; points: number; status: string };
}

const QIM_CRITERIA: QIMCriterionSpec[] = [
  {
    id: "eyes",
    shortTh: "เลนส์ตา",
    nameTh: "เลนส์ตาและกระจกตา",
    nameEn: "Eyes & Corneal Clarity",
    icon: Eye,
    maxDemerit: 4,
    gradeA: {
      title: "ตานูน กลม ใสเป็นประกาย ม่านตาดำสนิท",
      description: "กระจกตานูนใส ไร้รอยบุ๋ม ไร้ฝ้าขุ่น เลนส์ตาโปร่งแสง มองเห็นม่านตาดำชัดเจน",
      points: 0,
      status: "ผ่านเกณฑ์ระดับพรีเมียม",
    },
    gradeB: {
      title: "ตาราบลงเล็กน้อย เริ่มมีฝ้าขุ่นจาง",
      description: "กระจกตาเริ่มแบนราบ มีฝ้าสีเทาจางกระจายบางส่วน ม่านตามัวลงเล็กน้อย",
      points: 2,
      status: "เกณฑ์มาตรฐานเพื่อการปรุงสุก",
    },
    gradeC: {
      title: "ตาบุ๋มลึก มีฝ้าขุ่นหนาหรือมีรอยเลือดคั่ง",
      description: "ลูกตาบุ๋มยุบตัวลงชัดเจน กระจกตาขุ่นมัวสีเทาเข้มหรือมีเลือดออกในช่องตา",
      points: 4,
      status: "เสื่อมสภาพ ไม่ควรบริโภค",
    },
  },
  {
    id: "gills",
    shortTh: "เหงือก",
    nameTh: "เหงือกและกลิ่นไอทะเล",
    nameEn: "Gills & Oceanic Aroma",
    icon: Activity,
    maxDemerit: 4,
    gradeA: {
      title: "สีแดงสดธรรมชาติ กลิ่นไอทะเลสดชื่น",
      description:
        "แผ่นซี่เหงือกเรียงตัวเป็นระเบียบ สีแดงสดคล้ายเลือดนก เมือกใสบาง ไร้กลิ่นคาวหรือแอมโมเนีย",
      points: 0,
      status: "ผ่านเกณฑ์ระดับพรีเมียม",
    },
    gradeB: {
      title: "สีชมพูซีดหรือน้ำตาลแดง เมือกเริ่มขุ่น",
      description:
        "สีของเหงือกเริ่มซีดลงเป็นชมพูอ่อนหรือน้ำตาลปน เมือกเริ่มเหนียวขุ่น กลิ่นจืดปนคาวอ่อน",
      points: 2,
      status: "เกณฑ์มาตรฐานเพื่อการปรุงสุก",
    },
    gradeC: {
      title: "สีน้ำตาลคล้ำหรือเทาหม่น เมือกเหนียวหนา กลิ่นเน่าเสีย",
      description:
        "เหงือกมีสีคล้ำจัดหรือเทา เมือกเหนียวหนาเป็นลิ่ม มีกลิ่นคาวรุนแรงหรือกลิ่นแอมโมเนียชัดเจน",
      points: 4,
      status: "เสื่อมสภาพ ไม่ควรบริโภค",
    },
  },
  {
    id: "skin",
    shortTh: "ผิวหนัง",
    nameTh: "ผิวหนัง เกล็ด และเม็ดสี",
    nameEn: "Skin, Scales & Pigmentation",
    icon: Layers,
    maxDemerit: 4,
    gradeA: {
      title: "เกล็ดแนบสนิท แวววาว เม็ดสีสดใสชัดเจน",
      description: "เกล็ดเรียงตัวแน่นไม่หลุดร่วง สะท้อนแสงได้ดี เม็ดสีตามธรรมชาติสดใส ชุ่มชื้น",
      points: 0,
      status: "ผ่านเกณฑ์ระดับพรีเมียม",
    },
    gradeB: {
      title: "เกล็ดเริ่มหลุดง่าย สีเริ่มด้าน เมือกขุ่นเล็กน้อย",
      description: "ความวาวของผิวลดลง เม็ดสีเริ่มซีดจาง เกล็ดเริ่มหลุดลอกเมื่อสัมผัสเล็กน้อย",
      points: 2,
      status: "เกณฑ์มาตรฐานเพื่อการปรุงสุก",
    },
    gradeC: {
      title: "เกล็ดหลุดร่วงง่าย ผิวซีดด่าง เมือกขุ่นหนาคล้ำ",
      description: "ผิวหนังมีรอยด่างซีด เมือกขุ่นคล้ำปกคลุมหนาแน่น เกล็ดหลุดร่วงเป็นบริเวณกว้าง",
      points: 4,
      status: "เสื่อมสภาพ ไม่ควรบริโภค",
    },
  },
  {
    id: "flesh",
    shortTh: "กล้ามเนื้อ",
    nameTh: "ความยืดหยุ่นของกล้ามเนื้อ",
    nameEn: "Muscle Firmness & Elasticity",
    icon: ShieldCheck,
    maxDemerit: 4,
    gradeA: {
      title: "กล้ามเนื้อแน่นตึง กดแล้วคืนรูปทันที",
      description:
        "เส้นใยกล้ามเนื้อมีความยืดหยุ่นสูง เมื่อใช้นิ้วกดลงบนลำตัว เนื้อจะคืนรูปทันทีโดยไม่ทิ้งรอยบุ๋ม",
      points: 0,
      status: "ผ่านเกณฑ์ระดับพรีเมียม",
    },
    gradeB: {
      title: "กล้ามเนื้อเริ่มนิ่ม คืนตัวช้าเมื่อถูกกด",
      description:
        "เนื้อสัมผัสเริ่มนิ่มลงเล็กน้อย เมื่อกดแล้วยังคืนรูปได้แต่ใช้เวลาช้าลง เนื้อไม่เละ",
      points: 2,
      status: "เกณฑ์มาตรฐานเพื่อการปรุงสุก",
    },
    gradeC: {
      title: "กล้ามเนื้อนิ่มเละ บุ๋มถาวร เนื้อแยกตัวเมื่อสัมผัส",
      description:
        "เนื้อปลานิ่มเละ ยุบตัวบุ๋มถาวรไม่คืนรูป เส้นใยกล้ามเนื้อสลายตัวจนสัมผัสถึงความเปื่อยยุ่ย",
      points: 4,
      status: "เสื่อมสภาพ ไม่ควรบริโภค",
    },
  },
  {
    id: "belly",
    shortTh: "ช่องท้อง",
    nameTh: "ความสมบูรณ์ของช่องท้อง",
    nameEn: "Abdominal Cavity & Viscera",
    icon: Scale,
    maxDemerit: 4,
    gradeA: {
      title: "ผนังช่องท้องแน่นสมบูรณ์ ท้องไม่แตก ไร้รอยช้ำ",
      description:
        "โครงสร้างช่องท้องแข็งแรง แน่นตึง ไม่มีรอยฉีกขาดหรือมีน้ำเยิ้ม ไร้รอยเลือดคั่งภายใน",
      points: 0,
      status: "ผ่านเกณฑ์ระดับพรีเมียม",
    },
    gradeB: {
      title: "ผนังช่องท้องเริ่มนิ่ม สีภายในเริ่มเปลี่ยน ยังไม่แตก",
      description: "ผนังหน้าท้องเริ่มนิ่มลงแต่ยังคงรูปได้ ไม่แตก ไม่มีอวัยวะภายในไหลออกมา",
      points: 2,
      status: "เกณฑ์มาตรฐานเพื่อการปรุงสุก",
    },
    gradeC: {
      title: "ผนังท้องแตก อวัยวะภายในทะลัก มีกลิ่นเน่าเสีย",
      description: "ผนังช่องท้องเปื่อยยุ่ยจนแตก มีน้ำคาวเลือดและอวัยวะภายในทะลัก ส่งกลิ่นเหม็นเน่า",
      points: 4,
      status: "เสื่อมสภาพ ไม่ควรบริโภค",
    },
  },
];

type MainView = "overview" | "scanner" | "criteria" | "grades";

const GRADE_STYLE: Record<
  FreshnessGrade,
  { badge: string; box: string; accent: string; text: string }
> = {
  A: {
    badge: "bg-emerald-50 text-emerald-800 border-emerald-200",
    box: "bg-emerald-700 text-white border-emerald-800",
    accent: "bg-emerald-700",
    text: "text-emerald-800",
  },
  B: {
    badge: "bg-sky-50 text-sky-800 border-sky-200",
    box: "bg-sky-700 text-white border-sky-800",
    accent: "bg-sky-700",
    text: "text-sky-800",
  },
  C: {
    badge: "bg-amber-50 text-amber-800 border-amber-200",
    box: "bg-amber-700 text-white border-amber-800",
    accent: "bg-amber-700",
    text: "text-amber-800",
  },
  D: {
    badge: "bg-red-50 text-red-800 border-red-200",
    box: "bg-red-700 text-white border-red-800",
    accent: "bg-red-700",
    text: "text-red-800",
  },
};

export function App() {
  // Primary Viewport Navigation (Zero outer page scrolling on mobile & desktop)
  const [activeView, setActiveView] = useState<MainView>("overview");

  // Scanner Workspace State
  const [selectedSpecies, setSelectedSpecies] = useState<SeafoodTypeId>("fish");
  const [mobileScannerStep, setMobileScannerStep] = useState<"input" | "report">("input");
  const [activeReportTab, setActiveReportTab] = useState<"certificate" | "dimensions" | "storage">(
    "certificate",
  );
  const [mobileDimPage, setMobileDimPage] = useState(0); // Paginate 5 QIM criteria cleanly on small mobile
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

  // QIM Criteria State
  const [activeGradeTab, setActiveGradeTab] = useState<"A" | "B" | "C">("A");
  const [criteriaViewMode, setCriteriaViewMode] = useState<"cards" | "table">("cards");
  const [mobileCriterionIdx, setMobileCriterionIdx] = useState(0);

  // Grades Matrix State
  const [selectedGradeInfo, setSelectedGradeInfo] = useState<FreshnessGrade>("A");

  // Execute Visual Biomarker Analysis (guarded against concurrent stale results)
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
      }, 250),
      setTimeout(() => {
        if (analysisRunIdRef.current === runId) setScanStep(3);
      }, 500),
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
          title: "โปรดใส่รูปภาพอาหารทะเลที่ถูกต้อง",
          message:
            "ระบบไม่สามารถตรวจจับคุณลักษณะของอาหารทะเล (ปลา กุ้ง หมึก หอย) ในภาพนี้ได้ กรุณาถ่ายภาพหรืออัปโหลดภาพอาหารทะเลที่ชัดเจน",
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
        title: "ไม่สามารถอ่านไฟล์ภาพได้",
        message: "ไฟล์ภาพอาจเสียหายหรือไม่รองรับ กรุณาเลือกไฟล์ JPEG, PNG หรือ WebP",
      });
      setMobileScannerStep("report");
    }
  };

  const handleLoadSample = async () => {
    setSelectedSpecies("fish");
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
    <div className="print-allow h-[100dvh] w-full overflow-hidden flex flex-col bg-[#F7F8FA] text-[#0C1E35]">
      {/* ===================================================================
          TOP INSTITUTIONAL HEADER (Static, Formal, Classic)
          =================================================================== */}
      <header className="no-print shrink-0 bg-white border-b border-slate-200 px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-3">
        <button
          onClick={() => setActiveView("overview")}
          className="flex items-center gap-2.5 text-left cursor-pointer min-w-0"
        >
          <FreshScanSeal className="size-9" />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-display font-bold text-base sm:text-lg tracking-tight text-[#0C1E35] leading-none">
                FRESH<span className="text-[#9E7E43]">SCAN</span>
              </span>
              <span className="px-1.5 py-0.5 rounded text-[9px] font-semibold tracking-wider uppercase bg-[#0C1E35] text-white leading-none">
                QIM
              </span>
            </div>
            <span className="text-[10px] sm:text-[11px] text-slate-500 block truncate leading-tight mt-0.5">
              ระบบตรวจประเมินมาตรฐานความสดอาหารทะเล
            </span>
          </div>
        </button>

        {/* Desktop Primary Workspace Tabs */}
        <nav className="hidden md:flex items-center gap-1 bg-[#F7F8FA] p-1 rounded-lg border border-slate-200">
          <button
            onClick={() => setActiveView("overview")}
            className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeView === "overview"
                ? "bg-[#0C1E35] text-white"
                : "text-slate-600 hover:text-[#0C1E35] hover:bg-white"
            }`}
          >
            <Home className="size-3.5" strokeWidth={1.75} />
            <span>หน้าหลัก</span>
          </button>
          <button
            onClick={() => setActiveView("scanner")}
            className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeView === "scanner"
                ? "bg-[#0C1E35] text-white"
                : "text-slate-600 hover:text-[#0C1E35] hover:bg-white"
            }`}
          >
            <Camera className="size-3.5" strokeWidth={1.75} />
            <span>ตรวจวัดความสด</span>
          </button>
          <button
            onClick={() => setActiveView("criteria")}
            className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeView === "criteria"
                ? "bg-[#0C1E35] text-white"
                : "text-slate-600 hover:text-[#0C1E35] hover:bg-white"
            }`}
          >
            <Scale className="size-3.5" strokeWidth={1.75} />
            <span>เกณฑ์ QIM 5 มิติ</span>
          </button>
          <button
            onClick={() => setActiveView("grades")}
            className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeView === "grades"
                ? "bg-[#0C1E35] text-white"
                : "text-slate-600 hover:text-[#0C1E35] hover:bg-white"
            }`}
          >
            <ShieldCheck className="size-3.5" strokeWidth={1.75} />
            <span>เกณฑ์คัดเกรด A–D</span>
          </button>
        </nav>

        {/* Secondary Route Links & Direct Scan CTA */}
        <div className="flex items-center gap-2 shrink-0">
          <Link
            to="/species"
            className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors"
          >
            <BookOpen className="size-3.5 text-[#9E7E43]" strokeWidth={1.75} />
            <span>สายพันธุ์</span>
          </Link>
          <Link
            to="/dataset"
            className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors"
          >
            <Database className="size-3.5 text-[#9E7E43]" strokeWidth={1.75} />
            <span>ฐานข้อมูล</span>
          </Link>
          <button
            onClick={() => {
              setActiveView("scanner");
              setMobileScannerStep("input");
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-4 sm:py-2 rounded-lg text-xs font-semibold text-white bg-[#0C1E35] hover:bg-[#163154] transition-colors cursor-pointer"
          >
            <Camera className="size-3.5" strokeWidth={1.75} />
            <span>เริ่มตรวจวัด</span>
          </button>
        </div>
      </header>

      {/* ===================================================================
          MAIN FIXED-VIEWPORT WORKSPACE (No page scrolling on mobile/desktop)
          =================================================================== */}
      <main className="print-allow flex-1 min-h-0 overflow-hidden px-3 py-2 sm:px-6 sm:py-5">
        <div className="mx-auto max-w-7xl h-full flex flex-col">
          {/* ---------------------------------------------------------------
              VIEW 1: OVERVIEW (Classic Institutional Executive Landing)
              --------------------------------------------------------------- */}
          {activeView === "overview" && (
            <div className="h-full flex flex-col justify-between gap-2 sm:gap-5">
              {/* Hero Editorial Card */}
              <section className="bg-white border border-slate-200 rounded-xl p-3.5 sm:p-8 shadow-xs flex flex-col justify-center flex-1 min-h-0">
                <div className="max-w-3xl">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 sm:py-1 rounded border border-[#9E7E43]/40 bg-[#FBF8F1] text-[10px] sm:text-xs font-semibold tracking-wide text-[#7A5E2B] uppercase mb-2 sm:mb-4">
                    <Scale className="size-3.5" strokeWidth={1.75} />
                    <span>Quality Index Method (QIM) · TAS 7001–7004</span>
                  </div>

                  <h1 className="text-lg sm:text-4xl lg:text-[42px] font-bold text-[#0C1E35] leading-snug sm:leading-tight">
                    ระบบตรวจประเมินความสดอาหารทะเล
                    <span className="block text-[#0E5A73] mt-0.5 sm:mt-1 font-semibold">
                      ด้วยคอมพิวเตอร์วิทัศน์มาตรฐานสากล
                    </span>
                  </h1>

                  <p className="mt-1.5 sm:mt-3 text-[11px] sm:text-base text-slate-600 leading-relaxed max-w-2xl line-clamp-3 sm:line-clamp-none">
                    วิเคราะห์คุณภาพและสุขอนามัยสัตว์น้ำจากภาพถ่ายตามเกณฑ์ Quality Index Method (QIM)
                    ประมวลผลภายในอุปกรณ์เพื่อคัดเกรดคุณภาพ A–D พร้อมคำแนะนำการจัดเก็บ Cold-Chain
                    0–2°C อย่างเป็นทางการ
                  </p>

                  <div className="mt-3 sm:mt-6 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3">
                    <button
                      onClick={() => {
                        setActiveView("scanner");
                        setMobileScannerStep("input");
                      }}
                      className="px-4 py-2 sm:px-5 sm:py-3 rounded-lg bg-[#0C1E35] hover:bg-[#163154] text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <Camera className="size-4" strokeWidth={1.75} />
                      <span>เปิดระบบตรวจวัดความสด</span>
                      <ArrowRight className="size-4" strokeWidth={1.75} />
                    </button>

                    <div className="grid grid-cols-2 sm:flex gap-2">
                      <button
                        onClick={() => setActiveView("criteria")}
                        className="px-3 py-2 sm:px-4 sm:py-3 rounded-lg bg-white hover:bg-slate-50 text-[#0C1E35] border border-slate-300 text-xs sm:text-sm font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Scale className="size-3.5 text-[#9E7E43]" strokeWidth={1.75} />
                        <span>เกณฑ์ QIM 5 มิติ</span>
                      </button>
                      <Link
                        to="/species"
                        className="px-3 py-2 sm:px-4 sm:py-3 rounded-lg bg-white hover:bg-slate-50 text-[#0C1E35] border border-slate-300 text-xs sm:text-sm font-medium flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <BookOpen className="size-3.5 text-[#9E7E43]" strokeWidth={1.75} />
                        <span>คู่มือสายพันธุ์</span>
                      </Link>
                    </div>
                  </div>
                </div>
              </section>

              {/* 4 Species Quick-Access Strip */}
              <section className="shrink-0">
                <div className="flex items-center justify-between mb-1 sm:mb-2 px-0.5">
                  <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-slate-500">
                    เลือกประเภทวัตถุดิบเพื่อตรวจวัดทันที
                  </span>
                  <Link
                    to="/analyze"
                    className="hidden sm:inline-flex items-center gap-1 text-xs font-medium text-[#0E5A73] hover:underline"
                  >
                    <BarChart3 className="size-3.5" strokeWidth={1.75} />
                    <span>โหมดวิเคราะห์เชิงลึกและกราฟสถิติ</span>
                  </Link>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 sm:gap-3">
                  {SEAFOOD_TYPES.map((type) => (
                    <button
                      key={type.id}
                      onClick={() => openScannerWithSpecies(type.id)}
                      className="bg-white border border-slate-200 hover:border-[#0C1E35] rounded-xl p-2 sm:p-4 text-left flex items-center gap-2 sm:gap-3.5 transition-colors cursor-pointer"
                    >
                      <div className="size-8 sm:size-11 rounded-lg bg-[#F7F8FA] border border-slate-200 flex items-center justify-center text-[#0C1E35] shrink-0">
                        <SeafoodCategoryIcon type={type.id} className="size-4 sm:size-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-bold text-[#0C1E35] truncate">
                          {type.labelTh.split("และ")[0]}
                        </div>
                        <div className="text-[10px] sm:text-[11px] text-slate-500 truncate">
                          {type.standardDoc.split(" &")[0]}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </section>

              {/* Bottom 3-Pillar Institutional Summary Bar */}
              <section className="shrink-0 grid grid-cols-3 gap-1.5 sm:gap-3">
                <div className="bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 sm:px-4 sm:py-3">
                  <div className="text-[10px] sm:text-xs text-slate-500 truncate">
                    คะแนนจุดด้อย QIM
                  </div>
                  <div className="text-xs sm:text-lg font-bold text-[#0C1E35] tabular-nums">
                    0–20 คะแนน
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 sm:px-4 sm:py-3">
                  <div className="text-[10px] sm:text-xs text-slate-500 truncate">
                    ควบคุมความเย็น
                  </div>
                  <div className="text-xs sm:text-lg font-bold text-[#0E5A73] tabular-nums">
                    0°C – 2°C
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 sm:px-4 sm:py-3">
                  <div className="text-[10px] sm:text-xs text-slate-500 truncate">ประมวลผลภาพ</div>
                  <div className="text-xs sm:text-lg font-bold text-[#0C1E35] truncate">
                    100% บนอุปกรณ์
                  </div>
                </div>
              </section>
            </div>
          )}

          {/* ---------------------------------------------------------------
              VIEW 2: SCANNER STUDIO (Single-Viewport Inspection Workspace)
              --------------------------------------------------------------- */}
          {activeView === "scanner" && (
            <div className="h-full flex flex-col gap-2.5 sm:gap-4 min-h-0">
              {/* Top Species Bar & Mobile Step Toggle */}
              <div className="no-print shrink-0 flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0C1E35]">
                    <SlidersHorizontal className="size-3.5 text-[#9E7E43]" strokeWidth={1.75} />
                    <span>ประเภทวัตถุดิบที่ตรวจประเมิน</span>
                    {analyzeResult?.detectedTypeGuess && (
                      <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-[10px] font-medium text-[#0E5A73]">
                        ระบบจำแนก:{" "}
                        {
                          SEAFOOD_TYPES.find(
                            (t) => t.id === analyzeResult.detectedTypeGuess,
                          )?.labelTh.split("และ")[0]
                        }
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={handleLoadSample}
                      className="px-2.5 py-1 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-[11px] font-medium text-[#0C1E35] flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <ImageIcon className="size-3 text-[#9E7E43]" strokeWidth={1.75} />
                      <span>ทดสอบภาพตัวอย่าง</span>
                    </button>
                    <Link
                      to="/analyze"
                      className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-[11px] font-medium text-[#0E5A73] transition-colors"
                    >
                      <BarChart3 className="size-3" strokeWidth={1.75} />
                      <span>โหมดกราฟและกล้องสด</span>
                    </Link>
                  </div>
                </div>

                {/* 4-Category Selector (Vector Icons, Zero Emojis) */}
                <div className="grid grid-cols-4 gap-1.5 sm:gap-2.5">
                  {SEAFOOD_TYPES.map((type) => {
                    const isSelected = selectedSpecies === type.id;
                    const isDetected = analyzeResult?.detectedTypeGuess === type.id;
                    return (
                      <button
                        key={type.id}
                        onClick={() => handleSpeciesSelect(type.id)}
                        className={`px-2 py-1.5 sm:px-3 sm:py-2 rounded-lg border text-left flex items-center justify-between gap-1.5 transition-colors cursor-pointer ${
                          isSelected
                            ? "bg-[#0C1E35] border-[#0C1E35] text-white"
                            : "bg-white border-slate-200 hover:border-slate-400 text-[#0C1E35]"
                        }`}
                      >
                        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                          <SeafoodCategoryIcon
                            type={type.id}
                            className={`size-4 shrink-0 ${isSelected ? "text-[#C5A568]" : "text-[#0E5A73]"}`}
                          />
                          <div className="min-w-0">
                            <span className="text-[11px] sm:text-xs font-semibold block truncate leading-tight">
                              {type.labelTh.split("และ")[0]}
                            </span>
                            <span
                              className={`hidden sm:block text-[9px] truncate leading-tight ${
                                isSelected ? "text-slate-300" : "text-slate-500"
                              }`}
                            >
                              {type.standardDoc.split(" &")[0]}
                            </span>
                          </div>
                        </div>
                        {isDetected && (
                          <span
                            className={`hidden md:inline-block px-1.5 py-0.5 rounded text-[9px] font-semibold shrink-0 ${
                              isSelected
                                ? "bg-white/15 text-white"
                                : "bg-sky-50 text-[#0E5A73] border border-sky-200"
                            }`}
                          >
                            ตรงกลุ่ม
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Mobile 2-Step View Switcher (Eliminates vertical scroll on mobile) */}
                <div className="lg:hidden grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-200/70 border border-slate-200">
                  <button
                    onClick={() => setMobileScannerStep("input")}
                    className={`py-1.5 px-2 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                      mobileScannerStep === "input"
                        ? "bg-white text-[#0C1E35] shadow-xs"
                        : "text-slate-600"
                    }`}
                  >
                    <Camera className="size-3.5" strokeWidth={1.75} />
                    <span>1. นำเข้าภาพตัวอย่าง</span>
                  </button>
                  <button
                    onClick={() => setMobileScannerStep("report")}
                    className={`py-1.5 px-2 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                      mobileScannerStep === "report"
                        ? "bg-white text-[#0C1E35] shadow-xs"
                        : "text-slate-600"
                    }`}
                  >
                    <FileText className="size-3.5" strokeWidth={1.75} />
                    <span>
                      2. รายงานผล
                      {analyzeResult ? ` (เกรด ${analyzeResult.overallGrade})` : ""}
                    </span>
                  </button>
                </div>
              </div>

              {/* Hidden File Inputs */}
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

              {/* Main 2-Column Laboratory Workspace */}
              <div className="flex-1 min-h-0 grid lg:grid-cols-12 gap-3 sm:gap-5">
                {/* LEFT COLUMN: Specimen Input / Preview (5 Cols) */}
                <div
                  className={`no-print lg:col-span-5 bg-white border border-slate-200 rounded-xl p-3 sm:p-5 flex-col justify-between min-h-0 ${
                    mobileScannerStep === "input" ? "flex" : "hidden lg:flex"
                  }`}
                >
                  {!uploadedImage ? (
                    <div className="flex-1 flex flex-col items-center justify-center text-center border border-dashed border-slate-300 rounded-lg bg-[#F7F8FA] p-4 sm:p-6">
                      <div className="size-12 sm:size-14 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-[#0C1E35] mb-3 shadow-xs">
                        <Camera className="size-6" strokeWidth={1.6} />
                      </div>
                      <h2 className="text-sm sm:text-base font-bold text-[#0C1E35]">
                        นำเข้าภาพถ่ายตัวอย่างอาหารทะเล
                      </h2>
                      <p className="text-[11px] sm:text-xs text-slate-600 max-w-xs mt-1 leading-relaxed">
                        ถ่ายภาพบริเวณส่วนหัว ดวงตา เหงือก เปลือก หรือลำตัวในสภาพแสงที่ชัดเจน
                      </p>

                      <div className="mt-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2 w-full max-w-xs">
                        <button
                          onClick={() => cameraInputRef.current?.click()}
                          className="flex-1 py-2.5 px-4 rounded-lg bg-[#0C1E35] hover:bg-[#163154] text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
                        >
                          <Camera className="size-4" strokeWidth={1.75} />
                          <span>ถ่ายภาพด้วยกล้อง</span>
                        </button>
                        <button
                          onClick={() => fileInputRef.current?.click()}
                          className="flex-1 py-2.5 px-4 rounded-lg bg-white hover:bg-slate-50 text-[#0C1E35] border border-slate-300 text-xs sm:text-sm font-medium flex items-center justify-center gap-2 cursor-pointer transition-colors"
                        >
                          <Upload className="size-4" strokeWidth={1.75} />
                          <span>เลือกไฟล์ภาพ</span>
                        </button>
                      </div>

                      <div className="mt-4 pt-3 border-t border-slate-200 w-full max-w-xs text-[11px] text-slate-500">
                        เกณฑ์อ้างอิง: {currentTypeDef.standardDoc}
                      </div>
                    </div>
                  ) : (
                    <div className="flex-1 flex flex-col justify-between gap-2.5 min-h-0">
                      {/* Specimen Frame with Static Inspection Reticles */}
                      <div className="relative flex-1 min-h-0 rounded-lg overflow-hidden border border-slate-200 bg-slate-900 flex items-center justify-center">
                        <img
                          src={uploadedImage}
                          alt="Seafood specimen"
                          className="w-full h-full object-contain"
                        />
                        <div className="absolute top-2.5 left-2.5 w-3.5 h-3.5 border-t-2 border-l-2 border-white/80 pointer-events-none" />
                        <div className="absolute top-2.5 right-2.5 w-3.5 h-3.5 border-t-2 border-r-2 border-white/80 pointer-events-none" />
                        <div className="absolute bottom-2.5 left-2.5 w-3.5 h-3.5 border-b-2 border-l-2 border-white/80 pointer-events-none" />
                        <div className="absolute bottom-2.5 right-2.5 w-3.5 h-3.5 border-b-2 border-r-2 border-white/80 pointer-events-none" />

                        {validationError && (
                          <div className="absolute inset-x-0 bottom-0 bg-red-900/95 border-t border-red-400 py-1.5 px-3 flex items-center justify-center gap-2 text-[11px] text-white">
                            <AlertTriangle className="size-3.5 shrink-0" strokeWidth={1.75} />
                            <span className="font-medium">ไม่พบคุณลักษณะอาหารทะเลในภาพ</span>
                          </div>
                        )}
                      </div>

                      {/* Image Action Controls */}
                      <div className="shrink-0 flex items-center justify-between gap-1.5 pt-2 border-t border-slate-200 text-xs">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <button
                            onClick={() => cameraInputRef.current?.click()}
                            className="px-2.5 py-1.5 rounded-md bg-[#0C1E35] hover:bg-[#163154] text-white flex items-center gap-1 cursor-pointer text-xs font-medium transition-colors"
                          >
                            <Camera className="size-3.5" strokeWidth={1.75} />
                            <span>ถ่ายใหม่</span>
                          </button>
                          <button
                            onClick={() => fileInputRef.current?.click()}
                            className="px-2.5 py-1.5 rounded-md bg-white hover:bg-slate-50 border border-slate-300 text-[#0C1E35] cursor-pointer text-xs font-medium transition-colors"
                          >
                            เปลี่ยนรูป
                          </button>
                          <button
                            onClick={() => executeAnalysis(uploadedImage)}
                            disabled={isScanning}
                            className="px-2.5 py-1.5 rounded-md bg-slate-100 hover:bg-slate-200 border border-slate-300 text-[#0C1E35] flex items-center gap-1 cursor-pointer disabled:opacity-50 text-xs font-medium transition-colors"
                          >
                            <RefreshCw className="size-3.5" strokeWidth={1.75} />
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
                          className="text-slate-500 hover:text-red-700 transition-colors cursor-pointer p-1.5 flex items-center gap-1 text-xs"
                          aria-label="ลบภาพ"
                        >
                          <Trash2 className="size-3.5" strokeWidth={1.75} />
                          <span className="hidden sm:inline">ลบภาพ</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* RIGHT COLUMN: Official Inspection Certificate & Report (7 Cols) */}
                <div
                  className={`lg:col-span-7 bg-white border border-slate-200 rounded-xl p-3 sm:p-5 flex-col justify-between min-h-0 ${
                    mobileScannerStep === "report" ? "flex" : "hidden lg:flex"
                  }`}
                >
                  {isScanning ? (
                    <div className="flex-1 flex flex-col items-center justify-center text-center p-6">
                      <div className="size-12 rounded-xl bg-[#F7F8FA] border border-slate-200 flex items-center justify-center text-[#0C1E35] mb-3">
                        <FileText className="size-6" strokeWidth={1.6} />
                      </div>
                      <h3 className="text-sm sm:text-base font-bold text-[#0C1E35]">
                        {scanStep === 1
                          ? "ขั้นตอน 1/3: กำลังตรวจวัดคุณลักษณะทางกายภาพ..."
                          : scanStep === 2
                            ? "ขั้นตอน 2/3: กำลังวิเคราะห์เม็ดสีชีวภาพ..."
                            : "ขั้นตอน 3/3: กำลังคำนวณคะแนนมาตรฐาน QIM..."}
                      </h3>
                      <p className="text-xs text-slate-500 mt-1">
                        ประมวลผลด้วย Edge Computer Vision ตามเกณฑ์ {currentTypeDef.standardDoc}
                      </p>
                    </div>
                  ) : validationError ? (
                    /* Official Rejection Notice */
                    <div className="flex-1 flex flex-col items-center justify-center text-center p-2 sm:p-4">
                      <div className="size-11 sm:size-12 rounded-xl bg-red-50 border border-red-200 text-red-700 flex items-center justify-center mb-2.5">
                        <AlertTriangle className="size-6" strokeWidth={1.75} />
                      </div>
                      <span className="px-2.5 py-0.5 rounded text-[10px] font-semibold bg-red-50 text-red-800 border border-red-200 mb-1.5">
                        SAMPLE REJECTED
                      </span>
                      <h3 className="text-sm sm:text-lg font-bold text-[#0C1E35]">
                        {validationError.title}
                      </h3>
                      <p className="text-xs text-slate-600 max-w-md mt-1 leading-relaxed">
                        {validationError.message}
                      </p>

                      <div className="mt-3 p-3 rounded-lg bg-[#F7F8FA] border border-slate-200 text-left text-[11px] text-slate-600 max-w-md w-full space-y-1">
                        <span className="font-semibold text-[#0C1E35] block">
                          ข้อแนะนำในการถ่ายภาพตัวอย่าง:
                        </span>
                        <p>1. ถ่ายในบริเวณที่มีแสงสว่างสม่ำเสมอ ไม่ย้อนแสง</p>
                        <p>2. แสดงส่วนหัว ดวงตา เหงือก เปลือก หรือลำตัวชัดเจน</p>
                        <p>3. หลีกเลี่ยงภาพเอกสาร ภาพบุคคล หรือพื้นผิวเรียบทั่วไป</p>
                      </div>

                      <div className="mt-4 flex items-center gap-2">
                        <button
                          onClick={() => cameraInputRef.current?.click()}
                          className="px-4 py-2 rounded-lg bg-[#0C1E35] hover:bg-[#163154] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
                        >
                          <Camera className="size-3.5" strokeWidth={1.75} />
                          <span>ถ่ายภาพใหม่</span>
                        </button>
                        <button
                          onClick={() => fileInputRef.current?.click()}
                          className="px-4 py-2 rounded-lg bg-white hover:bg-slate-50 text-[#0C1E35] border border-slate-300 text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors"
                        >
                          <Upload className="size-3.5" strokeWidth={1.75} />
                          <span>เลือกภาพอื่น</span>
                        </button>
                      </div>
                    </div>
                  ) : analyzeResult ? (
                    /* Official Assessment Report */
                    <div className="flex-1 flex flex-col justify-between gap-2.5 min-h-0">
                      {/* Report Sub-Tabs */}
                      <div className="shrink-0 grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#F7F8FA] border border-slate-200 text-[11px] sm:text-xs">
                        <button
                          onClick={() => setActiveReportTab("certificate")}
                          className={`py-1.5 px-2 rounded-md font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                            activeReportTab === "certificate"
                              ? "bg-[#0C1E35] text-white"
                              : "text-slate-600 hover:text-[#0C1E35]"
                          }`}
                        >
                          <Award className="size-3.5" strokeWidth={1.75} />
                          <span>ใบรับรองผล</span>
                        </button>
                        <button
                          onClick={() => setActiveReportTab("dimensions")}
                          className={`py-1.5 px-2 rounded-md font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                            activeReportTab === "dimensions"
                              ? "bg-[#0C1E35] text-white"
                              : "text-slate-600 hover:text-[#0C1E35]"
                          }`}
                        >
                          <Layers className="size-3.5" strokeWidth={1.75} />
                          <span>เกณฑ์ 5 มิติ</span>
                        </button>
                        <button
                          onClick={() => setActiveReportTab("storage")}
                          className={`py-1.5 px-2 rounded-md font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                            activeReportTab === "storage"
                              ? "bg-[#0C1E35] text-white"
                              : "text-slate-600 hover:text-[#0C1E35]"
                          }`}
                        >
                          <ShieldCheck className="size-3.5" strokeWidth={1.75} />
                          <span>การจัดเก็บ</span>
                        </button>
                      </div>

                      {/* SUB-TAB 1: OFFICIAL CERTIFICATE */}
                      {activeReportTab === "certificate" && (
                        <div className="flex-1 flex flex-col justify-between gap-2.5 min-h-0">
                          {/* Header Banner */}
                          <div
                            className={`p-3 sm:p-4 rounded-lg border flex items-center justify-between gap-3 ${
                              GRADE_STYLE[analyzeResult.overallGrade].badge
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div
                                className={`size-12 sm:size-14 rounded-lg flex flex-col items-center justify-center font-bold border shrink-0 ${
                                  GRADE_STYLE[analyzeResult.overallGrade].box
                                }`}
                              >
                                <span className="text-[9px] tracking-wider opacity-85 leading-none">
                                  GRADE
                                </span>
                                <span className="text-xl sm:text-2xl leading-none mt-0.5">
                                  {analyzeResult.overallGrade}
                                </span>
                              </div>
                              <div className="min-w-0">
                                <span className="text-xs sm:text-base font-bold text-[#0C1E35] block truncate">
                                  {analyzeResult.gradeTh}
                                </span>
                                <span className="text-[10px] sm:text-xs text-slate-600 block truncate">
                                  {analyzeResult.standardDoc} · ความเชื่อมั่น{" "}
                                  {(analyzeResult.confidence * 100).toFixed(0)}%
                                </span>
                                <span className="text-[10px] font-mono text-slate-500 block">
                                  รหัสรับรอง: {analyzeResult.certificateId}
                                </span>
                              </div>
                            </div>

                            <div className="text-right shrink-0">
                              <span className="text-[10px] text-slate-600 block">ดัชนีความสด</span>
                              <span className="text-xl sm:text-3xl font-bold text-[#0C1E35] tabular-nums">
                                {analyzeResult.freshnessIndex}%
                              </span>
                            </div>
                          </div>

                          {/* Verdict Note */}
                          <div className="p-2.5 sm:p-3.5 rounded-lg bg-[#F7F8FA] border border-slate-200 text-xs text-slate-700 leading-relaxed">
                            <span className="font-semibold text-[#0C1E35] block mb-0.5">
                              ข้อสรุปผลการตรวจประเมิน:
                            </span>
                            <p className="line-clamp-3">{analyzeResult.verdict}</p>
                          </div>

                          {/* 3 Metrics */}
                          <div className="grid grid-cols-3 gap-2 text-center">
                            <div className="p-2 sm:p-3 rounded-lg bg-white border border-slate-200">
                              <span className="text-[10px] text-slate-500 block">
                                คะแนนจุดด้อย QIM
                              </span>
                              <span className="text-xs sm:text-base font-bold text-[#0C1E35] tabular-nums">
                                {analyzeResult.qimScore} / 20
                              </span>
                            </div>
                            <div className="p-2 sm:p-3 rounded-lg bg-white border border-slate-200">
                              <span className="text-[10px] text-slate-500 block">
                                อายุบนน้ำแข็ง
                              </span>
                              <span className="text-xs sm:text-sm font-bold text-[#0E5A73] truncate block">
                                {analyzeResult.storageDaysRemaining.split(" (")[0]}
                              </span>
                            </div>
                            <div className="p-2 sm:p-3 rounded-lg bg-white border border-slate-200">
                              <span className="text-[10px] text-slate-500 block">
                                ความเสี่ยงอาหาร
                              </span>
                              <span className="text-xs sm:text-sm font-bold text-[#0C1E35] truncate block">
                                {analyzeResult.hazardRiskLevel.split(" (")[0]}
                              </span>
                            </div>
                          </div>

                          {/* Footer Info & Print */}
                          <div className="pt-2 border-t border-slate-200 flex items-center justify-between gap-2 text-[11px] sm:text-xs">
                            <span className="text-slate-600 truncate">
                              ชนิดอ้างอิง:{" "}
                              <strong className="text-[#0C1E35]">
                                {analyzeResult.speciesGuess.commonTh}
                              </strong>{" "}
                              <span className="hidden sm:inline italic text-slate-500">
                                ({analyzeResult.speciesGuess.scientific})
                              </span>
                            </span>
                            <button
                              onClick={() => window.print()}
                              className="no-print px-3 py-1.5 rounded-md bg-white hover:bg-slate-50 text-[#0C1E35] border border-slate-300 text-xs font-medium flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
                            >
                              <Printer className="size-3.5 text-[#9E7E43]" strokeWidth={1.75} />
                              <span>พิมพ์ใบรับรอง</span>
                            </button>
                          </div>
                        </div>
                      )}

                      {/* SUB-TAB 2: QIM 5-DIMENSIONS (Paginated on tiny screens, structured list on desktop) */}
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
                                  className="p-2.5 rounded-lg bg-[#F7F8FA] border border-slate-200 text-xs"
                                >
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="font-semibold text-[#0C1E35]">
                                      {idx + 1}. {criterion.labelTh}
                                    </span>
                                    <div className="flex items-center gap-2">
                                      <span
                                        className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${
                                          criterion.status === "optimal"
                                            ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                                            : criterion.status === "acceptable"
                                              ? "bg-amber-50 text-amber-800 border-amber-200"
                                              : "bg-red-50 text-red-800 border-red-200"
                                        }`}
                                      >
                                        {criterion.status === "optimal"
                                          ? "ดีเยี่ยม"
                                          : criterion.status === "acceptable"
                                            ? "ยอมรับได้"
                                            : "เสื่อมสภาพ"}
                                      </span>
                                      <span className="font-mono text-slate-600 text-[11px] tabular-nums">
                                        {criterion.demeritPoints} / {criterion.maxDemerit}
                                      </span>
                                    </div>
                                  </div>
                                  <div className="w-full h-1.5 rounded-full bg-slate-200 overflow-hidden mb-1">
                                    <div
                                      className="h-full rounded-full"
                                      style={{
                                        width: `${percent}%`,
                                        backgroundColor:
                                          percent > 70
                                            ? "#047857"
                                            : percent > 40
                                              ? "#B45309"
                                              : "#B91C1C",
                                      }}
                                    />
                                  </div>
                                  <p className="text-[11px] text-slate-600 truncate">
                                    {criterion.noteTh}
                                  </p>
                                </div>
                              );
                            })}
                          </div>

                          {/* Mobile Compact View (Paginated 3 items per page to avoid any scrolling) */}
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
                                      className="p-2.5 rounded-lg bg-[#F7F8FA] border border-slate-200 text-xs"
                                    >
                                      <div className="flex items-center justify-between mb-1">
                                        <span className="font-semibold text-[#0C1E35] truncate pr-2">
                                          {actualIdx + 1}. {criterion.labelTh}
                                        </span>
                                        <span className="font-mono text-slate-700 text-[11px] shrink-0 tabular-nums">
                                          {criterion.demeritPoints}/{criterion.maxDemerit}
                                        </span>
                                      </div>
                                      <div className="w-full h-1.5 rounded-full bg-slate-200 overflow-hidden mb-1">
                                        <div
                                          className="h-full rounded-full"
                                          style={{
                                            width: `${percent}%`,
                                            backgroundColor:
                                              percent > 70
                                                ? "#047857"
                                                : percent > 40
                                                  ? "#B45309"
                                                  : "#B91C1C",
                                          }}
                                        />
                                      </div>
                                      <p className="text-[10px] text-slate-600 line-clamp-2">
                                        {criterion.noteTh}
                                      </p>
                                    </div>
                                  );
                                })}
                            </div>

                            {analyzeResult.criteriaScores.length > 3 && (
                              <div className="flex items-center justify-between pt-1 border-t border-slate-200 text-xs">
                                <button
                                  onClick={() => setMobileDimPage((p) => Math.max(0, p - 1))}
                                  disabled={mobileDimPage === 0}
                                  className="px-2.5 py-1 rounded border border-slate-300 disabled:opacity-40 flex items-center gap-1"
                                >
                                  <ChevronLeft className="size-3.5" /> ก่อนหน้า
                                </button>
                                <span className="text-[11px] text-slate-500">
                                  หน้า {mobileDimPage + 1} /{" "}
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
                                  className="px-2.5 py-1 rounded border border-slate-300 disabled:opacity-40 flex items-center gap-1"
                                >
                                  ถัดไป <ChevronRight className="size-3.5" />
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {/* SUB-TAB 3: STORAGE & SAFETY */}
                      {activeReportTab === "storage" && (
                        <div className="flex-1 flex flex-col justify-start gap-2.5 text-xs">
                          <div className="p-3 rounded-lg bg-[#F7F8FA] border border-slate-200">
                            <div className="flex items-center gap-1.5 text-[#0E5A73] font-semibold mb-1">
                              <ThermometerSnowflake className="size-4" strokeWidth={1.75} />
                              <span>การควบคุมห่วงโซ่ความเย็น (Cold-Chain 0–2°C)</span>
                            </div>
                            <p className="text-slate-700 leading-relaxed">
                              {analyzeResult.storageRecommendationTh}
                            </p>
                          </div>

                          <div className="p-3 rounded-lg bg-[#F7F8FA] border border-slate-200">
                            <div className="flex items-center gap-1.5 text-emerald-800 font-semibold mb-1">
                              <ShieldCheck className="size-4" strokeWidth={1.75} />
                              <span>ความเหมาะสมด้านการประกอบอาหาร</span>
                            </div>
                            <p className="text-slate-700 leading-relaxed">
                              {analyzeResult.culinaryUseTh}
                            </p>
                          </div>

                          {analyzeResult.safetyWarning && (
                            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-900 leading-relaxed flex items-start gap-2">
                              <AlertTriangle className="size-4 shrink-0 mt-0.5 text-red-700" />
                              <span>{analyzeResult.safetyWarning}</span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ) : (
                    /* Awaiting Specimen State */
                    <div className="flex-1 flex flex-col items-center justify-center text-center p-4">
                      <div className="size-12 rounded-xl bg-[#F7F8FA] border border-slate-200 flex items-center justify-center text-slate-400 mb-3">
                        <FileText className="size-6" strokeWidth={1.5} />
                      </div>
                      <h3 className="text-sm sm:text-base font-bold text-[#0C1E35]">
                        รอข้อมูลภาพเพื่อออกใบรับรองผลการตรวจ
                      </h3>
                      <p className="text-xs text-slate-500 max-w-sm mt-1 leading-relaxed">
                        กรุณาเลือกประเภทสัตว์น้ำและนำเข้าภาพถ่ายทางด้านซ้าย หรือกด
                        &quot;ทดสอบภาพตัวอย่าง&quot; เพื่อดูตัวอย่างรายงานผล QIM
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ---------------------------------------------------------------
              VIEW 3: QIM 5-DIMENSION STANDARDS (Fits without scrolling)
              --------------------------------------------------------------- */}
          {activeView === "criteria" && (
            <div className="h-full flex flex-col gap-3 min-h-0">
              <div className="bg-white border border-slate-200 rounded-xl p-3.5 sm:p-6 flex-1 flex flex-col min-h-0">
                {/* Header & Mode Switch */}
                <div className="shrink-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 border-b border-slate-200 pb-3">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-[10px] sm:text-xs font-semibold text-[#9E7E43] uppercase tracking-wider">
                      <Scale className="size-3.5" strokeWidth={1.75} />
                      <span>Organoleptic Quality Index Method (QIM)</span>
                    </div>
                    <h2 className="text-base sm:text-2xl font-bold text-[#0C1E35]">
                      เกณฑ์มาตรฐานการตรวจวัดความสด 5 มิติ
                    </h2>
                  </div>

                  {/* Desktop View Toggle */}
                  <div className="hidden md:flex items-center gap-1 p-1 rounded-lg bg-[#F7F8FA] border border-slate-200 self-start">
                    <button
                      onClick={() => setCriteriaViewMode("cards")}
                      className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors ${
                        criteriaViewMode === "cards"
                          ? "bg-[#0C1E35] text-white"
                          : "text-slate-600 hover:text-[#0C1E35]"
                      }`}
                    >
                      <LayoutGrid className="size-3.5" strokeWidth={1.75} />
                      <span>จำแนกตามเกรด</span>
                    </button>
                    <button
                      onClick={() => setCriteriaViewMode("table")}
                      className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors ${
                        criteriaViewMode === "table"
                          ? "bg-[#0C1E35] text-white"
                          : "text-slate-600 hover:text-[#0C1E35]"
                      }`}
                    >
                      <TableIcon className="size-3.5" strokeWidth={1.75} />
                      <span>ตารางเปรียบเทียบ</span>
                    </button>
                  </div>
                </div>

                {/* MOBILE COMPACT VIEW: Criterion Pills + Grade Tabs (Zero Vertical Scroll) */}
                <div className="md:hidden flex-1 flex flex-col justify-between gap-2.5 pt-3 min-h-0">
                  <div className="grid grid-cols-5 gap-1">
                    {QIM_CRITERIA.map((item, idx) => {
                      const active = mobileCriterionIdx === idx;
                      const IconComp = item.icon;
                      return (
                        <button
                          key={item.id}
                          onClick={() => setMobileCriterionIdx(idx)}
                          className={`py-2 px-1 rounded-lg border text-center flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors ${
                            active
                              ? "bg-[#0C1E35] border-[#0C1E35] text-white"
                              : "bg-[#F7F8FA] border-slate-200 text-slate-600"
                          }`}
                        >
                          <IconComp className="size-3.5" strokeWidth={1.75} />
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
                            className={`py-2 px-2 rounded-lg border text-center cursor-pointer ${
                              activeGradeTab === "A"
                                ? "bg-emerald-50 border-emerald-600 text-emerald-900 font-bold"
                                : "bg-white border-slate-200 text-slate-600"
                            }`}
                          >
                            <span className="text-xs block">เกรด A</span>
                            <span className="text-[10px] opacity-80">0–4 แต้ม</span>
                          </button>
                          <button
                            onClick={() => setActiveGradeTab("B")}
                            className={`py-2 px-2 rounded-lg border text-center cursor-pointer ${
                              activeGradeTab === "B"
                                ? "bg-sky-50 border-sky-600 text-sky-900 font-bold"
                                : "bg-white border-slate-200 text-slate-600"
                            }`}
                          >
                            <span className="text-xs block">เกรด B</span>
                            <span className="text-[10px] opacity-80">5–9 แต้ม</span>
                          </button>
                          <button
                            onClick={() => setActiveGradeTab("C")}
                            className={`py-2 px-2 rounded-lg border text-center cursor-pointer ${
                              activeGradeTab === "C"
                                ? "bg-red-50 border-red-600 text-red-900 font-bold"
                                : "bg-white border-slate-200 text-slate-600"
                            }`}
                          >
                            <span className="text-xs block">เกรด C/D</span>
                            <span className="text-[10px] opacity-80">10–20 แต้ม</span>
                          </button>
                        </div>

                        <div className="flex-1 rounded-xl bg-[#F7F8FA] border border-slate-200 p-4 flex flex-col justify-between">
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-[#0C1E35]">
                                มิติที่ {mobileCriterionIdx + 1}: {item.nameTh}
                              </span>
                              <span className="text-[11px] font-mono text-slate-500">
                                ตัดคะแนน: {currentSpec.points}/{item.maxDemerit}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-500 mb-3">{item.nameEn}</div>

                            <h3 className="text-sm font-bold text-[#0E5A73] mb-1.5">
                              {currentSpec.title}
                            </h3>
                            <p className="text-xs text-slate-700 leading-relaxed">
                              {currentSpec.description}
                            </p>
                          </div>

                          <div className="pt-2.5 border-t border-slate-200 flex items-center justify-between text-[11px]">
                            <span className="font-medium text-[#0C1E35]">{currentSpec.status}</span>
                            <button
                              onClick={() => setActiveView("scanner")}
                              className="text-[#0E5A73] font-semibold flex items-center gap-1"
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

                {/* DESKTOP VIEW: Structured Cards or Comparison Table */}
                <div className="hidden md:flex flex-1 flex-col pt-3 min-h-0">
                  {criteriaViewMode === "cards" ? (
                    <div className="flex-1 flex flex-col gap-3 min-h-0">
                      <div className="grid grid-cols-3 gap-3 shrink-0">
                        <button
                          onClick={() => setActiveGradeTab("A")}
                          className={`p-3 rounded-lg border text-left cursor-pointer transition-colors ${
                            activeGradeTab === "A"
                              ? "bg-emerald-50 border-emerald-600 text-[#0C1E35]"
                              : "bg-[#F7F8FA] border-slate-200 text-slate-600 hover:border-slate-300"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-xs text-emerald-800">
                              เกรด A | คุณภาพพรีเมียม
                            </span>
                            <span className="text-[10px] font-mono bg-white px-2 py-0.5 rounded border border-emerald-200 text-emerald-800">
                              0–4 Demerit
                            </span>
                          </div>
                          <span className="text-[11px] text-slate-600 block mt-0.5">
                            สดสมบูรณ์ เหมาะสำหรับบริโภคสดและซาซิมิ
                          </span>
                        </button>

                        <button
                          onClick={() => setActiveGradeTab("B")}
                          className={`p-3 rounded-lg border text-left cursor-pointer transition-colors ${
                            activeGradeTab === "B"
                              ? "bg-sky-50 border-sky-600 text-[#0C1E35]"
                              : "bg-[#F7F8FA] border-slate-200 text-slate-600 hover:border-slate-300"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-xs text-sky-800">
                              เกรด B | มาตรฐานทั่วไป
                            </span>
                            <span className="text-[10px] font-mono bg-white px-2 py-0.5 rounded border border-sky-200 text-sky-800">
                              5–9 Demerit
                            </span>
                          </div>
                          <span className="text-[11px] text-slate-600 block mt-0.5">
                            สดดีตามเกณฑ์ เหมาะสำหรับปรุงสุกด้วยความร้อน
                          </span>
                        </button>

                        <button
                          onClick={() => setActiveGradeTab("C")}
                          className={`p-3 rounded-lg border text-left cursor-pointer transition-colors ${
                            activeGradeTab === "C"
                              ? "bg-red-50 border-red-600 text-[#0C1E35]"
                              : "bg-[#F7F8FA] border-slate-200 text-slate-600 hover:border-slate-300"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-xs text-red-800">
                              เกรด C/D | เสื่อมสภาพ
                            </span>
                            <span className="text-[10px] font-mono bg-white px-2 py-0.5 rounded border border-red-200 text-red-800">
                              10–20 Demerit
                            </span>
                          </div>
                          <span className="text-[11px] text-slate-600 block mt-0.5">
                            ความสดต่ำกว่าเกณฑ์ ไม่แนะนำให้บริโภค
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
                              className="px-4 py-2 rounded-lg bg-[#F7F8FA] border border-slate-200 flex items-center justify-between gap-4"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <div className="size-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-[#0C1E35] shrink-0">
                                  <IconComp className="size-4" strokeWidth={1.75} />
                                </div>
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2">
                                    <span className="text-xs font-bold text-[#0C1E35]">
                                      {idx + 1}. {item.nameTh}
                                    </span>
                                    <span className="text-[11px] text-slate-500">
                                      ({spec.title})
                                    </span>
                                  </div>
                                  <p className="text-[11px] text-slate-600 truncate">
                                    {spec.description}
                                  </p>
                                </div>
                              </div>
                              <div className="text-right shrink-0 flex items-center gap-3">
                                <span className="text-[11px] font-medium text-slate-700">
                                  {spec.status}
                                </span>
                                <span className="px-2 py-0.5 rounded bg-white border border-slate-200 font-mono text-[11px] text-[#0C1E35] tabular-nums">
                                  {spec.points} / {item.maxDemerit}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="flex-1 min-h-0 overflow-hidden border border-slate-200 rounded-lg">
                      <table className="w-full h-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="bg-[#F7F8FA] border-b border-slate-200 text-[#0C1E35]">
                            <th className="py-2.5 px-3 font-semibold w-[22%]">มิติการตรวจวัด</th>
                            <th className="py-2.5 px-3 font-semibold text-emerald-800 w-[26%]">
                              เกรด A (0–4 คะแนน)
                            </th>
                            <th className="py-2.5 px-3 font-semibold text-sky-800 w-[26%]">
                              เกรด B (5–9 คะแนน)
                            </th>
                            <th className="py-2.5 px-3 font-semibold text-red-800 w-[26%]">
                              เกรด C/D (10–20 คะแนน)
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {QIM_CRITERIA.map((item, idx) => (
                            <tr key={item.id}>
                              <td className="py-2 px-3 align-middle">
                                <div className="font-bold text-[#0C1E35]">
                                  {idx + 1}. {item.nameTh}
                                </div>
                                <div className="text-[10px] text-slate-500">{item.nameEn}</div>
                              </td>
                              <td className="py-2 px-3 align-middle">
                                <div className="font-semibold text-emerald-800">
                                  {item.gradeA.title}
                                </div>
                              </td>
                              <td className="py-2 px-3 align-middle">
                                <div className="font-semibold text-sky-800">
                                  {item.gradeB.title}
                                </div>
                              </td>
                              <td className="py-2 px-3 align-middle">
                                <div className="font-semibold text-red-800">
                                  {item.gradeC.title}
                                </div>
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
              VIEW 4: GRADING & COLD-CHAIN STANDARDS (A–D Matrix)
              --------------------------------------------------------------- */}
          {activeView === "grades" && (
            <div className="h-full flex flex-col gap-3 min-h-0">
              <div className="bg-white border border-slate-200 rounded-xl p-3.5 sm:p-6 flex-1 flex flex-col justify-between gap-3 min-h-0">
                <div className="shrink-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-200 pb-3">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-[10px] sm:text-xs font-semibold text-[#9E7E43] uppercase tracking-wider">
                      <ShieldCheck className="size-3.5" strokeWidth={1.75} />
                      <span>Freshness Grading & Cold-Chain Protocol</span>
                    </div>
                    <h2 className="text-base sm:text-2xl font-bold text-[#0C1E35]">
                      เกณฑ์การคัดเกรดคุณภาพ A–D และการจัดเก็บ
                    </h2>
                  </div>
                  <button
                    onClick={() => setActiveView("scanner")}
                    className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0C1E35] text-white text-xs font-semibold cursor-pointer"
                  >
                    <Camera className="size-3.5" />
                    <span>ตรวจวัดตัวอย่าง</span>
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
                        className={`p-2 sm:p-3 rounded-lg border text-left cursor-pointer transition-colors ${
                          active
                            ? "bg-[#0C1E35] border-[#0C1E35] text-white"
                            : "bg-[#F7F8FA] border-slate-200 hover:border-slate-300 text-[#0C1E35]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs sm:text-base font-bold">เกรด {g.id}</span>
                          <span
                            className={`hidden sm:inline text-[10px] font-mono ${
                              active ? "text-slate-300" : "text-slate-500"
                            }`}
                          >
                            {g.qimDemeritRange[0]}–{g.qimDemeritRange[1]} แต้ม
                          </span>
                        </div>
                        <span
                          className={`text-[10px] sm:text-xs block truncate mt-0.5 ${
                            active ? "text-slate-300" : "text-slate-600"
                          }`}
                        >
                          {g.scoreRange[0]}–{g.scoreRange[1]}%
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Selected Grade Authoritative Details */}
                <div className="flex-1 flex flex-col justify-between gap-2.5 sm:gap-4 min-h-0">
                  <div
                    className={`p-3 sm:p-5 rounded-xl border flex items-center justify-between gap-3 ${
                      GRADE_STYLE[currentGradeDetail.id].badge
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`size-11 sm:size-14 rounded-lg flex items-center justify-center text-xl sm:text-2xl font-bold border ${
                          GRADE_STYLE[currentGradeDetail.id].box
                        }`}
                      >
                        {currentGradeDetail.id}
                      </div>
                      <div>
                        <h3 className="text-sm sm:text-lg font-bold text-[#0C1E35]">
                          {currentGradeDetail.labelTh}
                        </h3>
                        <p className="text-[11px] sm:text-xs text-slate-600">
                          {currentGradeDetail.labelEn} · คะแนน QIM{" "}
                          {currentGradeDetail.qimDemeritRange[0]}–
                          {currentGradeDetail.qimDemeritRange[1]} / 20
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-[10px] text-slate-600 block">ช่วงดัชนีความสด</span>
                      <span className="text-base sm:text-2xl font-bold text-[#0C1E35] tabular-nums">
                        {currentGradeDetail.scoreRange[0]}–{currentGradeDetail.scoreRange[1]}%
                      </span>
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-3 gap-2.5 sm:gap-3 flex-1 min-h-0">
                    <div className="p-3 sm:p-4 rounded-xl bg-[#F7F8FA] border border-slate-200 flex flex-col justify-center">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-[#0C1E35] mb-1">
                        <CheckCircle2 className="size-4 text-[#0E5A73]" strokeWidth={1.75} />
                        <span>แนวทางปฏิบัติและการบริโภค</span>
                      </div>
                      <p className="text-[11px] sm:text-xs text-slate-700 leading-relaxed">
                        {currentGradeDetail.actionTh}
                      </p>
                    </div>

                    <div className="p-3 sm:p-4 rounded-xl bg-[#F7F8FA] border border-slate-200 flex flex-col justify-center">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-[#0C1E35] mb-1">
                        <ThermometerSnowflake
                          className="size-4 text-[#0E5A73]"
                          strokeWidth={1.75}
                        />
                        <span>การควบคุม Cold-Chain</span>
                      </div>
                      <p className="text-[11px] sm:text-xs text-slate-700 leading-relaxed">
                        {currentGradeDetail.storageRecommendationTh}
                      </p>
                    </div>

                    <div className="p-3 sm:p-4 rounded-xl bg-[#F7F8FA] border border-slate-200 flex flex-col justify-center">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-[#0C1E35] mb-1">
                        <ShieldCheck className="size-4 text-[#9E7E43]" strokeWidth={1.75} />
                        <span>ความปลอดภัยและเมนูแนะนำ</span>
                      </div>
                      <p className="text-[11px] sm:text-xs text-slate-700 leading-relaxed">
                        <strong className="text-[#0C1E35]">{currentGradeDetail.riskTh}</strong>
                        <span className="block mt-0.5 text-slate-600">
                          การปรุงอาหาร: {currentGradeDetail.culinaryUseTh}
                        </span>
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
          MOBILE STATIC BOTTOM BAR (Zero vertical scroll, crisp icons only)
          =================================================================== */}
      <nav className="no-print md:hidden shrink-0 bg-white border-t border-slate-200 px-1.5 py-1.5 grid grid-cols-5 gap-1">
        <button
          onClick={() => setActiveView("overview")}
          className={`py-1.5 px-1 rounded-lg flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium cursor-pointer transition-colors ${
            activeView === "overview" ? "bg-[#0C1E35] text-white" : "text-slate-600"
          }`}
        >
          <Home className="size-4" strokeWidth={1.75} />
          <span>หน้าหลัก</span>
        </button>
        <button
          onClick={() => setActiveView("scanner")}
          className={`py-1.5 px-1 rounded-lg flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium cursor-pointer transition-colors ${
            activeView === "scanner" ? "bg-[#0C1E35] text-white" : "text-slate-600"
          }`}
        >
          <Camera className="size-4" strokeWidth={1.75} />
          <span>ตรวจวัด</span>
        </button>
        <button
          onClick={() => setActiveView("criteria")}
          className={`py-1.5 px-1 rounded-lg flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium cursor-pointer transition-colors ${
            activeView === "criteria" ? "bg-[#0C1E35] text-white" : "text-slate-600"
          }`}
        >
          <Scale className="size-4" strokeWidth={1.75} />
          <span>เกณฑ์ QIM</span>
        </button>
        <button
          onClick={() => setActiveView("grades")}
          className={`py-1.5 px-1 rounded-lg flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium cursor-pointer transition-colors ${
            activeView === "grades" ? "bg-[#0C1E35] text-white" : "text-slate-600"
          }`}
        >
          <ShieldCheck className="size-4" strokeWidth={1.75} />
          <span>เกรด A–D</span>
        </button>
        <Link
          to="/species"
          className="py-1.5 px-1 rounded-lg flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium text-slate-600 hover:text-[#0C1E35]"
        >
          <BookOpen className="size-4" strokeWidth={1.75} />
          <span>สายพันธุ์</span>
        </Link>
      </nav>
    </div>
  );
}
