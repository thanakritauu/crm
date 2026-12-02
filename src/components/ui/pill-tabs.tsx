import { For, type JSX } from "solid-js";
import { cn } from "~/lib/utils";

/**
 * PillTabs — แท็บแคปซูลสีขาว (Figma "section title") ใช้ทุกที่ที่มีแท็บในแอป
 * กรอบขาว rounded-full + เงา Card · แต่ละแท็บสูง 40, 14/Medium
 * ตัวที่เลือก: Surface ม่วงอ่อน + ตัวชมพู · ตัวอื่น: Text/Disable
 */
/**
 * StickyTabBar — แถบแท็บของหน้า (ใต้ก้อนชมพู) ยึดติดขอบบนเมื่อเลื่อน (DSL เจ้าของกำหนด 2026-12-02: ทุกหน้าที่มีแท็บแบบนี้)
 * พื้นขาวทึบ ระยะ 16 ซ้ายขวา 8 บนล่าง · ใส่ชิปตัวกรองต่อใต้แท็บได้ (gap 8)
 * ข้อควรรู้: sticky ใช้ได้เพราะ MobileFrame ใช้ overflow-x-clip (ห้ามเปลี่ยนเป็น overflow-x-hidden)
 * ไม่ใช้กับแท็บที่อยู่ในก้อนชมพู (เช่น หน้าแจ้งเตือน — เจ้าของให้คงไว้ ไม่ sticky)
 */
export function StickyTabBar(props: { children: JSX.Element; class?: string }) {
  return <div class={cn("sticky top-0 z-header flex flex-col gap-2 bg-white px-4 py-2", props.class)}>{props.children}</div>;
}

export function PillTabs<T extends string | number>(props: {
  value: T;
  onChange: (v: T) => void;
  items: { value: T; label: string }[];
  class?: string;
}) {
  return (
    <div role="tablist" class={cn("flex w-full items-center rounded-full bg-white shadow-card", props.class)}>
      <For each={props.items}>
        {(it) => (
          <button
            type="button"
            role="tab"
            aria-selected={props.value === it.value}
            onClick={() => props.onChange(it.value)}
            class={cn(
              "flex h-10 min-w-0 flex-1 items-center justify-center truncate rounded-full px-1 text-14 font-medium transition-colors",
              props.value === it.value ? "bg-secondary-surface text-secondary" : "text-gray", // ไม่ได้เลือก = เทาปกติ · ที่เลือก = ม่วงทั้งชิ้น (DSL บทบาทสี: ม่วง = นำทาง/ข้อมูล) · แบบเดียวทั้งแอป (ตรง CI · เจ้าของ 2026-12-02 ลองแบบเส้นใต้แล้วกลับมาแบบนี้) // ไม่ได้เลือก = เทาปกติ (เทาอ่อนคอนทราสต์ ~2.9:1 อ่านยาก · 2026-11-28) · ที่เลือก = ม่วงทั้งชิ้น (DSL บทบาทสี: ม่วง = นำทาง/ข้อมูล · 2026-11-28)
            )}
          >
            {it.label}
          </button>
        )}
      </For>
    </div>
  );
}
