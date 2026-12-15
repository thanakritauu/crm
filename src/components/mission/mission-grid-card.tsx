import { A } from "@solidjs/router";
import { Show } from "solid-js";
import { CoverImage } from "~/components/ui/cover-image";
import { Progress } from "~/components/ui/progress";
import type { Mission } from "~/mocks/missions";
import { useI18n } from "~/lib/i18n";
import { usePartnerPath } from "~/lib/theme";
import { cn, formatNumber } from "~/lib/utils";
import { isCoinWallet, missionTrack } from "./mission-status";
import { CoinIcon } from "./coin-icon";
import { cardClass } from "~/components/ui/card";

/**
 * การ์ดภารกิจแบบ grid 2 คอลัมน์ในหน้า /mission · หน้าแรกใช้การ์ดนี้ด้วย (MissionShortcutList · เจ้าของ 2026-12-15: การ์ดภารกิจหน้าแรกกับหน้าภารกิจแบบเดียวกัน)
 * การ์ด rounded-2xl bg-white shadow-card — ภาพสี่เหลี่ยมจัตุรัส
 * ป้าย track มุมซ้ายบน 12/Semi, เนื้อหา p-2 min-h-[80px] ชื่อ 14/Semi สูงสุด 2 บรรทัด · รายละเอียด 12 สีเทา 1 บรรทัด
 * ภารกิจหมดเวลา: overlay กลางภาพ (SkeltonImageCanUseBase64 state="expired")
 */
export function MissionGridCard(props: { mission: Mission; class?: string }) {
  const { t } = useI18n();
  const to = usePartnerPath();
  const m = () => props.mission;
  const track = () => missionTrack(m());
  return (
    <A
      href={to(`missions/${m().id}`)}
      class={cn(cardClass, "flex flex-col overflow-hidden", props.class)}
    >
      <div class="relative">
        <CoverImage colors={m().cover} src={m().image} label={m().title} class="aspect-square w-full rounded-t-2xl" />
        <Show when={m().status === "expired"}>
          <div class="absolute inset-0 flex items-center justify-center rounded-t-2xl bg-black/55 px-4 text-center text-14 font-semibold text-white">
            {t("common.mission_timeout")}
          </div>
        </Show>
        <Show when={track()}>
          {(tr) => (
            <h2 class={cn("absolute top-0 rounded-r-lg rounded-tl-2xl px-2 py-1 text-12 font-medium text-white", tr().class)}>
              {t(tr().key)}
            </h2>
          )}
        </Show>
      </div>
      <div class="flex min-h-[80px] flex-1 flex-col justify-between p-2">
        <div>
          {/* ชื่อสูงสุด 2 บรรทัด · รายละเอียด 1 บรรทัด (เกินตัด …) */}
          <h2 class="line-clamp-2 break-words text-left text-14 font-semibold text-dark">{m().title}</h2>
          <p class="line-clamp-1 break-all text-left text-12 font-normal text-gray">{m().subtitle}</p>
        </div>
        {/* ภารกิจสะสมคอยน์แบบมีเป้า: แถบ + "2/5 ครั้ง" · แบบไม่มีเป้า: "สะสมได้ไม่จำกัดครั้ง" (ไม่มีแถบ) — ให้การ์ดสองแบบต่างกัน (2026-11-25) */}
        <Show when={m().target > 1}>
          <div class="mt-2 flex items-center gap-2">
            <div class="min-w-0 flex-1">
              <Progress value={m().progress} max={m().target} showLabel={m().type !== "coin"} />
            </div>
            <Show when={m().type === "coin"}>
              <span class="shrink-0 text-12 font-semibold text-dark">{t("club.times_progress", { progress: m().progress, target: m().target })}</span>
            </Show>
          </div>
        </Show>
        <Show when={isCoinWallet(m())}>
          {/* ขนาด/น้ำหนัก/สีเท่า "2/5 ครั้ง" (12/Semibold ตัวดำ · 2026-11-27) */}
          <p class="mt-2 text-12 font-semibold text-dark">{t("club.unlimited_times")}</p>
        </Show>
        {/* คอยน์: ภารกิจสะสมคอยน์ = "สะสมแล้ว X คอยน์" ของภารกิจนั้น (แยกจากยอดรวม — ไม่มี + เพราะไม่ใช่รางวัล) · ภารกิจอื่น = คอยน์ที่จะได้เมื่อสำเร็จ · ขนาดเท่าราคา "ใช้ X คะแนน" ในการ์ดรางวัล (ไอคอน 16 · 14/Medium) */}
        <Show
          when={m().type === "coin"}
          fallback={
            <Show when={m().reward_coins > 0}>
              <p class="mt-2 flex items-center gap-1 text-14 font-medium text-teriary-text">
                <CoinIcon size={16} />
                {t("club.mission_reward_coins", { coins: m().reward_coins })}
              </p>
            </Show>
          }
        >
          <p class="mt-2 flex items-center gap-1 text-14 font-medium text-teriary-text">
            <CoinIcon size={16} />
            {t("club.mission_collected_coins", { coins: formatNumber(m().coin_balance ?? 0) })}
          </p>
        </Show>
      </div>
    </A>
  );
}
