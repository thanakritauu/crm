import { useNavigate } from "@solidjs/router";
import { createSignal, For, onCleanup, onMount, Show } from "solid-js";
import { ActivityEmpty } from "~/components/history/activity-row";
import { Badge } from "~/components/ui/badge";
import { CoverImage } from "~/components/ui/cover-image";
import { IconGift } from "~/components/ui/icons";
import { useI18n } from "~/lib/i18n";
import { session } from "~/lib/session";
import { usePartnerPath } from "~/lib/theme";
import { cn, formatDate, formatNumber } from "~/lib/utils";
import { redeemCover, type RedeemRecord } from "~/mocks/history";
import { privilegeService, REDEEM_STATUS } from "~/services/privilege-service";
import { historyService, restoreExchangeState } from "~/services/history-service";

/**
 * รายการประวัติการแลก — แท็บ "ประวัติการแลก" ในเมนูสิทธิพิเศษ (/rewards?type=history · 2026-12-02)
 * เดิมเป็นหน้า /wallet/redemptions (ตอนนี้ส่งต่อมาที่แท็บนี้)
 * แบบรายการ (เจ้าของเลือก 2026-12-02 · เดิมการ์ด ImageRowCard): ของที่แลกแล้วไม่ต้องชวนกด → อ่านไล่เร็ว เห็นได้ ~7–8 รายการ/จอ ไม่สับสนกับแท็บสิทธิพิเศษ
 *   แถวเต็มกว้าง p-4 + เส้นคั่นล่าง (แบบหน้าแจ้งเตือน) · รูปสินค้า 56 มุม 8 แทนไอคอนวงกลม (ให้ต่างจากแจ้งเตือน)
 *   ชื่อ 14/Medium ≤ 2 บรรทัด | -X ชิดขวา 14/Semi แดง (คืนคะแนน = เทาขีดฆ่า) → วันที่ 12 เทา → ป้ายสถานะ (บรรทัดของตัวเอง — ป้ายยาวไม่บีบวันที่ · จัดส่งเดินเองตามเวลา) → รายละเอียดการแลก /rewards/:id?redeem=
 */
/** ประวัติการแลก (Figma Reward History 142:1951): รูป (ไม่ทับ "แลกแล้ว" — ทุกรายการในหน้านี้แลกแล้ว · 2026-11-28) + ป้ายสถานะ (จัดส่งเดินเองตามเวลา) */
export function RedemptionList() {
  const { t } = useI18n();
  const to = usePartnerPath();
  const navigate = useNavigate();
  const [now, setNow] = createSignal(Date.now());
  onMount(() => {
    restoreExchangeState();
    const timer = setInterval(() => setNow(Date.now()), 15_000);
    onCleanup(() => clearInterval(timer));
  });
  // รวมคูปองที่แลกจากคะแนน (แลกคะแนนเป็นคูปอง) ด้วย — เดิมอ่านแค่ session.redeemHistory รายการแลกคูปองส่วนลดไม่ขึ้นในประวัติ (2026-12-11)
  const items = () => historyService.redeemed();
  const coverOf = (h: RedeemRecord) => (h.privilege_id ? privilegeService.get(h.privilege_id) : undefined);
  return (
    <div class="pb-4">
      <Show when={items().length} fallback={<ActivityEmpty icon={IconGift} title={t("priv.no_history")} description={t("priv.no_history_desc")} action={{ label: t("priv.go_redeem"), href: to("rewards") }} />}>
        <ul class="flex flex-col">
          <For each={items()}>
            {(h) => {
              const st = () => REDEEM_STATUS[privilegeService.redeemStatus(h, now())];
              const p = () => coverOf(h);
              return (
                <li class="border-b border-stroke">
                  <button
                    type="button"
                    disabled={!h.privilege_id && !h.code}
                    // คูปองจากการแลกคะแนน → ไปคูปองของฉัน (คูปองอยู่ที่นั่น)
                    onClick={() => (h.privilege_id ? navigate(to(`rewards/${h.privilege_id}?redeem=${h.id}`)) : h.code && navigate(to("wallet/coupons")))}
                    class="flex w-full items-center gap-4 p-4 text-left active:opacity-70"
                  >
                    {/* รูปสินค้า: ขอบเทา 1px border-stroke มุม 8 (DSL รูปย่อสินค้า เหมือนหน้ายืนยันการแลก · เจ้าของ 2026-12-14) */}
                    <span class="relative size-14 shrink-0 overflow-hidden rounded-lg border border-stroke bg-secondary-surface">
                      {/* รูป: สิทธิพิเศษที่แลก → รูปที่ติดมากับรายการ (รายการตั้งต้น) → ไอคอนของขวัญ */}
                      <Show when={p()?.image ?? h.image} fallback={<IconGift size={24} class="absolute inset-0 m-auto text-secondary" />}>
                        {(src) => <CoverImage colors={p()?.cover ?? redeemCover[h.kind]} src={src()} class="absolute inset-0 size-full" />}
                      </Show>
                    </span>
                    <span class="flex min-w-0 flex-1 flex-col gap-1">
                      {/* ชื่อ | คะแนนที่หักชิดขวา 14/Semi แดง (แบบประวัติคะแนน · เจ้าของ 2026-12-02) · คืนคะแนนแล้ว = เทา ขีดฆ่า */}
                      <span class="flex items-start justify-between gap-2">
                        <span class="line-clamp-2 min-w-0 text-14 font-medium text-dark">{h.name}</span>
                        <span class={cn("shrink-0 whitespace-nowrap text-14 font-semibold", h.status === "cancelled" ? "text-gray line-through" : "text-error")}>
                          -{formatNumber(h.points)}
                        </span>
                      </span>
                      <span class="text-12 text-gray">{formatDate(h.date, true)}</span>
                      <Badge tone={st().tone} class="w-fit">{t(st().key)}</Badge>
                    </span>
                  </button>
                </li>
              );
            }}
          </For>
        </ul>
      </Show>
    </div>
  );
}
