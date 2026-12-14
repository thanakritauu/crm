import { A } from "@solidjs/router";
import { Show, type JSX } from "solid-js";
import { Dynamic } from "solid-js/web";
import { CoinIcon } from "~/components/mission/coin-icon";
import { cardClass } from "~/components/ui/card";
import { buttonVariants } from "~/components/ui/button";
import { IconChevronRight, IconClock } from "~/components/ui/icons";
import { useI18n } from "~/lib/i18n";
import { session } from "~/lib/session";
import { usePartnerPath } from "~/lib/theme";
import { cn, formatNumber } from "~/lib/utils";
import { pointsExpire } from "~/prototype/settings";
import { tierStatus } from "~/services/tier-service";
import { PlatformRefreshButton } from "~/components/platform/platform-refresh-button";
import { CountUp } from "~/components/ui/count-up";
import { expiringPoints } from "~/services/history-service";

/**
 * แสดงคะแนน / คอยน์ — pattern เดียวทั้งแอป (ตัดสินใจ 2026-11-23: Option A + กฎ)
 *
 * กฎ
 * - ไอคอนซ้ายตัวเลขเสมอ (P = คะแนน, C = คอยน์) · หน่วยต่อท้ายตัวเลข · คะแนน = ชมพู, คอยน์ = ส้ม
 * - ขนาดตัวเลข: lg 24 (หน้าแรก) · md 18 (หน้าอื่น) · แถวสรุปตอนแลก 14 (RedeemSummary)
 * - แตะตัวแถบ → หน้าที่ใช้สกุลนั้น (คะแนน → แลกรางวัล · คอยน์ → ภารกิจ) · แตะ ">" มุมขวาบน → ประวัติของสกุลนั้น
 * - คะแนนใกล้หมดอายุ (โหมด "คะแนนมีวันหมดอายุ") → บรรทัดท้ายแถบคะแนน → แท็บหมดอายุ
 *
 * มี 2 รูปแบบ (ตัดสินใจ 2026-11-23)
 *   1. การ์ด 2 บรรทัด (ป้าย + ">" / ตัวเลข / วิธีได้) — หน้าแรก, โปรไฟล์ (BalanceSplit) และหน้าอื่น (ประวัติ, แลกคะแนนเป็นคูปอง, คอยน์ของภารกิจ)
 *   2. บรรทัดเดียว `inline` "คะแนนของคุณ ··· 1,250 คะแนน >" — เฉพาะหน้าแลกรางวัล (คะแนน) และหน้าภารกิจ (คอยน์)
 *      หลักการ: ใช้ UI/ขนาด/น้ำหนักเดียวกับการ์ดหน้าแรก แค่จัดให้อยู่บรรทัดเดียว
 * BalanceBar — แถบเดียว
 * BalanceSplit — สองแถบคู่กัน คะแนน | คอยน์ (หน้าแรก, โปรไฟล์) + บรรทัดวิธีได้ "ซื้อสินค้าเพื่อสะสม" / "ทำภารกิจเพื่อสะสม"
 */
export type BalanceUnit = "points" | "coins";

const SPEND: Record<BalanceUnit, string> = { points: "rewards", coins: "missions" };
// ประวัติแยกหน้า (2026-11-26) — หน้ารวม /wallet/history เข้าจากเมนูโปรไฟล์เท่านั้น
const HISTORY: Record<BalanceUnit, string> = { points: "wallet/points-history", coins: "wallet/coins-history" };

/** ring = ขอบขาวรอบไอคอน (ใช้บนพื้นชมพูเข้ม ไม่ให้ไอคอน P สีชมพูกลืนกับพื้น) */
export function BalanceIcon(props: { unit: BalanceUnit; size: number; ring?: boolean }) {
  const cls = () => (props.ring ? "rounded-full ring-1 ring-white" : undefined);
  return (
    <Show
      when={props.unit === "coins"}
      fallback={<img src="/images/icons/point.png" alt="" width={props.size} height={props.size} class={cls()} style={{ width: `${props.size}px`, height: `${props.size}px` }} />}
    >
      <CoinIcon size={props.size} class={cls()} />
    </Show>
  );
}

