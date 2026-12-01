import { A, useLocation, useNavigate } from "@solidjs/router";
import { createMemo, createSignal, For, onMount, Show } from "solid-js";
import { BannerCarousel, type BannerSlide } from "~/components/home/banner-carousel";
import { HomeConnectChip, HomeQuickActions } from "~/components/home/home-shortcuts";
import { MemberCard } from "~/components/home/member-card";
import { shouldShowWelcome, WelcomePopup } from "~/components/home/welcome-popup";
import { BottomNav, BottomNavSpacer } from "~/components/layout/bottom-nav";
import { NotificationBell } from "~/components/layout/notification-bell";
import { PlatformRefreshButton } from "~/components/platform/platform-refresh-button";
import { BalanceSplit } from "~/components/ui/balance-bar";
import { Avatar } from "~/components/ui/avatar";
import { MissionGridCard } from "~/components/mission/mission-grid-card";
import { MissionShortcutList } from "~/components/mission/mission-shortcut-card";
import { compareMissions } from "~/components/mission/mission-status";
import { connectMission } from "~/services/connect-mission";
import { privilegeState } from "~/components/privilege/privilege-card";
import { Button } from "~/components/ui/button";
import { IconChevronRight } from "~/components/ui/icons";
import { RewardGridCard } from "~/components/ui/reward-grid-card";
import { Toast } from "~/components/ui/toast";
import { useI18n } from "~/lib/i18n";
import { session } from "~/lib/session";
import { usePartnerPath } from "~/lib/theme";
import { cn, formatDate } from "~/lib/utils";
import type { Privilege } from "~/mocks/privileges";
import { missionService } from "~/services/mission-service";
import { privilegeService } from "~/services/privilege-service";
import { homeDark, showTierCard, tierSystem } from "~/prototype/settings";

/**
 * /:partner/home — หน้าแรกสมาชิก (โครงแบบ Okya · token ตาม Figma Charmiss)
 * 1. ทักทาย + กระดิ่งแจ้งเตือน (มุมขวาบน · ป้ายตัวเลขที่ยังไม่อ่าน) → /notifications
 *    (ปุ่ม QR สมาชิกเอาออก — ยังไม่มีฟีเจอร์ให้พนักงานสแกน · components/member/member-qr-modal.tsx เก็บไว้ใช้ภายหลัง)
 * 2. การ์ดแบ่งสองฝั่ง "คะแนน | คอยน์" — สองสกุลแยกกันชัดเจน:
 *    คะแนน (P) ได้จากการซื้อทุกช่องทาง → สะสมคะแนน · คอยน์ (C) ได้จากภารกิจ → ภารกิจ
 *    + บรรทัดคะแนนใกล้หมดอายุ (เมื่อเปิด "คะแนนมีวันหมดอายุ")
 * 3. แถวระดับสมาชิก (คิดจากคะแนนอย่างเดียว) + แถบความคืบหน้า → /profile/tier
 * 4. แบนเนอร์ 2:1
 * 5. ภารกิจสะสมคอยน์ — การ์ดภารกิจ 2 คอลัมน์ (ป้าย +N คอยน์)
 * 6. ใช้คะแนนแลกสินค้า — grid 2 คอลัมน์ · คะแนนไม่พอ = รูปจาง + กุญแจ + "ขาดอีก X คะแนน"
 *    (คูปองของฉันย้ายไปแท็บในหน้าแลกรางวัล + เมนูโปรไฟล์)
 * Guest: การ์ดสมาชิกแบบเดิม (ชวนสมัคร) แทนการ์ดคะแนน/ระดับ
 */
function SectionTitle(props: { title: string; href: string }) {
  const { t } = useI18n();
  return (
    <div class="flex items-center justify-between">
      <h2 class="text-18 font-semibold text-dark">{props.title}</h2>
      <A href={props.href} class="hit-area flex items-center gap-1 text-14 font-medium text-gray" aria-label={t("core.see_all_section", { title: props.title })}>
        {t("club.see_all")}
        <IconChevronRight size={16} />
      </A>
    </div>
  );
}

