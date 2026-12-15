import { A } from "@solidjs/router";
import { For, Show } from "solid-js";
import { cardClass } from "~/components/ui/card";
import { useI18n } from "~/lib/i18n";
import { usePartnerPath } from "~/lib/theme";
import { cn } from "~/lib/utils";
import type { Mission } from "~/mocks/missions";
import { MissionGridCard } from "./mission-grid-card";
import { PlatformIcon } from "~/components/platform/platform-icon";
import { platformService } from "~/services/platform-service";
import { CONNECT_MISSION_POINTS, connectMission } from "~/services/connect-mission";
import { UnitIcon } from "~/components/ui/unit-icon";

/**
 * ภารกิจที่กำลังทำ หน้าแรก — ใช้การ์ดเดียวกับหน้าภารกิจ (MissionGridCard · ConnectMissionGridCard) (เจ้าของ 2026-12-15 · เดิมการ์ดแนวนอนรูปซ้าย)
 * ภารกิจสำคัญ (เชื่อมต่อแพลตฟอร์ม) หน้าสุดเมื่อยังแสดง · เลื่อนแนวนอนแถวเดียว (snap) กว้างเท่าคอลัมน์ของ grid หน้าภารกิจ แต่แคบลงให้เห็นใบถัดไป
 * มือถือเห็น 2 ใบ + ขอบใบที่ 3 · คอลัมน์ ≥ 560 เห็น 3 ใบ · ≥ 840 เห็น 4 ใบ · การ์ดในแถวสูงเท่ากัน
 */
export function MissionShortcutList(props: { missions: Mission[] }) {
  const important = () => connectMission.visible();
  const item = "w-[calc(50%-20px)] shrink-0 snap-start scroll-ml-4 frame-md:w-[calc(33.333%-16px)] frame-lg:w-[calc(25%-12px)]";
  return (
    <Show when={props.missions.length || important()}>
      {/* py-2 เผื่อเงาการ์ดไม่ถูกตัด · -my-2 หักออก ให้ระยะหัวข้อ→การ์ด = 8 เท่าส่วนอื่น (DSL 2026-12-01) */}
      <div class="hide-scrollbar -mx-4 -my-2 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 py-2">
        <Show when={important()}>
          <ConnectMissionGridCard class={item} />
        </Show>
        <For each={props.missions}>{(m) => <MissionGridCard mission={m} class={item} />}</For>
      </div>
    </Show>
  );
}

/**
 * การ์ดภารกิจสำคัญแบบ grid (หน้าภารกิจ · เจ้าของ 2026-12-04: ต้องเป็นการ์ดใหญ่เหมือนการ์ดอื่น)
 * ขนาด/โครงเดียวกับ MissionGridCard: col-span-6 · รูปจัตุรัส = โลโก้ 4 แพลตฟอร์ม 2×2 บนพื้นม่วงอ่อน · ป้ายแดง "ภารกิจสำคัญ" มุมซ้ายบน
 * ชื่อ 14/Semi 2 บรรทัด · รายละเอียด 12 เทา 1 บรรทัด · "+10 คะแนน" ชมพู + P (14/Medium) → หน้าเชื่อมต่อแพลตฟอร์ม
 */
export function ConnectMissionGridCard(props: { class?: string }) {
  const { t } = useI18n();
  const to = usePartnerPath();
  const platforms = () => platformService.list().filter((p) => p.is_enabled).slice(0, 4);
  return (
    <A href={to("profile/platforms")} class={cn(cardClass, "flex flex-col overflow-hidden", props.class)}>
      <div class="relative">
        <span class="grid aspect-square w-full grid-cols-2 gap-4 rounded-t-2xl bg-secondary-surface p-6">
          <For each={platforms()}>{(p) => <PlatformIcon platform={p} class="size-full rounded-xl" />}</For>
        </span>
        <span class="absolute left-0 top-0 rounded-r-lg rounded-tl-2xl bg-error px-2 py-1 text-12 font-medium text-white">{t("mission.important_badge")}</span>
      </div>
      <div class="flex min-h-[80px] flex-1 flex-col justify-between p-2">
        <div>
          <h3 class="line-clamp-2 break-words text-14 font-semibold text-dark">{t("mission.connect_title")}</h3>
          <p class="line-clamp-1 text-12 text-gray">{t("mission.connect_desc", { points: CONNECT_MISSION_POINTS })}</p>
        </div>
        <p class="mt-2 flex items-center gap-1 text-14 font-medium text-primary">
          <UnitIcon unit="points" size={16} />+{CONNECT_MISSION_POINTS} {t("common.points")}
        </p>
      </div>
    </A>
  );
}
