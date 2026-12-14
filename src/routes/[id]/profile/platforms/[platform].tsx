import { useParams } from "@solidjs/router";
import { createMemo, createSignal, onMount, Show } from "solid-js";
import { PageHeader } from "~/components/layout/page-header";
import { Button } from "~/components/ui/button";
import { FieldError, Input, Label } from "~/components/ui/input";
import { PhoneInput } from "~/components/ui/phone-input";
import { ResultModal } from "~/components/ui/modal";
import { BottomActionBar, BottomActionBarSpacer } from "~/components/layout/bottom-action-bar";
import { PageLoading } from "~/components/ui/page-loading";
import { useI18n } from "~/lib/i18n";
import { session, sessionActions } from "~/lib/session";
import { delay } from "~/lib/utils";
import { formatPhone, isThaiMobile } from "~/lib/phone";
import { restorePlatformState } from "~/mocks/platforms";
import { normalizePlatform, platformService, type BindStatus } from "~/services/platform-service";
import { useBackWith, useGoBack } from "~/lib/navigation";
import { connectMission } from "~/services/connect-mission";

/**
 * /:partner/profile/platforms/:platform — เชื่อมต่อบัญชีแพลตฟอร์มด้วย "หมายเลขคำสั่งซื้อ + เบอร์โทรศัพท์" (เจ้าของ 2026-12-14)
 * หน้าเดียว ไม่มีคำถามยืนยันแล้ว (เดิม: กรอกเลขคำสั่งซื้อ → คำแนะนำ → ตอบคำถาม 3 ข้อ):
 *   กล่องม่วงอ่อน: กรอกหมายเลขคำสั่งซื้อ 1 รายการ จากร้าน Charmiss Official บน <แพลตฟอร์ม> และเบอร์โทรศัพท์ที่ใช้สั่งซื้อ (ไม่แสดงช่วงวันที่)
 *   ช่อง 1 หมายเลขคำสั่งซื้อ (ตัวพิมพ์ใหญ่) · ช่อง 2 เบอร์โทรศัพท์ (081 234 5678) + คำอธิบาย "เบอร์เดียวกับที่สมัครสมาชิก และเบอร์ผู้สั่งในคำสั่งซื้อ"
 *   รูปตัวอย่างการดูหมายเลขคำสั่งซื้อของแต่ละแพลตฟอร์ม
 *   ปุ่มล่าง "ยกเลิก" (→ หน้ารายการ) | "เชื่อมต่อ" (กดได้เมื่อกรอกเลขคำสั่งซื้อ + เบอร์ครบ 10 หลักถูกรูปแบบ)
 * เบอร์ไม่ตรงกับเบอร์สมาชิก = ปฏิเสธการเชื่อมต่อ (เจ้าของ 2026-12-14) · ผลตรวจทั้งหมดจาก platformService.bind
 * ไม่สำเร็จ → แจ้งเตือน "เชื่อมต่อไม่สำเร็จ" + modal (ข้อมูลที่กรอกยังอยู่ให้แก้ได้) · สำเร็จ → แจ้งเตือน + modal สำเร็จ → ตกลง = หน้ารายการ + toast
 * Mock: เลขคำสั่งซื้อ < 6 ตัว = ไม่พบ · เบอร์ ≠ เบอร์สมาชิก = เบอร์ไม่ตรง · เลขที่เชื่อมอยู่แล้ว = เคยเชื่อมแล้ว · ขึ้นต้น U = ถูกคนอื่นเชื่อมแล้ว
 */

