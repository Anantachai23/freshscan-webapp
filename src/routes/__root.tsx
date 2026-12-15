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
    <main className="wrap">
      <h1>ไม่พบหน้านี้</h1>
      <Link to="/">กลับหน้าแรก</Link>
    </main>
  );
}

function ErrorComponent({ error, reset }: { error: unknown; reset: () => void }) {
  console.error("Application error:", error);
  const router = useRouter();

  return (
    <main className="wrap">
      <h1>โหลดหน้านี้ไม่สำเร็จ</h1>
      <p>กรุณาลองอีกครั้ง</p>
      <div className="actions">
        <button
          type="button"
          className="button"
          onClick={() => {
            router.invalidate();
            reset();
          }}
        >
          ลองอีกครั้ง
        </button>
        <a href="/" className="button secondary">
          กลับหน้าแรก
        </a>
      </div>
    </main>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "FreshScan | ตรวจความสดอาหารทะเลเบื้องต้น" },
      {
        name: "description",
        content: "คัดกรองความสดของปลา กุ้ง หมึก และหอยเบื้องต้น ด้วยภาพถ่ายและรายการตรวจด้วยตัวเอง",
      },
      { property: "og:title", content: "FreshScan | ตรวจความสดอาหารทะเลเบื้องต้น" },
      { property: "og:type", content: "website" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Thai+Looped:wght@400;600;700&display=swap",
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
