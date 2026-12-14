import { useNavigate, useSearchParams } from "@solidjs/router";
import { createSignal, onMount, Show } from "solid-js";
import { PolicyHtml } from "~/components/account/policy-html";
import { BottomActionBar, BottomActionBarSpacer } from "~/components/layout/bottom-action-bar";
import { PageHeader } from "~/components/layout/page-header";
import { Button } from "~/components/ui/button";
import { Checkbox } from "~/components/ui/checkbox";
import { AlertDialog } from "~/components/ui/modal";
import { PageLoading } from "~/components/ui/page-loading";
import { useI18n } from "~/lib/i18n";
import { session, sessionActions } from "~/lib/session";
import { usePartnerPath } from "~/lib/theme";
import { consentService, versionText } from "~/services/consent-service";
import { customerService } from "~/services/customer-service";

/**
 * /:partner/auth/consent — ยอมรับนโยบายคุ้มครองข้อมูลส่วนบุคคล ก่อนสมัครสมาชิก / เข้าสู่ระบบ (2026-12-11 · เจ้าของ)
 * เข้าจาก: LINE (?type=line → ตรวจสมาชิก) · ตรวจสมาชิก/สมัครสมาชิกที่ยังไม่ยอมรับ (?next=path)
 * - ปุ่มเดียว: ยังอ่านไม่จบ = "เลื่อนอ่านให้จบเพื่อยอมรับ" (disabled) → เลื่อนถึงท้าย = "ยอมรับ" · รับข่าวสาร = ช่องติ๊กไม่บังคับ (ไม่ติ๊กไว้ก่อน — opt-in)
 * - "ยอมรับ" → บันทึกวันเวลา + ฉบับนโยบาย (session.consent) → ไปขั้นต่อไป
 * - "ปฏิเสธ" → ยืนยัน → ออกจากระบบ กลับหน้าเข้าสู่ระบบ (สมัคร/เข้าสู่ระบบไม่ได้)
 * ต้นฉบับ: index-12348f3c (Topbar นโยบาย + กล่องเลื่อน + ปุ่มยอมรับเมื่ออ่านจบ)
 */
export default function Consent() {
  const { t } = useI18n();
  const to = usePartnerPath();
  const navigate = useNavigate();
  const [params] = useSearchParams<{ action?: string; type?: string; path?: string; next?: string }>();
  const [readToEnd, setReadToEnd] = createSignal(false);
  const [marketing, setMarketing] = createSignal(false);
  const [declineOpen, setDeclineOpen] = createSignal(false);
  const [loading, setLoading] = createSignal(false);
  let box: HTMLDivElement | undefined;

  const check = () => {
    if (!box || readToEnd()) return;
    const { scrollTop, scrollHeight, clientHeight } = box;
    // เนื้อหาสั้นกว่ากล่อง หรือเลื่อนถึงล่างสุดแล้ว
    if (scrollHeight <= clientHeight + 1 || scrollTop + clientHeight >= scrollHeight - 4) setReadToEnd(true);
  };
  onMount(() => setTimeout(check, 100));

  /** ขั้นต่อไปหลังยอมรับ */
  const nextPath = () => {
    if (params.next) return params.next;
    if (params.type === "line") return session.isMember ? "home" : "auth/verify-phone?action=join";
    if (params.action) return `auth/verify-phone?action=${params.action}${params.path ? `&path=${encodeURIComponent(params.path)}` : ""}`;
    return "auth/verify-phone?action=join";
  };

  const accept = () => {
    if (loading() || !readToEnd()) return;
    setLoading(true);
    setTimeout(() => {
      sessionActions.acceptConsent(consentService.version(), marketing());
      setLoading(false);
      navigate(to(nextPath()), { replace: true });
    }, 600);
  };

  const decline = () => {
    sessionActions.logout();
    navigate(to("welcome"), { replace: true });
  };

  return (
    <div class="min-h-screen bg-white">
      <PageLoading show={loading()} />
      <PageHeader class="mb-4" title={t("common.privacy_policy")} />
      <div class="flex flex-col gap-4 px-4">
        {/* คำอธิบายใต้หัวข้อจัดกึ่งกลาง ทั้ง flow สมัคร (เจ้าของ 2026-12-14) */}
        <p class="text-center text-14 text-gray">{t("consent.intro")}</p>
        {/* ฉบับนโยบายที่กำลังอ่าน (เจ้าของขอ 2026-12-14) */}
        <p class="text-center text-12 text-gray">{versionText(consentService.version())}</p>
        <div ref={box} onScroll={check} class="relative max-h-[calc(100vh-360px)] min-h-48 overflow-y-auto rounded-2xl bg-surface-gray p-4">
          <PolicyHtml html={customerService.consentHtml()} />
        </div>
        <Checkbox checked={marketing()} onChange={setMarketing}>
          {t("consent.marketing_optin")}
        </Checkbox>
      </div>
      <BottomActionBarSpacer />
      <BottomActionBar>
        <div class="flex flex-col gap-2">
          {/* ปุ่มเดียว (เจ้าของ 2026-12-11): ยังอ่านไม่จบ = "เลื่อนอ่านให้จบเพื่อยอมรับ" กดไม่ได้ (disabled) → เลื่อนถึงท้าย = "ยอมรับ" กดได้ */}
          <Button size="block" disabled={!readToEnd()} onClick={accept}>
            <Show when={readToEnd()} fallback={t("consent.scroll_hint")}>
              {t("consent.accept")}
            </Show>
          </Button>
          <Button variant="ghost" size="block" class="text-dark" onClick={() => setDeclineOpen(true)}>
            {t("consent.decline")}
          </Button>
        </div>
      </BottomActionBar>
      <AlertDialog
        open={declineOpen()}
        onOpenChange={setDeclineOpen}
        title={t("consent.decline_title")}
        description={t("consent.decline_desc")}
        cancelText={t("consent.decline_back")}
        confirmText={t("consent.decline")}
        destructive
        onConfirm={decline}
      />
    </div>
  );
}
