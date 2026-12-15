import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

const NAV = [
  { to: "/analyze", label: "ตรวจอาหารทะเล" },
  { to: "/guide", label: "วิธีสังเกต" },
  { to: "/about", label: "ข้อจำกัด" },
] as const;

export function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <div className="site">
      <a className="skip" href="#main">
        ข้ามไปเนื้อหา
      </a>
      <header className="masthead no-print">
        <div className="wrap masthead-row">
          <Link to="/" className="wordmark" translate="no">
            <img src="/favicon.svg" alt="" width="28" height="28" />
            FreshScan
          </Link>
          <nav aria-label="เมนูหลัก">
            {NAV.map((item) => (
              <Link key={item.to} to={item.to} activeProps={{ "aria-current": "page" }}>
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <main id="main" className="wrap">
        {children}
      </main>
      <footer className="footer">
        <div className="wrap">
          <p>
            FreshScan เป็นเครื่องมือคัดกรองเบื้องต้น ไม่ใช่ผลตรวจจากห้องปฏิบัติการ
            และไม่ใช่การรับรองจากหน่วยงานใด
          </p>
          <p>หากรับประทานแล้วมีผื่น หน้าแดง ใจสั่น อาเจียน หรือหายใจลำบาก ให้พบแพทย์ทันที</p>
        </div>
      </footer>
    </div>
  );
}