/** เนื้อในของแถบ (ใช้ทั้งแบบเดี่ยวและแบบคู่) */
function BalanceBody(props: {
  unit: BalanceUnit;
  amount: number;
  label?: string;
  size: "lg" | "md";
  /** ปลายทางเมื่อแตะแถบ (ค่าเริ่มต้น: หน้าที่ใช้สกุลนั้น) · false = แตะไม่ได้ (เช่นอยู่หน้านั้นอยู่แล้ว) */
  href?: string | false;
  /** false = ไม่แสดงลิงก์ประวัติ (เช่นอยู่หน้าประวัติ / คอยน์ของภารกิจ) */
  history?: boolean;
  /** บรรทัดบอกวิธีได้ใต้ตัวเลข (12 เทา) — การ์ดคู่หน้าแรก/โปรไฟล์ */
  hint?: string;
  /** บรรทัดใต้ตัวเลขเป็นลิงก์ "ประวัติคะแนน >" (หน้าแรก · เจ้าของ 2026-12-04) — ">" ย้ายจากแถวป้ายมาบรรทัดนี้ */
  hintHref?: string;
  /** อยู่บนพื้นชมพูเข้ม (แบบ B) → ตัวอักษรทั้งหมดสีขาว */
  onBrand?: boolean;
  /** ไอคอนรีเฟรชแทน ">" มุมขวา (การ์ดหน้าแรก) — ไม่มีลิงก์ประวัติ */
  refresh?: boolean;
  /** ตัวเลขนับขึ้น/ลงเมื่อยอดเปลี่ยน (หน้าแรก) */
  countUp?: boolean;
  /** แสดงคำว่า "ดูประวัติ" หน้า ">" (การ์ดโปรไฟล์ · หน้าแรกไม่ใส่ — ที่แคบ · 2026-12-02) */
  historyLabel?: boolean;
}) {
  const { t } = useI18n();
  const to = usePartnerPath();
  const coins = () => props.unit === "coins";
  // การ์ดหน้าแรก/โปรไฟล์ (มีบรรทัดวิธีได้): กดได้แค่ ">" → ประวัติ (ตัวการ์ด/ไอคอนไม่เป็นลิงก์ — ตัดสินใจ 2026-11-25)
  const href = () => (props.href === false || props.hint ? undefined : to(props.href ?? SPEND[props.unit]));
  // ">" = ประวัติของสกุลนั้น (ตัวแถบพาไปแลกรางวัล/ภารกิจ) — ตัดสินใจ 2026-11-23
  const historyLink = () => (
    <Show when={props.history !== false && !props.refresh && !props.hintHref}>
      <A
        href={to(HISTORY[props.unit])}
        class={cn("hit-area relative z-raised flex shrink-0 items-center", props.onBrand ? "text-white" : "text-gray")}
        aria-label={t(coins() ? "club.coins_history" : "club.points_history")}
      >
        {/* การ์ดโปรไฟล์: "ดูประวัติ >" ตัวเล็ก 12 ให้รู้ว่ากดได้ (เจ้าของขอ 2026-12-02) · หน้าแรก/แถบอื่น ">" อย่างเดียว */}
        <Show when={props.historyLabel}>
          <span class="mr-1 whitespace-nowrap text-12">{t("club.view_history")}</span>
        </Show>
        <IconChevronRight size={16} />
      </A>
    </Show>
  );
  return (
    <div class="relative flex min-w-0 flex-1 flex-col gap-1 p-4">
      {/* stretched link: ทั้งแถบแตะได้ · ลิงก์ประวัติอยู่ชั้นบน */}
      <Show when={href()}>{(h) => <A href={h()} class="absolute inset-0" aria-label={props.label ?? t(coins() ? "club.your_coins" : "club.your_points")} />}</Show>
      <span class="flex items-center justify-between gap-2">
        <span class="flex min-w-0 items-center gap-1">
          <BalanceIcon unit={props.unit} size={16} />
          {/* "คะแนนของคุณ / คอยน์ของคุณ" สีดำ ขนาดเท่าคำว่า "คะแนน" ข้างตัวเลข (14/Medium — 2026-11-26) */}
          <span class={cn("truncate text-14 font-medium", props.onBrand ? "text-white" : "text-dark")}>{props.label ?? t(coins() ? "club.your_coins" : "club.your_points")}</span>
        </span>
        {/* การ์ดหน้าแรก: ไอคอนรีเฟรชแทน ">" ตำแหน่งเดียวกัน (กดแล้วอัปเดตยอดทันที) · อื่นๆ: ">" = ประวัติ */}
        <Show when={props.refresh}>
          <PlatformRefreshButton variant="inline" unit={props.unit} class={props.onBrand ? "text-white" : "text-gray"} />
        </Show>
        {/* ">" → ประวัติของสกุลนั้น อยู่บรรทัดเดียวกับ "คะแนนของคุณ / คอยน์ของคุณ" (2026-11-25) */}
        {historyLink()}
      </span>
      <span class={cn("flex items-baseline gap-1", props.onBrand ? "text-white" : coins() ? "text-teriary-text" : "text-primary")}>
        {/* countUp (การ์ดหน้าแรก) = ปลายทางเหรียญปลิว: กดอัปเดตคะแนนแล้ว P ปลิวเข้าตัวเลขนี้ตรงๆ (2026-11-27) */}
        <span class={cn("truncate font-semibold", props.size === "lg" ? "text-24" : "text-18")} data-fly-target={props.countUp ? props.unit : undefined}>
          <Show when={props.countUp} fallback={formatNumber(props.amount)}>
            <CountUp value={props.amount} id={props.unit} waitFor={props.unit} />
          </Show>
        </span>
        <span class="shrink-0 text-14 font-medium">{coins() ? t("common.coins") : t("common.points")}</span>
      </span>
      <Show
        when={props.hintHref}
        fallback={
          <Show when={props.hint}>
            {/* ชิดตัวเลขขึ้น (-mt-1) */}
            <span class={cn("-mt-1 truncate text-12", props.onBrand ? "text-white" : "text-gray")}>{props.hint}</span>
          </Show>
        }
      >
        {(h) => (
          // "ประวัติคะแนน >" บรรทัดเดียวกัน (แทน "ซื้อสินค้าเพื่อสะสมคะแนน") · ชั้นบนของ stretched link
          <A href={to(h())} class={cn("relative z-raised -mt-1 flex w-full items-center justify-between gap-1 text-12", props.onBrand ? "text-white" : "text-gray")}>
            <span class="truncate">{props.hint}</span>
            <IconChevronRight size={16} class="shrink-0" />
          </A>
        )}
      </Show>
    </div>
  );
}

