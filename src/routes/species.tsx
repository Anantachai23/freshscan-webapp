import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import {
  ThermometerSnowflake,
  Calendar,
  Database,
  Search,
  CheckCircle2,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
} from "lucide-react";
import {
  SPECIES_CATALOG,
  DATASET_SPECIFICATIONS,
  type SpeciesQualityProfile,
} from "@/data/species_knowledge";
import { Navbar, MobileBottomNav } from "@/components/layout";
import { SeafoodCategoryIcon } from "@/components/FreshScanIcons";

export const Route = createFileRoute("/species")({
  head: () => ({
    meta: [
      { title: "สายพันธุ์สัตว์น้ำ · FreshScan" },
      {
        name: "description",
        content: "รวมสายพันธุ์สัตว์น้ำเศรษฐกิจ จุดสังเกตความสด และอุณหภูมิเก็บรักษา",
      },
    ],
  }),
  component: SpeciesPage,
});

const TYPE_META = {
  fish: { label: "ปลา", fullLabel: "ปลา (Fish)" },
  shrimp: { label: "กุ้ง", fullLabel: "กุ้ง (Shrimp)" },
  shellfish: { label: "หอย", fullLabel: "หอย (Shellfish)" },
  squid: { label: "หมึก", fullLabel: "หมึก (Squid)" },
} as const;

