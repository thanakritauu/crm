import { For, Show } from "solid-js";
import { FigmaCouponCard } from "~/components/figma/coupon-card";
import { IconTicket } from "~/components/ui/icons";
import { EmptyData } from "~/components/ui/empty-data";
import { useI18n } from "~/lib/i18n";
import { session } from "~/lib/session";
import { usePartnerPath } from "~/lib/theme";

/**
 * เนื้อหา "คูปองของฉัน" — หน้าเดี่ยว /wallet/coupons (2026-12-02 · เดิมเป็นแท็บในหน้าสิทธิพิเศษ) · รวมคูปองที่ได้ฟรี
 * ไม่มีตัวเรียง/ตัวกรองแล้ว (2026-12-02 — เดิม "เรียงลำดับโดย" ซึ่งจริงๆ เป็นตัวกรอง · คูปองต่อคนมีไม่กี่ใบ)
 * ลำดับอัตโนมัติ: พร้อมใช้ก่อน เรียงวันหมดอายุใกล้สุดก่อน (ใบที่ควรรีบใช้อยู่บน) → ใช้แล้ว/หมดอายุ (ล่าสุดก่อน)
 * การ์ดคูปอง 2 คอลัมน์ → /wallet/coupons/:id
 */
export function MyCoupons() {
  const { t } = useI18n();
  const to = usePartnerPath();
  const list = () => {
    const all = session.myCoupons;
    const ready = all.filter((c) => c.status === "available").sort((a, b) => a.expires_at.localeCompare(b.expires_at));
    const done = all.filter((c) => c.status !== "available").sort((a, b) => b.expires_at.localeCompare(a.expires_at));
    return [...ready, ...done];
  };
  return (
    <div class="flex flex-col gap-4 p-4">
      <Show
        when={list().length}
        fallback={
          <div class="pt-12">
            <EmptyData icon={IconTicket} title={t("core.no_coupons_yet")} description={t("core.no_coupons_desc")} action={{ label: t("core.redeem_coupon_cta"), href: to("rewards/points-to-coupon") }} />
          </div>
        }
      >
        <div class="grid grid-cols-2 gap-4">
          <For each={list()}>{(c) => <FigmaCouponCard coupon={c} href={to(`wallet/coupons/${c.id}`)} />}</For>
        </div>
      </Show>
    </div>
  );
}
