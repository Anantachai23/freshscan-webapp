import { FreshScanSeal } from "@/components/FreshScanIcons";

export function Footer() {
  return (
    <footer className="no-print shrink-0 bg-white border-t border-slate-200 px-4 sm:px-6 py-2.5 text-[11px] text-slate-500">
      <div className="mx-auto max-w-7xl flex flex-col sm:flex-row items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FreshScanSeal className="size-5 rounded" />
          <span className="font-medium text-[#0C1E35]">FreshScan</span>
          <span className="text-slate-300">|</span>
          <span>มาตรฐานการตรวจวัด QIM Eurofish · FAO TP 348 · มกษ. 7001–7004</span>
        </div>
        <div className="text-slate-400">
          การประมวลผลจากภาพถ่ายใช้เพื่อคัดกรองเบื้องต้น ควรพิจารณาร่วมกับกลิ่นและอุณหภูมิจัดเก็บ
          0–2°C
        </div>
      </div>
    </footer>
  );
}