/**
 * คอลัมน์ระดับสมาชิก (แบบ A — คะแนนอย่างเดียว: ซ้ายคะแนน | ขวาระดับ แทนคอยน์ · 2026-11-27)
 * โครงเดียวกับฝั่งคอยน์: ป้าย "ระดับสมาชิก" 14/Medium + ตรา 16 (ไม่มี ">") · ชื่อระดับ Semibold ขนาดเท่ายอดคะแนน (ตัด … ถ้ายาว) · แถบความคืบหน้า + "อีก X คะแนน" 12 เทา
 * ทั้งคอลัมน์ → หน้าระดับสมาชิก
 */
/** links=false: ไม่เป็นลิงก์ ไม่มี ">" (การ์ดเดียวกันในหน้าสิทธิพิเศษ / สะสมคะแนน / โปรไฟล์ · 2026-12-04) */
function TierColumn(props: { onBrand?: boolean; size?: "lg" | "md"; links?: boolean }) {
  const { t } = useI18n();
  const to = usePartnerPath();
  const tier = () => tierStatus();
  // ครึ่งการ์ด → ชื่อระดับแบบสั้น ตัด "Charmiss " นำหน้า (Charmiss Radiance → Radiance) ไม่ให้โดนตัด … (2026-11-27)
  const shortName = (id: string) => t(`tier.name_${id}`).replace(/^Charmiss\s+/i, "");
  return (
    // justify-between: บรรทัดล่างสุด (แถบ + "อีก X คะแนน") ตรงกับ "ซื้อสินค้าเพื่อสะสมคะแนน" ฝั่งคะแนน (2026-11-27)
    <Dynamic component={props.links === false ? "div" : A} {...(props.links === false ? {} : { href: to("profile/tier") })} class="flex min-w-0 flex-1 flex-col gap-1 p-4">
      {/* ไม่มี ">" แล้ว ให้ "ระดับสมาชิกของคุณ" แสดงเต็ม (ทั้งคอลัมน์ยังกดไปหน้าระดับสมาชิกได้ · 2026-11-27) */}
      {/* ">" กลับมา (2026-11-27) — ชิดขวาแบบเดียวกับฝั่งคะแนน (justify-between) */}
      <span class="flex items-center justify-between gap-2">
        <span class="flex min-w-0 items-center gap-1">
          <img src={tier().current.mark} alt="" width="16" height="16" class="size-4 shrink-0 object-contain" />
          <span class={cn("truncate text-14 font-medium", props.onBrand ? "text-white" : "text-dark")}>{t("tier.title")}</span>
        </span>
      </span>
      {/* ชื่อระดับขนาดเท่ายอดคะแนนฝั่งซ้าย (lg 24 · md 18 · 2026-11-27) */}
      <span class={cn("truncate font-semibold", props.size === "lg" ? "text-24" : "text-18", props.onBrand ? "text-white" : "text-primary")}>
        {shortName(tier().current.id)}
      </span>
      {/* "อีก X คะแนน เป็น <ระดับถัดไป> >" (คำจากเจ้าของ 2026-12-04) — ไม่มีแถบความคืบหน้า (เจ้าของเอาออก 2026-12-04) · ">" ชิดขอบขวาของฝั่ง บรรทัดเดียวกับข้อความ (เจ้าของ 2026-12-04) แบบเดียวกับ "ดูประวัติคะแนน >" */}
      {/* ไม่ตัด … (ชื่อระดับถัดไปต้องอ่านได้) — ยาวเกินครึ่งการ์ดให้ขึ้นบรรทัดใหม่ ">" ต่อท้ายข้อความ */}
      <span class={cn("-mt-1 flex w-full items-center justify-between gap-1 text-12", props.onBrand ? "text-white" : "text-gray")}>
        <span class="min-w-0">
          <Show when={tier().next} fallback={t("tier.top_short")}>
            {/* ห่อ <>{…}</> ให้ข้อความอัปเดตตามคะแนน — function child ของ Show ไม่ track (เดิมค้างค่าก่อนโหลด session: "Radiance · อีก 100 คะแนน เป็น Radiance" · 2026-12-11) */}
            {(n) => <>{t("tier.to_next_become", { points: formatNumber(tier().needed), tier: shortName(n().id) })}</>}
          </Show>
        </span>
        <Show when={props.links !== false}>
          <IconChevronRight size={16} class="shrink-0" />
        </Show>
      </span>
    </Dynamic>
  );
}

