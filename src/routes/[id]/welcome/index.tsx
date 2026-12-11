import { consentService } from "~/services/consent-service";
import { useLocation, useNavigate } from "@solidjs/router";
import { createSignal, onCleanup, onMount, Show } from "solid-js";
import { Toast } from "~/components/ui/toast";
import { BrandHeader } from "~/components/layout/brand-header";
import { Button } from "~/components/ui/button";
import { PageLoading } from "~/components/ui/page-loading";
import { useI18n } from "~/lib/i18n";
import { session, sessionActions } from "~/lib/session";
import { usePartnerPath, useTheme } from "~/lib/theme";
import { outsideLine } from "~/prototype/settings";
import { LanguageSheet } from "~/components/figma/language-sheet";
import { IconSmartphone } from "~/components/ui/icons";

/**
 * /:partner/landing — เลือกวิธีเข้าสู่ระบบ/สมัครสมาชิก
 * Figma: Select_Login (1279:9620, เปิดใน LINE) · Select_Register (1279:9750, เปิดนอก LINE เพิ่มปุ่มเบอร์มือถือ)
 * - LINE → (จำลอง LINE Login) → user-verification "คุณเคยเป็นสมาชิกแล้วหรือยัง?"
 * - เบอร์มือถือ (นอก LINE) → ยืนยันเบอร์ + OTP (verify-by-phone?action=signin)
 * - ไม่มีโหมด Guest แล้ว (เจ้าของเอาออก 2026-12-11) — ต้องเข้าสู่ระบบ/สมัครสมาชิกเท่านั้น
 * เปิดนอก LINE จำลองได้จากเมนู prototype
 */
export default function Landing() {
  const { t } = useI18n();
  const { theme } = useTheme();
  const to = usePartnerPath();
  const navigate = useNavigate();
  const [loading, setLoading] = createSignal(false);
  const [languageOpen, setLanguageOpen] = createSignal(false);
  // มาจากถอนความยินยอม (หน้านโยบายในโปรไฟล์) → แจ้งว่าออกจากระบบแล้ว 3 วินาที
  const location = useLocation<{ toast?: "consent_withdrawn" }>();
  const [toast, setToast] = createSignal<string>();
  onMount(() => {
    if (location.state?.toast !== "consent_withdrawn") return;
    setToast(t("consent.withdrawn_toast"));
    const timer = setTimeout(() => setToast(undefined), 3000);
    onCleanup(() => clearTimeout(timer));
  });

  /** ยังไม่ยอมรับนโยบายฉบับปัจจุบัน (ครั้งแรก / ถอนแล้ว / อัปเดต) → ยอมรับก่อน แล้วไป `next` (2026-12-11) */
  const go = (next: string) => navigate(to(consentService.isValid() ? next : `auth/consent?next=${encodeURIComponent(next)}`));
  /**
   * LINE Login (จำลอง) — 2 flow (เจ้าของ 2026-12-11):
   * ลูกค้าเดิม (บัญชี LINE นี้เป็นสมาชิกแล้ว) → หน้าแรก · ลูกค้าใหม่ → ยืนยันเบอร์ + OTP → ระบบตรวจเบอร์ → รวมบัญชีเดิม / สมัคร
   */
  const loginWithLine = () => {
    setLoading(true);
    setTimeout(() => {
      sessionActions.login();
      go(session.isMember ? "home" : "auth/verify-phone?action=join");
    }, 900);
  };
  /** เบอร์มือถือ (นอก LINE): ลูกค้าเดิม → OTP เข้าสู่ระบบ · ลูกค้าใหม่ → ยืนยันเบอร์ + ตรวจเบอร์ (เหมือน LINE) */
  const loginWithPhone = () => go(session.isMember ? "auth/verify-phone?action=signin" : "auth/verify-phone?action=join");

  return (
    <div class="flex min-h-screen flex-col bg-white">
      {/* เปลี่ยนภาษาได้ก่อนเข้าสู่ระบบ */}
      <BrandHeader
        right={
          <button
            type="button"
            onClick={() => setLanguageOpen(true)}
            class="flex min-h-10 items-center gap-2 rounded-full bg-white/20 px-4 text-12 font-medium text-white"
            aria-label={t("common.choose_language")}
          >
            <img src={session.language === "en" ? "/images/figma/flag-en.png" : "/images/figma/flag-th.png"} alt="" width="16" height="16" class="size-4 rounded-full" />
            {session.language === "en" ? "EN" : "TH"}
          </button>
        }
      />
      <div class="flex flex-col items-center px-4 pt-16 text-center">
        <p class="text-18 font-semibold text-dark">{t("landing.welcome")}</p>
        <p class="text-24 font-semibold text-primary">{theme().display_name}</p>
      </div>


      <div class="mt-auto flex flex-col items-center gap-4 px-4 py-10">
        <p class="text-18 font-semibold text-dark">{t("auth.select_method")}</p>
        <div class="flex w-full flex-col gap-4">
          <Button variant="line" size="block" onClick={loginWithLine}>
            <img src="/images/figma/icon-line-white.svg" alt="" width="20" height="20" />
            {t("landing.line")}
          </Button>
          <Show when={outsideLine()}>
            <Button size="block" onClick={loginWithPhone}>
              <IconSmartphone size={20} class="text-white" />
              {t("auth.mobile_number")}
            </Button>
          </Show>
        </div>
      </div>

      <LanguageSheet open={languageOpen()} onOpenChange={setLanguageOpen} />
      <PageLoading show={loading()} message={t("account.line_login_loading")} />
      <Toast text={toast()} position="page" />
    </div>
  );
}
