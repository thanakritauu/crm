import { A } from "@solidjs/router";
import { Show } from "solid-js";
import { useI18n } from "~/lib/i18n";
import type { Coupon } from "~/mocks/coupons";
import { CouponTruckIcon } from "~/components/coupon/coupon-default-cover";
import { IconChevronRight, IconSale, IconTicket } from "~/components/ui/icons";
import { Badge } from "~/components/ui/badge";
import { cn } from "~/lib/utils";
import { couponChannelLabel } from "~/lib/coupon-channel";
import { couponAmount, couponExpiryNote, couponMinLabel, couponTerms, couponTitle, couponTone } from "~/lib/coupon-text";

/** ตั๋วกว้างเต็มคอลัมน์ → มือถือ 1 คอลัมน์ · คอลัมน์ ≥ 840 (frame-lg) 2 คอลัมน์ (แบบ ecom Home / คูปองของฉัน) */
export const couponTicketGridClass = "grid grid-cols-1 gap-4 frame-lg:grid-cols-2";

/** รอยเว้า 2 จุด (บน/ล่าง) ตรงเส้นประที่ขอบต้นขั้ว --stub · รัศมี 8 (ecom TICKET_MASK) */
const TICKET_MASK =
  "radial-gradient(circle at var(--stub) 0, transparent 8px, black 8.5px) top / 100% 51% no-repeat, radial-gradient(circle at var(--stub) 100%, transparent 8px, black 8.5px) bottom / 100% 51% no-repeat";

/**
 * การ์ดคูปองแบบตั๋ว — โครง (layout) จากเว็บ Charmiss (ecom CouponCard) แต่สี ตัวอักษร ไอคอน ปุ่ม ป้าย ใช้ DSL ของเรา (เจ้าของ 2026-12-14)
 * ตั๋วแนวนอนสูง 104 · ต้นขั้วซ้าย = สี่เหลี่ยมจัตุรัส 104×104 (เส้นประที่ 104 · เจ้าของ 2026-12-14) · ในนั้นช่อง 64 r-12 เสมอ = รูปคูปอง หรือ (ไม่มีรูป) พื้นอ่อน + ไอคอน 32 สีเดียวกัน (ส่วนลด แดง % · ส่งฟรี เขียว รถ · อื่น ๆ ชมพู ตั๋ว)
 *   · เส้นประ border-stroke + รอยเว้าบน/ล่าง · เงา drop-shadow-card (รูปทรงมีรอยบาก)
 * ขวา (ระยะซ้าย/ขวา 16): แถวบน = ชื่อคูปอง (เหมือนหัวข้อหน้ารายละเอียด) 16/Semi (ส่วนลด แดง · ส่งฟรี เขียว · อื่น ๆ ชมพู) ≤ 2 บรรทัด
 *   แถวกลาง = Badge "สูงสุด ฿150"/"ทุกขนส่ง" (แดง/เขียว) + Badge "ใช้ที่เว็บ Charmiss" (ชมพู) · ขวาสุด = ไอคอน > 24 เทา (ไม่มีข้อความ)
 *   แถวล่างเต็มความกว้าง บรรทัดเดียว: "ขั้นต่ำ ฿599" (12/Medium dark) หรือช่องทางใช้ | "ใช้ได้ถึง 31 ม.ค." 12 เทา (≤ 3 วัน = 12/Semi ชมพู) (เจ้าของ 2026-12-14)
 * ใช้แล้ว/หมดอายุ = ไม่มีปุ่ม · ตราประทับวงกลมเอียงชิดขวา (หมดอายุ = ขาวดำจาง)
 * แตะทั้งใบ → หน้ารายละเอียดคูปอง (/wallet/coupons/:id) ซึ่งมีปุ่มใช้จริง — "ดูรายละเอียด" บนตั๋วจึงเป็นป้ายในลิงก์ ไม่ใช่ปุ่มซ้อน
 * ข้อจำกัด: ไม่มีปุ่ม "เก็บ" เพราะคูปองในแอปนี้อยู่ในบัญชีแล้วทุกใบ
 */