/** บรรทัดคะแนนใกล้หมดอายุ (ท้ายแถบคะแนน) — ข้อความอย่างเดียว ไม่มี ">" ไม่เป็นลิงก์ (เจ้าของ 2026-12-02: ทางเข้าประวัติคะแนนมีแค่หน้าแรก ">" กับปุ่มในโปรไฟล์) */
function ExpiringLine(props: { onBrand?: boolean }) {
  // ก้อนที่ใกล้หมดอายุที่สุดที่ยังไม่หมด (id = "exp-<วันหมดอายุ YYYY-MM-DD>")
  const next = () => (pointsExpire() ? expiringPoints().find((e) => new Date(e.id.slice(4)).getTime() >= Date.now()) : undefined);
  return (
    <Show when={next()}>
      {(e) => (
        <p class={cn("flex items-center gap-2 border-t px-4 py-2 text-12", props.onBrand ? "border-white/30 text-white" : "border-stroke text-warning")}>
          <IconClock size={16} class="shrink-0" />
          <span class="min-w-0 flex-1 truncate">{e().title}</span>
        </p>
      )}
    </Show>
  );
}

/**
 * แบบบรรทัดเดียว (หน้าแลกรางวัล = คะแนน · หน้าภารกิจ = คอยน์): "คะแนนของคุณ ······ 1,250 คะแนน >"
 * อยู่หน้าที่ใช้สกุลนั้นแล้ว → ทั้งแถบแตะไปประวัติของสกุลนั้น
 */
/** ปุ่มด้านขวาของแถบยอดบรรทัดเดียว — ส่งเป็นข้อมูล (ไม่ใช่ JSX) เพื่อไม่ให้ hydration ผิดลำดับ */
export type BalanceAction = { href: string; label: string };