export default function PlatformConnect() {
  const { t } = useI18n();
  const params = useParams();
  const goBack = useGoBack();
  const backWith = useBackWith();
  onMount(() => {
    restorePlatformState();
    connectMission.restore();
  });

  const key = () => normalizePlatform(params.platform);
  const platform = createMemo(() => (key() ? platformService.get(key()!) : undefined));
  const name = () => platform()?.display_name ?? params.platform ?? "";

  const [orderNumber, setOrderNumber] = createSignal("");
  const [phone, setPhone] = createSignal("");
  const [phoneError, setPhoneError] = createSignal("");
  const [loading, setLoading] = createSignal(false);
  const [error, setError] = createSignal<{ title: string; description: string; leave?: boolean }>();
  const [success, setSuccess] = createSignal(false);

  // ปุ่ม < / ปิด modal → หน้าก่อนหน้า (ไม่มี → รายการแพลตฟอร์ม)
  const backToList = () => goBack("profile/platforms");
  const canSubmit = () => !!orderNumber().trim() && isThaiMobile(phone());

  onMount(() => {
    if (!platform()) setError({ title: t("platform.status.platform_not_supported"), description: t("core.check_and_retry"), leave: true });
    else if (!platform()!.is_enabled) setError({ title: t("platform.status.platform_disabled"), description: t("core.check_and_retry"), leave: true });
  });

  /** ข้อความ modal ไม่สำเร็จ (หัวข้อ + คำอธิบาย) */
  const errorFor = (status: BindStatus) => {
    switch (status) {
      case "order_not_found":
        return { title: t("core.order_number_not_found"), description: t("core.check_and_retry") };
      case "phone_mismatch":
        return { title: t("platform.phone_mismatch_title"), description: t("platform.phone_mismatch_desc", { platform: name() }) };
      case "phone_required":
        return { title: t("platform.phone_required_title"), description: t("platform.status.phone_required") };
      case "self_mapped":
        return { title: t("core.account_connected_before"), description: t("core.cannot_reconnect") };
      case "other_mapped":
        return { title: t("core.account_already_connected"), description: t("core.cannot_reconnect") };
      default:
        return { title: t(`platform.status.${status}`), description: t("core.check_and_retry") };
    }
  };

  /** เชื่อมต่อสำเร็จ: ภารกิจสำคัญ +10 คะแนน (ครั้งแรก) + แจ้งเตือน + modal สำเร็จ */
  let bonusPoints = 0;
  const submit = async (e?: Event) => {
    e?.preventDefault();
    const p = key();
    if (!p || loading()) return;
    if (!isThaiMobile(phone())) return setPhoneError(t("core.phone_invalid"));
    if (!orderNumber().trim()) return;
    setLoading(true);
    await delay(800);
    const res = platformService.bind(p, orderNumber(), phone());
    setLoading(false);
    if (res.result) {
      bonusPoints = connectMission.claim();
      sessionActions.pushNotification({ key: "seed_platform_connected", params: { platform: name() }, type: "other", icon: "bell", link: "profile/platforms" });
      return setSuccess(true);
    }
    // ไม่สำเร็จ: แจ้งเตือน + modal · เก็บข้อมูลที่กรอกไว้ให้แก้ได้ (ไม่ต้องพิมพ์ใหม่)
    sessionActions.pushNotification({ key: "platform_bind_failed", params: { platform: name() }, type: "other", icon: "bell", link: "profile/platforms" });
    setError(errorFor(res.status));
  };

  /** รูปตัวอย่างการดูหมายเลขคำสั่งซื้อ — โหลดไม่ได้ = ซ่อน */
  const [brokenImg, setBrokenImg] = createSignal(false);
  const tutorialImg = () => (key() ? `/images/connect-platform/tutorial/${key()}.png` : "");

  return (
    <div class="min-h-screen bg-white">
      <PageLoading show={loading()} />
      <PageHeader class="mb-4" title={t("platform.connect_platform_title", { platform: name() })} onBack={backToList} />

      <form id="platform-connect" class="flex flex-col items-center gap-4" onSubmit={submit}>
        <div class="w-full px-4">
          <div class="flex flex-col gap-4 rounded-2xl bg-secondary-surface p-4">
            {/* บอกว่าต้องกรอกอะไร ให้ตรง flow ใหม่ (เลขคำสั่งซื้อ 1 รายการ + เบอร์ที่ใช้สั่ง · ไม่แสดงช่วงวันที่ · เจ้าของ 2026-12-14) */}
            <p class="text-14 font-medium text-dark">{t("platform.connect_intro", { platform: name() })}</p>
            <div>
              <Label for="order-number">{t("platform.order_number")}</Label>
              <Input
                id="order-number"
                placeholder={t("core.enter_field", { field: t("platform.order_number") })}
                value={orderNumber()}
                onInput={(e) => setOrderNumber(e.currentTarget.value.toUpperCase())}
                autocomplete="off"
              />
            </div>
            <div>
              <Label for="order-phone">{t("profile.form.phone.label")}</Label>
              <PhoneInput
                id="order-phone"
                placeholder={t("me.phone_placeholder")}
                value={phone()}
                onChange={(digits) => {
                  setPhone(digits);
                  setPhoneError("");
                }}
                invalid={!!phoneError()}
                onBlur={() => phone() && !isThaiMobile(phone()) && setPhoneError(t("core.phone_invalid"))}
              />
              <Show when={phoneError()} fallback={<p class="mt-1 text-12 text-gray">{t("platform.phone_hint")}</p>}>
                <FieldError>{phoneError()}</FieldError>
              </Show>
            </div>
          </div>
        </div>
        <Show when={tutorialImg() && !brokenImg()}>
          <div class="flex w-full max-w-mobile flex-col items-center gap-2 px-4">
            {/* คำอธิบายอยู่เหนือรูป · กรอบแดงวงหมายเลขคำสั่งซื้อในรูป (ทุกแพลตฟอร์ม · เจ้าของ 2026-12-14) */}
            <p class="text-center text-12 text-gray">{t("platform.view_how_to", { field: t("platform.order_number") })}</p>
            <img src={tutorialImg()} alt={name()} class="w-full rounded-2xl object-cover" onError={() => setBrokenImg(true)} />
          </div>
        </Show>
      </form>

      <BottomActionBarSpacer />
      <BottomActionBar>
        <div class="grid grid-cols-2 gap-4">
          <Button size="block" variant="secondary" onClick={backToList}>
            {t("platform.cancel")}
          </Button>
          <Button size="block" type="submit" form="platform-connect" disabled={!canSubmit()}>
            {t("platform.connect")}
          </Button>
        </div>
      </BottomActionBar>

      <ResultModal
        open={!!error()}
        onOpenChange={(o) => {
          if (o) return;
          // ResultModal ปิดก่อนเรียก onButton → อ่าน leave ก่อนล้าง error (แพลตฟอร์มไม่รองรับ/ปิดอยู่ = กลับหน้ารายการ)
          const leave = error()?.leave;
          setError(undefined);
          if (leave) backToList();
        }}
        variant="error"
        title={error()?.title ?? ""}
        description={error()?.description}
      />
      <ResultModal
        open={success()}
        onOpenChange={setSuccess}
        title={t("core.platform_connected_success", { platform: name() })}
        description={
          // ได้คะแนนเฉพาะออเดอร์ร้าน Charmiss Official เมื่อได้รับสินค้า + คำสั่งซื้อที่ใช้เบอร์นี้จะเข้าบัญชีสมาชิกนี้ (ทุกแพลตฟอร์ม)
          <span class="flex flex-col gap-2">
            <span>{t("platform.connected_official_desc", { platform: name() })}</span>
            <span innerHTML={t("platform.bind_phone_notice", { platform: name(), phone: formatPhone(session.customer.phone) })} />
          </span>
        }
        onButton={() => backWith("profile/platforms", { connected: name(), bonus: bonusPoints })}
      />
    </div>
  );
}
