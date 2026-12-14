import { TabHeader } from "~/components/layout/tab-header";
import { cardClass } from "~/components/ui/card";
import { missionHeaderCard } from "~/prototype/settings";
import { CoinIcon } from "~/components/mission/coin-icon";
import { cn } from "~/lib/utils";
import { createMemo, createSignal, For, Match, onMount, Show, Switch } from "solid-js";
import { BottomNav, BottomNavSpacer } from "~/components/layout/bottom-nav";
import { MissionGridCard } from "~/components/mission/mission-grid-card";
import { ConnectMissionGridCard } from "~/components/mission/mission-shortcut-card";
import { connectMission } from "~/services/connect-mission";
import { EmptyData } from "~/components/ui/empty-data";
import { PillTabs, StickyTabBar } from "~/components/ui/pill-tabs";
import { useI18n } from "~/lib/i18n";
import { usePartnerPath } from "~/lib/theme";
import { missionService } from "~/services/mission-service";
import { compareMissions, isCoinWallet } from "~/components/mission/mission-status";
import { IconChevronRight, IconMission } from "~/components/ui/icons";
import { A } from "@solidjs/router";
import type { JSX } from "solid-js";
import { PlatformIcon } from "~/components/platform/platform-icon";
import { platformService } from "~/services/platform-service";
import { UnitIcon } from "~/components/ui/unit-icon";
import { CONNECT_MISSION_POINTS } from "~/services/connect-mission";
import { CoverImage } from "~/components/ui/cover-image";
import { Progress } from "~/components/ui/progress";
import type { Mission } from "~/mocks/missions";
import { cardGridClass } from "~/components/ui/card";

