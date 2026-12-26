import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Logo } from "./Logo";

const NAV = [
  { to: "/analyze", label: "ตรวจอาหารทะเล" },
  { to: "/guide", label: "วิธีสังเกต" },
  { to: "/about", label: "หลักเกณฑ์" },
] as const;

export function Wordmark({ inverse = false }: { inverse?: boolean }) {
  return (
    <Link to="/" className={inverse ? "wordmark inverse" : "wordmark"} translate="no">
      <Logo />
      <span>
        Fresh<b>Scan</b>
      </span>
    </Link>
  );
}

export function SiteLayout({ children, bare = false }: { children: ReactNode; bare?: boolean }) {
  return (
    <div className="site">
      <a className="skip" href="#main">
        ข้ามไปเนื้อหา
      </a>
      <header className="masthead no-print">
        <div className="wrap masthead-row">
          <Wordmark />
          <nav aria-label="เมนูหลัก">
            {NAV.map((item) => (
              <Link key={item.to} to={item.to} activeProps={{ "aria-current": "page" }}>
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      {bare ? (
        <main id="main" className="main-bare">
          {children}
        </main>
      ) : (
        <main id="main" className="wrap main">
          {children}
        </main>
      )}
      <footer className="footer">
        <div className="wrap footer-grid">
          <div>
            <Wordmark inverse />
            <p className="footer-note">
              เครื่องมือคัดกรองอาหารทะเลเบื้องต้น ภาพถูกประมวลผลในเครื่องของคุณ ไม่มีการอัปโหลด
            </p>
          </div>
          <div className="footer-warn">
            <p>
              FreshScan ไม่ใช่ผลตรวจจากห้องปฏิบัติการ และไม่ใช่การรับรองจากหน่วยงานใด
              ผลที่ได้ไม่ใช่การรับประกันว่าปลอดภัย
            </p>
            <p>หากรับประทานแล้วมีผื่น หน้าแดง ใจสั่น อาเจียน หรือหายใจลำบาก ให้พบแพทย์ทันที</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
