import { FreshScanSeal } from "@/components/FreshScanIcons";

export function Footer() {
  return (
    <footer className="no-print shrink-0 bg-white dark:bg-[#08101E] border-t border-sky-100 dark:border-sky-500/20 px-4 sm:px-6 py-2.5 text-[11px] text-slate-500 dark:text-slate-400">
      <div className="mx-auto max-w-7xl flex flex-col sm:flex-row items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FreshScanSeal className="size-5 rounded-md" />
          <span className="font-semibold text-[#0B1F3A] dark:text-white">FreshScan</span>
          <span className="text-sky-200 dark:text-sky-800">|</span>
          <span>มาตรฐาน QIM · มกษ. 7001–7004</span>
        </div>
        <div>ใช้คัดกรองความสดเบื้องต้นจากภาพถ่าย ควรเก็บรักษาที่ 0–2°C</div>
      </div>
    </footer>
  );
}
