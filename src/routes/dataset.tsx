import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useRef, useState } from "react";
import {
  Database,
  AlertTriangle,
  CheckCircle2,
  Info,
  Layers,
  Target,
  ShieldCheck,
  Upload,
  Download,
  FileJson,
  FileSpreadsheet,
  RotateCcw,
  BarChart3,
  Table as TableIcon,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  SEAFOOD_TYPES,
  FRESHNESS_GRADES,
  type SeafoodTypeId,
  type FreshnessGrade,
} from "@/data/freshscan_taxonomy";
import {
  MANIFEST,
  TARGETS,
  QUALITY_RULES,
  validateManifest,
  parseManifestCSV,
  type Split,
  type ManifestRow,
} from "@/lib/datasetManifest";
import { Navbar, MobileBottomNav } from "@/components/layout";
import { useTheme } from "@/hooks/use-theme";

export const Route = createFileRoute("/dataset")({
  head: () => ({
    meta: [
      { title: "ฐานข้อมูล & สถิติ · FreshScan" },
      {
        name: "description",
        content: "สถิติชุดข้อมูลอ้างอิงตามประเภทสัตว์น้ำและเกณฑ์ตรวจสอบคุณภาพ",
      },
    ],
  }),
  component: DatasetPage,
});

const splitLabel: Record<Split, string> = {
  train: "Train",
  val: "Validation",
  test: "Test",
};

const GRADE_COLORS: Record<FreshnessGrade, string> = {
  A: "#059669",
  B: "#0284C7",
  C: "#D97706",
  D: "#DC2626",
};

