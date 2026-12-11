import { splitProps, type ComponentProps } from "solid-js";
import { cn } from "~/lib/utils";

/** หน้าตาการ์ด (พื้นขาว มุม 16 + เงา Card) — ใช้กับ element อื่นที่ต้องเป็นการ์ด เช่น <A>, <li>, <button> */
export const cardClass = "rounded-2xl bg-white shadow-card";

/**
 * grid การ์ด (ของรางวัล / ภารกิจ / คูปอง) — ระบบเดียวทั้งเว็บ ตามความกว้างคอลัมน์แอป (container query)
 * มือถือ 2 คอลัมน์ · คอลัมน์ ≥ 560 (Tablet / Laptop) 3 คอลัมน์ · ≥ 840 (Desktop) 4 คอลัมน์ · ห่าง 16
 * การ์ดในนี้ไม่ต้องใส่ col-span · ข้อความเต็มแถว (เช่น ว่าง) ใช้ col-span-full
 */
export const cardGridClass = "grid grid-cols-2 gap-4 frame-md:grid-cols-3 frame-lg:grid-cols-4";

/** Card — พื้นขาว มุม 16 + เงา Card (Figma effect "Card") · padding ใส่เองตามเนื้อหา (ปกติ p-4) */
export function Card(props: ComponentProps<"div">) {
  const [local, others] = splitProps(props, ["class"]);
  return <div class={cn(cardClass, local.class)} {...others} />;
}
