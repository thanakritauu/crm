import { useLocation } from "@solidjs/router";
import { createEffect, createSignal, For, Match, on, onCleanup, onMount, Show, Switch, type JSX } from "solid-js";
import { BottomNav } from "~/components/layout/bottom-nav";
import { cardClass, cardGridClass } from "~/components/ui/card";
import { Skeleton } from "~/components/ui/skeleton";
import { cn } from "~/lib/utils";
import { restorePrototypeSettings, slowLoading } from "~/prototype/settings";

/**
 * Skeleton loading ทั้งแอป (เจ้าของ 2026-12-15)
 * - เปิดหน้าใหม่ (pathname เปลี่ยน) → แสดงโครงหน้าแบบเดียวกับหน้านั้น (ก้อนชมพู · การ์ด · แถว) เป็นแท่งสีเทากระพริบ แทนวงหมุน
 * - ข้อจำกัด prototype: ข้อมูลอยู่ในเครื่อง เปิดหน้าได้ทันที → จำลองเวลาโหลด API 0.8 วินาที (เมนู prototype "จำลองเวลาโหลดหน้า" · ค่าเริ่มต้น เปิด)
 *   ระบบจริง: แสดง skeleton ระหว่างรอข้อมูลจาก API ของหน้านั้นจริง ไม่ใช่เวลาตายตัว
 * - การกดบันทึก/แลก/ยืนยัน OTP ยังใช้ PageLoading (วงหมุนกลางจอ) — เนื้อหาอยู่บนจอแล้ว ไม่ใช่การโหลดหน้า
 * - เปลี่ยนแค่ query (?tab=) ไม่นับเป็นการเปิดหน้าใหม่ · หน้าเข้าสู่ระบบ (welcome) และหน้าพาไปต่อ (/:partner) ไม่มี skeleton
 */
export const PAGE_LOAD_MS = 800;

type Kind = "home" | "grid" | "missions" | "profile" | "list" | "coupons" | "detail" | "form";

/** ชนิดโครงหน้าตาม path (/:partner/...) · undefined = ไม่แสดง skeleton */
export function skeletonKind(pathname: string): Kind | undefined {
  const parts = pathname.split("/").filter(Boolean);
  const rest = parts.slice(1).join("/");
  if (parts.length < 2 || rest.startsWith("welcome")) return undefined;
  if (rest === "home") return "home";
  if (rest === "rewards") return "grid";
  if (rest === "missions") return "missions";
  if (rest === "profile") return "profile";
  if (rest === "wallet/coupons") return "coupons";
  if (/^(rewards|missions)\/[^/]+$/.test(rest) && rest !== "rewards/points-to-coupon") return "detail";
  if (/^(earn|notifications|wallet(\/(history|points-history|coins-history|redemptions))?|profile\/(platforms|addresses))$/.test(rest)) return "list";
  return "form";
}

/** แท่ง skeleton บนก้อนชมพู (ขาวโปร่ง) */
const OnPink = (props: { class?: string }) => <div class={cn("animate-pulse rounded-lg bg-white/30", props.class)} />;

/** หัวหน้าย่อย (ปุ่ม < + ชื่อกลาง) บนก้อนชมพู แบบ PageHeader */
function SubHeader(props: { children?: JSX.Element }) {
  return (
    <div class="flex flex-col gap-4 rounded-b-3xl bg-primary p-4">
      <div class="relative flex h-8 items-center justify-center">
        <div class="absolute left-0 size-8 rounded-full bg-black/20" />
        <OnPink class="h-4 w-32" />
      </div>
      {props.children}
    </div>
  );
}

/** หัวแท็บหลัก (ชื่อ + ปุ่มขวา) บนก้อนชมพู แบบ TabHeader */
function TabTop(props: { children?: JSX.Element; avatar?: boolean }) {
  return (
    <div class="flex flex-col gap-4 rounded-b-3xl bg-primary p-4">
      <div class="flex h-10 items-center gap-2">
        <Show when={props.avatar}>
          <OnPink class="size-10 rounded-full" />
        </Show>
        <OnPink class="h-4 w-32" />
        <div class="flex-1" />
        <OnPink class="size-8 rounded-full" />
      </div>
      {props.children}
    </div>
  );
}

/** การ์ดขาวยอดคะแนน (บนก้อนชมพู) */
function BalanceCard(props: { tall?: boolean }) {
  return (
    <div class={cn(cardClass, "flex gap-4 p-4", props.tall ? "h-[120px]" : "h-14 items-center")}>
      <Show when={props.tall} fallback={<><Skeleton class="h-4 w-24" /><div class="flex-1" /><Skeleton class="h-6 w-20" /></>}>
        <div class="flex flex-1 flex-col gap-2">
          <Skeleton class="h-4 w-24" />
          <Skeleton class="h-6 w-28" />
          <Skeleton class="h-4 w-20" />
        </div>
        <div class="flex flex-1 flex-col gap-2 border-l border-stroke pl-4">
          <Skeleton class="h-4 w-24" />
          <Skeleton class="h-6 w-20" />
          <Skeleton class="h-4 w-28" />
        </div>
      </Show>
    </div>
  );
}

