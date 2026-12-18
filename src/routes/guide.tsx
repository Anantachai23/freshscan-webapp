import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, X } from "lucide-react";
import { SiteLayout } from "@/components/site/SiteLayout";
import { CHECKLISTS, SEAFOOD_HINTS, SEAFOOD_LABELS, SEAFOOD_TYPES } from "@/lib/assessment";

export const Route = createFileRoute("/guide")({
  head: () => ({ meta: [{ title: "วิธีสังเกตอาหารทะเล | FreshScan" }] }),
  component: Guide,
});

function Guide() {
  return (
    <SiteLayout>
      <header className="page-head">
        <h1>วิธีสังเกตอาหารทะเล</h1>
        <p className="lead">ล้างมือและอุปกรณ์หลังจับอาหารทะเลดิบ และอย่าชิมเพื่อทดสอบความสด</p>
        <nav className="jump" aria-label="ข้ามไปยังชนิด">
          {SEAFOOD_TYPES.map((t) => (
            <a key={t} href={`#${t}`}>
              {SEAFOOD_LABELS[t]}
            </a>
          ))}
          <a href="#keep">การเก็บรักษา</a>
        </nav>
      </header>

      {SEAFOOD_TYPES.map((type) => (
        <section key={type} id={type} className="guide-block" aria-labelledby={`h-${type}`}>
          <div className="guide-head">
            <h2 id={`h-${type}`}>{SEAFOOD_LABELS[type]}</h2>
            <p>{SEAFOOD_HINTS[type]}</p>
          </div>
          <ul className="signs">
            {CHECKLISTS[type].map((item) => (
              <li key={item.id} className="sign">
                <div className="sign-title">
                  <h3>{item.title}</h3>
                  <p>{item.how}</p>
                  {item.severity === "danger" && <span className="badge">สำคัญต่อความปลอดภัย</span>}
                </div>
                <p className="sign-cell ok">
                  <Check aria-hidden="true" size={18} />
                  <span>
                    <b>ปกติ</b> {item.normal}
                  </span>
                </p>
                <p className="sign-cell bad">
                  <X aria-hidden="true" size={18} />
                  <span>
                    <b>ผิดปกติ</b> {item.abnormal}
                  </span>
                </p>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <section id="keep" className="guide-block" aria-labelledby="h-keep">
        <div className="guide-head">
          <h2 id="h-keep">การเก็บรักษาและการปรุง</h2>
        </div>
        <ul className="rules">
          <li>
            <h3>แช่เย็นที่ 4°C หรือต่ำกว่า</h3>
            <p>อาหารทะเลสดควรใช้ภายใน 1 ถึง 2 วัน หรือแช่แข็งทันที</p>
          </li>
          <li>
            <h3>อย่าวางทิ้งไว้นอกตู้เย็นเกิน 2 ชั่วโมง</h3>
            <p>
              หากอากาศร้อนเกิน 32°C ให้ลดเหลือ 1 ชั่วโมง
              ระบบนี้ถือว่าเกินเวลาเป็นเหตุให้ไม่ควรรับประทาน
            </p>
          </li>
          <li>
            <h3>ปรุงให้สุกทั่ว</h3>
            <p>ปลาควรสุกถึงอุณหภูมิกลางชิ้น 63°C เนื้อขุ่นทึบและแยกเป็นชิ้นด้วยส้อม</p>
          </li>
          <li>
            <h3>กลุ่มที่ควรเลี่ยงของดิบ</h3>
            <p>หญิงตั้งครรภ์ เด็กเล็ก ผู้สูงอายุ และผู้ที่ภูมิคุ้มกันต่ำ</p>
          </li>
        </ul>
      </section>

      <p className="source">
        อ้างอิง:{" "}
        <a href="https://www.fda.gov/food/buy-store-serve-safe-food/selecting-and-serving-fresh-and-frozen-seafood-safely">
          คำแนะนำการเลือกอาหารทะเลของ US FDA
        </a>{" "}
        และ <a href="https://www.fao.org/4/v7180e/V7180E09.htm">การประเมินคุณภาพปลาของ FAO</a>{" "}
        รายการของกุ้งและหมึกบางข้อเป็นแนวปฏิบัติทั่วไปที่ยังไม่ได้ให้ผู้เชี่ยวชาญตรวจทาน{" "}
        <Link to="/about">อ่านหลักเกณฑ์และข้อจำกัด</Link>
      </p>
    </SiteLayout>
  );
}