/** ช่องสี่เหลี่ยมจัตุรัส 64 r-12 ของคูปอง — รูปคูปอง หรือพื้นอ่อน + ไอคอน 32 สีตามประเภท · ใช้ทั้งต้นขั้วตั๋วและหัวหน้ารายละเอียดคูปอง (เจ้าของ 2026-12-14) */
export function CouponTile(props: { coupon: Coupon }) {
  const tone = () => couponTone(props.coupon);
  return (
    <Show
      when={props.coupon.image}
      fallback={
        <span class={cn("flex size-16 shrink-0 items-center justify-center rounded-xl", tone() === "discount" ? "bg-error-surface text-error" : tone() === "shipping" ? "bg-success-surface text-success" : "bg-primary-surface text-primary")}>
          <Show when={tone() === "shipping"} fallback={tone() === "discount" ? <IconSale size={32} /> : <IconTicket size={32} />}>
            <CouponTruckIcon class="size-8" />
          </Show>
        </span>
      }
    >
      <img src={props.coupon.image} alt="" class="size-16 shrink-0 rounded-xl object-cover" />
    </Show>
  );
}

/** ป้ายคูปอง: เพดาน (แดง/เขียวตามประเภท) + "ใช้ที่เว็บ Charmiss" (ชมพู) คู่กัน ไม่พอ = ขึ้นบรรทัดใหม่ (เจ้าของ 2026-12-14) · ใช้ทั้งตั๋วและหน้ารายละเอียด
 *  status (หน้ารายละเอียด) = ป้ายเทา "ใช้แล้ว"/"หมดอายุ" นำหน้า */
export function CouponBadges(props: { coupon: Coupon; status?: string }) {
  const { t } = useI18n();
  const cap = () => couponAmount(props.coupon, t).cap;
  const tone = () => couponTone(props.coupon);
  return (
    <Show when={props.status || cap() || props.coupon.channel === "web"}>
      <div class="flex flex-wrap gap-1">
        <Show when={props.status}>
          <Badge tone="gray">{props.status}</Badge>
        </Show>
        <Show when={cap()}>
          <Badge tone={tone() === "shipping" ? "success" : tone() === "discount" ? "error" : "primary"}>{cap()}</Badge>
        </Show>
        <Show when={props.coupon.channel === "web"}>
          <Badge tone="primary">{t("coupon.use_at_web")}</Badge>
        </Show>
      </div>
    </Show>
  );
}

/** สีชื่อคูปองตามประเภท: ส่วนลด แดง · ส่งฟรี เขียว · อื่น ๆ ชมพู */
export const couponToneText = (c: Coupon) => {
  const tone = couponTone(c);
  return tone === "discount" ? "text-error" : tone === "shipping" ? "text-success" : "text-primary";
};

