import { translate } from "~/lib/i18n";
import { Show } from "solid-js";
import { IconSale, IconTicket } from "~/components/ui/icons";
import { cn } from "~/lib/utils";

/** รถส่งของ (ไอคอนคูปองส่งฟรีของเว็บ Charmiss — ecom components/shared/icons TruckIcon) */
export function CouponTruckIcon(props: { class?: string }) {
  return (
    <svg viewBox="0 0 24 24" class={props.class} fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true">
      <path d="M2.5 6.5h11v9.5h-11z" />
      <path d="M13.5 9.5h4l3.5 3.5v3h-7.5z" />
      <circle cx="6.5" cy="17.5" r="1.8" fill="white" />
      <circle cx="17" cy="17.5" r="1.8" fill="white" />
    </svg>
  );
}

/**
 * ภาพปกเริ่มต้นของคูปองที่ยังไม่มีรูป (2026-11-27) — ใช้ทั้งการ์ดคูปองและหน้ารายละเอียด
 * สี/ไอคอนแบบเว็บ Charmiss (ecom CouponCard · เจ้าของ 2026-12-14):
 *   ส่วนลด = พื้นแดงอ่อน + วงขาว ไอคอน % (IconSale) แดง + ตัวเลขแดง · ส่งฟรี = พื้นเขียวอ่อน + วงขาว รถส่งของเขียว + ตัวเลขเขียว (โครงแบบ ecom แต่ไอคอน/สีตาม DSL ของเรา · 2026-12-14)
 *   อื่น ๆ (ของฟรี / รหัสรับของรางวัล) = พื้นชมพูอ่อน + วงขาว ไอคอนตั๋วชมพู (เดิม)
 * ข้อความ: "คูปอง" · ตัวใหญ่ "ลด 10%" / "ลด ฿50" / "ส่งฟรี" · บรรทัดย่อย "สูงสุด ฿150" / "ทุกขนส่ง"
 */
export function CouponDefaultCover(props: { amount?: string; cap?: string; class?: string; size?: "md" | "lg"; tone?: "discount" | "shipping" }) {
  const lg = () => props.size === "lg";
  return (
    <div
      class={cn(
        "flex flex-col items-center justify-center gap-2",
        props.tone === "discount" ? "bg-error-surface text-error" : props.tone === "shipping" ? "bg-success-surface text-success" : "bg-primary-surface text-primary",
        props.class,
      )}
    >
      <Show
        when={props.tone}
        fallback={
          <span class={cn("flex items-center justify-center rounded-xl bg-white", lg() ? "size-16" : "size-12")}>
            <IconTicket size={lg() ? 32 : 24} />
          </span>
        }
      >
        {(tone) => (
          // สี่เหลี่ยมจัตุรัสขาว + ไอคอนสีของประเภท (ไอคอนคูปองเป็นสี่เหลี่ยมจัตุรัสเสมอ · เจ้าของ 2026-12-14)
          <span class={cn("flex items-center justify-center rounded-xl bg-white", lg() ? "size-16" : "size-12")}>
            <Show when={tone() === "shipping"} fallback={<IconSale size={lg() ? 32 : 24} />}>
              <CouponTruckIcon class={lg() ? "size-8" : "size-6"} />
            </Show>
          </span>
        )}
      </Show>
      <Show when={props.amount}>
        <span class="flex flex-col items-center">
          <span class={cn("font-medium", lg() ? "text-16" : "text-14")}>{translate("coupon.label")}</span>
          <span class={cn("font-semibold", lg() ? "text-24" : "text-18")}>{props.amount}</span>
          <Show when={props.cap}>
            <span class={cn("font-medium", lg() ? "text-14" : "text-12")}>{props.cap}</span>
          </Show>
        </span>
      </Show>
    </div>
  );
}
