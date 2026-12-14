import { A } from "@solidjs/router";
import { Show } from "solid-js";
import { useI18n } from "~/lib/i18n";
import type { Coupon } from "~/mocks/coupons";
import { CouponDefaultCover } from "~/components/coupon/coupon-default-cover";
import { Badge } from "~/components/ui/badge";
import { couponChannelLabel } from "~/lib/coupon-channel";
import { couponAmount, couponExpiryNote, couponMinLabel, couponTerms } from "~/lib/coupon-text";

/**
 * การ์ดคูปอง (Figma My Coupon 583:1753)
 * รูป h-[160px] rounded-t-2xl · shadow-card (เงาแบบเดียวทั้งเว็บ) · เส้นประด้านบนส่วนชื่อ · ชื่อ 14/600 Text/Black สูงสุด 2 บรรทัด เกินตัด … (สูง 2 บรรทัดเสมอ การ์ดจึงเท่ากัน)
 * ป้ายมุมซ้ายบนของรูป: คูปองเว็บ = ประเภท "ส่วนลด" / "ส่งฟรี" (ชิป "เว็บ Charmiss" บอกช่องทางแล้ว · 2026-12-14) · ช่องทางอื่น = ช่องทางใช้ (เว็บ Charmiss / Shopee / Lazada / TikTok Shop / หน้าร้าน / ร้านพาร์ทเนอร์ · 2026-12-14)
 * ส่วนล่าง 2 บรรทัดแบบตั๋วคูปองของเว็บ Charmiss (2026-12-14):
 *   คูปองเว็บ = "ขั้นต่ำ ฿599" / "ไม่มีขั้นต่ำ" · ช่องทางอื่น = ชื่อคูปอง
 *   บรรทัด 2 = "ใช้ได้ถึง 31 ม.ค." · เหลือ ≤ 3 วัน = "เหลือ 2 วัน" / "หมดอายุวันนี้" สีชมพู
 * รอยเว้า 2 ข้างตรงรอยต่อ (Subtract 8x16) · ใช้แล้ว/หมดอายุ: ทับรูปด้วยแถบมืด + ข้อความ
 */
export function FigmaCouponCard(props: { coupon: Coupon; href: string }) {
  const { t } = useI18n();
  const c = () => props.coupon;
  const overlay = () => (c().status === "used" ? t("coupon.stamp_used") : c().status === "expired" ? t("coupon.stamp_expired") : "");
  const amount = () => couponAmount(c(), t);
  const terms = () => couponTerms(c());
  const expiry = () => couponExpiryNote(c().expires_at, t);
  return (
    <A href={props.href} class="relative block min-w-0">
      {/* เงาการ์ดแบบเดียวทั้งเว็บ = shadow-card (เดิม drop-shadow ตามรอยบาก · 2026-12-02) */}
      <div class="rounded-2xl shadow-card">
        <div class="relative aspect-square overflow-hidden rounded-t-2xl bg-white">
          {/* ไม่มีรูป = ภาพปกเริ่มต้นของระบบ (ไอคอนตั๋ว + มูลค่าส่วนลด · 2026-11-27) */}
          <Show when={c().image} fallback={<CouponDefaultCover amount={amount().amount} cap={amount().cap} class="h-full w-full" />}>
            <img src={c().image} alt="" class="h-full w-full object-cover" />
          </Show>
          {/* ป้ายช่องทางอย่างเดียว — กลุ่มผู้ใช้ (ใหม่/เก่า/tier) เป็นกติกาการแจก ไม่แสดงในคูปองที่ได้มาแล้ว (2026-12-14) */}
          <Badge class="absolute left-2 top-2 max-w-[calc(100%-16px)] truncate">
            {terms() ? t(terms()!.kind === "shipping" ? "coupon.free_shipping" : "coupon.badge_discount") : couponChannelLabel(c(), t)}
          </Badge>
          <Show when={overlay()}>
            <div class="absolute inset-0 flex items-center justify-center bg-black/50">
              <span class="text-14 font-semibold text-white">{overlay()}</span>
            </div>
          </Show>
        </div>
        <div class="relative rounded-b-2xl border-t border-dashed border-stroke bg-white p-2">
          {/* รอยบากซ้าย/ขวาที่เส้นประ — อิงขอบบนของส่วนข้อความ (รูปเป็น 1:1 ความสูงจึงเปลี่ยนตามความกว้าง) */}
          <img src="/images/figma/notch-left.svg" alt="" width="16" height="8" class="absolute left-[-4px] top-[-4px] -rotate-90" />
          <img src="/images/figma/notch-left.svg" alt="" width="16" height="8" class="absolute right-[-4px] top-[-4px] rotate-90" />
          <p class="truncate text-left text-14 font-semibold text-dark">{terms() ? couponMinLabel(terms()!, t) : c().title}</p>
          <p class={`truncate text-left text-12 ${expiry().urgent && c().status === "available" ? "font-semibold text-primary" : "text-gray"}`}>{expiry().text}</p>
        </div>
      </div>
    </A>
  );
}
