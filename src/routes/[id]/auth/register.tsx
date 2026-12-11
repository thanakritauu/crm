import { markWelcomeSeen } from "~/components/home/welcome-popup";
import { useNavigate, useSearchParams } from "@solidjs/router";
import { createSignal, For, Match, onMount, Show, Switch } from "solid-js";
import { pendingRegister } from "~/lib/pending-register";
import { useConsentRequired } from "~/lib/member-gate";
import { PageHeader } from "~/components/layout/page-header";
import { BottomActionBar, BottomActionBarSpacer } from "~/components/layout/bottom-action-bar";
import { Button } from "~/components/ui/button";
import { FieldError, Input, Label } from "~/components/ui/input";
import { PageLoading } from "~/components/ui/page-loading";
import { useI18n } from "~/lib/i18n";
import { session, sessionActions } from "~/lib/session";
import { usePartnerPath } from "~/lib/theme";
import { customerService } from "~/services/customer-service";
import { IconCheck } from "~/components/ui/icons";

/**
 * /:partner/register — สมัครสมาชิกใหม่ (2026-12-11): มาจาก verify-phone?action=join หลังยืนยันเบอร์ด้วย OTP แล้ว และระบบไม่พบสมาชิกเดิมของเบอร์นี้
 *   เบอร์ = เบอร์ที่ยืนยันแล้ว (แก้ไม่ได้ในหน้านี้) · กรอกชื่อ/นามสกุล (+ บัตรประชาชน) → บันทึกทันที (ไม่ต้อง OTP ซ้ำ) → ลงทะเบียนสำเร็จ
 *   เปิดหน้านี้โดยยังไม่ได้ยืนยันเบอร์ → ไปขั้นยืนยันเบอร์ก่อน
 * ต้นฉบับ: index-a27e4111 (หัวสี 256 + ฟอร์ม detail_customer + หน้าลงทะเบียนสำเร็จ หัวสี 200)
 *   register-form / dialog-register / dialog-register-member (ฟอร์มรุ่นเก่า + ป๊อปอัปยินยอม)
 * Prototype: ฟิลด์มาจาก theme.registration_settings (mocks/policy.ts → enabled: ชื่อ, นามสกุล, เบอร์โทร, บัตรประชาชน)
 *   · ยอมรับนโยบายที่หน้า auth/consent ก่อนถึงหน้านี้ (ไม่มีช่องติ๊กซ้ำ · 2026-12-11) · บันทึกแบบจำลอง → updateCustomer + setMember → หน้าสำเร็จ → home (new_member)
 */
type FieldKey = "name" | "surname" | "phone" | "id_card";

const digitsOnly = (v: string, max: number) => v.replace(/\D/g, "").slice(0, max);

