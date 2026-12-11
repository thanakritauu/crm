import { useLocation, useNavigate } from "@solidjs/router";
import { For, onMount } from "solid-js";
import { emitFlyTargetReady } from "~/components/layout/fly-to-home";
import { Dynamic } from "solid-js/web";
import { useI18n } from "~/lib/i18n";
import { useTheme } from "~/lib/theme";
import { cn } from "~/lib/utils";
import { IconGift, IconGiftBold, IconHome, IconHomeBold, IconMission, IconMissionBold, IconUser, IconUserBold } from "~/components/ui/icons";

/**
 * NavBottom — ตาม Figma "Nav" (component 2022:*)
 * พื้นขาว shadow-card (เงาแบบเดียวทั้งเว็บ · 2026-12-02) pb-8 · ช่องละ 60px · ไอคอน 16px + ข้อความ 12/400
 * active: ไอคอนชมพู (+พื้นชมพูอ่อน) และตัวอักษร text-primary, ปกติ text-dark
 * ช่องกลาง "สะสมคะแนน": ไอคอน EarnPoint 48px ยกขึ้น (top -24px)
 * เรียง: หน้าแรก · แลกรางวัล (คะแนน) · [สะสมคะแนน] · ภารกิจ (คอยน์) · โปรไฟล์ — ฝั่งซ้ายเรื่องคะแนน ฝั่งขวาเรื่องคอยน์
 * (เดิมช่องที่ 4 = แจ้งเตือน → ย้ายเป็นกระดิ่งมุมขวาบนหน้าแรก + แถวในโปรไฟล์ — NotificationBell)
 * ไอคอน: Solar Linear (Home / Gift / CupStar / User) · active = Solar Bold (ทึบ) สีชมพู (2026-11-27) · ปุ่มกลางยังเป็นไอคอนสะสมคะแนนของแบรนด์
 */
export const NAV_ITEMS: { path: string; key: string; icon?: typeof IconHome; iconActive?: typeof IconHome }[] = [
  { path: "home", key: "component.nav_bottom.home", icon: IconHome, iconActive: IconHomeBold },
  { path: "rewards", key: "rw.title", icon: IconGift, iconActive: IconGiftBold },
  { path: "earn", key: "component.nav_bottom.collect_points" },
  { path: "missions", key: "mission.mission", icon: IconMission, iconActive: IconMissionBold },
  { path: "profile", key: "component.nav_bottom.profile", icon: IconUser, iconActive: IconUserBold },
];

export function BottomNav() {
  const { t } = useI18n();
  const { partner } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const isActive = (path: string) => location.pathname.startsWith(`/${partner()}/${path}`);
  // คะแนน/คอยน์ที่สะสมตอนอยู่หน้าที่ไม่มีเมนูล่าง → ปลิวมาหาปุ่มหน้าแรกตอนเมนูโผล่ (FlyToHome)
  onMount(emitFlyTargetReady);

  return (
    // เมนูล่างอยู่ล่างจอทุกขนาด (ไม่เปลี่ยนเป็นเมนูข้าง — เจ้าของ 2026-12-11) · กว้างเท่าคอลัมน์แอป (.fixed-frame)
    <nav class="fixed-frame bottom-0 z-bar bg-white pb-8 shadow-card">
      {/* 5 ช่องกว้างเท่ากันเต็มความกว้าง (ไม่มี padding ซ้ายขวา) — ระยะห่างเท่ากันทุกขนาดจอ */}
      <div class="relative grid grid-cols-5 items-end">
        <For each={NAV_ITEMS}>
          {(item) =>
            item.icon ? (
              <button
                type="button"
                data-nav={item.path}
                onClick={() => navigate(`/${partner()}/${item.path}`)}
                class="flex min-w-0 flex-col items-center justify-end gap-2 pb-1 pt-2"
              >
                <span class="relative flex">
                  <Dynamic component={isActive(item.path) ? (item.iconActive ?? item.icon) : item.icon} size={16} class={isActive(item.path) ? "text-primary" : "text-dark"} />
                </span>
                <span class={cn("whitespace-nowrap text-12 font-medium", isActive(item.path) ? "text-primary" : "text-dark")}>{t(item.key)}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigate(`/${partner()}/${item.path}`)}
                class="group relative flex h-[54px] min-w-0 flex-col items-center"
              >
                <span class="absolute top-[-24px] flex flex-col items-center gap-2">
                  {/* ไอคอน P (ไฟล์ของแบรนด์) + ขอบขาว/เงาให้ดูยกขึ้นเหมือนเดิม */}
                  <img src="/images/icons/point.png" alt="" width="48" height="48" class="size-12 rounded-full border-[3px] border-white shadow-card transition group-active:scale-95" />
                  <span class={cn("whitespace-nowrap text-12 font-medium", isActive(item.path) ? "text-primary" : "text-dark")}>{t(item.key)}</span>
                </span>
              </button>
            )
          }
        </For>
      </div>
    </nav>
  );
}

/** เว้นที่ให้ BottomNav */
export const BottomNavSpacer = () => <div class="h-[100px]" aria-hidden="true" />;

