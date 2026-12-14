import { A } from "@solidjs/router";
import { For, Show } from "solid-js";
import { cardClass } from "~/components/ui/card";
import { CoverImage } from "~/components/ui/cover-image";
import { Progress } from "~/components/ui/progress";
import { useI18n } from "~/lib/i18n";
import { usePartnerPath } from "~/lib/theme";
import { cn } from "~/lib/utils";
import type { Mission } from "~/mocks/missions";
import { isCoinWallet, missionTrack } from "./mission-status";
import { PlatformIcon } from "~/components/platform/platform-icon";
import { platformService } from "~/services/platform-service";
import { CONNECT_MISSION_POINTS, connectMission } from "~/services/connect-mission";
import { UnitIcon } from "~/components/ui/unit-icon";
import { IconCheckCircle } from "~/components/ui/icons";

/**
 * ทางลัดภารกิจที่กำลังทำ (หน้าแรก ใต้เมนูทางลัด · ตาม production club.charmiss.co/charmiss/home · 2026-12-01)
 * production: การ์ดขาว มุม 16 สูง 125 padding 16 · รูป 93 มุม 16 ซ้าย · ชื่อ 14/Semi 1 บรรทัด · รายละเอียด 12 เทา 1 บรรทัด · แถบความคืบหน้า + "0/1"
 * ที่นี่: padding 8 · รูป 80 มุม 8 (ฐาน 8 · มุมซ้อนตาม DSL) · ตัวเลขความคืบหน้าสีดำ (DSL) · หลายภารกิจ = เลื่อนแนวนอน การ์ดกว้าง 100% − 16 (เห็นใบถัดไป ~24px พอรู้ว่าเลื่อนได้ · ชิดซ้ายเมื่อเลื่อน) · ภารกิจเดียว = เต็มกว้าง
 * แสดงเฉพาะเมื่อมีภารกิจ "กำลังทำ" (ไม่มี = ไม่แสดงอะไร)
 */
export function MissionShortcutCard(props: { mission: Mission; class?: string }) {
  const { t } = useI18n();
  const to = usePartnerPath();
  const m = () => props.mission;
  return (
    // ป้ายสถานะมุมซ้ายบนของการ์ด แบบเดียวกับการ์ดหน้าภารกิจ (MissionGridCard) · เว้นด้านบน 32 ให้ป้ายไม่ทับรูป
    // padding 8 (เดิม 16) · มุมรูป 8 = มุมการ์ด 16 − padding 8 (มุมซ้อนกันตาม DSL · 2026-12-01)
    <A href={to(`missions/${m().id}`)} class={cn(cardClass, "relative flex items-center gap-4 p-2", missionTrack(m()) && "pt-8", props.class)}>
      <Show when={missionTrack(m())}>
        {(tr) => <span class={cn("absolute left-0 top-0 rounded-r-lg rounded-tl-2xl px-2 py-1 text-12 font-medium text-white", tr().class)}>{t(tr().key)}</span>}
      </Show>
      <CoverImage colors={m().cover} src={m().image} label={m().title} class="size-20 shrink-0 rounded-lg" />
      <div class="flex min-w-0 flex-1 flex-col gap-2">
        <div class="min-w-0">
          <h3 class="line-clamp-1 text-14 font-semibold text-dark">{m().title}</h3>
          <p class="line-clamp-1 text-12 text-gray">{m().subtitle}</p>
        </div>
        {/* ความคืบหน้า: มีเป้า = แถบ + "x/y" (ภารกิจสะสมคอยน์ = "x/y ครั้ง") · สะสมคอยน์ไม่มีเป้า = "สะสมได้ไม่จำกัดครั้ง" */}
        <Show
          when={!isCoinWallet(m())}
          fallback={<p class="text-12 font-semibold text-dark">{t("club.unlimited_times")}</p>}
        >
          <div class="flex items-center gap-2">
            <div class="min-w-0 flex-1">
              <Progress value={m().progress} max={Math.max(1, m().target)} showLabel={m().type !== "coin"} />
            </div>
            <Show when={m().type === "coin"}>
              <span class="shrink-0 text-12 font-semibold text-dark">{t("club.times_progress", { progress: m().progress, target: m().target })}</span>
            </Show>
          </div>
        </Show>
      </div>
    </A>
  );
}

