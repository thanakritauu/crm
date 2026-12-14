import { Button } from "~/components/ui/button";
import { IconChevronDown } from "~/components/ui/icons";
import { cn } from "~/lib/utils";

/**
 * ชิปตัวกรองแบบ dropdown (DSL · เจ้าของ 2026-12-14) — ใช้กับทุกหน้าที่มีตัวกรอง (สิทธิพิเศษ · คูปองของฉัน …)
 * ข้อความ = "<หมวดหมู่>: <ค่าที่เลือก>" เสมอ ทั้งค่าเริ่มต้นและเมื่อเลือกแล้ว (เช่น "ช่องทาง: เว็บ Charmiss" · "เรียง: ใกล้หมดอายุก่อน")
 * ตัวอักษร 12/Regular · ลูกศรลง 16 · ค่าเริ่มต้น = ขอบเทา ตัวเทา · เลือกค่าอื่น (active) = พื้นม่วงอ่อน ตัวม่วง · กด = เปิด sheet ตัวเลือกเดียว (SortSheet)
 */
export function FilterChip(props: { label: string; value: string; active?: boolean; onClick: () => void }) {
  return (
    <Button
      size="chip"
      variant="outline"
      class={cn("min-w-0 gap-1 text-12 font-normal", props.active ? "border-secondary-surface bg-secondary-surface text-secondary" : "border-stroke text-gray")}
      onClick={props.onClick}
      aria-haspopup="dialog"
    >
      <span class="truncate">{`${props.label}: ${props.value}`}</span>
      <IconChevronDown size={16} class="shrink-0" />
    </Button>
  );
}
