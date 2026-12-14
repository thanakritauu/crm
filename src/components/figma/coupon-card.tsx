import { A } from "@solidjs/router";
import { Show } from "solid-js";
import { useI18n } from "~/lib/i18n";
import type { Coupon } from "~/mocks/coupons";
import { CouponTruckIcon } from "~/components/coupon/coupon-default-cover";
import { IconTicket } from "~/components/ui/icons";
import { cn } from "~/lib/utils";
import { couponChannelLabel } from "~/lib/coupon-channel";
import { couponAmount, couponExpiryNote, couponMinLabel, couponTerms, couponTone } from "~/lib/coupon-text";

/** ตั๋วกว้างเต็มคอลัมน์ → มือถือ 1 คอลัมน์ · คอลัมน์ ≥ 840 (frame-lg) 2 คอลัมน์ (แบบ ecom Home / คูปองของฉัน) */
export const couponTicketGridClass = "grid grid-cols-1 gap-4 frame-lg:grid-cols-2";

/** รอยเว้า 2 จุด (บน/ล่าง) ตรงเส้นประที่ขอบต้นขั้ว --stub · รัศมี 8 (ecom TICKET_MASK) */
const TICKET_MASK =
  "radial-gradient(circle at var(--stub) 0, transparent 8px, black 8.5px) top / 100% 51% no-repeat, radial-gradient(circle at var(--stub) 100%, transparent 8px, black 8.5px) bottom / 100% 51% no-repeat";

/**
 * การ์ดคูปองแบบตั๋วของเว็บ Charmiss (ecom components/shared/CouponCard · เจ้าของ 2026-12-14 ขอให้เหมือน ecom)
 * ตั๋วแนวนอนสูง 104 · ต้นขั้วซ้ายกว้าง 88 (เดิม 104 — ให้ข้อความมีที่มากขึ้น · 2026-12-14) (รูปคูปอง / ป้าย % แดง / รถส่งของเขียว / ตั๋วชมพูสำหรับรหัสรับของรางวัล)
 *   · เส้นประแนวตั้ง + รอยเว้าบน/ล่าง · เงา drop-shadow-card
 * ขวา 3 บรรทัด: มูลค่า 18/Semi (ส่วนลด = แดง · ส่งฟรี = เขียว · อื่น ๆ = ชมพู) + ป้าย "สูงสุด ฿150" / "ทุกขนส่ง"
 *   · "ขั้นต่ำ ฿599" (คูปองเว็บ) หรือช่องทางใช้ (หน้าร้าน / Shopee / ร้านพาร์ทเนอร์) · "ใช้ได้ถึง 31 ม.ค." (≤ 3 วัน = แดง)
 * ระยะซ้าย/ขวาของข้อความ 16 (เจ้าของ 2026-12-14) · ขวาสุด: พร้อมใช้ = ปุ่มเส้นขอบ "ดูรายละเอียด" (เดิม "ใช้คูปอง" · 12 บนมือถือ / 14 จอกว้าง) · ใช้แล้ว/หมดอายุ = ตราประทับวงกลมเอียง (หมดอายุ = ขาวดำจาง แบบ ecom)
 * แตะทั้งใบ → หน้ารายละเอียดคูปอง (/wallet/coupons/:id) ซึ่งมีปุ่มใช้จริง — "ดูรายละเอียด" บนตั๋วจึงเป็นป้ายในลิงก์ ไม่ใช่ปุ่มซ้อน
 * ข้อจำกัด: ไม่มีปุ่ม "เก็บ" เพราะคูปองในแอปนี้อยู่ในบัญชีแล้วทุกใบ
 */