function DatasetPage() {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const gridStroke = isDark ? "#1e3a5f" : "#e2e8f0";
  const tickFill = isDark ? "#93abc7" : "#475569";

  const [activeTab, setActiveTab] = useState<"overview" | "matrix" | "validation">("overview");
  const [typeFilter, setTypeFilter] = useState<SeafoodTypeId | "all">("all");
  const [matrixPage, setMatrixPage] = useState(0);
  const [manifest, setManifest] = useState<ManifestRow[]>(MANIFEST);
  const [importedName, setImportedName] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [pendingImport, setPendingImport] = useState<{
    rows: ManifestRow[];
    fileName: string;
  } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const issues = useMemo(() => validateManifest(manifest), [manifest]);
  const errors = issues.filter((i) => i.level === "error");
  const warnings = issues.filter((i) => i.level === "warning");
  const infos = issues.filter((i) => i.level === "info");

  const rows =
    typeFilter === "all" ? manifest : manifest.filter((r) => r.seafood_type_id === typeFilter);

  const byTypeGrade = useMemo(() => {
    const map: Record<string, number> = {};
    rows.forEach((r) => {
      const k = `${r.seafood_type_id}|${r.grade}`;
      map[k] = (map[k] ?? 0) + 1;
    });
    return map;
  }, [rows]);

  const targetMap = useMemo(() => {
    const m: Record<string, number> = {};
    TARGETS.forEach((t) => (m[`${t.seafood_type_id}|${t.grade}`] = t.original_target));
    return m;
  }, []);

  const typesToShow =
    typeFilter === "all" ? SEAFOOD_TYPES : SEAFOOD_TYPES.filter((t) => t.id === typeFilter);

  const matrixCells = useMemo(
    () =>
      typesToShow.flatMap((t) =>
        (["A", "B", "C"] as FreshnessGrade[]).map((g) => ({
          type: t,
          grade: g,
        })),
      ),
    [typesToShow],
  );

  const matrixPageSize = 6;
  const totalMatrixPages = Math.max(1, Math.ceil(matrixCells.length / matrixPageSize));
  const safeMatrixPage = Math.min(matrixPage, totalMatrixPages - 1);
  const visibleMatrixCells = matrixCells.slice(
    safeMatrixPage * matrixPageSize,
    safeMatrixPage * matrixPageSize + matrixPageSize,
  );

  const splitData: { name: string; value: number; color: string }[] = (
    ["train", "val", "test"] as Split[]
  ).map((s, i) => ({
    name: splitLabel[s],
    value: rows.filter((r) => r.split === s).length,
    color: ["#0284C7", "#38BDF8", "#0EA5E9"][i],
  }));

  const typeChartData = SEAFOOD_TYPES.map((t) => {
    const present = manifest.filter((r) => r.seafood_type_id === t.id).length;
    const target = TARGETS.filter((x) => x.seafood_type_id === t.id).reduce(
      (a, b) => a + b.original_target,
      0,
    );
    return { name: t.labelTh.split("และ")[0], present, target };
  });

  const totalPresent = manifest.length;
  const totalTarget = TARGETS.reduce((a, b) => a + b.original_target, 0);
  const minOriginals = QUALITY_RULES.min_original_images_before_augmentation;
  const minDataset = QUALITY_RULES.target_open_dataset_images_minimum;
  const afterAug = QUALITY_RULES.target_after_augmentation_minimum;

  const downloadFile = (filename: string, mime: string, content: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    try {
      const text = await file.text();
      const parsed = parseManifestCSV(text);
      if (!parsed.length) throw new Error("ไม่พบข้อมูลใน CSV");
      const required = ["image_id", "split", "seafood_type_id", "grade", "freshness_score"];
      const missing = required.filter(
        (k) => !(k in parsed[0]) && !(parsed[0] as never)[k as never],
      );
      if (parsed.some((r) => !r.image_id)) missing.push("image_id (บางแถวว่าง)");
      if (missing.length) throw new Error(`ขาดคอลัมน์: ${missing.join(", ")}`);
      setPendingImport({ rows: parsed, fileName: file.name });
    } catch (err) {
      setImportError(err instanceof Error ? err.message : "อ่านไฟล์ไม่สำเร็จ");
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const resetManifest = () => {
    setManifest(MANIFEST);
    setImportedName(null);
    setImportError(null);
  };

  const confirmImport = () => {
    if (!pendingImport) return;
    setManifest(pendingImport.rows);
    setImportedName(pendingImport.fileName);
    setPendingImport(null);
  };

  const cancelImport = () => {
    setPendingImport(null);
    setImportError(null);
  };

  const buildSummary = () => {
    const perType = SEAFOOD_TYPES.map((t) => {
      const present = manifest.filter((r) => r.seafood_type_id === t.id).length;
      const target = TARGETS.filter((x) => x.seafood_type_id === t.id).reduce(
        (a, b) => a + b.original_target,
        0,
      );
      return { type_id: t.id, type_th: t.labelTh, present, target };
    });
    const perCell = SEAFOOD_TYPES.flatMap((t) =>
      (["A", "B", "C"] as FreshnessGrade[]).map((g) => {
        const rowsG = manifest.filter((r) => r.seafood_type_id === t.id && r.grade === g);
        const tr = TARGETS.find((x) => x.seafood_type_id === t.id && x.grade === g);
        return {
          type_id: t.id,
          type_th: t.labelTh,
          grade: g,
          present: rowsG.length,
          train: rowsG.filter((r) => r.split === "train").length,
          val: rowsG.filter((r) => r.split === "val").length,
          test: rowsG.filter((r) => r.split === "test").length,
          target_original: tr?.original_target ?? 0,
          target_train: tr?.train ?? 0,
          target_val: tr?.val ?? 0,
          target_test: tr?.test ?? 0,
        };
      }),
    );
    const perSplit = (["train", "val", "test"] as Split[]).map((s) => ({
      split: s,
      count: manifest.filter((r) => r.split === s).length,
    }));
    return {
      generated_at: new Date().toISOString(),
      source: importedName ?? "sample_manifest.csv (default)",
      totals: {
        present: manifest.length,
        target_original: totalTarget,
        min_original_required: minOriginals,
        min_open_dataset: minDataset,
        after_augmentation_target: afterAug,
      },
      quality: {
        errors: errors.length,
        warnings: warnings.length,
        infos: infos.length,
        issues,
      },
      per_type: perType,
      per_split: perSplit,
      per_type_grade: perCell,
    };
  };

  const exportJSON = () => {
    const summary = buildSummary();
    downloadFile(
      `freshscan_dataset_summary_${Date.now()}.json`,
      "application/json",
      JSON.stringify(summary, null, 2),
    );
  };

  const exportCSV = () => {
    const s = buildSummary();
    const esc = (v: unknown) => {
      const str = String(v ?? "");
      return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
    };
    const lines: string[] = [];
    lines.push("# FreshScan Dataset Summary");
    lines.push(`# generated_at,${s.generated_at}`);
    lines.push(`# source,${s.source}`);
    lines.push("");
    lines.push("section,key,value");
    lines.push(`totals,present,${s.totals.present}`);
    lines.push(`totals,target_original,${s.totals.target_original}`);
    lines.push(`totals,min_original_required,${s.totals.min_original_required}`);
    lines.push(`totals,min_open_dataset,${s.totals.min_open_dataset}`);
    lines.push(`totals,after_augmentation_target,${s.totals.after_augmentation_target}`);
    lines.push(`quality,errors,${s.quality.errors}`);
    lines.push(`quality,warnings,${s.quality.warnings}`);
    lines.push(`quality,infos,${s.quality.infos}`);
    lines.push("");
    lines.push("per_type,type_id,type_th,present,target");
    s.per_type.forEach((r) =>
      lines.push(`per_type,${esc(r.type_id)},${esc(r.type_th)},${r.present},${r.target}`),
    );
    lines.push("");
    lines.push("per_split,split,count");
    s.per_split.forEach((r) => lines.push(`per_split,${r.split},${r.count}`));
    lines.push("");
    lines.push(
      "per_type_grade,type_id,type_th,grade,present,train,val,test,target_original,target_train,target_val,target_test",
    );
    s.per_type_grade.forEach((r) =>
      lines.push(
        `per_type_grade,${esc(r.type_id)},${esc(r.type_th)},${r.grade},${r.present},${r.train},${r.val},${r.test},${r.target_original},${r.target_train},${r.target_val},${r.target_test}`,
      ),
    );
    lines.push("");
    lines.push("issues,level,message");
    s.quality.issues.forEach((i) => lines.push(`issues,${i.level},${esc(i.message)}`));
    downloadFile(
      `freshscan_dataset_summary_${Date.now()}.csv`,
      "text/csv;charset=utf-8",
      "\uFEFF" + lines.join("\n"),
    );
  };

  return (
    <div className="h-[100dvh] w-full overflow-hidden flex flex-col bg-sky-aura text-[#0B1F3A] dark:text-slate-100">
      <Navbar activeRoute="/dataset" />

      <main className="flex-1 min-h-0 overflow-hidden px-3 py-2.5 sm:px-6 sm:py-4">
        <div className="animate-panel-in mx-auto max-w-7xl h-full flex flex-col gap-2.5 sm:gap-3.5 min-h-0">
          {/* Header & Tabs */}
          <div className="shrink-0 bg-white/95 dark:bg-[#0B1322]/95 border border-sky-100 dark:border-sky-500/20 rounded-2xl p-3 sm:p-4 flex flex-col gap-2 shadow-sm shadow-sky-900/5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-wider text-sky-600 dark:text-sky-400">
                  Dataset Calibration
                </div>
                <h1 className="text-base sm:text-xl font-bold">สถิติชุดข้อมูลและภาพอ้างอิง</h1>
              </div>

              <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-sky-50 dark:bg-[#0D182C] border border-sky-100 dark:border-sky-500/20">
                <button
                  onClick={() => setActiveTab("overview")}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-medium flex items-center justify-center gap-1 cursor-pointer ${
                    activeTab === "overview"
                      ? "bg-sky-600 text-white"
                      : "text-slate-600 dark:text-slate-400"
                  }`}
                >
                  <BarChart3 className="size-3.5" />
                  <span>ภาพรวม</span>
                </button>
                <button
                  onClick={() => setActiveTab("matrix")}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-medium flex items-center justify-center gap-1 cursor-pointer ${
                    activeTab === "matrix"
                      ? "bg-sky-600 text-white"
                      : "text-slate-600 dark:text-slate-400"
                  }`}
                >
                  <TableIcon className="size-3.5" />
                  <span>ตาราง</span>
                </button>
                <button
                  onClick={() => setActiveTab("validation")}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-medium flex items-center justify-center gap-1 cursor-pointer ${
                    activeTab === "validation"
                      ? "bg-sky-600 text-white"
                      : "text-slate-600 dark:text-slate-400"
                  }`}
                >
                  <ShieldCheck className="size-3.5" />
                  <span>นำเข้า/ตรวจ</span>
                </button>
              </div>
            </div>

            {importError && (
              <div className="text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-500/30 rounded-lg px-3 py-1.5">
                นำเข้าไม่สำเร็จ: {importError}
              </div>
            )}
          </div>

          {activeTab === "overview" && (
            <div className="flex-1 min-h-0 flex flex-col gap-2.5 sm:gap-3.5">
              <div className="shrink-0 grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3">
                <KpiCard
                  icon={<Layers className="size-4 text-sky-600 dark:text-sky-400" />}
                  label="ภาพในระบบ"
                  value={totalPresent.toLocaleString()}
                  sub={`เป้า ≥ ${minOriginals.toLocaleString()} ภาพ`}
                />
                <KpiCard
                  icon={<Target className="size-4 text-sky-600 dark:text-sky-400" />}
                  label="เป้ารวมต้นฉบับ"
                  value={totalTarget.toLocaleString()}
                  sub={`Dataset ≥ ${minDataset.toLocaleString()}`}
                />
                <KpiCard
                  icon={<Database className="size-4 text-sky-600 dark:text-sky-400" />}
                  label="หลัง Augmentation"
                  value={`≥ ${afterAug.toLocaleString()}`}
                  sub="ชุดฝึกสอนโมเดล"
                />
                <KpiCard
                  icon={<ShieldCheck className="size-4 text-emerald-600 dark:text-emerald-400" />}
                  label="สถานะข้อมูล"
                  value={`${errors.length} ผิดพลาด · ${warnings.length} เตือน`}
                  sub={`${infos.length} บันทึก`}
                />
              </div>

              <div className="flex-1 min-h-0 grid lg:grid-cols-3 gap-3">
                <div className="lg:col-span-2 bg-white dark:bg-[#0B1322] border border-sky-100 dark:border-sky-500/20 rounded-2xl p-3 sm:p-4 flex flex-col min-h-0">
                  <div className="text-xs font-bold mb-1">จำนวนภาพเทียบเป้าหมาย</div>
                  <div className="flex-1 min-h-[140px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={typeChartData} margin={{ top: 8 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                        <XAxis dataKey="name" tick={{ fontSize: 11, fill: tickFill }} />
                        <YAxis tick={{ fontSize: 11, fill: tickFill }} />
                        <Tooltip
                          contentStyle={{
                            background: isDark ? "#0b1322" : "#ffffff",
                            border: `1px solid ${isDark ? "#192d4a" : "#cbd5e1"}`,
                            borderRadius: 8,
                            fontSize: 12,
                            color: isDark ? "#f1f7ff" : "#0b1f3a",
                          }}
                        />
                        <Legend wrapperStyle={{ fontSize: 11 }} />
                        <Bar
                          dataKey="present"
                          name="ปัจจุบัน"
                          fill="#0284C7"
                          radius={[4, 4, 0, 0]}
                        />
                        <Bar
                          dataKey="target"
                          name="เป้าหมาย"
                          fill={isDark ? "#1e3a5f" : "#cbd5e1"}
                          radius={[4, 4, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="hidden lg:flex bg-white dark:bg-[#0B1322] border border-sky-100 dark:border-sky-500/20 rounded-2xl p-4 flex-col min-h-0">
                  <div className="text-xs font-bold mb-1">สัดส่วนชุดข้อมูล (Split)</div>
                  <div className="flex-1 min-h-[140px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={splitData}
                          dataKey="value"
                          nameKey="name"
                          innerRadius={45}
                          outerRadius={72}
                          paddingAngle={2}
                        >
                          {splitData.map((d, i) => (
                            <Cell key={i} fill={d.color} />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={{
                            background: isDark ? "#0b1322" : "#ffffff",
                            border: `1px solid ${isDark ? "#192d4a" : "#cbd5e1"}`,
                            borderRadius: 8,
                            fontSize: 12,
                            color: isDark ? "#f1f7ff" : "#0b1f3a",
                          }}
                        />
                        <Legend wrapperStyle={{ fontSize: 11 }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === "matrix" && (
            <div className="flex-1 min-h-0 flex flex-col gap-2.5">
              <div className="shrink-0 flex flex-wrap gap-1.5">
                <Chip
                  active={typeFilter === "all"}
                  onClick={() => {
                    setTypeFilter("all");
                    setMatrixPage(0);
                  }}
                  label="ทั้งหมด"
                />
                {SEAFOOD_TYPES.map((t) => (
                  <Chip
                    key={t.id}
                    active={typeFilter === t.id}
                    onClick={() => {
                      setTypeFilter(t.id);
                      setMatrixPage(0);
                    }}
                    label={t.labelTh.split("และ")[0]}
                  />
                ))}
              </div>

              <div className="flex-1 min-h-0 bg-white dark:bg-[#0B1322] border border-sky-100 dark:border-sky-500/20 rounded-2xl p-3 sm:p-4 flex flex-col justify-between">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs min-w-[540px]">
                    <thead>
                      <tr className="text-left text-slate-500 dark:text-slate-400 border-b border-sky-100 dark:border-sky-500/20">
                        <th className="py-2 pr-3 font-semibold">ประเภท</th>
                        <th className="py-2 pr-3 font-semibold">เกรด</th>
                        <th className="py-2 pr-3 font-semibold text-center">Split</th>
                        <th className="py-2 pr-3 font-semibold text-right">ปัจจุบัน</th>
                        <th className="py-2 pr-3 font-semibold text-right">เป้า</th>
                        <th className="py-2 pl-3 font-semibold w-28">สัดส่วน</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-sky-100 dark:divide-sky-500/15">
                      {visibleMatrixCells.map(({ type: t, grade: g }) => {
                        const present = byTypeGrade[`${t.id}|${g}`] ?? 0;
                        const target = targetMap[`${t.id}|${g}`] ?? 0;
                        const tr = TARGETS.find((x) => x.seafood_type_id === t.id && x.grade === g);
                        const ratio = target ? Math.min(1, present / target) : 0;
                        const meta = FRESHNESS_GRADES.find((x) => x.id === g)!;
                        return (
                          <tr key={`${t.id}-${g}`}>
                            <td className="py-2.5 pr-3 font-semibold">
                              {t.labelTh.split("และ")[0]}
                            </td>
                            <td className="py-2.5 pr-3">
                              <span
                                className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold border border-sky-100 dark:border-sky-500/20 bg-sky-50/40 dark:bg-[#070D19]"
                                style={{ color: GRADE_COLORS[g] }}
                              >
                                {g} · {meta.labelTh.split(" (")[0]}
                              </span>
                            </td>
                            <td className="py-2.5 pr-3 text-center text-slate-500 dark:text-slate-400 font-mono text-[11px]">
                              {tr ? `${tr.train}/${tr.val}/${tr.test}` : "-"}
                            </td>
                            <td className="py-2.5 pr-3 text-right font-mono font-bold">
                              {present}
                            </td>
                            <td className="py-2.5 pr-3 text-right font-mono text-slate-500 dark:text-slate-400">
                              {target}
                            </td>
                            <td className="py-2.5 pl-3">
                              <div className="h-1.5 rounded-full bg-sky-100 dark:bg-slate-800 overflow-hidden">
                                <div
                                  className="h-full rounded-full"
                                  style={{
                                    width: `${ratio * 100}%`,
                                    backgroundColor: GRADE_COLORS[g],
                                  }}
                                />
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {totalMatrixPages > 1 && (
                  <div className="pt-2 border-t border-sky-100 dark:border-sky-500/15 flex items-center justify-between text-xs">
                    <span className="text-slate-500 dark:text-slate-400 text-[11px]">
                      {safeMatrixPage + 1} / {totalMatrixPages}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => setMatrixPage((p) => Math.max(0, p - 1))}
                        disabled={safeMatrixPage === 0}
                        className="px-2.5 py-1 rounded-lg border border-sky-200 dark:border-sky-500/30 disabled:opacity-40 flex items-center gap-1 cursor-pointer"
                      >
                        <ChevronLeft className="size-3.5" /> ก่อนหน้า
                      </button>
                      <button
                        onClick={() => setMatrixPage((p) => Math.min(totalMatrixPages - 1, p + 1))}
                        disabled={safeMatrixPage >= totalMatrixPages - 1}
                        className="px-2.5 py-1 rounded-lg border border-sky-200 dark:border-sky-500/30 disabled:opacity-40 flex items-center gap-1 cursor-pointer"
                      >
                        ถัดไป <ChevronRight className="size-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === "validation" && (
            <div className="flex-1 min-h-0 flex flex-col gap-3">
              <div className="shrink-0 bg-white dark:bg-[#0B1322] border border-sky-100 dark:border-sky-500/20 rounded-2xl p-3 flex flex-wrap items-center gap-2">
                <input
                  ref={fileRef}
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleImport}
                  className="hidden"
                />
                <button
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 text-white font-semibold px-3 py-1.5 text-xs cursor-pointer"
                >
                  <Upload className="size-3.5" /> นำเข้า CSV
                </button>
                <button
                  onClick={exportCSV}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 dark:border-sky-500/30 bg-white dark:bg-[#0D182C] px-3 py-1.5 text-xs font-medium cursor-pointer"
                >
                  <FileSpreadsheet className="size-3.5 text-sky-600 dark:text-sky-400" /> ส่งออก CSV
                </button>
                <button
                  onClick={exportJSON}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 dark:border-sky-500/30 bg-white dark:bg-[#0D182C] px-3 py-1.5 text-xs font-medium cursor-pointer"
                >
                  <FileJson className="size-3.5 text-sky-600 dark:text-sky-400" /> ส่งออก JSON
                </button>
                {importedName && (
                  <button
                    onClick={resetManifest}
                    className="inline-flex items-center gap-1 rounded-lg border border-sky-200 dark:border-sky-500/30 px-2.5 py-1.5 text-xs cursor-pointer"
                  >
                    <RotateCcw className="size-3.5" /> รีเซ็ต
                  </button>
                )}

                <div className="ml-auto text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 font-mono">
                  <Download className="size-3.5 text-sky-500" />
                  <span>{importedName ?? "sample_manifest.csv"}</span>
                  <span>({manifest.length})</span>
                </div>
              </div>

              <div className="flex-1 min-h-0 grid lg:grid-cols-2 gap-3">
                <div className="bg-white dark:bg-[#0B1322] border border-sky-100 dark:border-sky-500/20 rounded-2xl p-4 flex flex-col min-h-0">
                  <h2 className="text-sm font-bold mb-2.5">ผลตรวจคุณภาพข้อมูล</h2>
                  {issues.length === 0 ? (
                    <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 text-xs">
                      <CheckCircle2 className="size-4" /> ผ่านเกณฑ์ครบถ้วน
                    </div>
                  ) : (
                    <ul className="space-y-2 overflow-hidden">
                      {issues.slice(0, 4).map((it, i) => (
                        <li
                          key={i}
                          className={`flex items-start gap-2 text-xs rounded-xl p-2.5 border ${
                            it.level === "error"
                              ? "bg-red-50 text-red-900 border-red-200 dark:bg-red-950/40 dark:text-red-200 dark:border-red-500/30"
                              : it.level === "warning"
                                ? "bg-amber-50 text-amber-900 border-amber-200 dark:bg-amber-950/40 dark:text-amber-200 dark:border-amber-500/30"
                                : "bg-sky-50/50 text-slate-700 border-sky-100 dark:bg-[#070D19] dark:text-slate-300 dark:border-sky-500/20"
                          }`}
                        >
                          {it.level === "error" || it.level === "warning" ? (
                            <AlertTriangle className="size-3.5 mt-0.5 shrink-0" />
                          ) : (
                            <Info className="size-3.5 mt-0.5 shrink-0 text-sky-500" />
                          )}
                          <span className="line-clamp-2">{it.message}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="hidden lg:flex bg-white dark:bg-[#0B1322] border border-sky-100 dark:border-sky-500/20 rounded-2xl p-4 flex-col">
                  <h2 className="text-sm font-bold mb-2.5">เกณฑ์ความถูกต้องข้อมูล</h2>
                  <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
                    <RuleRow
                      text={`สัดส่วน Train/Val/Test = ${QUALITY_RULES.required_splits.train}/${QUALITY_RULES.required_splits.validation}/${QUALITY_RULES.required_splits.test}`}
                    />
                    <RuleRow text={`ภาพต้นฉบับขั้นต่ำ ${minOriginals.toLocaleString()} ภาพ`} />
                    <RuleRow text={`Open Dataset เป้าหมาย ≥ ${minDataset.toLocaleString()} ภาพ`} />
                    <RuleRow text="ตรวจทานตามมาตรฐาน QIM อย่างน้อย 2 ผู้ประเมิน" />
                    <RuleRow text="แยกภาพทดสอบจริงออกจากภาพสังเคราะห์ชัดเจน" />
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {pendingImport && (
        <ImportPreviewDialog
          fileName={pendingImport.fileName}
          rows={pendingImport.rows}
          onConfirm={confirmImport}
          onCancel={cancelImport}
        />
      )}

      <MobileBottomNav activeRoute="/dataset" />
    </div>
  );
}

function ImportPreviewDialog({
  fileName,
  rows,
  onConfirm,
  onCancel,
}: {
  fileName: string;
  rows: ManifestRow[];
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const total = rows.length;
  const previewIssues = validateManifest(rows);
  const errs = previewIssues.filter((i) => i.level === "error").length;
  const warns = previewIssues.filter((i) => i.level === "warning").length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
      <div className="animate-panel-in w-full max-w-lg rounded-2xl bg-white dark:bg-[#0B1322] border border-sky-200 dark:border-sky-500/30 shadow-xl overflow-hidden">
        <div className="p-5 border-b border-sky-100 dark:border-sky-500/20">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="text-[11px] font-semibold uppercase text-sky-600 dark:text-sky-400">
                ยืนยันการนำเข้า
              </div>
              <h3 className="mt-1 font-display font-bold text-lg">ข้อมูล Manifest CSV</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono">
                {fileName}
              </p>
            </div>
            <div className="text-right">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">จำนวนแถว</div>
              <div className="font-mono font-bold text-xl text-sky-600 dark:text-sky-400">
                {total.toLocaleString()}
              </div>
            </div>
          </div>
          <div className="mt-3 text-xs text-slate-600 dark:text-slate-300">
            ตรวจพบ: <strong className="text-red-600 dark:text-red-400">{errs} errors</strong> ·{" "}
            <strong className="text-amber-600 dark:text-amber-400">{warns} warnings</strong>
          </div>
        </div>

        <div className="p-4 flex justify-end gap-2 bg-sky-50/50 dark:bg-[#070D19]">
          <button
            onClick={onCancel}
            className="px-4 py-2 rounded-xl border border-sky-200 dark:border-sky-500/30 bg-white dark:bg-[#0D182C] text-xs font-medium cursor-pointer"
          >
            ยกเลิก
          </button>
          <button
            onClick={onConfirm}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-sky-600 hover:bg-sky-500 text-white cursor-pointer"
          >
            ยืนยันนำเข้า
          </button>
        </div>
      </div>
    </div>
  );
}

function KpiCard({
  icon,
  label,
  value,
  sub,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <div className="card-sky-hover rounded-2xl border border-sky-100 dark:border-sky-500/20 bg-white dark:bg-[#0B1322] p-3 sm:p-4">
      <div className="flex items-center gap-2">
        <div className="size-8 rounded-xl grid place-items-center bg-sky-50 dark:bg-sky-500/15 border border-sky-100 dark:border-sky-500/25 shrink-0">
          {icon}
        </div>
        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{label}</div>
      </div>
      <div className="mt-2 font-display font-bold text-base sm:text-xl tabular-nums truncate">
        {value}
      </div>
      {sub && (
        <div className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 truncate">
          {sub}
        </div>
      )}
    </div>
  );
}

function Chip({ active, onClick, label }: { active: boolean; onClick: () => void; label: string }) {
  return (
    <button
      onClick={onClick}
      className={`px-3 py-1 rounded-xl text-xs font-medium border cursor-pointer transition-all ${
        active
          ? "bg-sky-600 border-sky-500 text-white"
          : "bg-white dark:bg-[#0B1322] border-sky-100 dark:border-sky-500/20 text-slate-600 dark:text-slate-300 hover:border-sky-400"
      }`}
    >
      {label}
    </button>
  );
}

function RuleRow({ text }: { text: string }) {
  return (
    <li className="flex items-start gap-2">
      <CheckCircle2 className="size-3.5 mt-0.5 shrink-0 text-sky-600 dark:text-sky-400" />
      <span>{text}</span>
    </li>
  );
}