/** การ์ด grid (รูปจัตุรัส + ชื่อ 2 บรรทัด + บรรทัดล่าง) แบบ MissionGridCard / RewardGridCard */
function GridCard(props: { class?: string }) {
  return (
    <div class={cn(cardClass, "flex flex-col overflow-hidden", props.class)}>
      <Skeleton class="aspect-square w-full rounded-none rounded-t-2xl" />
      <div class="flex flex-col gap-2 p-2">
        <Skeleton class="h-4 w-full" />
        <Skeleton class="h-4 w-2/3" />
        <Skeleton class="mt-2 h-4 w-1/2" />
      </div>
    </div>
  );
}

/** แถวรายการ (รูป 64 + 2 บรรทัด) */
function RowCard() {
  return (
    <div class={cn(cardClass, "flex items-center gap-4 p-4")}>
      <Skeleton class="size-16 shrink-0 rounded-xl" />
      <div class="flex min-w-0 flex-1 flex-col gap-2">
        <Skeleton class="h-4 w-3/4" />
        <Skeleton class="h-4 w-1/2" />
      </div>
    </div>
  );
}

/** การ์ดคูปองแบบตั๋ว (ช่องซ้ายจัตุรัส 104 + เนื้อหา) */
function TicketCard() {
  return (
    <div class={cn(cardClass, "flex h-[104px] overflow-hidden")}>
      <Skeleton class="h-full w-[104px] shrink-0 rounded-none" />
      <div class="flex flex-1 flex-col justify-center gap-2 border-l border-dashed border-stroke-strong pl-4 pr-10">
        <Skeleton class="h-4 w-2/3" />
        <Skeleton class="h-4 w-1/2" />
        <Skeleton class="h-4 w-3/4" />
      </div>
    </div>
  );
}

/** การ์ดภารกิจแนวนอน (รูป 80 + 3 บรรทัด · เว้นบนให้ป้ายสถานะ) แบบ MissionShortcutCard — หน้าแรก + หัวหน้าภารกิจ */
function MissionRowCard(props: { class?: string }) {
  return (
    <div class={cn(cardClass, "flex items-center gap-4 p-2 pt-8", props.class)}>
      <Skeleton class="size-20 shrink-0" />
      <div class="flex min-w-0 flex-1 flex-col gap-2">
        <Skeleton class="h-4 w-3/4" />
        <Skeleton class="h-4 w-1/2" />
        <Skeleton class="h-4 w-1/3" />
      </div>
    </div>
  );
}

/** หัวข้อ section + "ดูทั้งหมด" */
const SectionHead = () => (
  <div class="flex items-center justify-between">
    <Skeleton class="h-6 w-24" />
    <Skeleton class="h-4 w-16" />
  </div>
);

const Repeat = (props: { n: number; children: () => JSX.Element }) => <For each={Array.from({ length: props.n })}>{() => props.children()}</For>;

/** แถบล่างปุ่มเต็มกว้าง (หน้ารายละเอียด/ฟอร์ม) */
const BottomButton = () => (
  <div class="fixed-frame bottom-0 z-bar rounded-t-2xl bg-white p-4 pb-[max(2rem,env(safe-area-inset-bottom))] shadow-card">
    <Skeleton class="h-12 w-full rounded-full" />
  </div>
);