export function FigmaCouponCard(props: { coupon: Coupon; href: string }) {
  const { t } = useI18n();
  const c = () => props.coupon;
  const amount = () => couponAmount(c(), t);
  const terms = () => couponTerms(c());
  const expiry = () => couponExpiryNote(c().expires_at, t);
  const tone = () => couponTone(c());
  const toneText = () => (tone() === "discount" ? "text-error" : tone() === "shipping" ? "text-success" : "text-primary");
  /** บรรทัดล่างซ้าย: ขั้นต่ำ (คูปองเว็บ) · ช่องทางใช้ (คูปองช่องทางอื่น) */
  const lead = () => (terms() ? couponMinLabel(terms()!, t) : c().channel === "web" ? "" : couponChannelLabel(c(), t));
  const stamp = () => (c().status === "used" ? t("coupon.stamp_used") : c().status === "expired" ? t("coupon.stamp_expired_short") : "");

  return (
    <A
      href={props.href}
      aria-label={`${amount().amount}${amount().cap ? ` ${amount().cap}` : ""} ${lead()} ${expiry().text}`}
      class={cn("relative block h-[104px] w-full min-w-0", c().status === "expired" && "opacity-70 grayscale", c().status === "used" && "opacity-60")}
      style={{ "--stub": "88px" }}
    >
      {/* รูปทรงตั๋ว: พื้นขาว มุม 16 + รอยเว้า (mask) · เงาวาดผ่าน filter ของชั้นนอก เพื่อให้เงาตามรอยเว้า */}
      <div aria-hidden="true" class="pointer-events-none absolute inset-0 drop-shadow-card">
        <div class="size-full rounded-2xl bg-white" style={{ "-webkit-mask": TICKET_MASK, mask: TICKET_MASK }} />
      </div>
      {/* ต้นขั้ว 104 × 104: รูปคูปอง 64 · ป้าย % · รถส่งของ · ตั๋ว */}
      <div class="absolute inset-y-0 left-0 flex w-[88px] items-center justify-center">
        <Show
          when={c().image}
          fallback={
            <Show
              when={tone() === "shipping"}
              fallback={
                <Show when={tone() === "discount"} fallback={<IconTicket size={48} class="text-primary" />}>
                  <img src="/images/coupon/coupon-percent.svg" alt="" width="43" height="63" />
                </Show>
              }
            >
              <CouponTruckIcon class="size-14 text-success" />
            </Show>
          }
        >
          <img src={c().image} alt="" class="size-16 rounded-xl object-cover" />
        </Show>
      </div>
      <img src="/images/coupon/coupon-dashed-line.svg" alt="" aria-hidden="true" width="1" height="88" class="absolute left-[88px] top-2 h-[88px] w-px" />
      <div class="absolute inset-y-0 left-[88px] right-0 flex items-center justify-between gap-2 px-4">
        <div class="flex min-w-0 flex-col gap-1">
          {/* ป้ายสูงสุดไม่ถูกตัด: ที่ไม่พอ = ขึ้นบรรทัดใต้มูลค่า */}
          <div class="flex min-w-0 flex-wrap items-center gap-x-1">
            <p class={cn("shrink-0 whitespace-nowrap text-18 font-semibold", toneText())}>{amount().amount}</p>
            <Show when={amount().cap}>
              <span
                class={cn(
                  "shrink-0 whitespace-nowrap rounded-full px-2 text-12 font-medium",
                  tone() === "shipping" ? "bg-success-surface text-success" : tone() === "discount" ? "bg-error-surface text-error" : "bg-primary-surface text-primary",
                )}
              >
                {amount().cap}
              </span>
            </Show>
          </div>
          {/* ขั้นต่ำ/ช่องทาง กับ วันหมดอายุ แยกคนละบรรทัด ไม่ถูกตัด … (มือถือแคบเกินจะอยู่บรรทัดเดียว · 2026-12-14) */}
          <Show when={lead()}>
            <p class="truncate text-12 font-medium text-dark">{lead()}</p>
          </Show>
          <p class={cn("truncate text-12", expiry().urgent && c().status === "available" ? "text-error" : "text-gray")}>{expiry().text}</p>
        </div>
        <Show
          when={stamp()}
          fallback={<span class="shrink-0 rounded-full border border-primary px-2 py-1 text-12 font-medium text-primary frame-md:px-4 frame-md:py-2 frame-md:text-14">{t("core.view_details")}</span>}
        >
          <span class="flex size-16 shrink-0 -rotate-12 items-center justify-center rounded-full border-2 border-gray bg-white p-1 text-center text-12 font-semibold text-gray">{stamp()}</span>
        </Show>
      </div>
    </A>
  );
}
