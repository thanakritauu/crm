import { A } from "@solidjs/router";
import { createMemo, createSignal, For, onMount, Show } from "solid-js";
import { BottomNav, BottomNavSpacer } from "~/components/layout/bottom-nav";
import { PageHeader } from "~/components/layout/page-header";
import { BalanceBar } from "~/components/ui/balance-bar";
import { CoinIcon } from "~/components/mission/coin-icon";
import { MissionGridCard } from "~/components/mission/mission-grid-card";
import { ConnectMissionGridCard } from "~/components/mission/mission-shortcut-card";
import { connectMission } from "~/services/connect-mission";
import { EmptyData } from "~/components/ui/empty-data";
import { PillTabs, StickyTabBar } from "~/components/ui/pill-tabs";
import { useI18n } from "~/lib/i18n";
import { usePartnerPath } from "~/lib/theme";
import { missionService } from "~/services/mission-service";
import { compareMissions } from "~/components/mission/mission-status";
import { IconMission } from "~/components/ui/icons";
import { cardGridClass } from "~/components/ui/card";

/**
 * /:partner/missions — รายการภารกิจ (แท็บในแถบล่าง — ไม่มีปุ่มย้อนกลับ)
 * ต้นฉบับ: index-9f791726.js (+ tab-slide-64307185.js สำหรับ "ภารกิจสำคัญ")
 * - PageHeader ชมพู (ไม่มียอดคอยน์รวมแล้ว · 2026-12-02 — คอยน์แสดงในแต่ละภารกิจ)
 * - (เอาภารกิจสำคัญออก 2026-11-23) PillTabs ทั้งหมด / กำลังทำ / สำเร็จ อยู่นอกพื้นหัวหน้า
 * - ไม่มี "เรียงลำดับโดย" แล้ว (2026-12-02): ซ้ำกับแท็บสถานะ · ใช้ลำดับเดียวทั้งแอป compareMissions (ยังไม่เริ่ม → กำลังทำ → สำเร็จ → หมดเวลา · ใหม่ล่าสุดก่อน)
 * - grid การ์ด col-span-6 · การ์ดแรก = ภารกิจสำคัญ "เชื่อมต่อแพลตฟอร์ม" (การ์ด grid ขนาดเดียวกับการ์ดอื่น · เจ้าของ 2026-12-04) เฉพาะแท็บทั้งหมด + ยังไม่ได้ทำ (เจ้าของขอ 2026-12-02)
 * Mock: missionService (ข้อมูลจาก src/mocks/missions.ts + ความคืบหน้าใน store)
 */
type TabType = 1 | 2 | 3;


export default function MissionList() {
  const { t } = useI18n();
  const to = usePartnerPath();
  const [tab, setTab] = createSignal<TabType>(1);
  onMount(() => {
    missionService.restore();
    connectMission.restore();
  });

  const items = createMemo(() => {
    let list = missionService.list();
    // ต้นฉบับ: type 2 = เข้าร่วมแล้วแต่ยังไม่สำเร็จ, type 3 = สำเร็จ
    if (tab() === 2) list = list.filter((m) => m.status === "in_progress");
    if (tab() === 3) list = list.filter((m) => m.status === "completed");
    // ลำดับเดียวทั้งแอป: ยังไม่ได้เริ่ม · กำลังทำ · สำเร็จ · หมดเวลา (ตัดสินใจ 2026-11-25) แล้วใหม่ล่าสุดในกลุ่มเดียวกัน
    return [...list].sort(compareMissions);
  });

  return (
    <div class="img-background min-h-screen bg-white bg-cover bg-center">
      <PageHeader
        tone="primary"
        hideBack
        title={t("mission.mission")}
        right={
          // ทางเข้าประวัติคอยน์ = แคปซูลขาวมุมขวาบน แบบปุ่มเชื่อมต่อแพลตฟอร์ม (หน้าแรก) / คูปองของฉัน (สิทธิพิเศษ) · ไอคอน C 16 + "ดูประวัติคอยน์" 12/Medium (เจ้าของ 2026-12-04 · เดิมแถบขาวเต็มกว้าง)
          <A
            href={to("wallet/coins-history")}
            class="flex h-8 shrink-0 items-center gap-1 rounded-full bg-white px-2 text-12 font-medium text-dark shadow-card"
          >
            <CoinIcon size={16} />
            <span>{t("club.view_coins_history")}</span>
          </A>
        }
      />

      {/* แท็บสถานะ — อยู่นอกพื้นหัวหน้า · ยึดติดขอบบนเมื่อเลื่อน (StickyTabBar · DSL 2026-12-02) */}
      <StickyTabBar class="pt-4">
        <PillTabs
          value={tab()}
          onChange={setTab}
          items={[
            { value: 1, label: t("common.all") },
            { value: 2, label: t("common.in_progress") },
            { value: 3, label: t("common.success") },
          ]}
        />
      </StickyTabBar>

      <div class="flex flex-col gap-4 px-4 pb-4 pt-2">

        {/* รายการภารกิจ */}
        <div class={cardGridClass}>
          <Show when={items().length < 1}>
            <div class="col-span-full flex h-full min-h-[300px] items-center justify-center">
              <EmptyData icon={IconMission} title={missionService.list().length ? t("mis.no_match") : t("mis.no_missions")} />
            </div>
          </Show>
          {/* ภารกิจสำคัญอยู่การ์ดแรก (ยังไม่สำเร็จ = แท็บทั้งหมดเท่านั้น · เชื่อมแล้ว/รับแล้ว = หายไป) */}
          <Show when={tab() === 1 && connectMission.visible()}>
            <ConnectMissionGridCard />
          </Show>
          <For each={items()}>{(m) => <MissionGridCard mission={m} />}</For>
        </div>
      </div>

      <BottomNavSpacer />
      <BottomNav />
    </div>
  );
}
