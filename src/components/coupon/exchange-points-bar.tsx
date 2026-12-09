import { A } from "@solidjs/router";
import { IconChevronRight, IconTicket } from "~/components/ui/icons";
import { useI18n } from "~/lib/i18n";
import { usePartnerPath } from "~/lib/theme";
import { cn, formatNumber } from "~/lib/utils";
import { exchangeSettings as cfg } from "~/services/history-service";

/**
 * แบนเนอร์ "แลกคะแนนเป็นคูปองส่วนลด" → /rewards/points-to-coupon
 * บนสุดของรายการสิทธิพิเศษ เต็มกว้าง (ทางเลือก A · เจ้าของ 2026-12-04 — ไม่ใช่การ์ดสินค้า เพราะเลือกจำนวนคะแนนเองได้ ไม่มีราคาตายตัว)
 * พื้นชมพูอ่อน (เรื่องคะแนน = ชมพู) มุม 16 p-4 · วงขาว 40 ไอคอนตั๋ว 24 ชมพู · ชื่อ 14/Semi ดำ + อัตรา/ขั้นต่ำ 12 เทา · ">" 16 ชิดขวา
 */
export function ExchangePointsBar(props: { class?: string }) {
  const { t } = useI18n();
  const to = usePartnerPath();
  return (
    <A href={to("rewards/points-to-coupon")} class={cn("flex items-center gap-2 rounded-2xl bg-primary-surface p-4", props.class)}>
      <span class="flex size-10 shrink-0 items-center justify-center rounded-full bg-white text-primary">
        <IconTicket size={24} />
      </span>
      <span class="flex min-w-0 flex-1 flex-col">
        <span class="text-14 font-semibold text-dark">{t("rw.exchange_card_title")}</span>
        <span class="text-12 text-gray">
          {t("rw.exchange_banner_detail", {
            points: formatNumber(cfg.points_per_unit),
            baht: formatNumber(cfg.discount_per_unit),
            min: formatNumber(cfg.min_points_per_redemption),
          })}
        </span>
      </span>
      <IconChevronRight size={16} class="shrink-0 text-gray" />
    </A>
  );
}

/**
 * แบนเนอร์รูป "แลกคะแนนเป็นคูปองส่วนลด" (รูปจากเจ้าของ 2026-12-09) → /rewards/points-to-coupon
 * ใช้แทนการ์ด ExchangePointsBar ที่หน้าสิทธิพิเศษ (เหนือแท็บ) · รูปเต็มกว้าง สัดส่วนตามรูป · alt = ชื่อการ์ด
 */
export function ExchangePointsBanner(props: { class?: string }) {
  const { t } = useI18n();
  const to = usePartnerPath();
  return (
    <A href={to("rewards/points-to-coupon")} class={cn("block", props.class)}>
      <img src="/images/rewards/exchange-points-banner.png" alt={t("rw.exchange_card_title")} class="block h-auto w-full" />
    </A>
  );
}
