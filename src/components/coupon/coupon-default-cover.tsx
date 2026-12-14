import { translate } from "~/lib/i18n";
import { Show } from "solid-js";
import { IconTicket } from "~/components/ui/icons";
import { cn } from "~/lib/utils";

/**
 * ภาพปกเริ่มต้นของคูปองที่ยังไม่มีรูป (2026-11-27) — ใช้ทั้งการ์ดคูปองและหน้ารายละเอียด
 * พื้นชมพูอ่อน + วงขาว ไอคอนตั๋วชมพู (DSL พื้นอ่อน + ไอคอนสีเดียวกันเข้ม)
 * ข้อความแบบเว็บ Charmiss (2026-12-14 · lib/coupon-text couponAmount): "คูปอง" · ตัวใหญ่ "ลด 10%" / "ลด ฿50" / "ส่งฟรี" · บรรทัดย่อย "สูงสุด ฿150" / "ทุกขนส่ง"
 */
export function CouponDefaultCover(props: { amount?: string; cap?: string; class?: string; size?: "md" | "lg" }) {
  return (
    <div class={cn("flex flex-col items-center justify-center gap-2 bg-primary-surface text-primary", props.class)}>
      <span class={cn("flex items-center justify-center rounded-full bg-white", props.size === "lg" ? "size-16" : "size-12")}>
        <IconTicket size={props.size === "lg" ? 32 : 24} />
      </span>
      <Show when={props.amount}>
        <span class="flex flex-col items-center">
          <span class={cn("font-medium", props.size === "lg" ? "text-16" : "text-14")}>{translate("coupon.label")}</span>
          <span class={cn("font-semibold", props.size === "lg" ? "text-24" : "text-18")}>{props.amount}</span>
          <Show when={props.cap}>
            <span class={cn("font-medium", props.size === "lg" ? "text-14" : "text-12")}>{props.cap}</span>
          </Show>
        </span>
      </Show>
    </div>
  );
}