export default function Register() {
  const { t, locale } = useI18n();
  const to = usePartnerPath();
  const navigate = useNavigate();

  const fields = customerService.registrationFields().filter((f) => f.enabled && (f.key as string) !== "address");
  const [values, setValues] = createSignal<Record<FieldKey, string>>({
    name: "",
    surname: "",
    phone: "",
    id_card: "",
  });
  const [errors, setErrors] = createSignal<Partial<Record<FieldKey, string>>>({});
  const [saving, setSaving] = createSignal(false);
  const [done, setDone] = createSignal(false);
  const [search] = useSearchParams<{ done?: string }>();
  // ยอมรับนโยบายที่หน้ายอมรับก่อนมาถึงหน้านี้แล้ว (บันทึกวันเวลา) — ไม่มีช่องติ๊กซ้ำในฟอร์ม (2026-12-11)
  useConsentRequired(() => "auth/register", () => !search.done);
  // กลับมาจาก OTP สำเร็จ → หน้าสมัครสำเร็จ
  onMount(() => {
    if (search.done) return setDone(true);
    // เบอร์ที่ยืนยัน OTP แล้ว (verify-phone?action=join) — ไม่มี = ยังไม่ได้ยืนยัน → ไปยืนยันก่อน
    const p = pendingRegister.load();
    if (!p?.phone) return navigate(to("auth/verify-phone?action=join"), { replace: true });
    setValues((v) => ({ ...v, name: p.name, surname: p.surname, phone: p.phone, id_card: p.id_card ?? "" }));
  });

  const setValue = (key: FieldKey, raw: string) => {
    const v = key === "phone" ? digitsOnly(raw, 10) : key === "id_card" ? raw.replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 20) : raw.trimStart();
    setValues((s) => ({ ...s, [key]: v }));
    setErrors((e) => ({ ...e, [key]: undefined }));
    return v;
  };

  /** ข้อความผิดของช่องเดียว (ใช้ทั้งตอนออกจากช่องและตอนกดถัดไป) */
  const fieldError = (key: FieldKey): string | undefined => {
    const f = fields.find((x) => x.key === key)!;
    const val = values()[key].trim();
    if (f.required && !val) return t("account.please_enter_field", { label: f.label[locale()] });
    // ต้องขึ้นต้นด้วย 0 + 10 หลัก ตรงกับหน้ายืนยัน OTP (เดิมเช็กแค่ความยาว → 1234567890 ผ่านแล้วไปพังที่หน้า OTP · 2026-12-11)
    if (key === "phone" && val && !/^0\d{9}$/.test(val)) return t("profile.form_address.phone.error");
    if (key === "id_card" && val && !/^\d{13}$/.test(val) && !/^[A-Z][A-Z0-9]{5,19}$/.test(val)) return t("account.invalid_id_card_or_passport");
    return undefined;
  };
  const blur = (key: FieldKey) => setErrors((e) => ({ ...e, [key]: fieldError(key) }));

  const validate = () => {
    const e: Partial<Record<FieldKey, string>> = {};
    for (const f of fields) {
      const key = f.key as FieldKey;
      const err = fieldError(key);
      if (err) e[key] = err;
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = (ev: SubmitEvent) => {
    ev.preventDefault();
    if (!validate()) return;
    // เบอร์ยืนยัน OTP แล้วตั้งแต่ขั้นก่อน → บันทึกสมัครสมาชิกได้เลย (จำลองเรียก API)
    const v = values();
    setSaving(true);
    setTimeout(() => {
      sessionActions.updateCustomer({ name: v.name.trim(), surname: v.surname.trim(), phone: v.phone, ...(v.id_card ? { id_card: v.id_card } : {}) });
      sessionActions.setMember(true);
      pendingRegister.clear();
      setSaving(false);
      navigate(to("auth/register?done=1"), { replace: true });
      setDone(true);
    }, 800);
  };

  // ต้อนรับครั้งเดียว: หน้าสมัครสำเร็จ = การต้อนรับแล้ว → หน้าแรกไม่ขึ้น popup ต้อนรับซ้ำ (เจ้าของ 2026-12-11)
  const finish = () => {
    markWelcomeSeen();
    navigate(to("home"), { replace: true });
  };

  return (
    <div class="flex min-h-screen flex-col bg-white">
      <Switch>
        <Match when={!done()}>
          {/* หัวหน้าแบบเดียวกับหน้าด้านใน: ชมพู ชื่อกึ่งกลาง (เดิม hero · 2026-11-28) · คำอธิบายใต้หัว */}
          <PageHeader tone="primary" align="center" title={t("profile.register_button")} backTo="auth/verify-phone?action=join" />

          <div class="flex flex-1 flex-col gap-4 px-4 pt-4">
            <p class="text-14 text-gray">{t("profile.register_description")}</p>
            <form id="detail_customer" onSubmit={submit} novalidate>
              <div class="flex flex-col gap-4">
                <For each={fields}>
                  {(f) => {
                    const key = f.key as FieldKey;
                    return (
                      <div>
                        <Label for={key} required={f.required}>
                          {f.label[locale()]}
                        </Label>
                        <Input
                          id={key}
                          inputmode={key === "phone" ? "numeric" : undefined}
                          // เบอร์ = เบอร์ที่ยืนยัน OTP แล้ว แก้ในหน้านี้ไม่ได้ (เปลี่ยนเบอร์ = ย้อนกลับไปยืนยันใหม่)
                          disabled={key === "phone"}
                          maxLength={key === "phone" ? 10 : key === "id_card" ? 20 : 100}
                          placeholder={f.placeholder[locale()]}
                          value={values()[key]}
                          invalid={!!errors()[key]}
                          type={key === "phone" ? "tel" : "text"}
                          autocomplete={key === "name" ? "given-name" : key === "surname" ? "family-name" : key === "phone" ? "tel" : "off"}
                          onBlur={() => blur(key)}
                          onInput={(e) => (e.currentTarget.value = setValue(key, e.currentTarget.value))}
                        />
                        <Show when={key === "phone"}>
                          <p class="mt-1 flex items-center gap-1 text-12 text-success">
                            <IconCheck size={12} />
                            {t("otp.phone_verified")}
                          </p>
                        </Show>
                        <FieldError>{errors()[key]}</FieldError>
                      </div>
                    );
                  }}
                </For>

              </div>
            </form>
          </div>

          <BottomActionBarSpacer />
          <BottomActionBar>
            <Button form="detail_customer" type="submit" size="block">
              {t("profile.register_button")}
            </Button>
          </BottomActionBar>
        </Match>

        {/* ลงทะเบียนสำเร็จ: หัวชมพู 200 มุมล่าง 24 + วงกลมเขียว 80 ซ้อนขอบ · หัวข้อ 18/Semi · ปุ่ม 48 ชิดล่าง */}
        <Match when={done()}>
          {/* หัวหน้าแบบเดียวกับหน้าด้านใน (ไม่มีปุ่มย้อนกลับ — สมัครเสร็จแล้ว) · วงติ๊กเขียวอยู่ในเนื้อหา (เดิมซ้อนขอบหัว hero · 2026-11-28) */}
          <PageHeader tone="primary" align="center" hideBack title={t("profile.register_button")} />
          <div class="mt-16 flex flex-col items-center gap-2 px-4 text-center">
            <div class="mb-4 flex size-20 items-center justify-center rounded-full bg-success-surface text-success">
              <IconCheck size={40} strokeWidth={2.5} />
            </div>
            <h2 class="text-18 font-semibold text-dark">{t("account.register_success")}</h2>
            <p class="px-8 text-14 font-normal text-gray">
              {t("account.register_success_description", { name: session.customer.name })}
            </p>
          </div>
          <BottomActionBarSpacer />
          <BottomActionBar>
            <Button size="block" onClick={finish}>
              {t("common.done")}
            </Button>
          </BottomActionBar>
        </Match>
      </Switch>

      <PageLoading show={saving()} message={t("common.in_progress_wait_a_moment")} />
    </div>
  );
}
