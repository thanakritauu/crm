import { isOldEnough, latestBirthday, minAge } from "~/lib/age";
import { formatPhone, isThaiMobile } from "~/lib/phone";
import { useNavigate } from "@solidjs/router";
import { createSignal, For, onMount, Show } from "solid-js";
import { pendingRegister } from "~/lib/pending-register";
import { useConsentRequired } from "~/lib/member-gate";
import { PageHeader } from "~/components/layout/page-header";
import { BottomActionBar, BottomActionBarSpacer } from "~/components/layout/bottom-action-bar";
import { Button } from "~/components/ui/button";
import { FieldError, Input, Label } from "~/components/ui/input";
import { PageLoading } from "~/components/ui/page-loading";
import { useI18n } from "~/lib/i18n";
import { sessionActions } from "~/lib/session";
import { usePartnerPath } from "~/lib/theme";
import { customerService } from "~/services/customer-service";
import { IconCalendar, IconCheck } from "~/components/ui/icons";
import { BirthdayDialog, formatThaiBirthday } from "~/components/account/birthday-dialog";
import { SelectedCheck } from "~/components/ui/selected-check";
import { cn } from "~/lib/utils";
import type { Customer } from "~/mocks/customer";

/**
 * /:partner/register — สมัครสมาชิกใหม่ (2026-12-11): มาจาก verify-phone?action=join หลังยืนยันเบอร์ด้วย OTP แล้ว และระบบไม่พบสมาชิกเดิมของเบอร์นี้
 *   เบอร์ = เบอร์ที่ยืนยันแล้ว (แก้ไม่ได้ในหน้านี้) · กรอกชื่อ/นามสกุล + วันเกิด + เพศ → บันทึกทันที (ไม่ต้อง OTP ซ้ำ) → หน้าแรก + popup ต้อนรับ
 *   ไม่มีช่องบัตรประชาชน/พาสปอร์ตแล้ว — แทนด้วยวันเกิด (ปฏิทินเดียวกับข้อมูลส่วนตัว · บันทึกแล้วแก้ไม่ได้) + เพศ (หญิง/ชาย/ไม่ระบุ) ทั้งคู่บังคับ (เจ้าของ 2026-12-11)
 *   เปิดหน้านี้โดยยังไม่ได้ยืนยันเบอร์ → ไปขั้นยืนยันเบอร์ก่อน
 * ต้นฉบับ: index-a27e4111 (หัวสี 256 + ฟอร์ม detail_customer + หน้าลงทะเบียนสำเร็จ หัวสี 200)
 *   register-form / dialog-register / dialog-register-member (ฟอร์มรุ่นเก่า + ป๊อปอัปยินยอม)
 * Prototype: ฟิลด์ข้อความมาจาก theme.registration_settings (mocks/policy.ts → ชื่อ, นามสกุล, เบอร์โทร · id_card ไม่ใช้)
 *   · ยอมรับนโยบายที่หน้า auth/consent ก่อนถึงหน้านี้ (ไม่มีช่องติ๊กซ้ำ · 2026-12-11) · บันทึกแบบจำลอง → updateCustomer + setMember → หน้าสำเร็จ → home (new_member)
 */
type FieldKey = "name" | "surname" | "phone";
type Gender = Customer["gender"];

const digitsOnly = (v: string, max: number) => v.replace(/\D/g, "").slice(0, max);

