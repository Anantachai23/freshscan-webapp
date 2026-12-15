import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteLayout } from "@/components/site/SiteLayout";
import { CHECKLISTS } from "@/lib/assessment";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  return (
    <SiteLayout>
      <section className="intro">
        <h1>ตรวจความสดอาหารทะเลเบื้องต้น ก่อนนำไปปรุง</h1>
        <p className="lead">
          ถ่ายภาพ แล้วตรวจกลิ่นและเนื้อตามคำแนะนำทีละข้อ ใช้ได้กับปลา กุ้ง หมึก และหอย
          ภาพของคุณประมวลผลในเครื่อง ไม่ถูกส่งออกไปที่ใด
        </p>
        <Link to="/analyze" className="button">
          เริ่มตรวจ
        </Link>
      </section>

      <section aria-labelledby="signs">
        <h2 id="signs">สัญญาณที่ดูได้ด้วยตัวเอง: ปลา</h2>
        <table className="signs">
          <thead>
            <tr>
              <th scope="col">จุดตรวจ</th>
              <th scope="col">ปกติ</th>
              <th scope="col">ผิดปกติ</th>
            </tr>
          </thead>
          <tbody>
            {CHECKLISTS.fish.map((item) => (
              <tr key={item.id}>
                <th scope="row">{item.title}</th>
                <td>{item.normal}</td>
                <td>{item.abnormal}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          <Link to="/guide">ดูจุดสังเกตของกุ้ง หมึก และหอย</Link>
        </p>
      </section>
    </SiteLayout>
  );
}
