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

export const Route = createFileRoute("/dataset")({
  head: () => ({
    meta: [
      { title: "ฐานข้อมูลมาตรฐานและสถิติภาพอ้างอิง · FreshScan" },
      {
        name: "description",
        content:
          "ภาพรวมจำนวนภาพต่อประเภทอาหารทะเล เกรด และ split พร้อมผลตรวจคุณภาพข้อมูลตามมาตรฐาน QIM",
      },
    ],
  }),
  component: DatasetPage,
});

const splitLabel: Record<Split, string> = {
  train: "Train (ฝึกสอน)",
  val: "Validation (ตรวจสอบ)",
  test: "Test (ทดสอบ)",
};

const GRADE_COLORS: Record<FreshnessGrade, string> = {
  A: "#047857",
  B: "#0369A1",
  C: "#B45309",
  D: "#B91C1C",
};

function DatasetPage() {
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
    color: ["#0C1E35", "#0E5A73", "#9E7E43"][i],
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
      if (!parsed.length) throw new Error("ไม่พบข้อมูลใน CSV (ต้องมี header + อย่างน้อย 1 แถว)");
      const required = ["image_id", "split", "seafood_type_id", "grade", "freshness_score"];
      const missing = required.filter(
        (k) => !(k in parsed[0]) && !(parsed[0] as never)[k as never],
      );
      if (parsed.some((r) => !r.image_id)) missing.push("image_id (บางแถวว่าง)");
      if (missing.length) throw new Error(`ไม่ครบคอลัมน์จำเป็น: ${missing.join(", ")}`);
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
    <div className="h-[100dvh] w-full overflow-hidden flex flex-col bg-[#F7F8FA] text-[#0C1E35]">
      <Navbar activeRoute="/dataset" />

      <main className="flex-1 min-h-0 overflow-hidden px-3 py-2.5 sm:px-6 sm:py-4">
        <div className="mx-auto max-w-7xl h-full flex flex-col gap-2.5 sm:gap-3.5 min-h-0">
          {/* Header & Toolbar */}
          <div className="shrink-0 bg-white border border-slate-200 rounded-xl p-3 sm:p-4 flex flex-col gap-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[#9E7E43]">
                  Scientific Dataset & Calibration Matrix
                </div>
                <h1 className="text-base sm:text-xl font-bold text-[#0C1E35]">
                  ฐานข้อมูลการปรับเทียบและสถิติภาพอ้างอิง
                </h1>
              </div>

              {/* Section Tabs */}
              <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#F7F8FA] border border-slate-200">
                <button
                  onClick={() => setActiveTab("overview")}
                  className={`px-2.5 py-1.5 rounded-md text-[11px] sm:text-xs font-medium flex items-center justify-center gap-1 cursor-pointer ${
                    activeTab === "overview" ? "bg-[#0C1E35] text-white" : "text-slate-600"
                  }`}
                >
                  <BarChart3 className="size-3.5" />
                  <span>ภาพรวม</span>
                </button>
                <button
                  onClick={() => setActiveTab("matrix")}
                  className={`px-2.5 py-1.5 rounded-md text-[11px] sm:text-xs font-medium flex items-center justify-center gap-1 cursor-pointer ${
                    activeTab === "matrix" ? "bg-[#0C1E35] text-white" : "text-slate-600"
                  }`}
                >
                  <TableIcon className="size-3.5" />
                  <span>เมทริกซ์</span>
                </button>
                <button
                  onClick={() => setActiveTab("validation")}
                  className={`px-2.5 py-1.5 rounded-md text-[11px] sm:text-xs font-medium flex items-center justify-center gap-1 cursor-pointer ${
                    activeTab === "validation" ? "bg-[#0C1E35] text-white" : "text-slate-600"
                  }`}
                >
                  <ShieldCheck className="size-3.5" />
                  <span>ตรวจสอบและนำเข้า</span>
                </button>
              </div>
            </div>

            {importError && (
              <div className="text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg px-3 py-1.5">
                นำเข้าไม่สำเร็จ: {importError}
              </div>
            )}
          </div>

          {/* TAB 1: OVERVIEW (KPIs + Charts) */}
          {activeTab === "overview" && (
            <div className="flex-1 min-h-0 flex flex-col gap-2.5 sm:gap-3.5">
              {/* KPI Strip */}
              <div className="shrink-0 grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3">
                <KpiCard
                  icon={<Layers className="size-4 text-[#0E5A73]" />}
                  label="ภาพต้นฉบับใน Manifest"
                  value={totalPresent.toLocaleString()}
                  sub={`เป้าหมาย ≥ ${minOriginals.toLocaleString()} ภาพ`}
                />
                <KpiCard
                  icon={<Target className="size-4 text-[#9E7E43]" />}
                  label="เป้ารวมก่อน Augmentation"
                  value={totalTarget.toLocaleString()}
                  sub={`Open Dataset ≥ ${minDataset.toLocaleString()}`}
                />
                <KpiCard
                  icon={<Database className="size-4 text-[#0C1E35]" />}
                  label="หลัง Augmentation"
                  value={`≥ ${afterAug.toLocaleString()}`}
                  sub="ชุดข้อมูลฝึกสอนคาดการณ์"
                />
                <KpiCard
                  icon={<ShieldCheck className="size-4 text-emerald-700" />}
                  label="ผลตรวจความสมบูรณ์"
                  value={`${errors.length} ข้อผิดพลาด · ${warnings.length} คำเตือน`}
                  sub={`${infos.length} บันทึกเพิ่มเติม`}
                />
              </div>

              {/* Charts Grid */}
              <div className="flex-1 min-h-0 grid lg:grid-cols-3 gap-3">
                <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-3 sm:p-4 flex flex-col min-h-0">
                  <div className="text-xs font-bold text-[#0C1E35] mb-1">
                    จำนวนภาพปัจจุบันเทียบกับเป้าหมายตามประเภทสัตว์น้ำ
                  </div>
                  <div className="flex-1 min-h-[140px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={typeChartData} margin={{ top: 8 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#475569" }} />
                        <YAxis tick={{ fontSize: 11, fill: "#475569" }} />
                        <Tooltip
                          contentStyle={{
                            background: "#ffffff",
                            border: "1px solid #cbd5e1",
                            borderRadius: 8,
                            fontSize: 12,
                            color: "#0C1E35",
                          }}
                        />
                        <Legend wrapperStyle={{ fontSize: 11 }} />
                        <Bar
                          dataKey="present"
                          name="ปัจจุบัน"
                          fill="#0C1E35"
                          radius={[4, 4, 0, 0]}
                          isAnimationActive={false}
                        />
                        <Bar
                          dataKey="target"
                          name="เป้าหมาย"
                          fill="#CBD5E1"
                          radius={[4, 4, 0, 0]}
                          isAnimationActive={false}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="hidden lg:flex bg-white border border-slate-200 rounded-xl p-4 flex-col min-h-0">
                  <div className="text-xs font-bold text-[#0C1E35] mb-1">
                    สัดส่วนการแบ่งข้อมูล (Train / Val / Test)
                  </div>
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
                          isAnimationActive={false}
                        >
                          {splitData.map((d, i) => (
                            <Cell key={i} fill={d.color} />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={{
                            background: "#ffffff",
                            border: "1px solid #cbd5e1",
                            borderRadius: 8,
                            fontSize: 12,
                            color: "#0C1E35",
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

          {/* TAB 2: MATRIX TABLE (Paginated for zero vertical scroll) */}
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

              <div className="flex-1 min-h-0 bg-white border border-slate-200 rounded-xl p-3 sm:p-4 flex flex-col justify-between">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs min-w-[560px]">
                    <thead>
                      <tr className="text-left text-slate-500 border-b border-slate-200">
                        <th className="py-2 pr-3 font-semibold">ประเภทสัตว์น้ำ</th>
                        <th className="py-2 pr-3 font-semibold">เกรดความสด</th>
                        <th className="py-2 pr-3 font-semibold text-center">Train/Val/Test</th>
                        <th className="py-2 pr-3 font-semibold text-right">ปัจจุบัน</th>
                        <th className="py-2 pr-3 font-semibold text-right">เป้าหมาย</th>
                        <th className="py-2 pl-3 font-semibold w-28">ความคืบหน้า</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {visibleMatrixCells.map(({ type: t, grade: g }) => {
                        const present = byTypeGrade[`${t.id}|${g}`] ?? 0;
                        const target = targetMap[`${t.id}|${g}`] ?? 0;
                        const tr = TARGETS.find((x) => x.seafood_type_id === t.id && x.grade === g);
                        const ratio = target ? Math.min(1, present / target) : 0;
                        const meta = FRESHNESS_GRADES.find((x) => x.id === g)!;
                        return (
                          <tr key={`${t.id}-${g}`}>
                            <td className="py-2.5 pr-3 font-semibold text-[#0C1E35]">
                              {t.labelTh.split("และ")[0]}
                            </td>
                            <td className="py-2.5 pr-3">
                              <span
                                className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold border border-slate-200 bg-[#F7F8FA]"
                                style={{ color: GRADE_COLORS[g] }}
                              >
                                เกรด {g} · {meta.labelTh.split(" (")[0]}
                              </span>
                            </td>
                            <td className="py-2.5 pr-3 text-center text-slate-600 font-mono text-[11px]">
                              {tr ? `${tr.train}/${tr.val}/${tr.test}` : "-"}
                            </td>
                            <td className="py-2.5 pr-3 text-right font-mono font-bold text-[#0C1E35]">
                              {present}
                            </td>
                            <td className="py-2.5 pr-3 text-right font-mono text-slate-500">
                              {target}
                            </td>
                            <td className="py-2.5 pl-3">
                              <div className="h-1.5 rounded-full bg-slate-200 overflow-hidden">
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
                  <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-xs">
                    <span className="text-slate-500 text-[11px]">
                      หน้า {safeMatrixPage + 1} / {totalMatrixPages}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => setMatrixPage((p) => Math.max(0, p - 1))}
                        disabled={safeMatrixPage === 0}
                        className="px-2.5 py-1 rounded border border-slate-300 disabled:opacity-40 flex items-center gap-1 cursor-pointer"
                      >
                        <ChevronLeft className="size-3.5" /> ก่อนหน้า
                      </button>
                      <button
                        onClick={() => setMatrixPage((p) => Math.min(totalMatrixPages - 1, p + 1))}
                        disabled={safeMatrixPage >= totalMatrixPages - 1}
                        className="px-2.5 py-1 rounded border border-slate-300 disabled:opacity-40 flex items-center gap-1 cursor-pointer"
                      >
                        ถัดไป <ChevronRight className="size-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: VALIDATION & IMPORT/EXPORT */}
          {activeTab === "validation" && (
            <div className="flex-1 min-h-0 flex flex-col gap-3">
              {/* CSV Toolbar */}
              <div className="shrink-0 bg-white border border-slate-200 rounded-xl p-3 flex flex-wrap items-center gap-2">
                <input
                  ref={fileRef}
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleImport}
                  className="hidden"
                />
                <button
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0C1E35] text-white font-semibold px-3 py-1.5 text-xs cursor-pointer"
                >
                  <Upload className="size-3.5" /> นำเข้า CSV
                </button>
                <button
                  onClick={exportCSV}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-[#0C1E35] cursor-pointer"
                >
                  <FileSpreadsheet className="size-3.5 text-[#0E5A73]" /> ส่งออก CSV
                </button>
                <button
                  onClick={exportJSON}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-[#0C1E35] cursor-pointer"
                >
                  <FileJson className="size-3.5 text-[#9E7E43]" /> ส่งออก JSON
                </button>
                {importedName && (
                  <button
                    onClick={resetManifest}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-600 cursor-pointer"
                  >
                    <RotateCcw className="size-3.5" /> คืนค่าเริ่มต้น
                  </button>
                )}

                <div className="ml-auto text-[11px] text-slate-500 flex items-center gap-1.5 font-mono">
                  <Download className="size-3.5 text-[#0E5A73]" />
                  <span>{importedName ?? "sample_manifest.csv"}</span>
                  <span>({manifest.length} แถว)</span>
                </div>
              </div>

              <div className="flex-1 min-h-0 grid lg:grid-cols-2 gap-3">
                <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col min-h-0">
                  <h2 className="text-sm font-bold text-[#0C1E35] mb-2.5">
                    รายงานตรวจสอบความสมบูรณ์ข้อมูล (Quality Validation)
                  </h2>
                  {issues.length === 0 ? (
                    <div className="flex items-center gap-2 text-emerald-800 text-xs">
                      <CheckCircle2 className="size-4" /> ข้อมูลผ่านการตรวจสอบครบทุกเกณฑ์
                    </div>
                  ) : (
                    <ul className="space-y-2 overflow-hidden">
                      {issues.slice(0, 4).map((it, i) => (
                        <li
                          key={i}
                          className={`flex items-start gap-2 text-xs rounded-lg p-2.5 border ${
                            it.level === "error"
                              ? "bg-red-50 text-red-900 border-red-200"
                              : it.level === "warning"
                                ? "bg-amber-50 text-amber-900 border-amber-200"
                                : "bg-[#F7F8FA] text-slate-700 border-slate-200"
                          }`}
                        >
                          {it.level === "error" || it.level === "warning" ? (
                            <AlertTriangle className="size-3.5 mt-0.5 shrink-0 text-amber-700" />
                          ) : (
                            <Info className="size-3.5 mt-0.5 shrink-0 text-[#0E5A73]" />
                          )}
                          <span className="line-clamp-2">{it.message}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="hidden lg:flex bg-white border border-slate-200 rounded-xl p-4 flex-col">
                  <h2 className="text-sm font-bold text-[#0C1E35] mb-2.5">
                    ข้อกำหนดความถูกต้องของชุดข้อมูล (Data Integrity Protocol)
                  </h2>
                  <ul className="space-y-2 text-xs text-slate-700">
                    <RuleRow
                      text={`สัดส่วนชุดข้อมูล Train / Val / Test = ${QUALITY_RULES.required_splits.train} / ${QUALITY_RULES.required_splits.validation} / ${QUALITY_RULES.required_splits.test}`}
                    />
                    <RuleRow
                      text={`จำนวนภาพต้นฉบับขั้นต่ำ ${minOriginals.toLocaleString()} ภาพ ก่อนทำ Data Augmentation`}
                    />
                    <RuleRow
                      text={`Open Biological Dataset เป้าหมาย ≥ ${minDataset.toLocaleString()} ภาพ`}
                    />
                    <RuleRow text="ผ่านการตรวจทานและรับรองตามมาตรฐาน QIM อย่างน้อย 2 ผู้ประเมิน" />
                    <RuleRow text="ห้ามนำภาพสังเคราะห์มาปะปนในชุดทดสอบจริง (Test Split)" />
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
      <div className="w-full max-w-lg rounded-xl bg-white border border-slate-200 shadow-lg overflow-hidden text-[#0C1E35]">
        <div className="p-5 border-b border-slate-200">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="text-[11px] font-semibold uppercase text-[#9E7E43]">
                ตรวจสอบก่อนยืนยันนำเข้า
              </div>
              <h3 className="mt-1 font-display font-bold text-lg">พรีวิวข้อมูล Manifest CSV</h3>
              <p className="text-xs text-slate-500 mt-0.5 font-mono">{fileName}</p>
            </div>
            <div className="text-right">
              <div className="text-[11px] text-slate-500">จำนวนแถว</div>
              <div className="font-mono font-bold text-xl text-[#0C1E35]">
                {total.toLocaleString()}
              </div>
            </div>
          </div>
          <div className="mt-3 text-xs text-slate-600">
            ตรวจพบ: <strong className="text-red-700">{errs} errors</strong> ·{" "}
            <strong className="text-amber-700">{warns} warnings</strong>
          </div>
        </div>

        <div className="p-4 flex justify-end gap-2 bg-[#F7F8FA]">
          <button
            onClick={onCancel}
            className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 cursor-pointer"
          >
            ยกเลิก
          </button>
          <button
            onClick={onConfirm}
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#0C1E35] text-white cursor-pointer"
          >
            ยืนยันและนำเข้าข้อมูล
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
    <div className="rounded-xl border border-slate-200 bg-white p-3 sm:p-4">
      <div className="flex items-center gap-2">
        <div className="size-8 rounded-lg grid place-items-center bg-[#F7F8FA] border border-slate-200 shrink-0">
          {icon}
        </div>
        <div className="text-[11px] text-slate-500 truncate">{label}</div>
      </div>
      <div className="mt-2 font-display font-bold text-base sm:text-xl text-[#0C1E35] tabular-nums truncate">
        {value}
      </div>
      {sub && <div className="text-[10px] sm:text-[11px] text-slate-500 truncate">{sub}</div>}
    </div>
  );
}

function Chip({ active, onClick, label }: { active: boolean; onClick: () => void; label: string }) {
  return (
    <button
      onClick={onClick}
      className={`px-3 py-1 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
        active
          ? "bg-[#0C1E35] border-[#0C1E35] text-white"
          : "bg-white border-slate-200 text-slate-600 hover:border-slate-300"
      }`}
    >
      {label}
    </button>
  );
}

function RuleRow({ text }: { text: string }) {
  return (
    <li className="flex items-start gap-2">
      <CheckCircle2 className="size-3.5 mt-0.5 shrink-0 text-[#0E5A73]" />
      <span>{text}</span>
    </li>
  );
}
