import { createFileRoute } from "@tanstack/react-router";
import { SiteLayout } from "@/components/site/SiteLayout";
import { CHECKLISTS, SEAFOOD_LABELS, SEAFOOD_TYPES } from "@/lib/assessment";

export const Route = createFileRoute("/guide")({
  head: () => ({ meta: [{ title: "วิธีสังเกตอาหารทะเล | FreshScan" }] }),
  component: Guide,
});

function Guide() {
  return (
    <SiteLayout>
      <h1>วิธีสังเกตอาหารทะเล</h1>
      <p className="lead">ล้างมือและอุปกรณ์หลังจับอาหารทะเลดิบ และอย่าชิมเพื่อทดสอบความสด</p>
      {SEAFOOD_TYPES.map((type) => (
        <section key={type}>
          <h2>{SEAFOOD_LABELS[type]}</h2>
          <table className="signs">
            <thead>
              <tr>
                <th scope="col">จุดตรวจ</th>
                <th scope="col">ปกติ</th>
                <th scope="col">ผิดปกติ</th>
              </tr>
            </thead>
            <tbody>
              {CHECKLISTS[type].map((item) => (
                <tr key={item.id}>
                  <th scope="row">{item.title}</th>
                  <td>{item.normal}</td>
                  <td>{item.abnormal}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
      <p>
        อ้างอิง:{" "}
        <a href="https://www.fda.gov/food/buy-store-serve-safe-food/selecting-and-serving-fresh-and-frozen-seafood-safely">
          คำแนะนำการเลือกอาหารทะเลของ US FDA
        </a>{" "}
        และ <a href="https://www.fao.org/4/v7180e/V7180E09.htm">การประเมินคุณภาพปลาของ FAO</a>{" "}
        รายการของกุ้งและหมึกบางข้อเป็นแนวปฏิบัติทั่วไปที่ยังไม่ได้ให้ผู้เชี่ยวชาญตรวจทาน
      </p>
    </SiteLayout>
  );
}
