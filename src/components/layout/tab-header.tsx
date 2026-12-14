import { children, Show, type JSX } from "solid-js";
import { NotificationBell } from "~/components/layout/notification-bell";
import { cn } from "~/lib/utils";

/**
 * TabHeader — หัวหน้าของ 5 หน้าในเมนูล่าง (หน้าแรก · สิทธิพิเศษ · สะสมคะแนน · ภารกิจ · โปรไฟล์) — แนว C (เจ้าของ 2026-12-14)
 * โครงเดียวกันทุกหน้า สลับแท็บแล้วไม่ขยับ:
 *   1. แถวบน สูง 40 เท่ากันทุกหน้า — ซ้าย = ชื่อหน้า 18/Semi ขาว (หน้าแรก: รูป 40 + "สวัสดี ชื่อ" · โปรไฟล์: รูป 40 + ชื่อ/รหัสสมาชิก)
 *   2. ปุ่มขวา = แคปซูลขาว/วง 32 ของหน้านั้น (ไม่เกิน 1–2 ปุ่ม) แล้วกระดิ่งแจ้งเตือนขวาสุดทุกหน้า
 *   3. การ์ดยอด ตำแหน่งเดียวกันทุกหน้า (children) — คะแนน | ระดับ · ภารกิจ = คอยน์
 * พื้นชมพู โค้งล่าง rounded-b-3xl · padding 16 · ห่าง 16 (DSL หัวชมพู)
 */
export function TabHeader(props: {
  /** ชื่อหน้า (ข้อความ) — ไม่ใส่เมื่อใช้ leading */
  title?: string;
  /** แทนชื่อหน้า: รูป + ชื่อผู้ใช้ (หน้าแรก / โปรไฟล์) */
  leading?: JSX.Element;
  /** ปุ่มของหน้านั้น (ซ้ายของกระดิ่ง) */
  actions?: JSX.Element;
  /** การ์ดยอดใต้แถวบน */
  children?: JSX.Element;
  class?: string;
}) {
  // resolve JSX ครั้งเดียว (อ่าน props ซ้ำ = สร้าง DOM ซ้ำ → hydration ไม่ตรง · แบบเดียวกับ PageHeader)
  const leading = children(() => props.leading);
  const actions = children(() => props.actions);
  return (
    <header class={cn("flex flex-col gap-4 rounded-b-3xl bg-primary p-4 text-white", props.class)}>
      <div class="flex h-10 items-center gap-2">
        <div class="flex min-w-0 flex-1 items-center gap-2">
          <Show when={leading()} fallback={<h1 class="truncate text-18 font-semibold">{props.title}</h1>}>
            {leading()}
          </Show>
        </div>
        <Show when={actions()}>
          <div class="flex min-w-0 shrink items-center justify-end gap-2">{actions()}</div>
        </Show>
        <NotificationBell />
      </div>
      {props.children}
    </header>
  );
}