export default function Register() {
  const { t, locale } = useI18n();
  const to = usePartnerPath();
  const navigate = useNavigate();

  const fields = customerService.registrationFields().filter((f) => f.enabled && !["address", "id_card"].includes(f.key as string));
  const [values, setValues] = createSignal<Record<FieldKey, string>>({
    name: "",
    surname: "",
    phone: "",
  });
  const [birthday, setBirthday] = createSignal("");
  const [gender, setGender] = createSignal<Gender | "">("");
  const [birthdayOpen, setBirthdayOpen] = createSignal(false);
  const [errors, setErrors] = createSignal<Partial<Record<FieldKey | "birthday" | "gender", string>>>({});
  const [saving, setSaving] = createSignal(false);
  // ยอมรับนโยบายที่หน้ายอมรับก่อนมาถึงหน้านี้แล้ว (บันทึกวันเวลา) — ไม่มีช่องติ๊กซ้ำในฟอร์ม (2026-12-11)
  useConsentRequired(() => "auth/register");
  onMount(() => {
    // เบอร์ที่ยืนยัน OTP แล้ว (verify-phone?action=join) — ไม่มี = ยังไม่ได้ยืนยัน → ไปยืนยันก่อน
    const p = pendingRegister.load();
    if (!p?.phone) return navigate(to("auth/verify-phone?action=join"), { replace: true });
    setValues((v) => ({ ...v, name: p.name, surname: p.surname, phone: p.phone }));
  });

  const setValue = (key: FieldKey, raw: string) => {
    const v = key === "phone" ? digitsOnly(raw, 10) : raw.trimStart();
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
    if (key === "phone" && val && !isThaiMobile(val)) return t("core.phone_invalid");
    return undefined;
  };
  const blur = (key: FieldKey) => setErrors((e) => ({ ...e, [key]: fieldError(key) }));

  const validate = () => {
    const e: Partial<Record<FieldKey | "birthday" | "gender", string>> = {};
    for (const f of fields) {
      const key = f.key as FieldKey;
      const err = fieldError(key);
      if (err) e[key] = err;
    }
    if (!birthday()) e.birthday = t("account.birthday_required");
    // อายุขั้นต่ำ (theme.min_age · 2026-12-11) — ปฏิทินกันไว้แล้ว ตรวจซ้ำเผื่อค่าเปลี่ยนหลังเลือก
    else if (!isOldEnough(birthday())) e.birthday = t("account.min_age_error", { age: minAge() });
    if (!gender()) e.gender = t("profile.form.gender.required");
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const genders: { value: Gender; label: string }[] = [
    // ลำดับ ชาย · หญิง · ไม่ระบุ (เจ้าของ 2026-12-14)
    { value: "male", get label() { return t("profile.form.gender.men"); } },
    { value: "female", get label() { return t("profile.form.gender.women"); } },
    { value: "unspecified", get label() { return t("profile.form.gender.unspecified"); } },
  ];

  const submit = (ev: SubmitEvent) => {
    ev.preventDefault();
    if (!validate()) return;
    // เบอร์ยืนยัน OTP แล้วตั้งแต่ขั้นก่อน → บันทึกสมัครสมาชิกได้เลย (จำลองเรียก API)
    const v = values();
    setSaving(true);
    setTimeout(() => {
      sessionActions.updateCustomer({ name: v.name.trim(), surname: v.surname.trim(), phone: v.phone, birthday: birthday(), gender: gender() as Gender });
      sessionActions.setMember(true);
      pendingRegister.clear();
      setSaving(false);
      // ไม่มีหน้าสมัครสำเร็จแล้ว (เจ้าของ 2026-12-11) → หน้าแรก + popup ต้อนรับ (ครั้งเดียว)
      navigate(to("home"), { replace: true, state: { new_member: true } });
    }, 800);
  };

  return (
    <div class="flex min-h-screen flex-col bg-white">
      {/* หัวหน้าแบบเดียวกับหน้าด้านใน: ชมพู ชื่อกึ่งกลาง (เดิม hero · 2026-11-28) · คำอธิบายใต้หัว */}
      <PageHeader tone="primary" align="center" title={t("profile.register_button")} backTo="auth/verify-phone?action=join" />

      <div class="flex flex-1 flex-col gap-4 px-4 pt-4">
        <p class="text-center text-14 text-gray">{t("profile.register_description")}</p>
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
                      maxLength={key === "phone" ? 12 : 100}
                      placeholder={f.placeholder[locale()]}
                      value={key === "phone" ? formatPhone(values()[key]) : values()[key]}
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

            {/* วันเกิด (แทนบัตรประชาชน/พาสปอร์ต · 2026-12-11) — ปฏิทินเดียวกับหน้าข้อมูลส่วนตัว · บันทึกแล้วแก้ไม่ได้ */}
            <div>
              <Label for="date_of_birth_display" required>{t("profile.form.date_of_birth.label")}</Label>
              <button
                type="button"
                id="date_of_birth_display"
                onClick={() => setBirthdayOpen(true)}
                class={cn(
                  "relative flex h-12 w-full cursor-pointer items-center rounded-xl border bg-white px-4 pr-12 text-left text-14 font-normal",
                  errors().birthday ? "border-error" : "border-stroke-strong",
                )}
              >
                <span class={birthday() ? "text-dark" : "text-gray-placeholder"}>{formatThaiBirthday(birthday()) || t("profile.form.date_of_birth.placeholder")}</span>
                <IconCalendar size={24} class="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-gray" />
              </button>
              <Show when={!errors().birthday}>
                <p class="mt-1 text-12 text-gray">
                  {minAge() > 0 ? `${t("account.min_age_help", { age: minAge() })} · ` : ""}
                  {t("account.birthday_once_help")}
                </p>
              </Show>
              <FieldError>{errors().birthday}</FieldError>
            </div>

            {/* เพศ — ปุ่ม 3 ตัวเลือกแบบหน้าข้อมูลส่วนตัว (เลือกอยู่ = กรอบชมพู + ✓ ขวา · DSL) */}
            <div class="grid grid-cols-12 gap-x-2">
              <div class="col-span-12">
                <Label required>{t("profile.form.gender.label")}</Label>
              </div>
              <For each={genders}>
                {(g) => (
                  <div class="col-span-4">
                    <button
                      type="button"
                      onClick={() => {
                        setGender(g.value);
                        setErrors((e) => ({ ...e, gender: undefined }));
                      }}
                      class={cn(
                        "flex h-12 w-full cursor-pointer items-center justify-between gap-1 rounded-xl px-4 text-14 font-medium",
                        gender() === g.value ? "border border-primary bg-primary-surface text-primary" : "border border-stroke-strong bg-white text-gray",
                      )}
                    >
                      <span class="truncate">{g.label}</span>
                      <SelectedCheck checked={gender() === g.value} />
                    </button>
                  </div>
                )}
              </For>
              <div class="col-span-12">
                <FieldError>{errors().gender}</FieldError>
              </div>
            </div>

          </div>
        </form>
      </div>

      <BottomActionBarSpacer />
      <BottomActionBar>
        <Button form="detail_customer" type="submit" size="block">
          {t("profile.register_button")}
        </Button>
      </BottomActionBar>

      <BirthdayDialog
        open={birthdayOpen()}
        onOpenChange={setBirthdayOpen}
        value={birthday()}
        maxDate={latestBirthday()}
        title={t("profile.form.date_of_birth.placeholder")}
        onSelect={(v) => {
          setBirthday(v);
          setErrors((e) => ({ ...e, birthday: undefined }));
        }}
      />
      <PageLoading show={saving()} message={t("common.in_progress_wait_a_moment")} />
    </div>
  );
}
