import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { type ReactNode } from "react";

import appCss from "../styles.css?url";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F7F8FA] px-4 text-[#0C1E35]">
      <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-8 text-center">
        <div className="text-xs font-semibold uppercase tracking-wider text-[#9E7E43]">
          404 Error
        </div>
        <h1 className="mt-2 text-2xl font-bold text-[#0C1E35]">ไม่พบหน้าที่ต้องการ</h1>
        <p className="mt-2 text-xs text-slate-600 leading-relaxed">
          เส้นทางหรือหน้าที่คุณค้นหาอาจถูกย้ายหรือไม่มีอยู่ในระบบ FreshScan
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-lg bg-[#0C1E35] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#163154] transition-colors"
          >
            กลับหน้าหลัก
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: unknown; reset: () => void }) {
  console.error("Application error:", error);
  const router = useRouter();

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F7F8FA] px-4 text-[#0C1E35]">
      <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-8 text-center">
        <div className="text-xs font-semibold uppercase tracking-wider text-red-700">
          System Error
        </div>
        <h1 className="mt-2 text-xl font-bold text-[#0C1E35]">ไม่สามารถโหลดหน้านี้ได้</h1>
        <p className="mt-2 text-xs text-slate-600 leading-relaxed">
          เกิดข้อผิดพลาดในการแสดงผล กรุณาลองโหลดใหม่อีกครั้งหรือกลับสู่หน้าหลัก
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-lg bg-[#0C1E35] px-4 py-2 text-xs font-semibold text-white hover:bg-[#163154] transition-colors cursor-pointer"
          >
            ลองใหม่อีกครั้ง
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-[#0C1E35] hover:bg-slate-50 transition-colors"
          >
            กลับหน้าหลัก
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "FreshScan — ระบบตรวจประเมินมาตรฐานความสดอาหารทะเล" },
      {
        name: "description",
        content:
          "FreshScan — ระบบตรวจประเมินความสดอาหารทะเลด้วยคอมพิวเตอร์วิทัศน์ตามมาตรฐาน Quality Index Method (QIM) และ มกษ. 7001–7004",
      },
      { property: "og:title", content: "FreshScan — ระบบตรวจประเมินมาตรฐานความสดอาหารทะเล" },
      {
        property: "og:description",
        content: "ระบบประเมินและตรวจสอบความสดของอาหารทะเลตามเกณฑ์มาตรฐานสากล QIM",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "FreshScan — ระบบตรวจประเมินมาตรฐานความสดอาหารทะเล" },
      {
        name: "twitter:description",
        content: "ระบบประเมินและตรวจสอบความสดของอาหารทะเลตามเกณฑ์มาตรฐานสากล QIM",
      },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Prompt:wght@300;400;500;600;700&family=Sarabun:wght@300;400;500;600;700&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="th">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      <Outlet />
    </QueryClientProvider>
  );
}