function BalanceInline(props: { unit: BalanceUnit; amount: number; label?: string; link?: boolean; countId?: string; action?: BalanceAction }) {
  const { t } = useI18n();
  const to = usePartnerPath();
  const coins = () => props.unit === "coins";
  const body = () => (
    <>
      {/* ความสูงแถบ: ตัวเลข 24 มีบรรทัดสูง 36 → p-4 ทำให้บน-ล่างดูหนากว่าซ้าย-ขวา · ใช้ h-14 (56) + px-4 จัดกลางแนวตั้ง = สูงเท่าแถบ "ดูประวัติคอยน์" (เจ้าของขอ 2026-12-02 · ทุกจุด) · แบบมีปุ่ม (2 บรรทัด) ใช้ py-2 */}
      {/* ไอคอน 24 · ป้าย 14 Medium (ใหญ่กว่าการ์ดคู่ เพราะมีที่ทั้งบรรทัด) · ตัวเลข 24 Semibold · หน่วย 14 Medium · ">" 16 เว้นจากหน่วย 8 */}
      <span class="flex min-w-0 items-center gap-2">
        <BalanceIcon unit={props.unit} size={24} />
        <span class="truncate text-14 font-medium text-dark">{props.label ?? t(coins() ? "club.your_coins" : "club.your_points")}</span>
      </span>
      <span class={cn("flex shrink-0 items-center gap-2", coins() ? "text-teriary-text" : "text-primary")}>
        <span class="flex items-baseline gap-1">
          {/* countId: ปลายทางเหรียญปลิว + ตัวเลขนับขึ้น (ยอดคอยน์ของภารกิจ) */}
          <span class="text-24 font-semibold" data-fly-target={props.countId}>
            <Show when={props.countId} fallback={formatNumber(props.amount)}>
              {(id) => <CountUp value={props.amount} id={id()} waitFor={id()} />}
            </Show>
          </span>
          <span class="text-14 font-medium">{coins() ? t("common.coins") : t("common.points")}</span>
        </span>
        <Show when={props.link !== false}>
          <IconChevronRight size={16} class="text-gray" />
        </Show>
      </span>
    </>
  );
  // มีปุ่มด้านขวา (เช่น "แลกเป็นคูปอง" หน้าสิทธิพิเศษ · 2026-12-02): ซ้าย = จัดวาง/ขนาดเดียวกับการ์ดหน้าแรก (P 16 + "คะแนนของคุณ" 14/Medium ดำ · ยอด 24/Semi + หน่วย 14/Medium) ไม่มี ">" ไม่เป็นลิงก์ · ขวา = ปุ่ม
  return (
    <Show
      when={!props.action}
      fallback={
        <div class="flex items-center justify-between gap-2 px-4 py-2">
          <div class="flex min-w-0 flex-col gap-1">
            <span class="flex min-w-0 items-center gap-1">
              <BalanceIcon unit={props.unit} size={16} />
              <span class="truncate text-14 font-medium text-dark">{props.label ?? t(coins() ? "club.your_coins" : "club.your_points")}</span>
            </span>
            <span class={cn("flex items-baseline gap-1", coins() ? "text-teriary-text" : "text-primary")}>
              <span class="truncate text-24 font-semibold">{formatNumber(props.amount)}</span>
              <span class="shrink-0 text-14 font-medium">{coins() ? t("common.coins") : t("common.points")}</span>
            </span>
          </div>
          <A href={to(props.action!.href)} class={buttonVariants({ variant: "primary", size: "sm" })}>
            {props.action!.label}
          </A>
        </div>
      }
    >
    <Show when={props.link !== false} fallback={<div class="flex h-14 items-center justify-between gap-2 px-4">{body()}</div>}>
      <A href={to(HISTORY[props.unit])} class="flex h-14 items-center justify-between gap-2 px-4" aria-label={t(coins() ? "club.coins_history" : "club.points_history")}>
        {body()}
      </A>
    </Show>
    </Show>
  );
}