export function FigmaCouponCard(props: { coupon: Coupon; href: string }) {
  const { t } = useI18n();
  const c = () => props.coupon;
  const amount = () => couponAmount(c(), t);
  const title = () => couponTitle(c(), t);
  const terms = () => couponTerms(c());
  const expiry = () => couponExpiryNote(c().expires_at, t);
  const tone = () => couponTone(c());
  const toneText = () => couponToneText(c());
  /** บรรทัดล่างซ้าย: ขั้นต่ำ (คูปองเว็บ) · ช่องทางใช้ (คูปองช่องทางอื่น) */
  const lead = () => (terms() ? couponMinLabel(terms()!, t) : c().channel === "web" ? "" : couponChannelLabel(c(), t));
  const stamp = () => (c().status === "used" ? t("coupon.stamp_used") : c().status === "expired" ? t("coupon.stamp_expired_short") : "");

  return (
    <A
      href={props.href}
      aria-label={`${title()}${amount().cap ? ` ${amount().cap}` : ""} ${lead()} ${expiry().text}`}
      class={cn("relative block h-[104px] w-full min-w-0", c().status === "expired" && "opacity-70 grayscale", c().status === "used" && "opacity-60")}
      style={{ "--stub": "104px" }}
    >
      {/* รูปทรงตั๋ว: พื้นขาว มุม 16 + รอยเว้า (mask) · เงาวาดผ่าน filter ของชั้นนอก เพื่อให้เงาตามรอยเว้า */}
      <div aria-hidden="true" class="pointer-events-none absolute inset-0 drop-shadow-card">
        <div class="size-full rounded-2xl bg-white" style={{ "-webkit-mask": TICKET_MASK, mask: TICKET_MASK }} />
      </div>
      {/* ต้นขั้ว = สี่เหลี่ยมจัตุรัส 104×104 (กว้างเท่าความสูงตั๋ว) · ช่องใน 64 r-12 เสมอ (เจ้าของ 2026-12-14) — รูปคูปอง หรือไม่มีรูป = พื้นอ่อน + ไอคอน 32 สีเดียวกัน (DSL ของเรา: ส่วนลด แดง % · ส่งฟรี เขียว รถ · อื่น ๆ ชมพู ตั๋ว) */}
      <div class="absolute inset-y-0 left-0 flex w-[104px] items-center justify-center">
        <CouponTile coupon={c()} />
      </div>
      {/* เส้นประ = เส้นขอบ token stroke (ไม่ใช้รูปเส้นของ ecom) */}
      <span aria-hidden="true" class="absolute bottom-2 left-[104px] top-2 border-l border-dashed border-stroke" />
      {/* แถว 1: ชื่อคูปอง = ชื่อเดียวกับหัวข้อหน้ารายละเอียด (couponTitle · เจ้าของ 2026-12-14) 16/Semi สีตามประเภท ยาวได้ 2 บรรทัด
       * แถว 2: ป้ายเพดาน + ป้าย "ใช้ที่เว็บ Charmiss" · แถว 3 เต็มความกว้าง บรรทัดเดียว: ขั้นต่ำ/ช่องทาง | วันหมดอายุ */}
      <div class={cn("absolute inset-y-0 left-[104px] right-0 flex flex-col justify-center gap-1 pl-4 max-[359px]:pl-2", stamp() ? "pr-20" : "pr-10 max-[359px]:pr-6")}>
        <p class={cn("line-clamp-2 text-16 font-semibold max-[359px]:text-14", toneText())}>{title()}</p>
        <CouponBadges coupon={c()} />
        <p class="truncate text-12">
          <Show when={lead()}>
            <span class="font-medium text-dark">{lead()}</span>
            <span class="mx-1 inline-block h-3 w-px bg-stroke align-middle" aria-hidden="true" />
          </Show>
          <span class={expiry().urgent && c().status === "available" ? "font-semibold text-primary" : "text-gray"}>{expiry().text}</span>
        </p>
      </div>
      {/* พร้อมใช้: ไอคอน > ชิดขวา กึ่งกลางแนวตั้ง (แทนปุ่ม "ดูรายละเอียด" · เจ้าของ 2026-12-14) · จอแคบกว่า 360 = 16 ชิดขวา 4 ให้บรรทัดขั้นต่ำ|วันหมดอายุไม่ถูกตัด — แตะทั้งใบไปหน้ารายละเอียด */}
      <Show when={!stamp()}>
        <IconChevronRight size={24} aria-hidden="true" class="absolute right-3 top-1/2 -translate-y-1/2 text-gray max-[359px]:right-1 max-[359px]:!size-4" />
      </Show>
      {/* ใช้แล้ว/หมดอายุ: ตราประทับวงกลมเอียงชิดขวา กึ่งกลางแนวตั้ง */}
      <Show when={stamp()}>
        <span class="absolute right-4 top-1/2 flex size-16 -translate-y-1/2 -rotate-12 items-center justify-center rounded-full border-2 border-gray bg-white p-1 text-center text-12 font-semibold text-gray">{stamp()}</span>
      </Show>
    </A>
  );
}
