import { A } from "@solidjs/router";
import { For, Show } from "solid-js";
import { Dynamic } from "solid-js/web";
import { PlatformTile } from "~/components/platform/platform-icon";
import { IconCoins, IconLink, IconTicket } from "~/components/ui/icons";
import { useI18n } from "~/lib/i18n";
import { usePartnerPath } from "~/lib/theme";
import { cn } from "~/lib/utils";
import { platformService } from "~/services/platform-service";

/**
 * ทางลัดหน้าแรก
 * 1. HomeQuickActions: แถบม่วง 2 ทางลัด คูปองของฉัน (→ /wallet/coupons) · แลกคะแนนเป็นคูปอง — เดิมอยู่หน้าแรก (เอาออก 2026-12-02) · ตอนนี้อยู่หน้าสิทธิพิเศษ ใต้ก้อนชมพู เหนือแท็บ (2026-12-02)
 *    แคปซูลม่วงอ่อนอันเดียว แบ่ง 2 ฝั่ง + เส้นคั่นกลาง (แบบแท็บที่เลือก) · ไอคอน 16 + ชื่อบรรทัดเดียว 14/Medium สีม่วง (ประวัติคะแนนเอาออก — มีที่การ์ดคะแนน ">")
 *    (เชื่อมต่อแพลตฟอร์มย้ายไปเป็นปุ่มใต้ชื่อด้านบน — 2026-12-01)
 * 2. HomeConnectChip: ปุ่มเชื่อมต่อแพลตฟอร์มใต้ชื่อ (แทนรหัสสมาชิก · รหัสย้ายไปหน้าโปรไฟล์)
 *    ยังไม่เชื่อมเลย = ไอคอนมือถือ + "เชื่อมต่อแพลตฟอร์ม" (ไม่มี "ออนไลน์" · 2026-12-01) · เชื่อมแล้ว ≥ 1 = โลโก้แพลตฟอร์มที่เชื่อม (มี ✓ เขียว) + "เชื่อมต่อแล้ว"
 *    เชื่อม 1 แพลตฟอร์มก็ถือว่าเรียบร้อย — ไม่มีป้าย x/4 ไม่บังคับให้ครบ (เจ้าของกำหนด 2026-12-01)
 */
const connectedPlatforms = () => platformService.list().filter((p) => p.is_enabled && p.status);

export function HomeConnectChip() {
  const { t } = useI18n();
  const to = usePartnerPath();
  return (
    <A href={to("profile/platforms")} class="flex h-8 w-fit max-w-full items-center gap-1 rounded-full bg-white px-2 text-12 font-medium text-dark shadow-card">
      <Show
        when={connectedPlatforms().length}
        fallback={
          <>
            {/* ยังไม่เชื่อมเลย → ไอคอนมือถือเด้งเบาๆ ชวนกด (ปิดเมื่อผู้ใช้ตั้งลดการเคลื่อนไหว · 2026-12-01) */}
            <IconLink size={16} class="shrink-0 motion-safe:animate-badge-nudge" />
            <span class="truncate">{t("club.connect_chip")}</span>
          </>
        }
      >
        <span class="flex shrink-0 items-center gap-1">
          <For each={connectedPlatforms()}>{(p) => <PlatformTile platform={p} connected size={20} />}</For>
        </span>
        <span class="truncate">{t("platform.connected")}</span>
      </Show>
    </A>
  );
}

export function HomeQuickActions(props: { class?: string }) {
  const { t } = useI18n();
  const to = usePartnerPath();
  const items = () => [
    { key: "coupons", label: t("club.qa_coupons_line"), icon: IconTicket, href: "wallet/coupons" },
    { key: "exchange", label: t("club.qa_exchange_line"), icon: IconCoins, href: "rewards/points-to-coupon" },
  ];
  return (
    // สี (เจ้าของขอ 2026-12-02): พื้นชมพูอ่อน · ไอคอนชมพูเข้ม · ตัวอักษรดำ · ยังจัดกลาง ไม่มี ">" (ลองชิดซ้าย+">" แล้ว คำยาวโดนตัด → ไม่เอา)
    // เดิม: แถบม่วงอ่อนอันเดียว (สีรองของแบรนด์) มุม 16 สูง 56 — ไม่ใช่ทรงแคปซูล จะได้ไม่ดูเป็นปุ่ม · แบ่ง 2 ฝั่ง + เส้นคั่นกลาง (สูง 24 ม่วงจาง) · ไอคอน 20 / ตัว 14 ม่วง (เจ้าของขอ 2026-12-01)
    <nav class={cn("flex h-14 items-center rounded-2xl bg-primary-surface text-dark", props.class)} aria-label={t("club.qa_title")}>
      <For each={items()}>
        {(it, i) => (
          <>
            <Show when={i() > 0}>
              {/* เส้นคั่นม่วงจาง 30% ห่างบน-ล่าง 16 (สูง 24 ในแถบ 56) — แบบเดียวกับกล่องตัวเลขหน้ารายละเอียดรางวัล (DSL 2026-12-01) */}
              <span class="h-6 w-px shrink-0 bg-primary opacity-30" aria-hidden="true" />
            </Show>
            <A href={to(it.href)} class="flex h-full min-w-0 flex-1 items-center justify-center gap-2 rounded-2xl px-2">
              <Dynamic component={it.icon} size={20} class="shrink-0 text-primary" />
              {/* ชื่อบรรทัดเดียว (คีย์ *_line — ไม่ตัดบรรทัด) */}
              <span class="truncate text-14 font-medium">{it.label}</span>
            </A>
          </>
        )}
      </For>
    </nav>
  );
}