export function BalanceBar(props: {
  unit: BalanceUnit;
  /** บรรทัดเดียว (หน้าแลกรางวัล/ภารกิจ) */
  inline?: boolean;
  /** ค่าเริ่มต้น: ยอดของผู้ใช้ (session) */
  amount?: number;
  label?: string;
  size?: "lg" | "md";
  href?: string | false;
  history?: boolean;
  class?: string;
  /** (inline) ปลายทางเหรียญปลิว + ตัวเลขนับขึ้น เช่น "mission-coins:<id>" */
  countId?: string;
  /** เนื้อหาเพิ่มใต้แถบยอดในการ์ดเดียวกัน (เช่น ความคืบหน้าจำนวนครั้งของภารกิจสะสมคอยน์) */
  extra?: JSX.Element;
  /** (inline) ปุ่มชมพูด้านขวาของแถบยอด เช่น "แลกเป็นคูปอง" (path แบบ usePartnerPath) */
  action?: BalanceAction;
  /** ส่วนท้ายการ์ด (หลังบรรทัดคะแนนใกล้หมดอายุ) เช่น แถบม่วงทางลัด หน้าสิทธิพิเศษ — การ์ดจะตัดมุมให้ (overflow-hidden) */
  footer?: JSX.Element;
  /** false = ไม่แสดงบรรทัดคะแนนใกล้หมดอายุ (หน้าแลกคะแนนเป็นคูปองมีกล่องแจ้งของตัวเองแล้ว · 2026-12-02) */
  expiring?: boolean;
}) {
  const amount = () => props.amount ?? (props.unit === "coins" ? session.customer.coins : session.customer.points);
  return (
    <div class={cn(cardClass, "flex flex-col text-left", props.class)}>
      <Show
        when={props.inline}
        fallback={<BalanceBody unit={props.unit} amount={amount()} label={props.label} size={props.size ?? "md"} href={props.href} history={props.history} />}
      >
        <BalanceInline unit={props.unit} amount={amount()} label={props.label} link={props.history !== false} countId={props.countId} action={props.action} />
      </Show>
      {props.extra}
      <Show when={props.unit === "points" && props.amount === undefined && props.expiring !== false}>
        <ExpiringLine />
      </Show>
      {props.footer}
    </div>
  );
}

