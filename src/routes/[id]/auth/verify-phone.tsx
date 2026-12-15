import { formatPhone, isThaiMobile, maskPhone } from "~/lib/phone";
import { PhoneInput } from "~/components/ui/phone-input";
import { isExistingMemberPhone } from "~/mocks/customer";
import { useConsentRequired } from "~/lib/member-gate";
import { useNavigate, useSearchParams } from "@solidjs/router";
import { createSignal, Match, onCleanup, onMount, Show, Switch } from "solid-js";
import { OtpInput } from "~/components/account/otp-input";
import { PageHeader } from "~/components/layout/page-header";
import { BottomActionBar, BottomActionBarSpacer } from "~/components/layout/bottom-action-bar";
import { Button } from "~/components/ui/button";
import { FieldError, Label } from "~/components/ui/input";
import { AlertDialog, ResultModal } from "~/components/ui/modal";
import { PageLoading } from "~/components/ui/page-loading";
import { useI18n } from "~/lib/i18n";
import { pendingProfile } from "~/lib/pending-profile";
import { sessionActions } from "~/lib/session";
import { usePartnerPath } from "~/lib/theme";
import { pendingRegister } from "~/lib/pending-register";
import { IconInfo } from "~/components/ui/icons";
import { Toast } from "~/components/ui/toast";

/**
 * /:partner/verify-by-phone?action=join|change_phone (signin เอาออก 2026-12-11 — ไม่มีเข้าสู่ระบบด้วยเบอร์แล้ว) — ยืนยันตัวตนด้วยเบอร์โทร + OTP
 *   join (ลูกค้าใหม่ หลังยอมรับนโยบาย · 2026-12-11 แทนหน้า "เคยเป็นสมาชิกแล้วหรือยัง?"): เบอร์ → OTP → ระบบตรวจเบอร์
 *     พบสมาชิกเดิม → popup รวมบัญชี (รวม = ข้อมูลสมาชิกเดิม → หน้าแรก · ใช้เบอร์อื่น = กลับขั้นกรอกเบอร์)
 *     ไม่พบ → ฟอร์มสมัคร (เบอร์ยืนยันแล้ว กรอกแค่ชื่อ) → สมัครสำเร็จ
 *   change_phone (มาจากหน้าข้อมูลส่วนตัว, &phone=เบอร์ใหม่&path=profile): เริ่มที่ขั้น OTP ทันที
 *     ยืนยันแล้วบันทึกข้อมูลที่รอไว้ (lib/pending-profile) → กลับหน้าโปรไฟล์พร้อม toast · ย้อนกลับ = กลับไปแก้ฟอร์ม
 * ต้นฉบับ: index-286e4c0c (หน้า) + verify-phone-73837822 (ฟอร์ม 2 ขั้น) + sms-otp-service (ขอ/ตรวจ OTP)
 *   ขั้น 1 "ตรวจสอบสถานะสมาชิก" กรอกเบอร์ 10 หลัก (จัดรูปแบบ 081 234 5678) → ถัดไป
 *   ขั้น 2 "ยืนยันตัวตน" ขอ OTP อัตโนมัติ แสดงรหัสอ้างอิง + นับถอยหลัง 5 นาที + ขอรหัสอีกครั้ง → ยืนยัน OTP
 *   สำเร็จ → ?path=... (กลับหน้าที่มา state success) หรือ /home state { new_member: true }
 * Mock (ไม่ส่ง SMS จริง, OTP เลขใดก็ได้ 6 หลักผ่าน ยกเว้น):
 *   OTP 000000 = รหัสผิด (ผิดครบ 3 ครั้งต่อรอบ OTP = ล็อก กลับขั้น 1 / change_phone กลับหน้าข้อมูลส่วนตัว)
 *   OTP 111111 = หมดอายุ (OTP จริงหมดอายุ 5 นาทีหลังขอ)
 *   เบอร์ 0900000000 = ส่ง OTP ไม่สำเร็จในครั้งแรก (ขอใหม่สำเร็จ)
 *   เบอร์ 0812345678 / 0811111111 = เป็นสมาชิกอยู่แล้ว (action=join → พบบัญชีเดิม · mocks/customer EXISTING_MEMBER_PHONES)
 */
const RESEND_SECONDS = 300;
const OTP_VALID_MS = 5 * 60 * 1000;
const MAX_ATTEMPTS = 3;

type ErrorModal = { title: string; description: string; onClose?: () => void };

