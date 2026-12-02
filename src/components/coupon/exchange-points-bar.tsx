import { A } from "@solidjs/router";
import { IconChevronRight, IconCoins } from "~/components/ui/icons";
import { useI18n } from "~/lib/i18n";
import { usePartnerPath } from "~/lib/theme";
import { cn } from "~/lib/utils";

/**
 * แถบ "แลกคะแนนเป็นคูปอง" → /rewards/points-to-coupon
 * ใช้บนสุดของแท็บคูปองของฉัน (2026-12-02) และแท็บคูปอง (ซ่อนอยู่) — พื้นชมพูอ่อน (เรื่องคะแนน = ชมพู) มุม 16 · ไอคอนเหรียญชมพู + ชื่อ 14/Semi + ">"
 */
export function ExchangePointsBar(props: { class?: string }) {
  const { t } = useI18n();
  const to = usePartnerPath();
  return (
    <A href={to("rewards/points-to-coupon")} class={cn("flex items-center justify-between gap-2 rounded-2xl bg-primary-surface p-4", props.class)}>
      <span class="flex items-center gap-2 text-14 font-semibold text-dark">
        <IconCoins size={20} class="text-primary" />
        {t("profile.exchange_points_menu")}
      </span>
      <IconChevronRight size={16} class="text-gray" />
    </A>
  );
}