/**
 * สไลด์แบนเนอร์หน้าแรก — แก้รูป/ลิงก์ได้ที่นี่ที่เดียว
 * href: path ในแอป (ไม่ต้องใส่ /charmiss) หรือ URL ภายนอก https://… (เปิดแท็บใหม่) · ไม่ใส่ = กดไม่ได้
 * ลิงก์ตอนนี้เป็นตัวอย่าง (2026-11-25) — เปลี่ยนเป็นแคมเปญจริงได้
 */
const BANNER_SLIDES: BannerSlide[] = [
  { src: "/images/home/slide-1.jpg", href: "missions/cm-201" }, // Charmiss Playground → ภารกิจสะสมคอยน์
  { src: "/images/home/slide-2.jpg", href: "rewards/p-001" }, // Happy Birthday (ออม) → ของขวัญวันเกิด
  { src: "/images/home/slide-3.jpg", href: "missions" }, // แจก 5 รางวัล → หน้าภารกิจ
  { src: "/images/home/slide-4.jpg", href: "rewards" }, // Charmiss × Crayon Shin-chan → แลกรางวัล
];

export default function Home() {
  const { t } = useI18n();
  const to = usePartnerPath();
  const navigate = useNavigate();
  const location = useLocation<{ new_member?: boolean; toast?: "consent" }>();
  const [welcome, setWelcome] = createSignal(false);
  // ทดลองดีไซน์ (2026-11-26): พื้นชมพูเข้ม + การ์ดขาว — สลับได้จากเมนู prototype
  const isDark = () => homeDark();
  // การ์ดยอดหน้าแรก = คะแนนอย่างเดียว (คอยน์ไม่แสดงหน้าแรก · เจ้าของกำหนด 2026-12-01) · ระดับสมาชิกอยู่ขวาในการ์ดเดียวกัน
  const tierInCard = () => tierSystem() && showTierCard();
  // toast ที่ส่งมาจากหน้าอื่น (เช่น ยอมรับนโยบายความเป็นส่วนตัว → "บันทึกการยินยอมแล้ว") 3 วินาที (2026-12-01)
  const [toast, setToast] = createSignal<string>();
  onMount(() => {
    if (location.state?.toast === "consent") {
      setToast(t("privacy.consent_saved_toast"));
      setTimeout(() => setToast(undefined), 3000);
    }
  });
  onMount(() => {
    // สมาชิกใหม่เห็นเสมอ · คนอื่นเห็นครั้งเดียวต่อการเปิดแอป จนกว่าจะติ๊ก "ไม่ต้องแสดงอีก"
    setWelcome(!!location.state?.new_member || (session.isMember && shouldShowWelcome()));
    missionService.restore();
    connectMission.restore();
  });

  // สินค้า 4 ใบ (ไม่รวมคูปอง และที่หมดเขตแล้ว) — หมด/ยังไม่เริ่ม แสดงป้ายทับรูป
  // หน้าแรกไม่แสดงของรางวัลที่หมดแล้ว และที่หมดเขต (2026-11-26)
  const privileges = () =>
    privilegeService
      .list()
      .filter((p) => p.reward_type !== "coupon" && privilegeState(p) !== "expired_redeem" && privilegeState(p) !== "out_of_stock")
      .slice(0, 4);
  const overlayOf = (p: Privilege) => {
    const st = privilegeState(p);
    return st === "out_of_stock" ? t("common.stock_out_overlay") : st === "not_started" ? t("priv.starts_on", { date: formatDate(p.redeem_start) }) : undefined;
  };
  // การ์ดภารกิจที่กำลังทำทั้งหมด ใต้เมนูทางลัด (ตาม production) · ลำดับเดียวกับหน้าภารกิจ (compareMissions)
  const ongoing = createMemo(() => missionService.list().filter((m) => m.status === "in_progress").sort(compareMissions));
  // ส่วน "ภารกิจ" ด้านล่าง: ภารกิจที่ยังไม่ได้เริ่ม (ใหม่สุดก่อน 2 ใบ) — ที่กำลังทำแสดงเป็นการ์ดทางลัดด้านบนแล้ว ไม่ซ้ำกัน (เจ้าของเลือก 2026-12-01)
  const missions = createMemo(() =>
    missionService
      .list()
      .filter((m) => m.status === "not_started")
      .sort(compareMissions)
      .slice(0, 2),
  );

  return (
    <div class="relative min-h-screen bg-white">
      {/* พื้นหลังหัวหน้าแบบเดิม (ปิดตัวเลือก homeDark) = ไล่ชมพูอ่อน · แบบชมพูเข้ม = พื้นของกล่องสมาชิกด้านล่าง (ยาวคลุมถึงการ์ดระดับสมาชิก) */}
      <Show when={!isDark()}>
        <div class="absolute left-0 right-0 top-0 h-[240px] bg-brand-fade" />
      </Show>

      <Show
        when={session.isMember}
        fallback={
          <div class="relative px-4 pt-6">
            <MemberCard />
          </div>
        }
      >
        {/* ชมพูเข้ม: พื้นคลุมทักทาย + การ์ดคะแนน|คอยน์ + การ์ดระดับสมาชิก ทั้งหมด โค้งล่าง (2026-11-26) */}
        <div class={cn("relative flex flex-col gap-4 px-4 pt-6", isDark() && "rounded-b-3xl bg-primary pb-4")}>
          {/* ทักทาย: รูปโปรไฟล์ 64 (สูงเท่าชื่อ + แถวปุ่ม) | ชื่อ / แถวปุ่ม: เชื่อมต่อแพลตฟอร์ม … รีเฟรช · แจ้งเตือน (2026-12-01) */}
          <div class="flex items-center gap-2">
            <A href={to("profile")} class="shrink-0" aria-label={t("core.hello_name", { name: session.customer.name || session.customer.line_display_name })}>
              <Avatar size={64} onBrand={isDark()} />
            </A>
            {/* ชื่อ + แถวปุ่ม ห่าง 4 (ชิดกัน) · ทั้งกลุ่มกึ่งกลางแนวตั้งกับรูป 64 ตามที่ตาเห็น:
                บรรทัด 18px มีที่ว่างเหนือตัวอักษร ~4px → ยกทั้งกลุ่ม -mt-1 (เลื่อนขึ้น 2px) ให้กลุ่มที่เห็น (ตัวอักษร + ปุ่ม) กึ่งกลางตรงกับรูป (เจ้าของขอ 2026-12-01) */}
            <div class="-mt-1 flex min-w-0 flex-1 flex-col gap-1">
              <A href={to("profile")} class={cn("truncate text-18 font-semibold", isDark() ? "text-white" : "text-dark")}>
                {t("core.hello_name", { name: session.customer.name || session.customer.line_display_name })}
              </A>
              {/* แถวเดียวเสมอ (ไม่ตัดบรรทัด): ปุ่มเชื่อมต่อย่อ/ตัดข้อความเองถ้าที่แคบ · รีเฟรช + แจ้งเตือนไม่หด */}
              <div class="flex flex-nowrap items-center gap-2">
                {/* ปุ่มเชื่อมต่อแพลตฟอร์มแทนรหัสสมาชิก (รหัสย้ายไปหน้าโปรไฟล์) */}
                <div class="min-w-0 flex-1">
                  <HomeConnectChip />
                </div>
                {/* รีเฟรช (คะแนน + คอยน์) · แจ้งเตือน — วง 32 ไอคอน 20 อยู่แถวเดียวกับปุ่มเชื่อมต่อ */}
                <PlatformRefreshButton unit="all" />
                <NotificationBell />
              </div>
            </div>
          </div>

          {/* คะแนน | คอยน์ — BalanceSplit (pattern เดียวกับทุกหน้า) · หน้าแรกพื้นชมพูเข้ม ตัวขาว (แบบ B — เลือกแล้ว 2026-11-25) */}
          {/* ระดับสมาชิก = การ์ดขาวสอดอยู่ใต้การ์ดชมพู (ชมพูทับขอบบน 16px — ตัดสินใจ 2026-11-25) · เปิด/ปิดได้จากเมนู prototype */}
          <div class="flex flex-col">
            {/* พื้นชมพูเข้ม → การ์ดขาว (tone white) · พื้นชมพูอ่อน → การ์ดชมพูเข้ม (tone brand) */}
            {/* คะแนนอย่างเดียว · เปิดการ์ดระดับ → ซ้ายคะแนน | ขวาระดับ ในการ์ดใบเดียวกัน */}
            <BalanceSplit size="lg" tone={isDark() ? "white" : "brand"} countUp only="points" tierInline={tierInCard()} class="relative z-raised" />
          </div>
        </div>
        {/* ทางลัด 2 อัน บรรทัดเดียว (คูปองของฉัน · แลกคะแนนเป็นคูปอง) — เชื่อมต่อแพลตฟอร์มเป็นปุ่มใต้ชื่อ (2026-12-01) */}
        {/* แถบทางลัดห่างก้อนชมพู 8 (กลุ่มเดียวกับยอดคะแนน) · ระยะระหว่าง section หน้าแรก = 24 เท่ากันทุกส่วน (ทางลัด → ภารกิจ → แบนเนอร์ → ภารกิจ → แลกสิทธิพิเศษ · DSL 2026-12-01) */}
        <div class="mt-2 flex flex-col gap-6 px-4">
          <HomeQuickActions />
          {/* ภารกิจที่กำลังทำ (ตาม production) — หัวข้อ "ภารกิจ" + ดูทั้งหมด · อยู่ใต้ทางลัด · ไม่มีภารกิจที่กำลังทำ = ไม่แสดงทั้งส่วน (2026-12-01) */}
          <Show when={ongoing().length || connectMission.visible()}>
            <section class="flex flex-col gap-2">
              <SectionTitle title={t("club.missions_coins")} href={to("missions")} />
              <MissionShortcutList missions={ongoing()} />
            </section>
          </Show>
        </div>
      </Show>

      {/* แบนเนอร์ */}
      <div class="relative mt-6 px-4">
        {/* สไลด์แบนเนอร์ 2:1 · รูปจริงจากเจ้าของ (2400×1200 → ย่อ 1200×600 jpg) public/images/home/slide-1..4.jpg — 2026-11-25 */}
        <BannerCarousel slides={BANNER_SLIDES} />
      </div>

      {/* ภารกิจ (ก่อนส่วนแลกสินค้า) — ภารกิจที่ยังไม่ได้เริ่ม · ไม่มี (และเป็นสมาชิก) → ซ่อนทั้งส่วน */}
      <Show when={!session.isMember || missions().length > 0}>
      <section class="relative mt-6 flex flex-col gap-2 px-4">
        <SectionTitle title={t("club.missions_coins")} href={to("missions")} />
        <Show when={!session.isMember}>
          {/* Guest (Figma Home_Guest mode): ชวนสมัครสมาชิก */}
          <div class="flex items-center gap-2 rounded-2xl bg-secondary-surface p-4">
            <div class="min-w-0 flex-1">
              <p class="text-14 font-semibold text-dark">{t("auth.guest_mission_title")}</p>
              <p class="text-14 text-gray">{t("auth.guest_mission_desc")}</p>
            </div>
            <Button variant="primary" size="md" onClick={() => navigate(to("auth/member-check"))}>
              {t("auth.sign_up_now")}
            </Button>
          </div>
        </Show>
        <div class="grid grid-cols-12 gap-4">
          <For each={missions()}>{(m) => <MissionGridCard mission={m} />}</For>
        </div>
      </section>
      </Show>

      {/* ใช้คะแนนแลกสินค้า */}
      <section class="relative mt-6 flex flex-col gap-2 px-4">
        <SectionTitle title={t("club.redeem_with_points")} href={to("rewards")} />
        <div class="grid grid-cols-2 gap-4">
          <For each={privileges()}>
            {(p) => (
              <RewardGridCard
                href={to(`rewards/${p.id}`)}
                image={{ colors: p.cover, src: p.image }}
                title={p.title}
                cost={p.points}
                unit="points"
                balance={session.isMember ? session.customer.points : 0}
                overlay={overlayOf(p)}
              />
            )}
          </For>
        </div>
      </section>

      <div class="h-6" aria-hidden="true" />
      <BottomNavSpacer />
      <BottomNav />

      {/* popup ต้อนรับ (Figma Popup welcome 1346:5123): รูป + X · ☐ ไม่ต้องแสดงอีก · ปิดหน้าต่างนี้ */}
      <WelcomePopup open={welcome()} onClose={() => setWelcome(false)} />
      <Toast text={toast()} />
    </div>
  );
}
