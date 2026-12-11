import { useLocation, useNavigate } from "@solidjs/router";
import { createEffect, onMount, type Accessor } from "solid-js";
import { session } from "~/lib/session";
import { usePartnerPath } from "~/lib/theme";
import { consentService } from "~/services/consent-service";

/**
 * แอปสำหรับสมาชิกเท่านั้น — ไม่มีโหมด Guest แล้ว (เจ้าของเอาออก 2026-12-11)
 * หน้าในแอป (ไม่ใช่ welcome / auth/*) เมื่อยังไม่ได้เข้าสู่ระบบเป็นสมาชิก → หน้าเข้าสู่ระบบ
 * วางครั้งเดียวใน app shell · `ready` = โหลด session จาก localStorage แล้ว (onMount ของ Shell ทำหลังหน้าลูก)
 */
export function useMembersOnlyApp(ready: Accessor<boolean>) {
  const navigate = useNavigate();
  const location = useLocation();
  createEffect(() => {
    if (!ready()) return;
    const [, partner] = location.pathname.split("/");
    if (!partner || /\/(welcome|auth)(\/|$)/.test(location.pathname)) return;
    if (session.loggedIn && session.isMember) return;
    navigate(`/${partner}/welcome`, { replace: true });
  });
}

/**
 * หน้าสมัครสมาชิก / เข้าสู่ระบบที่ต้องยอมรับนโยบายความเป็นส่วนตัวก่อน (2026-12-11)
 * ยังไม่ยอมรับฉบับปัจจุบัน (ใหม่ / ถอนแล้ว / นโยบายอัปเดต) → หน้ายอมรับ แล้วกลับมาที่ `self`
 * รอ restoreSession (onMount ของ Shell ทำหลังหน้าลูก) ก่อนตรวจ
 */
export function useConsentRequired(self: () => string, enabled: () => boolean = () => true) {
  const navigate = useNavigate();
  const to = usePartnerPath();
  onMount(() =>
    setTimeout(() => {
      if (!enabled() || consentService.isValid()) return;
      navigate(to(`auth/consent?next=${encodeURIComponent(self())}`), { replace: true });
    }, 0),
  );
}
