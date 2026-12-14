import { useLocation, useNavigate } from "@solidjs/router";
import { createSignal } from "solid-js";
import { Dialog } from "~/components/ui/dialog";
import { Button } from "~/components/ui/button";
import { AlertDialog } from "~/components/ui/modal";
import { useI18n } from "~/lib/i18n";
import { session, sessionActions } from "~/lib/session";
import { usePartnerPath } from "~/lib/theme";
import { consentService, versionText } from "~/services/consent-service";
import { customerService } from "~/services/customer-service";
import { PolicyHtml } from "./policy-html";

/**
 * ป๊อปอัปยอมรับนโยบาย (บังคับ) — วางครั้งเดียวใน app shell (2026-12-11 · เจ้าของ)
 * แสดงเมื่อ: สมาชิกที่เข้าสู่ระบบอยู่ ยังไม่ได้ยอมรับนโยบายฉบับปัจจุบัน
 *   - นโยบายอัปเดต (เคยยอมรับฉบับเก่า) → "นโยบายความเป็นส่วนตัวมีการอัปเดต" — ทุกครั้งที่มีฉบับใหม่
 *   - ไม่มีการยอมรับ (กรณีอื่น) → "โปรดยอมรับนโยบายความเป็นส่วนตัว"
 * ไม่แสดงในหน้าเข้าสู่ระบบ/สมัครสมาชิก (welcome, auth/*) — หน้านั้นมีขั้นยอมรับของตัวเอง
 * ปิดเองไม่ได้ (ไม่มี X / แตะพื้นหลังไม่ปิด) — ต้องเลือก "ยอมรับ" หรือ "ปฏิเสธ"
 * "ปฏิเสธ" → ยืนยันถอนความยินยอม → ออกจากระบบ → หน้าเข้าสู่ระบบ
 */
export function ConsentRequiredModal() {
  const { t } = useI18n();
  const to = usePartnerPath();
  const navigate = useNavigate();
  const location = useLocation();
  const [declineOpen, setDeclineOpen] = createSignal(false);

  const onAuthPage = () => /\/(welcome|auth)(\/|$)/.test(location.pathname);
  const needed = () => session.loggedIn && session.isMember && !consentService.isValid() && !onAuthPage();

  const withdraw = () => {
    sessionActions.withdrawConsent();
    navigate(to("welcome"), { replace: true, state: { toast: "consent_withdrawn" } });
  };

  return (
    <>
      <Dialog
        open={needed() && !declineOpen()}
        onOpenChange={() => {}}
        hideClose
        title={consentService.isOutdated() ? t("consent.update_title") : t("consent.required_title")}
        description={
          consentService.isOutdated() ? t("consent.update_desc", { version: versionText(consentService.version()) }) : t("consent.required_desc")
        }
      >
        <div class="max-h-[40vh] overflow-y-auto rounded-2xl bg-surface-gray p-4">
          <PolicyHtml html={customerService.consentHtml()} class="text-14 text-gray" />
        </div>
        <div class="flex w-full gap-2">
          <Button variant="secondary" size="dialog" onClick={() => setDeclineOpen(true)}>
            {t("consent.decline")}
          </Button>
          <Button size="dialog" onClick={() => sessionActions.acceptConsent(consentService.version())}>
            {t("consent.accept")}
          </Button>
        </div>
      </Dialog>
      <AlertDialog
        open={declineOpen()}
        onOpenChange={setDeclineOpen}
        title={t("consent.withdraw_title")}
        description={t("consent.withdraw_desc")}
        cancelText={t("consent.decline_back")}
        confirmText={t("consent.withdraw_confirm")}
        destructive
        onConfirm={withdraw}
      />
    </>
  );
}