export default function VerifyByPhone() {
  const { t } = useI18n();
  const to = usePartnerPath();
  const navigate = useNavigate();
  const [params] = useSearchParams<{ action?: string; path?: string; phone?: string }>();
  const action = () => params.action ?? "join";
  // สมัคร / เข้าสู่ระบบ / รวมบัญชี ต้องยอมรับนโยบายก่อน (เปลี่ยนเบอร์ = อยู่ในแอปแล้ว ไม่ต้อง)
  useConsentRequired(() => `auth/verify-phone?action=${action()}${params.phone ? `&phone=${params.phone}` : ""}`, () => action() !== "change_phone");
  const changePhone = () => action() === "change_phone" && isThaiMobile(params.phone ?? "");

  const [step, setStep] = createSignal<1 | 2>(changePhone() ? 2 : 1);
  const [phone, setPhone] = createSignal(changePhone() ? params.phone! : "");
  const [phoneError, setPhoneError] = createSignal("");
  const [otp, setOtp] = createSignal<string[]>(Array(6).fill(""));
  const [otpInvalid, setOtpInvalid] = createSignal(false);
  const [refCode, setRefCode] = createSignal("");
  const [seconds, setSeconds] = createSignal(0);
  const [canResend, setCanResend] = createSignal(true);
  const [checking, setChecking] = createSignal(false);
  const [error, setError] = createSignal<ErrorModal>();
  const [mergeOpen, setMergeOpen] = createSignal(false);

  /** เวลาที่ขอ OTP ล่าสุดสำเร็จ (0 = ยังไม่มี OTP ที่ใช้ได้) */
  let otpRequestedAt = 0;
  let wrongAttempts = 0;
  /** เบอร์ที่จำลองส่ง OTP ไม่สำเร็จไปแล้ว (ครั้งถัดไปส่งสำเร็จ) */
  const sendFailedPhones = new Set<string>();

  let timer: ReturnType<typeof setInterval> | undefined;
  onCleanup(() => clearInterval(timer));

  const stopCountdown = () => {
    clearInterval(timer);
    setSeconds(0);
    setCanResend(true);
  };

  const startCountdown = () => {
    clearInterval(timer);
    setSeconds(RESEND_SECONDS);
    setCanResend(false);
    timer = setInterval(() => {
      setSeconds((s) => {
        if (s <= 1) {
          clearInterval(timer);
          setCanResend(true);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
  };

  /** จำลอง sms-otp-service.requestOtp → ได้ ref_code (เบอร์ 0900000000 ส่งไม่สำเร็จครั้งแรก) */
  const requestOtp = () => {
    setOtp(Array(6).fill(""));
    setOtpInvalid(false);
    wrongAttempts = 0;
    if (phone() === "0900000000" && !sendFailedPhones.has(phone())) {
      sendFailedPhones.add(phone());
      otpRequestedAt = 0;
      setRefCode("");
      stopCountdown();
      setError({ title: t("otp.send_failed_title"), description: t("otp.send_failed_description") });
      return;
    }
    otpRequestedAt = Date.now();
    setRefCode(Math.random().toString(36).slice(2, 6).toUpperCase());
    startCountdown();
  };

  // กด "ขอรหัสอีกครั้ง" → toast ยืนยันว่าส่งแล้ว (เบอร์แบบซ่อน 4 ตัวท้ายเหมือนบรรทัดด้านบน) · ส่งไม่สำเร็จยังเป็น popup (2026-12-01)
  const [toast, setToast] = createSignal<string>();
  const resendOtp = () => {
    requestOtp();
    if (!refCode()) return;
    setToast(t("otp.resent_toast", { phone: maskPhone(phone()) }));
    setTimeout(() => setToast(undefined), 3000);
  };

  const countdownText = () => {
    const m = Math.floor(seconds() / 60);
    const s = seconds() % 60;
    return `${m < 10 ? "0" : ""}${m}:${s < 10 ? "0" : ""}${s}`;
  };

  /** กลับไปขั้นกรอกเบอร์ (หลังผิดครบ 3 ครั้ง) — change_phone กลับหน้าข้อมูลส่วนตัว */
  const resetToPhoneStep = () => {
    if (changePhone()) {
      navigate(to("profile/info"), { replace: true });
      return;
    }
    clearInterval(timer);
    otpRequestedAt = 0;
    wrongAttempts = 0;
    setOtp(Array(6).fill(""));
    setOtpInvalid(false);
    setRefCode("");
    setSeconds(0);
    setCanResend(true);
    setStep(1);
  };

  // เปลี่ยนเบอร์: ข้ามขั้นกรอกเบอร์ ขอ OTP ไปที่เบอร์ใหม่ทันที
  onMount(() => {
    if (changePhone()) requestOtp();
  });

  const submitPhone = (e: SubmitEvent) => {
    e.preventDefault();
    if (!isThaiMobile(phone())) return setPhoneError(t("core.phone_invalid"));
    setPhoneError("");
    setStep(2);
    requestOtp();
  };

  /** ยืนยันสำเร็จ: บันทึกเบอร์ + เป็นสมาชิก → หน้าที่มา หรือ home */
  const completeSuccess = () => {
    sessionActions.updateCustomer({ phone: phone() });
    sessionActions.setMember(true);
    if (params.path) navigate(to(params.path), { state: { status: "success", update: "success" }, replace: true });
    else navigate(to("home"), { state: { new_member: true }, replace: true });
  };

  const submitOtp = (e: SubmitEvent) => {
    e.preventDefault();
    setChecking(true);
    setTimeout(() => {
      setChecking(false);
      const code = otp().join("");
      if (code === "111111" || !otpRequestedAt || Date.now() - otpRequestedAt > OTP_VALID_MS) {
        setOtp(Array(6).fill(""));
        stopCountdown();
        setError({ title: t("otp.expired_title"), description: t("otp.expired_description") });
        return;
      }
      if (code === "000000") {
        setOtp(Array(6).fill(""));
        wrongAttempts += 1;
        if (wrongAttempts >= MAX_ATTEMPTS) {
          setError({ title: t("otp.locked_title"), description: t("otp.locked_description"), onClose: resetToPhoneStep });
          return;
        }
        setOtpInvalid(true);
        setError({ title: t("me.otp_error_title"), description: t("me.otp_error_description") });
        return;
      }
      clearInterval(timer);
      if (changePhone()) {
        sessionActions.updateCustomer({ ...pendingProfile.load(), phone: phone() });
        pendingProfile.clear();
        navigate(to(params.path ?? "profile"), { state: { status: "success", update: "success" }, replace: true });
        return;
      }
      if (action() === "join") {
        // ระบบตรวจเบอร์ (จำลอง): เป็นสมาชิกอยู่แล้ว → ถามรวมบัญชี · ยังไม่เป็น → ฟอร์มสมัคร (เบอร์ยืนยันแล้ว)
        if (isExistingMemberPhone(phone())) return setMergeOpen(true);
        pendingRegister.save({ name: "", surname: "", phone: phone() });
        navigate(to("auth/register"), { replace: true });
        return;
      }
      completeSuccess();
    }, 900);
  };

  return (
    <div class="flex min-h-screen flex-col bg-white">
      {/* ขั้น OTP: ย้อนกลับ = กลับไปแก้เบอร์ (เปลี่ยนเบอร์ = กลับหน้าข้อมูลส่วนตัว โดยข้อมูลที่แก้ยังอยู่) */}
      {/* หัวหน้าแบบเดียวกับหน้าด้านใน: ชมพู ชื่อกึ่งกลาง (เดิมหัวชมพูสูงแบบ hero · 2026-11-28) · คำอธิบายย้ายมาอยู่ใต้หัว */}
      <PageHeader
        tone="primary"
        align="center"
        title={step() === 1 && action() === "join" ? t("profile.register_button") : step() === 1 ? t("me.check_member_title") : changePhone() ? t("me.verify_new_phone_title") : t("me.verify_title")}
        backTo={changePhone() ? "profile/info" : undefined}
        onBack={step() === 2 ? resetToPhoneStep : undefined}
      />

      <Switch>
        {/* ขั้นที่ 1: กรอกเบอร์โทรศัพท์ */}
        <Match when={step() === 1}>
          {/* คำอธิบายชิดใต้หัว จัดกึ่งกลาง · ช่องกรอก (ป้าย + ช่อง) ห่างคำอธิบาย 56 (mt-14) ให้อยู่ระดับสายตา (เจ้าของ 2026-12-15 · เดิม 96) */}
          <div class="flex flex-col px-4 pt-4">
            <p class="whitespace-pre-line text-center text-14 text-gray">{action() === "join" ? t("otp.join_subtitle") : t("me.check_member_subtitle")}</p>
            <form id="phone" class="mt-14" onSubmit={submitPhone}>
              <div class="w-full">
                <Label for="phone-input">{t("profile.form.phone.label")}</Label>
                <PhoneInput
                  id="phone-input"
                  required
                  placeholder={t("me.phone_placeholder")}
                  value={phone()}
                  onChange={(digits) => {
                    setPhone(digits);
                    setPhoneError("");
                  }}
                  invalid={!!phoneError()}
                  onBlur={() => phone() && !isThaiMobile(phone()) && setPhoneError(t("core.phone_invalid"))}
                />
                <FieldError>{phoneError()}</FieldError>
              </div>
            </form>
          </div>
          <BottomActionBarSpacer />
          <BottomActionBar>
            <Button form="phone" type="submit" size="block">
              {t("me.next")}
            </Button>
          </BottomActionBar>
        </Match>

        {/* ขั้นที่ 2: ยืนยัน OTP */}
        <Match when={step() === 2}>
          <div class="flex flex-col px-4 pt-4">
            <p class="text-center text-14 text-gray">
              {t("me.otp_sent_to")} {t("me.otp_sent_phone", { phone: maskPhone(phone()) })}
            </p>
            {/* ช่อง OTP ห่างคำอธิบาย 56 เท่าขั้นกรอกเบอร์ (เจ้าของ 2026-12-15) */}
            <form id="otp" class="mt-14" onSubmit={submitOtp}>
              {/* แบบ A กลางทั้งก้อน (เจ้าของ 2026-12-14): ป้าย 16/Medium ดำ → ช่อง 6 หลัก → รหัสอ้างอิง 12 เทา → ขอรหัสใหม่ — แกนกลางเดียวกับคำอธิบาย */}
              <div class="flex w-full flex-col items-center gap-2 text-center">
                <label for="otp-0" class="text-16 font-medium text-dark">{t("otp.enter_code")}</label>
                <OtpInput
                  autofocus
                  value={otp()}
                  onChange={(v) => {
                    setOtp(v);
                    setOtpInvalid(false);
                  }}
                />
                <Show when={otpInvalid()}>
                  <p class="text-12 text-error">{t("otp.invalid_inline")}</p>
                </Show>
                <Show when={refCode()}>
                  <p class="text-12 text-gray">{t("me.ref_code", { code: refCode() })}</p>
                </Show>
              </div>
            </form>
            <div class="mt-4 w-full">
              <Show
                when={canResend()}
                fallback={
                  // ขอรหัสใหม่: เนื้อหา 14/Regular ดำ + เวลานับถอยหลัง 14 เทา (เดิม 16 + 14 ไม่ตรง DSL) · ไม่ใช่หัวข้อ จึงใช้ <p>
                  <p class="text-center text-14 text-dark">
                    {t("me.otp_not_received")}
                    <span class="ml-1 text-gray">{t("me.otp_resend_in", { time: countdownText() })}</span>
                  </p>
                }
              >
                <div class="text-center">
                  {/* ลิงก์ = ชมพู 14/Semibold (DSL ชมพู = สิ่งที่กดได้) */}
                  <button class="hit-area text-14 font-semibold text-primary underline" type="button" onClick={resendOtp}>
                    {t("otp.request_again")}
                  </button>
                </div>
              </Show>
            </div>
          </div>
          <BottomActionBarSpacer />
          <BottomActionBar>
            <Button form="otp" type="submit" size="block" disabled={otp().join("").length !== 6}>
              {t("me.confirm_otp")}
            </Button>
          </BottomActionBar>
        </Match>
      </Switch>

      <PageLoading show={checking()} message={t("me.checking_otp")} />
      <ResultModal
        open={!!error()}
        onOpenChange={(o) => {
          if (o) return;
          const onClose = error()?.onClose;
          setError(undefined);
          onClose?.();
        }}
        variant="error"
        title={error()?.title ?? ""}
        description={error()?.description}
        buttonText={t("common.close")}
      />
      <AlertDialog
        open={mergeOpen()}
        onOpenChange={setMergeOpen}
        tone="warning"
        icon={<IconInfo size={24} />}
        title={t("otp.merge_title")}
        description={t("otp.merge_description", { phone: formatPhone(phone()) })}
        cancelText={t("otp.merge_cancel")}
        confirmText={t("otp.merge_confirm")}
        onConfirm={() => {
          // รวมบัญชี = ได้ข้อมูลสมาชิกเดิม (คะแนน/ประวัติ) มาที่บัญชี LINE นี้
          sessionActions.loadExistingAccount();
          completeSuccess();
        }}
        onCancel={resetToPhoneStep}
      />
      {/* ลอยเหนือแถบปุ่มล่าง (BottomActionBar) */}
      <Toast text={toast()} />
    </div>
  );
}