/**
 * /:partner/missions — รายการภารกิจ (แท็บในแถบล่าง — ไม่มีปุ่มย้อนกลับ)
 * ต้นฉบับ: index-9f791726.js (+ tab-slide-64307185.js สำหรับ "ภารกิจสำคัญ")
 * - TabHeader ชมพู + การ์ดสรุปความคืบหน้า (ไม่มียอดคอยน์รวม · 2026-12-14 — คอยน์แสดงในแต่ละภารกิจ)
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

  const tabItems = () => [
    { value: 1 as TabType, label: t("common.all") },
    { value: 2 as TabType, label: t("common.in_progress") },
    { value: 3 as TabType, label: t("common.success") },
  ];

  // การ์ดหัวหน้าภารกิจ — ลำดับ (เจ้าของ 2026-12-14):
  // 1) ภารกิจสำคัญ = ภารกิจเชื่อมต่อแพลตฟอร์ม — ยังไม่เชื่อม = การ์ดบนสุดเสมอ ไม่ว่าเลือกแบบไหนใน prototype (เจ้าของ 2026-12-14) · เชื่อม/รับแล้ว = ข้ามไปข้อ 2
  // 2) ภารกิจที่กำลังทำ — เฉพาะเมื่อกำลังทำอยู่ภารกิจเดียว
  // 3) ภารกิจใกล้สำเร็จ: กำลังทำ + มีเป้า (target > 1) · สัดส่วนความคืบหน้ามากสุด → เหลือน้อยสุด
  // 4) มีภารกิจแต่ไม่เข้าเงื่อนไข → ไม่มีการ์ด (การ์ดสรุปความคืบหน้าเอาออก · เจ้าของ 2026-12-14)
  // 5) ไม่มีภารกิจใดๆ เลย → การ์ด empty "ยังไม่มีภารกิจในขณะนี้" + รายการว่าง (เจ้าของ 2026-12-14) · prototype ชิป "ไม่มีภารกิจเลย" จำลองได้
  const noMissions = () => missionHeaderCard() === "empty";
  const missionList = () => (noMissions() ? [] : missionService.list());
  // ภารกิจสำคัญแสดงทุกคนเสมอ (เจ้าของ 2026-12-14) — แม้ prototype "ไม่มีภารกิจเลย" (= ไม่มีภารกิจอื่น)
  const connectVisible = () => connectMission.visible();
  const isEmpty = () => missionList().length === 0 && !connectVisible() && !connectMission.done();
  const mode = (k: "important" | "in_progress" | "near_done") => missionHeaderCard() === "auto" || missionHeaderCard() === k;
  const inProgress = createMemo(() => missionList().filter((m) => m.status === "in_progress"));
  const nearDone = createMemo(() =>
    missionList()
      .filter((m) => m.status === "in_progress" && m.target > 1 && m.progress < m.target)
      .sort((a, b) => b.progress / b.target - a.progress / a.target || a.target - a.progress - (b.target - b.progress))[0],
  );


  /** แท็บนี้มีการ์ดภารกิจสำคัญ (ไม่แสดง "ไม่มีภารกิจ") */
  const importantInTab = () => (tab() === 1 ? true : tab() === 3 ? connectMission.done() : false);

  const items = createMemo(() => {
    let list = missionList();
    // ต้นฉบับ: type 2 = เข้าร่วมแล้วแต่ยังไม่สำเร็จ, type 3 = สำเร็จ
    if (tab() === 2) list = list.filter((m) => m.status === "in_progress");
    if (tab() === 3) list = list.filter((m) => m.status === "completed");
    // ลำดับเดียวทั้งแอป: ยังไม่ได้เริ่ม · กำลังทำ · สำเร็จ · หมดเวลา (ตัดสินใจ 2026-11-25) แล้วใหม่ล่าสุดในกลุ่มเดียวกัน
    return [...list].sort(compareMissions);
  });

  return (
    <div class="img-background min-h-screen bg-white bg-cover bg-center">
      {/* หัวหน้าแนว C (tab-header · 2026-12-14): ชื่อหน้า · กระดิ่ง · การ์ดสรุปความคืบหน้า ตำแหน่งเดียวกับการ์ดคะแนนของหน้าอื่น
          ไม่แสดงยอดคอยน์ (เจ้าของ 2026-12-14) · การ์ด: ภารกิจสำคัญ (เชื่อมต่อแพลตฟอร์ม) → กำลังทำ (ภารกิจเดียว) → ใกล้สำเร็จ → ไม่มีการ์ด */}
      <TabHeader
        title={t("mission.mission")}
        actions={
          // แคปซูลขาว "ดูประวัติคอยน์" ซ้ายกระดิ่ง (เจ้าของ 2026-12-14) · ไอคอน C 16 + 12/Medium แบบปุ่มคูปองของฉัน
          <A href={to("wallet/coins-history")} class="flex h-8 shrink-0 items-center gap-1 rounded-full bg-white px-2 text-12 font-medium text-dark shadow-card">
            <CoinIcon size={16} />
            <span>{t("club.view_coins_history")}</span>
          </A>
        }
      >
        {/* prototype เลือกแบบได้ (missionHeaderCard): auto = ตามลำดับ · บังคับแบบไหน = แบบนั้น (กำลังทำ = ภารกิจแรกตามลำดับแอป แม้มีหลายภารกิจ)
            ไม่มีภารกิจเข้าเงื่อนไข = ไม่มีการ์ด (การ์ดสรุปความคืบหน้าเอาออก · เจ้าของ 2026-12-14) */}
        <Switch>
          <Match when={isEmpty()}>
            <EmptyMissionCard />
          </Match>
          {/* ภารกิจสำคัญขึ้นการ์ดบนสุดเสมอเมื่อยังไม่ได้เชื่อมต่อ — ชนะทุกแบบที่เลือกในเมนู prototype (เจ้าของ 2026-12-14) */}
          <Match when={connectVisible()}>
            <ConnectImportantCard />
          </Match>
          <Match when={missionHeaderCard() === "in_progress" ? [...inProgress()].sort(compareMissions)[0] : mode("in_progress") && inProgress().length === 1 && inProgress()[0]}>
            {(m) => <InProgressCard mission={m()} />}
          </Match>
          <Match when={mode("near_done") && nearDone()}>{(m) => <NearDoneCard mission={m()} />}</Match>
        </Switch>
      </TabHeader>

      {/* แท็บสถานะ — อยู่นอกพื้นหัวหน้า · ยึดติดขอบบนเมื่อเลื่อน (StickyTabBar · DSL 2026-12-02) */}
      <StickyTabBar class="pt-4">
        <PillTabs
          value={tab()}
          onChange={setTab}
          items={tabItems()}
        />
      </StickyTabBar>

      <div class="flex flex-col gap-4 px-4 pb-4 pt-2">

        {/* รายการภารกิจ */}
        <div class={cardGridClass}>
          <Show when={items().length < 1 && !importantInTab()}>
            <div class="col-span-full flex h-full min-h-[300px] items-center justify-center">
              <EmptyData icon={IconMission} title={missionList().length ? t("mis.no_match") : t("mis.no_missions")} />
            </div>
          </Show>
          {/* ภารกิจสำคัญแสดงทุกคนเสมอ (เจ้าของ 2026-12-14): ยังไม่สำเร็จ = การ์ดแรกในแท็บทั้งหมด · สำเร็จแล้ว = ท้ายแท็บทั้งหมด + แท็บสำเร็จ */}
          <Show when={tab() === 1 && connectVisible()}>
            <ConnectMissionGridCard />
          </Show>
          <For each={items()}>{(m) => <MissionGridCard mission={m} />}</For>
          <Show when={(tab() === 1 || tab() === 3) && connectMission.done()}>
            <ConnectMissionGridCard />
          </Show>
        </div>
      </div>

      <BottomNavSpacer />
      <BottomNav />
    </div>
  );
}

/**
 * การ์ดภารกิจในหัวหน้าภารกิจ (ช่องการ์ดของ TabHeader) — โครงเดียวกันทุกแบบ:
 * แถวหัวข้อ: ไอคอน 16 + 14/Medium ซ้าย · ">" 16 ขวา (บรรทัดเดียวกับหัวข้อ · เจ้าของ 2026-12-14) · รูป 56 มุม 8 · ชื่อ 14/Semi 2 บรรทัด + บรรทัดล่าง
 */
