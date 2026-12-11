import { useNavigate } from "@solidjs/router";
import { createSignal, onCleanup, Show } from "solid-js";
import { PolicyHtml } from "~/components/account/policy-html";
import { PageHeader } from "~/components/layout/page-header";
import { cardClass } from "~/components/ui/card";
import { Checkbox } from "~/components/ui/checkbox";
import { AlertDialog } from "~/components/ui/modal";
import { Toast } from "~/components/ui/toast";
import { useI18n } from "~/lib/i18n";
import { session, sessionActions } from "~/lib/session";
import { usePartnerPath } from "~/lib/theme";
import { cn } from "~/lib/utils";
import { consentDate, consentService, consentTime } from "~/services/consent-service";
import { customerService } from "~/services/customer-service";

/**
 * /:partner/profile/privacy — นโยบายความเป็นส่วนตัว + สถานะความยินยอม (2026-12-11 · เจ้าของ)
 * การ์ด "สถานะความยินยอม" บนสุด:
 *   - จำเป็น: ติ๊กอยู่ = ยอมรับแล้ว + "ยอมรับเมื่อ <วันที่> เวลา <เวลา> น." + ฉบับนโยบาย
 *     เอาติ๊กออก → popup "ถอนความยินยอม?" → ยืนยัน = ถอน + ออกจากระบบ → หน้าเข้าสู่ระบบ (เข้าใหม่ต้องยอมรับอีกครั้ง)
 *   - ไม่บังคับ: รับข่าวสาร — ติ๊ก = สมัครรับ / เอาออก = ยกเลิกรับ ทันที (ไม่กระทบการใช้งาน) + วันเวลาล่าสุด
 * ด้านล่าง: เนื้อหานโยบาย · ไม่มีปุ่ม "ยอมรับ" ท้ายหน้าแล้ว (เดิมเป็นปุ่มจำลอง ไม่บันทึก)
 */
export default function Policy() {
  const { t } = useI18n();
  const to = usePartnerPath();
  const navigate = useNavigate();
  const [withdrawOpen, setWithdrawOpen] = createSignal(false);
  const [toast, setToast] = createSignal<string>();
  let timer: ReturnType<typeof setTimeout> | undefined;
  onCleanup(() => clearTimeout(timer));
  const flash = (text: string) => {
    setToast(text);
    clearTimeout(timer);
    timer = setTimeout(() => setToast(undefined), 3000);
  };

  const accepted = () => consentService.isValid();
  const stamp = (key: string, iso: string) => t(key, { date: consentDate(iso), time: consentTime(iso) });

  const onRequired = (checked: boolean) => {
    if (!checked) return setWithdrawOpen(true);
    sessionActions.acceptConsent(consentService.version());
    flash(t("consent.accepted_toast"));
  };
  const onMarketing = (checked: boolean) => {
    sessionActions.setMarketing(checked);
    flash(t(checked ? "consent.subscribed_toast" : "consent.unsubscribed_toast"));
  };
  const withdraw = () => {
    sessionActions.withdrawConsent();
    navigate(to("welcome"), { replace: true, state: { toast: "consent_withdrawn" } });
  };

  return (
    <div class="min-h-screen bg-white">
      <PageHeader class="mb-4" title={t("common.privacy_policy")} backTo="profile" />
      <div class="flex flex-col gap-6 px-4 pb-8">
        <section class={cn(cardClass, "flex flex-col gap-4 p-4")}>
          <h2 class="text-16 font-semibold text-dark">{t("consent.status_title")}</h2>
          <div class="flex flex-col gap-2">
            <p class="text-12 font-semibold text-gray">{t("consent.required_group")}</p>
            <Checkbox checked={accepted()} onChange={onRequired}>
              {t("consent.required_label")}
            </Checkbox>
            <div class="flex flex-col gap-1 pl-8 text-12 text-gray">
              <Show when={accepted() && session.consent} fallback={<span>{t("consent.not_accepted")}</span>}>
                {(c) => (
                  <>
                    <span class="text-dark">{stamp("consent.accepted_at", c().accepted_at)}</span>
                    <span>{t("consent.version_label", { date: consentDate(c().version) })}</span>
                    <span>{t("consent.withdraw_hint")}</span>
                  </>
                )}
              </Show>
            </div>
          </div>
          <div class="flex flex-col gap-2 border-t border-stroke pt-4">
            <p class="text-12 font-semibold text-gray">{t("consent.optional_group")}</p>
            <Checkbox checked={!!session.marketing?.subscribed} onChange={onMarketing}>
              {t("consent.marketing_label")}
            </Checkbox>
            <p class="pl-8 text-12 text-gray">
              <Show when={session.marketing} fallback={t("consent.not_subscribed")}>
                {(m) => <>{stamp(m().subscribed ? "consent.subscribed_at" : "consent.unsubscribed_at", m().updated_at)}</>}
              </Show>
            </p>
          </div>
        </section>
        <PolicyHtml html={customerService.consentHtml()} />
      </div>
      <AlertDialog
        open={withdrawOpen()}
        onOpenChange={setWithdrawOpen}
        title={t("consent.withdraw_title")}
        description={t("consent.withdraw_desc")}
        cancelText={t("common.cancel")}
        confirmText={t("consent.withdraw_confirm")}
        destructive
        onConfirm={withdraw}
      />
      <Toast text={toast()} />
    </div>
  );
}
