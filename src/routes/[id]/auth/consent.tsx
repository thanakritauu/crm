import { useNavigate, useSearchParams } from "@solidjs/router";
import { createSignal, onCleanup, onMount, Show } from "solid-js";
import { PolicyHtml } from "~/components/account/policy-html";
import { BottomActionBar } from "~/components/layout/bottom-action-bar";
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
 * - เลื่อนทั้งหน้า (ไม่มีกล่องเลื่อนซ้อน · 2026-12-14) · ปุ่มเดียว: ยังอ่านไม่จบ = "เลื่อนอ่านให้จบเพื่อยอมรับ" (disabled) → เลื่อนถึงท้าย = "ยอมรับ" · รับข่าวสาร = ช่องติ๊กไม่บังคับ (ไม่ติ๊กไว้ก่อน — opt-in)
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
  let end: HTMLDivElement | undefined;

  // อ่านจบ = ท้ายนโยบาย (end) โผล่บนจอ เหนือแถบปุ่มล่าง — เลื่อนทั้งหน้าครั้งเดียว ไม่มีกล่องเลื่อนซ้อน (เดิมกล่องเลื่อนในหน้าเลื่อน ทำให้เลื่อนติด/ไม่สุด · 2026-12-14)
  onMount(() => {
    if (!end) return;
    const io = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && setReadToEnd(true), { rootMargin: "0px 0px -160px 0px" });
    io.observe(end);
    onCleanup(() => io.disconnect());
  });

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
        {/* คำอธิบายใต้หัวข้อจัดกึ่งกลาง + ฉบับนโยบายอยู่บรรทัดถัดไป ชิดคำอธิบาย (ไม่เว้นช่อง · เจ้าของ 2026-12-14) */}
        <div class="flex flex-col text-center text-gray">
          <p class="text-14">{t("consent.intro")}</p>
          <p class="text-12">{versionText(consentService.version())}</p>
        </div>
        {/* นโยบายเต็มความยาวในกล่องเทา (ไม่จำกัดความสูง) — เลื่อนทั้งหน้า ทุกขนาดจอ */}
        <div class="rounded-2xl bg-surface-gray p-4">
          <PolicyHtml html={customerService.consentHtml()} />
          <div ref={end} class="h-px" aria-hidden="true" />
        </div>
        <Checkbox checked={marketing()} onChange={setMarketing}>
          {t("consent.marketing_optin")}
        </Checkbox>
      </div>
      {/* แถบล่างมี 2 ปุ่ม (ยอมรับ + ปฏิเสธ) สูงกว่าปุ่มเดียว → เว้นที่ 160 ให้ช่องติ๊กรับข่าวสารโผล่พ้นแถบ (เดิม 112 ทำให้เลื่อนไม่สุด) */}
      <div class="h-40" aria-hidden="true" />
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