function HeaderMissionCard(props: { label: string; href: string; media: JSX.Element; title: string; children: JSX.Element }) {
  return (
    <A href={props.href} class={cn(cardClass, "flex flex-col gap-2 p-4 text-left")}>
      <span class="flex items-center gap-1 text-14 font-medium text-dark">
        <IconMission size={16} class="shrink-0 text-primary" />
        <span class="min-w-0 flex-1 truncate">{props.label}</span>
        <IconChevronRight size={16} class="shrink-0 text-gray" />
      </span>
      <span class="flex items-center gap-2">
        {props.media}
        <span class="flex min-w-0 flex-1 flex-col gap-1">
          <span class="line-clamp-2 text-14 font-semibold text-dark">{props.title}</span>
          {props.children}
        </span>
      </span>
    </A>
  );
}

/** ไม่มีภารกิจใดๆ — การ์ดว่าง (ไม่เป็นลิงก์): ไอคอนถ้วยในวงชมพูอ่อน 56 · "ยังไม่มีภารกิจในขณะนี้" 14/Semi · คำอธิบาย 12 เทา */
function EmptyMissionCard() {
  const { t } = useI18n();
  return (
    <div class={cn(cardClass, "flex items-center gap-4 p-4 text-left")}>
      <span class="flex size-14 shrink-0 items-center justify-center rounded-full bg-primary-surface text-primary">
        <IconMission size={24} />
      </span>
      <span class="flex min-w-0 flex-1 flex-col gap-1">
        <span class="text-14 font-semibold text-dark">{t("mis.no_missions")}</span>
        <span class="text-12 text-gray">{t("mis.no_missions_desc")}</span>
      </span>
    </div>
  );
}

/** ภารกิจใกล้สำเร็จ — แถบความคืบหน้า + "อีก N ครั้ง สำเร็จ" */
function NearDoneCard(props: { mission: Mission }) {
  const { t } = useI18n();
  const to = usePartnerPath();
  const m = () => props.mission;
  return (
    <HeaderMissionCard
      label={t("mis.near_done_title")}
      href={to(`missions/${m().id}`)}
      title={m().title}
      media={<CoverImage colors={m().cover} src={m().image} label={m().title} class="size-14 shrink-0 rounded-lg" />}
    >
      <span class="flex items-center gap-2">
        <span class="min-w-0 flex-1">
          <Progress value={m().progress} max={m().target} showLabel={false} />
        </span>
        <span class="shrink-0 text-12 font-semibold text-primary">{t("mis.near_done_left", { n: m().target - m().progress })}</span>
      </span>
    </HeaderMissionCard>
  );
}

/** ภารกิจที่กำลังทำ (มีภารกิจเดียว) — มีเป้า = แถบ + "อีก N ครั้ง สำเร็จ" · สะสมคอยน์ไม่จำกัด = "สะสมได้ไม่จำกัดครั้ง" · อื่นๆ = รายละเอียดสั้น */
function InProgressCard(props: { mission: Mission }) {
  const { t } = useI18n();
  const to = usePartnerPath();
  const m = () => props.mission;
  return (
    <HeaderMissionCard
      label={t("mis.in_progress_title")}
      href={to(`missions/${m().id}`)}
      title={m().title}
      media={<CoverImage colors={m().cover} src={m().image} label={m().title} class="size-14 shrink-0 rounded-lg" />}
    >
      <Switch fallback={<span class="line-clamp-1 text-12 text-gray">{m().subtitle}</span>}>
        <Match when={m().target > 1}>
          <span class="flex items-center gap-2">
            <span class="min-w-0 flex-1">
              <Progress value={m().progress} max={m().target} showLabel={false} />
            </span>
            <span class="shrink-0 text-12 font-semibold text-primary">{t("mis.near_done_left", { n: m().target - m().progress })}</span>
          </span>
        </Match>
        <Match when={isCoinWallet(m())}>
          <span class="text-12 font-semibold text-dark">{t("club.unlimited_times")}</span>
        </Match>
      </Switch>
    </HeaderMissionCard>
  );
}

/** ภารกิจสำคัญ: เชื่อมต่อแพลตฟอร์ม — โลโก้แพลตฟอร์มบนพื้นม่วงอ่อน · "+10 คะแนน" · → หน้าเชื่อมต่อแพลตฟอร์ม (แบบเดียวกับการ์ดในรายการ) */
function ConnectImportantCard() {
  const { t } = useI18n();
  const to = usePartnerPath();
  const platforms = () => platformService.list().filter((p) => p.is_enabled).slice(0, 4);
  return (
    <HeaderMissionCard
      label={t("mission.important_badge")}
      href={to("profile/platforms")}
      title={t("mission.connect_title")}
      media={
        <span class="grid size-14 shrink-0 grid-cols-2 gap-1 rounded-lg bg-secondary-surface p-1">
          <For each={platforms()}>{(p) => <PlatformIcon platform={p} class="rounded" />}</For>
        </span>
      }
    >
      <span class="flex items-center gap-1 text-12 font-semibold text-primary">
        <UnitIcon unit="points" size={16} />+{CONNECT_MISSION_POINTS} {t("common.points")}
      </span>
    </HeaderMissionCard>
  );
}

