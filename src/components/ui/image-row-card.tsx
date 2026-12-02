import { A } from "@solidjs/router";
import { children, Show, type JSX } from "solid-js";
import { Badge } from "~/components/ui/badge";
import { cardClass } from "~/components/ui/card";
import { CoverImage } from "~/components/ui/cover-image";
import { IconGift } from "~/components/ui/icons";
import { useI18n } from "~/lib/i18n";
import { useTheme } from "~/lib/theme";
import { cn, formatNumber } from "~/lib/utils";

/**
 * การ์ดแนวนอน "รูปซ้าย + ชื่อ + ป้าย" — DSL เดียวกับการ์ดภารกิจแนวนอน (MissionShortcutCard · 2026-12-02)
 * การ์ดขาว มุม 16 + shadow-card · padding 8 · รูป 80×80 มุม 8 (มุมซ้อน 16 − 8) · ห่างข้อความ 16
 * ข้อความ: ชื่อ 14/Semi สูงสุด 2 บรรทัด → ป้าย (เช่น "ใช้ X คอยน์" / "ใช้ X คะแนน") → บรรทัดเพิ่ม 12 เทา
 * ใช้ทุกที่: รางวัลที่แลกได้ในภารกิจ · รายการสิทธิพิเศษ · ประวัติการแลก
 * - image: { colors, src } หรือ undefined (พื้นม่วงอ่อน + ไอคอนของขวัญ)
 * - overlay: ข้อความทับรูป (หมดเขต / หมด / แลกแล้ว) · overlayTone dark = ดำโปร่ง, gray = เทา
 * - href = ลิงก์ · onClick = ปุ่ม
 */
export function ImageRowCard(props: {
  href?: string;
  onClick?: () => void;
  disabled?: boolean;
  image?: { colors: [string, string]; src?: string; fit?: "cover" | "contain" };
  overlay?: string;
  overlayTone?: "dark" | "gray";
  badge?: JSX.Element;
  title: JSX.Element;
  children?: JSX.Element;
  class?: string;
}) {
  // resolve JSX ครั้งเดียว (อ่าน props.badge/children ซ้ำจะสร้าง DOM ซ้ำ → hydration ไม่ตรง)
  const badge = children(() => props.badge);
  const extra = children(() => props.children);
  const body = () => (
    <>
      <div class="relative size-20 shrink-0 overflow-hidden rounded-lg">
        <Show
          when={props.image}
          fallback={
            <div class="absolute inset-0 flex items-center justify-center bg-secondary-surface text-secondary">
              <IconGift size={32} />
            </div>
          }
        >
          {(img) => <CoverImage colors={img().colors} src={img().src} fit={img().fit} class="absolute inset-0 size-full" />}
        </Show>
        <Show when={props.overlay}>
          <span
            class={cn(
              "absolute inset-0 flex items-center justify-center px-1 text-center text-12 font-medium text-white",
              props.overlayTone === "gray" ? "bg-gray/70" : "bg-black/40",
            )}
          >
            {props.overlay}
          </span>
        </Show>
      </div>
      <div class="flex min-w-0 flex-1 flex-col gap-2">
        <p class="line-clamp-2 break-words text-14 font-semibold text-dark">{props.title}</p>
        <Show when={badge()}>
          <div class="self-start">{badge()}</div>
        </Show>
        <Show when={extra()}>
          <div class="flex flex-col text-12 text-gray">{extra()}</div>
        </Show>
      </div>
    </>
  );
  const cls = () => cn(cardClass, "flex w-full items-center gap-4 p-2 text-left", props.class);
  return (
    <Show
      when={props.href}
      fallback={
        <button type="button" onClick={props.onClick} disabled={props.disabled} class={cls()}>
          {body()}
        </button>
      }
    >
      <A href={props.href!} class={cls()}>
        {body()}
      </A>
    </Show>
  );
}

/** ป้าย "ใช้ X คะแนน" (ไอคอนคะแนนของธีม) */
export function PointsBadge(props: { points: number }) {
  const { t } = useI18n();
  const { theme } = useTheme();
  return (
    <Badge tone="primary">
      <img src={theme().image_point} alt="" class="size-3.5 rounded-full object-cover" />
      {t("core.use_points", { points: formatNumber(props.points) })}
    </Badge>
  );
}