function SpeciesPage() {
  const [sectionTab, setSectionTab] = useState<"catalog" | "references">("catalog");
  const [filter, setFilter] = useState<"all" | keyof typeof TYPE_META>("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  const filtered = SPECIES_CATALOG.filter((s: SpeciesQualityProfile) => {
    const matchesType = filter === "all" || s.category === filter;
    const matchesSearch =
      search.trim() === "" ||
      s.nameTh.toLowerCase().includes(search.toLowerCase()) ||
      s.nameEn.toLowerCase().includes(search.toLowerCase()) ||
      s.scientific.toLowerCase().includes(search.toLowerCase());
    return matchesType && matchesSearch;
  });

  const pageSize = isMobile ? 1 : 6;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages - 1);
  const visibleSpecies = filtered.slice(safePage * pageSize, safePage * pageSize + pageSize);

  return (
    <div className="h-[100dvh] w-full overflow-hidden flex flex-col bg-sky-aura text-[#0B1F3A] dark:text-slate-100">
      <Navbar activeRoute="/species" />

      <main className="flex-1 min-h-0 overflow-hidden px-3 py-2.5 sm:px-6 sm:py-4">
        <div className="animate-panel-in mx-auto max-w-7xl h-full flex flex-col gap-2.5 sm:gap-3.5 min-h-0">
          {/* Header & Search */}
          <div className="shrink-0 bg-white/95 dark:bg-[#0B1322]/95 border border-sky-100 dark:border-sky-500/20 rounded-2xl p-3 sm:p-4 flex flex-col gap-2 shadow-sm shadow-sky-900/5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-2">
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-wider text-sky-600 dark:text-sky-400">
                  Species Reference ({SPECIES_CATALOG.length})
                </div>
                <h1 className="text-sm sm:text-xl font-bold">คู่มือสายพันธุ์และวิธีเช็กสด</h1>
              </div>

              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-sky-50 dark:bg-[#0D182C] border border-sky-100 dark:border-sky-500/20 self-start sm:self-auto">
                <button
                  onClick={() => setSectionTab("catalog")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors ${
                    sectionTab === "catalog"
                      ? "bg-sky-600 text-white"
                      : "text-slate-600 dark:text-slate-400"
                  }`}
                >
                  <BookOpen className="size-3.5" />
                  <span>สายพันธุ์</span>
                </button>
                <button
                  onClick={() => setSectionTab("references")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors ${
                    sectionTab === "references"
                      ? "bg-sky-600 text-white"
                      : "text-slate-600 dark:text-slate-400"
                  }`}
                >
                  <Database className="size-3.5" />
                  <span>เอกสารอ้างอิง</span>
                </button>
              </div>
            </div>

            {sectionTab === "catalog" && (
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 pt-2 border-t border-sky-100 dark:border-sky-500/15">
                <div className="grid grid-cols-5 sm:flex items-center gap-1.5">
                  {(["all", "fish", "shrimp", "shellfish", "squid"] as const).map((t) => {
                    const active = filter === t;
                    const label = t === "all" ? "ทั้งหมด" : TYPE_META[t].label;
                    return (
                      <button
                        key={t}
                        onClick={() => {
                          setFilter(t);
                          setPage(0);
                        }}
                        className={`px-2 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-medium border cursor-pointer transition-all text-center ${
                          active
                            ? "bg-sky-600 border-sky-500 text-white shadow-xs"
                            : "bg-sky-50/50 dark:bg-[#0D182C] border-sky-100 dark:border-sky-500/20 text-slate-600 dark:text-slate-300 hover:border-sky-400"
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>

                <div className="relative w-full sm:w-64">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-slate-400" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPage(0);
                    }}
                    placeholder="ค้นหาชื่อปลา กุ้ง หมึก..."
                    className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-sky-50/50 dark:bg-[#070D19] border border-sky-200 dark:border-sky-500/25 text-xs placeholder-slate-400 focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Content Grid */}
          {sectionTab === "catalog" ? (
            <div className="flex-1 min-h-0 flex flex-col justify-between gap-2.5">
              {visibleSpecies.length === 0 ? (
                <div className="flex-1 bg-white dark:bg-[#0B1322] border border-sky-100 dark:border-sky-500/20 rounded-2xl flex items-center justify-center text-xs text-slate-500">
                  ไม่พบสายพันธุ์ที่ค้นหา
                </div>
              ) : (
                <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 md:grid-rows-2 gap-3">
                  {visibleSpecies.map((s: SpeciesQualityProfile) => (
                    <article
                      key={s.id}
                      className="card-sky-hover bg-white dark:bg-[#0B1322] border border-sky-100 dark:border-sky-500/20 rounded-2xl p-3.5 sm:p-4 flex flex-col justify-between min-h-0"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 dark:border-sky-500/30 bg-sky-50 dark:bg-sky-500/15 px-2 py-0.5 text-[10px] font-semibold text-sky-700 dark:text-sky-300">
                            <SeafoodCategoryIcon type={s.category} className="size-3" />
                            <span>{TYPE_META[s.category].fullLabel}</span>
                          </span>
                          <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono italic truncate">
                            {s.scientific}
                          </span>
                        </div>

                        <h2 className="mt-2 font-display font-bold text-base leading-tight truncate">
                          {s.nameTh}
                        </h2>
                        <div className="text-[11px] text-sky-600 dark:text-sky-400 font-medium truncate">
                          {s.nameEn}
                        </div>

                        <div className="mt-2.5 space-y-1 text-[11px] text-slate-600 dark:text-slate-300">
                          <div className="flex items-center gap-1.5">
                            <ThermometerSnowflake className="size-3.5 text-sky-500 shrink-0" />
                            <span className="truncate">
                              <strong>{s.optimalTempC}</strong> · {s.shelfLifeIcedDays}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Calendar className="size-3.5 text-sky-500 shrink-0" />
                            <span className="truncate">{s.peakSeasonTh}</span>
                          </div>
                        </div>

                        <div className="mt-2.5 pt-2 border-t border-sky-100 dark:border-sky-500/15 space-y-1">
                          {s.qimAnatomyGuide.slice(0, 2).map((item, idx) => (
                            <div
                              key={idx}
                              className="flex items-start gap-1.5 text-[11px] leading-snug"
                            >
                              <CheckCircle2 className="size-3 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                              <span className="line-clamp-1">
                                <strong>{item.region}:</strong> {item.freshIndicatorTh}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="mt-2 pt-2 border-t border-sky-100 dark:border-sky-500/15 text-[10px] text-slate-500 dark:text-slate-400 truncate">
                        แนะนำ: {s.culinaryProfileTh}
                      </div>
                    </article>
                  ))}
                </div>
              )}

              {/* Pagination */}
              <div className="shrink-0 bg-white dark:bg-[#0B1322] border border-sky-100 dark:border-sky-500/20 rounded-xl px-3 py-2 flex items-center justify-between text-xs">
                <span className="text-slate-500 dark:text-slate-400 text-[11px]">
                  {filtered.length === 0 ? 0 : safePage * pageSize + 1}–
                  {Math.min(filtered.length, (safePage + 1) * pageSize)} จาก {filtered.length}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setPage((p) => Math.max(0, p - 1))}
                    disabled={safePage === 0}
                    className="px-2.5 py-1 rounded-lg border border-sky-200 dark:border-sky-500/30 disabled:opacity-40 flex items-center gap-1 cursor-pointer"
                  >
                    <ChevronLeft className="size-3.5" /> ก่อนหน้า
                  </button>
                  <span className="px-2 font-mono text-[11px]">
                    {safePage + 1}/{totalPages}
                  </span>
                  <button
                    onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                    disabled={safePage >= totalPages - 1}
                    className="px-2.5 py-1 rounded-lg border border-sky-200 dark:border-sky-500/30 disabled:opacity-40 flex items-center gap-1 cursor-pointer"
                  >
                    ถัดไป <ChevronRight className="size-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex-1 min-h-0 grid md:grid-cols-2 gap-3">
              {DATASET_SPECIFICATIONS.slice(0, isMobile ? 3 : 6).map((d) => (
                <div
                  key={d.title}
                  className="card-sky-hover bg-white dark:bg-[#0B1322] border border-sky-100 dark:border-sky-500/20 rounded-2xl p-4 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display font-bold text-xs sm:text-sm">{d.title}</h3>
                      <ExternalLink className="size-3.5 text-sky-500 shrink-0 mt-0.5" />
                    </div>
                    <div className="mt-1 text-[11px] font-mono text-sky-600 dark:text-sky-400">
                      {d.reference}
                    </div>
                  </div>
                  <p className="mt-2 text-[11px] text-slate-600 dark:text-slate-300 line-clamp-2">
                    {d.scope}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      <MobileBottomNav activeRoute="/species" />
    </div>
  );
}