export function BalanceSplit(props: {
  size?: "lg" | "md";
  class?: string;
  /** pink = พื้นชมพูอ่อน (แบบ A) · brand = พื้นชมพูเข้มทึบ ตัวอักษรขาว (แบบ B — สีคะแนน/คอยน์เหมือนกัน เหลือไอคอน P/C แยก) */
  tone?: "white" | "pink" | "brand";
  /** ไอคอนรีเฟรชแทน ">" ทั้งคะแนนและคอยน์ (หน้าแรก) */
  refresh?: boolean;
  /** ปลายทางเมื่อแตะฝั่งคะแนน (ค่าเริ่มต้น: แลกรางวัล) — หน้าแรกใช้ "earn" (สะสมคะแนน) */
  pointsHref?: string;
  /** ตัวเลขนับขึ้น/ลงเมื่อยอดเปลี่ยน */
  countUp?: boolean;
  /** false = ไม่มี ">" ประวัติ (หน้าแรก: อัปเดตด้วยปุ่มรีเฟรชข้างกระดิ่งแทน) */
  history?: boolean;
  /** แสดงสกุลเดียว (หน้าแรก — ตัวเลือก prototype) · ไม่ใส่ = ทั้งคะแนนและคอยน์ */
  /** "ดูประวัติ >" แทน ">" (โปรไฟล์) */
  historyLabel?: boolean;
  only?: "points" | "coins";
  /** ระดับสมาชิกเป็นคอลัมน์ขวาของการ์ดคะแนน (ใช้กับ only="points" — แบบ A) */
  tierInline?: boolean;
  /** false = การ์ดหน้าตาเดียวกับหน้าแรกทุกจุด แต่ไม่มี ">" และกดไม่ได้ (สิทธิพิเศษ / สะสมคะแนน / โปรไฟล์ · เจ้าของ 2026-12-04) */
  links?: boolean;
  /** ส่วนท้ายในการ์ดเดียวกัน (หลังบรรทัดคะแนนใกล้หมดอายุ) เช่น แถบทางลัดหน้าสิทธิพิเศษ — ใส่ class overflow-hidden ให้การ์ด */
  footer?: JSX.Element;
}) {
  const { t } = useI18n();
  const pink = () => props.tone === "pink";
  const brand = () => props.tone === "brand";
  const tierCol = () => !!props.tierInline && props.only === "points";
  // ป้าย "คะแนนของคุณ" / "คอยน์ของคุณ" (ขอให้ชัดว่าเป็นยอดของผู้ใช้ — ลิงก์ประวัติเหลือแค่ ">" จึงพอดีครึ่งความกว้าง)
  // สีตัวอักษรคงเดิมทั้งสองโทน: คะแนนชมพู · คอยน์ส้ม · ป้าย/วิธีได้สีเทา → ยังแยกสองสกุลได้ชัด
  return (
    <div class={cn(cardClass, "flex flex-col text-left", pink() && "bg-primary-surface", brand() && "bg-primary", props.class)}>
      {/* only = สกุลเดียวเต็มความกว้าง · ไม่ใส่ = 2 คอลัมน์ คะแนน | คอยน์ */}
      {/* คะแนนอย่างเดียว + ระดับ (แบบ A) = 2 คอลัมน์ คะแนน | ระดับ */}
      <div class={cn("grid divide-x", props.only && !tierCol() ? "grid-cols-1" : "grid-cols-2", pink() ? "divide-white" : brand() ? "divide-white/30" : "divide-stroke")}>
        <Show when={props.only !== "coins"}>
          {/* หน้าแรก: บรรทัดใต้ตัวเลข = "ประวัติคะแนน >" (เดิม "ซื้อสินค้าเพื่อสะสมคะแนน" + ">" ที่แถวป้าย · เจ้าของ 2026-12-04) */}
          <BalanceBody unit="points" amount={session.customer.points} label={t("club.your_points")} hint={t("club.view_points_history")} hintHref={props.links === false ? undefined : HISTORY.points} size={props.size ?? "md"} onBrand={brand()} refresh={props.refresh} href={props.pointsHref} countUp={props.countUp} history={props.links === false ? false : props.history} historyLabel={props.historyLabel} />
        </Show>
        <Show when={tierCol()}>
          <TierColumn onBrand={brand()} size={props.size} links={props.links} />
        </Show>
        <Show when={props.only !== "points"}>
          <BalanceBody unit="coins" amount={session.customer.coins} label={t("club.your_coins")} {...(props.only === "coins" ? { hint: t("club.view_coins_history"), hintHref: props.links === false ? undefined : HISTORY.coins } : { hint: t("club.coins_how") })} size={props.size ?? "md"} onBrand={brand()} refresh={props.refresh} countUp={props.countUp} history={props.history} historyLabel={props.historyLabel} />
        </Show>
      </div>
      <Show when={props.only !== "coins"}>
        <ExpiringLine onBrand={brand()} />
      </Show>
      {props.footer}
    </div>
  );
}

/**
 * แถวสรุปตอนแลก (บนปุ่มล่างของหน้ารายละเอียด / สรุปการแลก / แลกรางวัลของภารกิจ)
 * ซ้าย "ใช้ X คะแนน" (ไม่พอ = "ขาดอีก X คะแนน" สีแดง) · ขวา "คงเหลือ (P) 1,250" · ตัวเลข 14
 */
export function RedeemSummary(props: { unit: BalanceUnit; cost: number; balance?: number }) {
  const { t } = useI18n();
  const coins = () => props.unit === "coins";
  const balance = () => props.balance ?? (coins() ? session.customer.coins : session.customer.points);
  const short = () => props.cost - balance();
  return (
    <div class="flex items-center justify-between gap-2 text-14">
      <Show
        when={short() > 0}
        fallback={<span class="font-semibold text-dark">{coins() ? t("mis.use_coins", { coins: formatNumber(props.cost) }) : t("core.use_points", { points: formatNumber(props.cost) })}</span>}
      >
        <span class="font-semibold text-error">{t(coins() ? "club.short_coins" : "club.short_points", { amount: formatNumber(short()) })}</span>
      </Show>
      {/* "คงเหลือ" เฉพาะคะแนน — คอยน์ไม่แสดงยอดรวม (2026-12-02) */}
      <Show when={!coins()}>
        <span class="flex shrink-0 items-center gap-1 text-gray">
          {t("club.balance")}
          <BalanceIcon unit={props.unit} size={16} />
          <span class="font-semibold text-primary">{formatNumber(balance())}</span>
        </span>
      </Show>
    </div>
  );
}
