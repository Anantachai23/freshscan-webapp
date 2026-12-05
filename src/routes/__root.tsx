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
import { ThemeProvider } from "@/components/ThemeProvider";

import appCss from "../styles.css?url";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-sky-aura px-4 text-[#0B1F3A] dark:text-slate-100">
      <div className="max-w-md w-full bg-white dark:bg-[#0B1322] border border-sky-200 dark:border-sky-500/25 rounded-2xl p-8 text-center shadow-lg shadow-sky-900/5">
        <div className="text-xs font-semibold uppercase tracking-wider text-sky-600 dark:text-sky-400">
          404
        </div>
        <h1 className="mt-2 text-2xl font-bold">ไม่พบหน้านี้</h1>
        <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
          เส้นทางนี้อาจถูกย้ายหรือไม่มีอยู่ในระบบ FreshScan
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-xl bg-sky-600 hover:bg-sky-500 px-5 py-2.5 text-xs font-semibold text-white transition-colors"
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
    <div className="flex min-h-screen items-center justify-center bg-sky-aura px-4 text-[#0B1F3A] dark:text-slate-100">
      <div className="max-w-md w-full bg-white dark:bg-[#0B1322] border border-sky-200 dark:border-sky-500/25 rounded-2xl p-8 text-center shadow-lg shadow-sky-900/5">
        <div className="text-xs font-semibold uppercase tracking-wider text-red-600 dark:text-red-400">
          เกิดข้อผิดพลาด
        </div>
        <h1 className="mt-2 text-xl font-bold">ไม่สามารถโหลดหน้านี้ได้</h1>
        <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
          กรุณาลองใหม่อีกครั้งหรือกลับสู่หน้าหลัก
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-xl bg-sky-600 hover:bg-sky-500 px-4 py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
          >
            ลองใหม่
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-xl border border-sky-200 dark:border-sky-500/30 bg-white dark:bg-[#0B1322] px-4 py-2 text-xs font-medium transition-colors hover:bg-sky-50 dark:hover:bg-slate-800"
          >
            หน้าหลัก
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
      { title: "FreshScan AI — ระบบเช็กความสดอาหารทะเล" },
      {
        name: "description",
        content: "FreshScan AI — ระบบตรวจเช็กความสดอาหารทะเลจากภาพถ่ายตามเกณฑ์มาตรฐานสากล QIM",
      },
      { property: "og:title", content: "FreshScan AI — ระบบเช็กความสดอาหารทะเล" },
      {
        property: "og:description",
        content: "ระบบวิเคราะห์ความสดปลา กุ้ง หมึก หอย ด้วย AI มาตรฐาน QIM",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "FreshScan AI — ระบบเช็กความสดอาหารทะเล" },
      {
        name: "twitter:description",
        content: "ระบบวิเคราะห์ความสดปลา กุ้ง หมึก หอย ด้วย AI มาตรฐาน QIM",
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
    <html lang="th" suppressHydrationWarning>
      <head>
        <HeadContent />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('freshscan-theme');if(t==='dark'){document.documentElement.classList.add('dark');}}catch(e){}})();`,
          }}
        />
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
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <Outlet />
      </QueryClientProvider>
    </ThemeProvider>
  );
}