export function PageSkeleton(props: { kind: Kind }) {
  return (
    <div class="min-h-screen bg-white" role="status" aria-live="polite" aria-busy="true">
      <span class="sr-only">Loading</span>
      <Switch>
        <Match when={props.kind === "home"}>
          <TabTop avatar>
            <BalanceCard tall />
          </TabTop>
          <div class="flex flex-col gap-2 px-4 pt-6">
            <SectionHead />
            {/* การ์ดภารกิจแนวนอน (รูป 80 ซ้าย + ชื่อ + ความคืบหน้า) แบบ MissionShortcutCard · เห็นขอบใบถัดไป */}
            <div class="-mx-4 flex gap-2 overflow-hidden px-4 py-2">
              <Repeat n={2}>{() => <MissionRowCard class="w-[calc(100%-16px)] shrink-0 frame-md:w-[calc(50%-12px)]" />}</Repeat>
            </div>
          </div>
          <div class="px-4 pt-6">
            <Skeleton class="aspect-banner w-full rounded-2xl" />
          </div>
          <div class="flex flex-col gap-2 px-4 pt-6">
            <SectionHead />
            <Repeat n={2}>{() => <TicketCard />}</Repeat>
          </div>
          <BottomNav />
        </Match>
        <Match when={props.kind === "grid" || props.kind === "missions"}>
          <TabTop>
            <Show when={props.kind === "missions"} fallback={<BalanceCard />}>
              <MissionRowCard />
            </Show>
          </TabTop>
          <div class="flex flex-col gap-4 px-4 pt-4">
            <Skeleton class="h-10 w-full rounded-full" />
            <div class={cardGridClass}>
              <Repeat n={4}>{() => <GridCard />}</Repeat>
            </div>
          </div>
          <BottomNav />
        </Match>
        <Match when={props.kind === "profile"}>
          <TabTop>
            <div class="flex items-center gap-4">
              <OnPink class="size-16 rounded-full" />
              <div class="flex flex-1 flex-col gap-2">
                <OnPink class="h-4 w-32" />
                <OnPink class="h-4 w-24" />
              </div>
            </div>
            <BalanceCard tall />
          </TabTop>
          <div class="px-4 pt-6">
            <div class={cn(cardClass, "flex flex-col divide-y divide-stroke")}>
              <Repeat n={6}>
                {() => (
                  <div class="flex items-center gap-4 p-4">
                    <Skeleton class="size-6 rounded-full" />
                    <Skeleton class="h-4 w-1/2" />
                  </div>
                )}
              </Repeat>
            </div>
          </div>
          <BottomNav />
        </Match>
        <Match when={props.kind === "list" || props.kind === "coupons"}>
          <SubHeader />
          <div class="flex flex-col gap-4 px-4 pt-4">
            <Show when={props.kind === "coupons"} fallback={<Repeat n={5}>{() => <RowCard />}</Repeat>}>
              <Skeleton class="h-10 w-full rounded-full" />
              <div class="flex gap-2">
                <Skeleton class="h-8 w-32 rounded-full" />
                <Skeleton class="h-8 w-32 rounded-full" />
              </div>
              <Repeat n={4}>{() => <TicketCard />}</Repeat>
            </Show>
          </div>
        </Match>
        <Match when={props.kind === "detail"}>
          <div class="relative">
            <Skeleton class="aspect-cover w-full rounded-none" />
            <div class="absolute left-4 top-4 size-8 rounded-full bg-black/20" />
          </div>
          <div class="flex flex-col gap-4 p-4">
            <Skeleton class="h-6 w-3/4" />
            <Skeleton class="h-4 w-1/3" />
            <div class="flex flex-col gap-2 border-t border-stroke pt-4">
              <Repeat n={4}>{() => <Skeleton class="h-4 w-full" />}</Repeat>
              <Skeleton class="h-4 w-2/3" />
            </div>
          </div>
          <BottomButton />
        </Match>
        <Match when={props.kind === "form"}>
          <SubHeader />
          <div class="flex flex-col gap-6 px-4 pt-4">
            <Repeat n={4}>
              {() => (
                <div class="flex flex-col gap-2">
                  <Skeleton class="h-4 w-32" />
                  <Skeleton class="h-12 w-full rounded-xl" />
                </div>
              )}
            </Repeat>
          </div>
          <BottomButton />
        </Match>
      </Switch>
    </div>
  );
}

/**
 * ครอบเนื้อหาทุกหน้าในกรอบแอป — ระหว่างโหลดซ่อนหน้าจริง (ยัง mount อยู่ · display none) แล้วแสดง PageSkeleton แทน
 * SSR: เริ่มที่ "กำลังโหลด" ทั้งฝั่ง server และ client ให้ hydrate ตรงกัน → ปิดตามเวลา / ทันทีถ้าปิดการจำลองในเมนู prototype
 */
export function RouteLoading(props: { children: JSX.Element }) {
  const location = useLocation();
  const [loading, setLoading] = createSignal(!!skeletonKind(location.pathname));
  let timer: ReturnType<typeof setTimeout> | undefined;
  const start = (path: string) => {
    clearTimeout(timer);
    if (!slowLoading() || !skeletonKind(path)) return setLoading(false);
    setLoading(true);
    timer = setTimeout(() => setLoading(false), PAGE_LOAD_MS);
  };
  onMount(() => {
    restorePrototypeSettings();
    start(location.pathname);
  });
  createEffect(on(() => location.pathname, start, { defer: true }));
  // ปิดการจำลองระหว่างโหลด → แสดงหน้าทันที
  createEffect(on(slowLoading, (on) => !on && setLoading(false), { defer: true }));
  onCleanup(() => clearTimeout(timer));
  const kind = () => (loading() ? skeletonKind(location.pathname) : undefined);
  return (
    <>
      <Show when={kind()}>{(k) => <PageSkeleton kind={k()} />}</Show>
      <div class={kind() ? "hidden" : "contents"}>{props.children}</div>
    </>
  );
}
