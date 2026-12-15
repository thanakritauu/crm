import { useMembersOnlyApp } from "~/lib/member-gate";
import { ConsentRequiredModal } from "~/components/account/consent-dialog";
import { consentService } from "~/services/consent-service";
import { MetaProvider, Title } from "@solidjs/meta";
import { Router, useLocation } from "@solidjs/router";
import { FileRoutes } from "@solidjs/start/router";
import { createEffect, createSignal, on, onCleanup, onMount, Show, Suspense } from "solid-js";
import { applyFrameMode, MobileFrame } from "~/components/layout/mobile-frame";
import { I18nProvider } from "~/lib/i18n";
import { couponResetTick, restoreSession, session, sessionActions } from "~/lib/session";
import { tierStatus } from "~/services/tier-service";
import { restorePlatformState } from "~/mocks/platforms";
import { markEntryDepth } from "~/lib/navigation";
import { missionService } from "~/services/mission-service";
import { notificationService } from "~/services/notification-service";
import { ThemeProvider } from "~/lib/theme";
import { PrototypeNav } from "~/prototype/prototype-nav";
import { FlyToHome } from "~/components/layout/fly-to-home";
import { RouteLoading } from "~/components/layout/page-skeleton";
import "./app.css";

/** หน้าที่ไม่อยู่ในกรอบมือถือ (เครื่องมือของ prototype) */
const isToolPage = (path: string) => ["/prototype", "/styleguide", "/docs", "/qr"].some((p) => path === p || path.startsWith(`${p}/`));

function Shell(props: { children: any }) {
  const location = useLocation();
  const [ready, setReady] = createSignal(false);
  useMembersOnlyApp(() => ready() && !isToolPage(location.pathname));
  onMount(() => {
    // จำตำแหน่งหน้าแรกที่เปิดแอป → ปุ่ม < รู้ว่ามีหน้าก่อนหน้าในแอปหรือไม่
    markEntryDepth();
    applyFrameMode();
    restoreSession();
    consentService.restore();
    setReady(true);
    // สถานะการเชื่อมต่อแพลตฟอร์ม — ทางลัดหน้าแรก (ป้ายเขียวจำนวนที่เชื่อมแล้ว) ต้องรู้ตั้งแต่เปิดแอป ไม่ใช่แค่ตอนเข้าหน้าเชื่อมต่อ
    restorePlatformState();
    missionService.restore();
    // สถานะจัดส่งเดินเองตามเวลา → เติมแจ้งเตือนขั้นที่ถึงแล้ว
    notificationService.syncTimed();
    const timer = setInterval(() => notificationService.syncTimed(), 15_000);
    onCleanup(() => clearInterval(timer));
  });
  // แจกคูปองเว็บ Charmiss ตามกลุ่มผู้ใช้/ระดับ (mocks/web-coupons) — เมื่อเป็นสมาชิก · ระดับเปลี่ยน · ลูกค้าใหม่→เก่า · รีเซ็ตคูปอง (prototype)
  createEffect(
    on([ready, () => session.isMember, () => tierStatus().current.id, () => session.customer.has_web_order, couponResetTick], ([r, member, tier]) => {
      if (r && member) sessionActions.issueWebCoupons(tier);
    }),
  );
  return (
    <ThemeProvider>
      <Show when={!isToolPage(location.pathname)} fallback={props.children}>
        <MobileFrame>
          {/* skeleton ระหว่างเปิดหน้า (เจ้าของ 2026-12-15) */}
          <RouteLoading>{props.children}</RouteLoading>
        </MobileFrame>
        <PrototypeNav />
        <ConsentRequiredModal />
        <FlyToHome />
      </Show>
    </ThemeProvider>
  );
}

export default function App() {
  return (
    <Router
      root={(props) => (
        <MetaProvider>
          <Title>Charmiss Club</Title>
          <I18nProvider>
            <Shell>
              <Suspense>{props.children}</Suspense>
            </Shell>
          </I18nProvider>
        </MetaProvider>
      )}
    >
      <FileRoutes />
    </Router>
  );
}
