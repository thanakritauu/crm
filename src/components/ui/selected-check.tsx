import { Show } from "solid-js";
import { IconCheck } from "~/components/ui/icons";
import { cn } from "~/lib/utils";

/**
 * เครื่องหมาย "เลือกอยู่" ของการ์ด/ปุ่มตัวเลือก (DSL · เจ้าของ 2026-12-04)
 * วงชมพูทึบ 20 + ✓ ขาว 14 · อยู่บรรทัดเดียวกับข้อความ ชิดขวา
 * ไม่เลือก: วงเทาเปล่า (ขอบ 2) ตำแหน่งเดียวกัน — ทุกปุ่ม/การ์ดตัวเลือก (เจ้าของ 2026-12-04) · `empty={false}` = ไม่แสดงวง
 */
export function SelectedCheck(props: { checked: boolean; empty?: boolean; class?: string }) {
  return (
    <Show when={props.checked} fallback={props.empty !== false ? <span aria-hidden="true" class={cn("size-5 shrink-0 rounded-full border-2 border-stroke", props.class)} /> : undefined}>
      <span aria-hidden="true" class={cn("flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-white", props.class)}>
        <IconCheck size={14} strokeWidth={3} />
      </span>
    </Show>
  );
}