/** บรรทัดล่างของการ์ดภารกิจสำคัญ: ยังไม่สำเร็จ = "+10 คะแนน" ชมพู + P (DSL บทบาทสี) · สำเร็จแล้ว = ✓ "สำเร็จ" เขียว (เขียว = สำเร็จ · เจ้าของ 2026-12-14) */
function ConnectMissionReward(props: { class?: string }) {
  const { t } = useI18n();
  return (
    <Show
      when={connectMission.done()}
      fallback={
        <p class={cn("flex items-center gap-1 text-14 font-medium text-primary", props.class)}>
          <UnitIcon unit="points" size={16} />+{CONNECT_MISSION_POINTS} {t("common.points")}
        </p>
      }
    >
      <p class={cn("flex items-center gap-1 text-14 font-medium text-success", props.class)}>
        <IconCheckCircle size={16} />
        {t("common.success")}
      </p>
    </Show>
  );
}

/**
 * การ์ดภารกิจสำคัญ "เชื่อมต่อแพลตฟอร์มออนไลน์ 1 แพลตฟอร์ม รับ 10 คะแนน" (2026-12-01 · คะแนนแทนคอยน์ 2026-12-02)
 * หน้าตาเดียวกับการ์ดภารกิจ · ป้ายแดง "ภารกิจสำคัญ" (DSL ป้ายเด่น = แดง) · รูป = โลโก้ 4 แพลตฟอร์มบนพื้นม่วงอ่อน · กด → หน้าเชื่อมต่อแพลตฟอร์ม
 */
export function ConnectMissionCard(props: { class?: string }) {
  const { t } = useI18n();
  const to = usePartnerPath();
  const platforms = () => platformService.list().filter((p) => p.is_enabled).slice(0, 4);
  return (
    <A href={to("profile/platforms")} class={cn(cardClass, "relative flex items-center gap-4 p-2 pt-8", props.class)}>
      <span class="absolute left-0 top-0 rounded-r-lg rounded-tl-2xl bg-error px-2 py-1 text-12 font-medium text-white">{t("mission.important_badge")}</span>
      <span class="grid size-20 shrink-0 grid-cols-2 gap-1 rounded-lg bg-secondary-surface p-2">
        <For each={platforms()}>{(p) => <PlatformIcon platform={p} class="rounded-lg" />}</For>
      </span>
      <div class="flex min-w-0 flex-1 flex-col gap-2">
        <div class="min-w-0">
          <h3 class="line-clamp-1 text-14 font-semibold text-dark">{t("mission.connect_title")}</h3>
          <p class="line-clamp-1 text-12 text-gray">{t("mission.connect_desc", { points: CONNECT_MISSION_POINTS })}</p>
        </div>
        <ConnectMissionReward />
      </div>
    </A>
  );
}

/** รายการภารกิจที่กำลังทำ — ภารกิจสำคัญ (เชื่อมต่อแพลตฟอร์ม) แสดงทุกคนเสมอ (เจ้าของ 2026-12-14): ยังไม่สำเร็จ = หน้าสุด · สำเร็จแล้ว = ท้ายสุด · 1 ใบ = เต็มกว้าง · หลายใบ = เลื่อนแนวนอน (snap) เห็นใบถัดไป · คอลัมน์ ≥ 560 เห็นทีละ 2 ใบ */
export function MissionShortcutList(props: { missions: Mission[] }) {
  const pending = () => connectMission.visible();
  const many = () => props.missions.length > 0;
  const itemClass = () => cn(many() && "w-[calc(100%-16px)] shrink-0 snap-start scroll-ml-4 frame-md:w-[calc(50%-12px)]");
  return (
    <>
            {/* py-2 เผื่อเงาการ์ดไม่ถูกตัด · -my-2 หักออก ให้ระยะหัวข้อ→การ์ด = 8 เท่าส่วนอื่น (DSL 2026-12-01) */}
      <div class={cn(many() && "hide-scrollbar -mx-4 -my-2 flex snap-x snap-mandatory gap-2 overflow-x-auto px-4 py-2")}>
        <Show when={pending()}>
          <ConnectMissionCard class={itemClass()} />
        </Show>
        <For each={props.missions}>{(m) => <MissionShortcutCard mission={m} class={itemClass()} />}</For>
        <Show when={!pending()}>
          <ConnectMissionCard class={itemClass()} />
        </Show>
      </div>
    </>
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
        <ConnectMissionReward class="mt-2" />
      </div>
    </A>
  );
}
