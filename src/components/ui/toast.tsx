import { createEffect, createSignal, on, onCleanup, Show } from "solid-js";
import { cn } from "~/lib/utils";

/**
 * Toast (Figma Style=Style4 875:8405): พื้นเขียวอ่อน (ผิดพลาด = แดงอ่อน) มุม 16 + วงกลม 20px + ข้อความ 14/Medium
 * ลอยเหนือแถบล่าง 110px · role="status" ให้โปรแกรมอ่านหน้าจอประกาศ
 * แสดงเมื่อ text มีค่า (ผู้เรียกจัดการเวลาซ่อนเอง)
 * position="page" = หน้าที่ไม่มีแถบล่าง → ลอยเหนือขอบล่าง 32 (เท่าระยะล่างของ BottomActionBar · 2026-12-01)
 * แอนิเมชัน (2026-12-02): เข้า = เลื่อนขึ้น 16 + จางเข้า 300ms ease-out · ออก = เลื่อนลง + จางออก 200ms (ค้างไว้จนเล่นจบแล้วค่อยถอด)
 *   ผู้ใช้ตั้งลดการเคลื่อนไหว → จางอย่างเดียว ไม่เลื่อน
 */
export function Toast(props: { text?: string; tone?: "success" | "error"; position?: "nav" | "page" }) {
  const [shown, setShown] = createSignal<{ text: string; ok: boolean }>();
  const [leaving, setLeaving] = createSignal(false);
  let timer: ReturnType<typeof setTimeout> | undefined;
  createEffect(
    on(
      () => props.text,
      (text) => {
        clearTimeout(timer);
        if (text) {
          setShown({ text, ok: props.tone !== "error" });
          setLeaving(false);
        } else if (shown()) {
          setLeaving(true);
          timer = setTimeout(() => {
            setShown(undefined);
            setLeaving(false);
          }, 200);
        }
      },
    ),
  );
  onCleanup(() => clearTimeout(timer));
  return (
    <Show when={shown()}>
      {(s) => (
        <div class={cn("fixed-frame z-toast px-4", props.position === "page" ? "bottom-8" : "bottom-[110px]")}>
          <div
            class={cn(
              "flex items-center gap-2 rounded-2xl p-4",
              s().ok ? "bg-success-surface" : "bg-error-surface",
              leaving()
                ? "duration-200 ease-in animate-out fade-out fill-mode-forwards motion-safe:slide-out-to-bottom-4"
                : "duration-300 ease-out animate-in fade-in motion-safe:slide-in-from-bottom-4",
            )}
            role="status"
            aria-live="polite"
          >
            <span class={cn("flex size-5 shrink-0 items-center justify-center rounded-full text-12 text-white", s().ok ? "bg-success" : "bg-error")} aria-hidden="true">
              {s().ok ? "✓" : "!"}
            </span>
            <span class="text-14 font-medium text-dark">{s().text}</span>
          </div>
        </div>
      )}
    </Show>
  );
}
