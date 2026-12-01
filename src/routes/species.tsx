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
      { title: "สารานุกรมสายพันธุ์สัตว์น้ำและเกณฑ์ QIM · FreshScan" },
      {
        name: "description",
        content:
          "รวบรวมชนิดปลาและสัตว์น้ำเศรษฐกิจ พร้อมเกณฑ์ QIM Demerit จุดสังเกตความสด และอุณหภูมิควบคุมห่วงโซ่ความเย็น",
      },
    ],
  }),
  component: SpeciesPage,
});

const TYPE_META = {
  fish: { label: "ปลา", fullLabel: "ปลา (Fish)" },
  shrimp: { label: "กุ้ง", fullLabel: "กุ้ง (Shrimp)" },
  shellfish: { label: "หอย", fullLabel: "หอย (Shellfish)" },
  squid: { label: "หมึก", fullLabel: "ปลาหมึก (Squid)" },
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
    <div className="h-[100dvh] w-full overflow-hidden flex flex-col bg-[#F7F8FA] text-[#0C1E35]">
      <Navbar activeRoute="/species" />

      <main className="flex-1 min-h-0 overflow-hidden px-3 py-2.5 sm:px-6 sm:py-4">
        <div className="mx-auto max-w-7xl h-full flex flex-col gap-2.5 sm:gap-3.5 min-h-0">
          {/* Header & Controls Bar */}
          <div className="shrink-0 bg-white border border-slate-200 rounded-xl p-2.5 sm:p-4 flex flex-col gap-2">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-2">
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[#9E7E43]">
                  Marine Taxonomy & Cold-Chain Reference
                </div>
                <h1 className="text-sm sm:text-xl font-bold text-[#0C1E35]">
                  สารานุกรมสายพันธุ์สัตว์น้ำเศรษฐกิจ ({SPECIES_CATALOG.length} สายพันธุ์)
                </h1>
              </div>

              <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#F7F8FA] border border-slate-200 self-start sm:self-auto">
                <button
                  onClick={() => setSectionTab("catalog")}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors ${
                    sectionTab === "catalog" ? "bg-[#0C1E35] text-white" : "text-slate-600"
                  }`}
                >
                  <BookOpen className="size-3.5" />
                  <span>ข้อมูลสายพันธุ์</span>
                </button>
                <button
                  onClick={() => setSectionTab("references")}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors ${
                    sectionTab === "references" ? "bg-[#0C1E35] text-white" : "text-slate-600"
                  }`}
                >
                  <Database className="size-3.5" />
                  <span>มาตรฐานอ้างอิง</span>
                </button>
              </div>
            </div>

            {sectionTab === "catalog" && (
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 pt-2 border-t border-slate-200">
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
                        className={`px-2 sm:px-3 py-1.5 rounded-md text-[11px] sm:text-xs font-medium border cursor-pointer transition-colors text-center ${
                          active
                            ? "bg-[#0C1E35] border-[#0C1E35] text-white"
                            : "bg-[#F7F8FA] border-slate-200 text-slate-600 hover:border-slate-300"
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
                    placeholder="ค้นหาชื่อไทย อังกฤษ หรือวิทยาศาสตร์..."
                    className="w-full pl-8 pr-3 py-1.5 rounded-md bg-[#F7F8FA] border border-slate-200 text-xs text-[#0C1E35] placeholder-slate-400 focus:outline-none focus:border-[#0C1E35]"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Content Area */}
          {sectionTab === "catalog" ? (
            <div className="flex-1 min-h-0 flex flex-col justify-between gap-2.5">
              {visibleSpecies.length === 0 ? (
                <div className="flex-1 bg-white border border-slate-200 rounded-xl flex items-center justify-center text-xs text-slate-500">
                  ไม่พบสายพันธุ์ที่ตรงกับคำค้นหา
                </div>
              ) : (
                <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 md:grid-rows-2 gap-3">
                  {visibleSpecies.map((s: SpeciesQualityProfile) => (
                    <article
                      key={s.id}
                      className="bg-white border border-slate-200 rounded-xl p-3.5 sm:p-4 flex flex-col justify-between min-h-0"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-[#F7F8FA] px-2 py-0.5 text-[10px] font-semibold text-[#0C1E35]">
                            <SeafoodCategoryIcon
                              type={s.category}
                              className="size-3 text-[#0E5A73]"
                            />
                            <span>{TYPE_META[s.category].fullLabel}</span>
                          </span>
                          <span className="text-[10px] text-slate-500 font-mono italic truncate">
                            {s.scientific}
                          </span>
                        </div>

                        <h2 className="mt-2 font-display font-bold text-base text-[#0C1E35] leading-tight truncate">
                          {s.nameTh}
                        </h2>
                        <div className="text-[11px] text-[#0E5A73] font-medium truncate">
                          {s.nameEn}
                        </div>

                        <div className="mt-2.5 space-y-1 text-[11px] text-slate-600">
                          <div className="flex items-center gap-1.5">
                            <ThermometerSnowflake className="size-3.5 text-[#0E5A73] shrink-0" />
                            <span className="truncate">
                              <strong className="text-[#0C1E35]">{s.optimalTempC}</strong> ·{" "}
                              {s.shelfLifeIcedDays}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Calendar className="size-3.5 text-[#9E7E43] shrink-0" />
                            <span className="truncate">
                              {s.peakSeasonTh} · {s.habitat}
                            </span>
                          </div>
                        </div>

                        <div className="mt-2.5 pt-2 border-t border-slate-100 space-y-1">
                          {s.qimAnatomyGuide.slice(0, 2).map((item, idx) => (
                            <div
                              key={idx}
                              className="flex items-start gap-1.5 text-[11px] text-slate-700 leading-snug"
                            >
                              <CheckCircle2 className="size-3 text-emerald-700 shrink-0 mt-0.5" />
                              <span className="line-clamp-1">
                                <strong className="text-[#0C1E35]">{item.region}:</strong>{" "}
                                {item.freshIndicatorTh}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="mt-2 pt-2 border-t border-slate-100 text-[10px] text-slate-500 truncate">
                        การบริโภค: {s.culinaryProfileTh}
                      </div>
                    </article>
                  ))}
                </div>
              )}

              {/* Pagination Bar (Keeps viewport completely scroll-free) */}
              <div className="shrink-0 bg-white border border-slate-200 rounded-xl px-3 py-2 flex items-center justify-between text-xs">
                <span className="text-slate-600 text-[11px]">
                  แสดง {filtered.length === 0 ? 0 : safePage * pageSize + 1}–
                  {Math.min(filtered.length, (safePage + 1) * pageSize)} จาก {filtered.length}{" "}
                  สายพันธุ์
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setPage((p) => Math.max(0, p - 1))}
                    disabled={safePage === 0}
                    className="px-2.5 py-1 rounded border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-40 flex items-center gap-1 cursor-pointer"
                  >
                    <ChevronLeft className="size-3.5" />
                    <span>ก่อนหน้า</span>
                  </button>
                  <span className="px-2 font-mono text-[11px] text-[#0C1E35]">
                    {safePage + 1} / {totalPages}
                  </span>
                  <button
                    onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                    disabled={safePage >= totalPages - 1}
                    className="px-2.5 py-1 rounded border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-40 flex items-center gap-1 cursor-pointer"
                  >
                    <span>ถัดไป</span>
                    <ChevronRight className="size-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* Standards References Tab */
            <div className="flex-1 min-h-0 grid md:grid-cols-2 gap-3">
              {DATASET_SPECIFICATIONS.slice(0, isMobile ? 3 : 6).map((d) => (
                <div
                  key={d.title}
                  className="bg-white border border-slate-200 rounded-xl p-3.5 sm:p-4 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display font-bold text-xs sm:text-sm text-[#0C1E35]">
                        {d.title}
                      </h3>
                      <ExternalLink className="size-3.5 text-[#9E7E43] shrink-0 mt-0.5" />
                    </div>
                    <div className="mt-1 text-[11px] font-mono text-[#0E5A73]">{d.reference}</div>
                  </div>
                  <p className="mt-2 text-[11px] text-slate-600 leading-relaxed line-clamp-2">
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
