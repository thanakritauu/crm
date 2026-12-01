import { Show } from "solid-js";
import { cn } from "~/lib/utils";

/**
 * Toast (Figma Style=Style4 875:8405): พื้นเขียวอ่อน (ผิดพลาด = แดงอ่อน) มุม 16 + วงกลม 20px + ข้อความ 14/Medium
 * ลอยเหนือแถบล่าง 110px · role="status" ให้โปรแกรมอ่านหน้าจอประกาศ
 * แสดงเมื่อ text มีค่า (ผู้เรียกจัดการเวลาซ่อนเอง)
 * position="page" = หน้าที่ไม่มีแถบล่าง → ลอยเหนือขอบล่าง 32 (เท่าระยะล่างของ BottomActionBar · 2026-12-01)
 */
export function Toast(props: { text?: string; tone?: "success" | "error"; position?: "nav" | "page" }) {
  const ok = () => props.tone !== "error";
  return (
    <Show when={props.text}>
      <div class={cn("fixed-frame z-toast px-4", props.position === "page" ? "bottom-8" : "bottom-[110px]")}>
        <div class={cn("flex items-center gap-2 rounded-2xl p-4", ok() ? "bg-success-surface" : "bg-error-surface")} role="status" aria-live="polite">
          <span class={cn("flex size-5 shrink-0 items-center justify-center rounded-full text-12 text-white", ok() ? "bg-success" : "bg-error")} aria-hidden="true">
            {ok() ? "✓" : "!"}
          </span>
          <span class="text-14 font-medium text-dark">{props.text}</span>
        </div>
      </div>
    </Show>
  );
}
