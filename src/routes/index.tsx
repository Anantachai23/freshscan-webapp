import { createFileRoute, Link } from "@tanstack/react-router";
import { Camera } from "lucide-react";
import { FishExplorer } from "@/components/site/FishExplorer";
import { SiteLayout } from "@/components/site/SiteLayout";

export const Route = createFileRoute("/")({ component: Home });

const STEPS = [
  {
    title: "ถ่ายภาพ",
    text: "ระบบตรวจว่าภาพชัดและแสงพอ และเตือนเมื่อพบบริเวณสีที่ผิดปกติ",
  },
  {
    title: "ตรวจด้วยตัวเอง",
    text: "ดม กด และสังเกตตามคำอธิบายทีละข้อ ส่วนนี้มีน้ำหนักต่อผลมากที่สุด",
  },
  {
    title: "อ่านผล",
    text: "ได้ผลสี่ระดับ พร้อมเหตุผลว่าทำไมจึงสรุปเช่นนั้น",
  },
];

const BY_SYSTEM = [
  "ความสว่างของภาพ",
  "ความคมชัดของภาพ",
  "ขนาดของภาพ",
  "สัดส่วนบริเวณสีคล้ำและสีเหลืองน้ำตาลหม่น",
];

const BY_YOU = [
  "กลิ่น",
  "ความแน่นของเนื้อและเมือก",
  "ตา เหงือก และผิว (ปลา)",
  "ฝาและเปลือก (หอย)",
  "เก็บไว้นอกตู้เย็นนานเท่าไร",
  "จะปรุงสุกหรือรับประทานดิบ",
];

const LEVELS = [
  {
    tone: "reject",
    title: "ไม่ควรรับประทาน",
    text: "พบสัญญาณอันตราย เช่น กลิ่นเน่า ท้องแตก หรืออยู่นอกตู้เย็นเกิน 2 ชั่วโมง",
  },
  {
    tone: "caution",
    title: "ควรระวัง",
    text: "พบความผิดปกติหนึ่งจุด ไม่ทราบประวัติการเก็บ หรือจะรับประทานดิบ",
  },
  {
    tone: "incomplete",
    title: "ยังสรุปไม่ได้",
    text: "ข้อมูลยังไม่ครบ ภาพไม่ชัด หรือมีข้อที่ตรวจไม่ได้",
  },
  {
    tone: "clear",
    title: "ไม่พบสัญญาณผิดปกติเบื้องต้น",
    text: "ผ่านทุกข้อ แต่ไม่ใช่การรับรองว่าปลอดภัย",
  },
] as const;

function Home() {
  return (
    <SiteLayout bare>
      <section className="hero">
        <div className="wrap hero-grid">
          <div className="hero-copy">
            <h1>ตรวจความสดอาหารทะเลให้รอบคอบ ก่อนซื้อและก่อนปรุง</h1>
            <p className="hero-lead">
              ถ่ายภาพ แล้วตรวจกลิ่น เนื้อ และสัญญาณอื่นด้วยตัวเองตามคำแนะนำทีละข้อ
              ระบบสรุปผลอย่างระมัดระวัง และบอกเหตุผลทุกครั้ง
            </p>
            <div className="hero-actions">
              <Link to="/analyze" className="button on-dark">
                <Camera aria-hidden="true" size={18} />
                เริ่มตรวจ
              </Link>
              <Link to="/guide" className="button ghost">
                ดูวิธีสังเกต
              </Link>
            </div>
            <ul className="hero-facts">
              <li>ใช้ได้กับปลา กุ้ง หมึก และหอย</li>
              <li>ภาพประมวลผลในเครื่อง ไม่ถูกอัปโหลด</li>
            </ul>
          </div>

          <FishExplorer />
        </div>
      </section>

      <div className="wrap sections">
        <section aria-labelledby="how">
          <h2 id="how">ตรวจอย่างไร</h2>
          <ol className="steps-row">
            {STEPS.map((s, i) => (
              <li key={s.title}>
                <span className="step-no" aria-hidden="true">
                  {i + 1}
                </span>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="roles">
          <h2 id="roles">ระบบตรวจอะไร และคุณต้องตรวจอะไรเอง</h2>
          <p className="section-lead">
            ภาพถ่ายบอกกลิ่นและความแน่นของเนื้อไม่ได้ ระบบจึงให้น้ำหนักกับสิ่งที่คุณตรวจเองมากกว่า
          </p>
          <div className="roles">
            <div className="role">
              <h3>ระบบตรวจจากภาพ</h3>
              <ul>
                {BY_SYSTEM.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>
            <div className="role strong">
              <h3>คุณตรวจเอง</h3>
              <ul>
                {BY_YOU.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section aria-labelledby="levels">
          <h2 id="levels">ผลการคัดกรองมีสี่ระดับ</h2>
          <ul className="levels">
            {LEVELS.map((l) => (
              <li key={l.title} className={`level ${l.tone}`}>
                <h3>{l.title}</h3>
                <p>{l.text}</p>
              </li>
            ))}
          </ul>
          <p className="section-lead">
            ผลทุกระดับเป็นการคัดกรองเบื้องต้น ไม่ใช่ผลตรวจจากห้องปฏิบัติการ{" "}
            <Link to="/about">อ่านหลักเกณฑ์และข้อจำกัด</Link>
          </p>
        </section>

        <section className="cta-band" aria-labelledby="start">
          <h2 id="start">เตรียมอาหารทะเลไว้ แล้วเริ่มตรวจได้เลย</h2>
          <Link to="/analyze" className="button">
            เริ่มตรวจ
          </Link>
        </section>
      </div>
    </SiteLayout>
  );
}
