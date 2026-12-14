import { TabHeader } from "~/components/layout/tab-header";
import { A, useLocation, useNavigate } from "@solidjs/router";
import { createMemo, createSignal, For, onMount, Show } from "solid-js";
import { BannerCarousel, type BannerSlide } from "~/components/home/banner-carousel";
import { HomeConnectChip } from "~/components/home/home-shortcuts";
import { shouldShowWelcome, WelcomePopup } from "~/components/home/welcome-popup";
import { BottomNav, BottomNavSpacer } from "~/components/layout/bottom-nav";
import { PlatformRefreshButton } from "~/components/platform/platform-refresh-button";
import { BalanceSplit } from "~/components/ui/balance-bar";
import { Avatar } from "~/components/ui/avatar";
import { MissionShortcutList } from "~/components/mission/mission-shortcut-card";
import { compareMissions } from "~/components/mission/mission-status";
import { connectMission } from "~/services/connect-mission";
import { privilegeState } from "~/components/privilege/privilege-card";
import { IconChevronRight, IconTicket } from "~/components/ui/icons";
import { couponTicketGridClass, FigmaCouponCard } from "~/components/figma/coupon-card";
import { EmptyData } from "~/components/ui/empty-data";
import { RewardGridCard } from "~/components/ui/reward-grid-card";
import { Toast } from "~/components/ui/toast";
import { useI18n } from "~/lib/i18n";
import { session } from "~/lib/session";
import { usePartnerPath } from "~/lib/theme";
import { formatDate } from "~/lib/utils";
import type { Privilege } from "~/mocks/privileges";
import { missionService } from "~/services/mission-service";
import { privilegeService } from "~/services/privilege-service";
import { homeNoMissions, homeNoPrivileges, showTierCard, tierSystem } from "~/prototype/settings";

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
    setWelcome(!!location.state?.new_member || shouldShowWelcome());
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
  // คูปองพร้อมใช้ — หมดอายุใกล้สุดก่อน (แบบแท็บพร้อมใช้ในคูปองของฉัน) · สูงสุด 4 ใบ
  const readyCoupons = () =>
    session.myCoupons
      .filter((c) => c.status === "available")
      // คูปองเว็บ Charmiss ขึ้นก่อน (priority หลัก · 2026-12-14) แล้วตามวันหมดอายุ
      .sort((a, b) => Number(b.channel === "web") - Number(a.channel === "web") || a.expires_at.localeCompare(b.expires_at))
      .slice(0, 4);
  // การ์ดภารกิจที่กำลังทำทั้งหมด ใต้เมนูทางลัด (ตาม production) · ลำดับเดียวกับหน้าภารกิจ (compareMissions)
  const ongoing = createMemo(() => missionService.list().filter((m) => m.status === "in_progress").sort(compareMissions));
  // การ์ดภารกิจหน้าแรก = แนวนอนอย่างเดียว (ส่วนการ์ดแนวตั้ง "ยังไม่ได้เริ่ม" ใต้แบนเนอร์เอาออก — เจ้าของ 2026-12-02 · ดูได้ที่เมนูภารกิจ)

  return (
    <div class="relative min-h-screen bg-white">
        {/* หัวหน้าแนว C (เจ้าของ 2026-12-14 · components/layout/tab-header): แถวบน 40 = รูป 40 + "สวัสดี ชื่อ" · ขวา = เชื่อมต่อแพลตฟอร์ม · รีเฟรช · กระดิ่ง
            การ์ดคะแนน | ระดับ ตำแหน่งเดียวกับทุกหน้าในเมนูล่าง (การ์ดคงสเปกเดิม) */}
        <TabHeader
          leading={
            <A href={to("profile")} class="flex min-w-0 items-center gap-2">
              <Avatar size={40} onBrand />
              <span class="truncate text-18 font-semibold text-white">{t("core.hello_name", { name: session.customer.name || session.customer.line_display_name })}</span>
            </A>
          }
          actions={
            <>
              <div class="min-w-0">
                <HomeConnectChip />
              </div>
              <PlatformRefreshButton unit="all" />
            </>
          }
        >
          <BalanceSplit size="lg" tone="white" countUp only="points" tierInline={tierInCard()} class="relative z-raised" />
        </TabHeader>
        {/* ไม่มีแถบทางลัดแล้ว (คูปองของฉัน · แลกคะแนนเป็นคูปอง อยู่ในเมนูสิทธิพิเศษ — เจ้าของเอาออก 2026-12-02) */}
        {/* ระยะระหว่าง section หน้าแรก = 24 เท่ากันทุกส่วน (ก้อนชมพู → ภารกิจ → แบนเนอร์ → ภารกิจ → สิทธิพิเศษ · DSL 2026-12-01) */}
        {/* ภารกิจที่กำลังทำ (ตาม production) — หัวข้อ "ภารกิจ" + ดูทั้งหมด · ไม่มีภารกิจที่กำลังทำ = ไม่แสดงทั้งส่วน (2026-12-01) */}
        {/* เปิดตัวเลือก prototype "หน้าแรกยังไม่มีภารกิจ" = ซ่อนทั้งส่วน (2026-12-04) */}
        {/* ภารกิจสำคัญ (เชื่อมต่อแพลตฟอร์ม) ต้องเห็นทุกคน (เจ้าของ 2026-12-14) → ส่วนภารกิจแสดงเสมอ · prototype "หน้าแรกยังไม่มีภารกิจ" = ซ่อนเฉพาะภารกิจอื่น */}
        <section class="mt-6 flex flex-col gap-2 px-4">
          <SectionTitle title={t("club.missions_coins")} href={to("missions")} />
          <MissionShortcutList missions={homeNoMissions() ? [] : ongoing()} />
        </section>

      {/* แบนเนอร์ */}
      <div class="relative mt-6 px-4">
        {/* สไลด์แบนเนอร์ 2:1 · รูปจริงจากเจ้าของ (2400×1200 → ย่อ 1200×600 jpg) public/images/home/slide-1..4.jpg — 2026-11-25 */}
        <BannerCarousel slides={BANNER_SLIDES} />
      </div>


      {/* ใช้คะแนนแลกสินค้า — ไม่มีสิทธิพิเศษให้แสดง (หรือเปิดตัวเลือก prototype "หน้าแรกยังไม่มีสิทธิพิเศษ") = ซ่อนทั้งส่วน แบบเดียวกับส่วนภารกิจ */}
      <Show when={!homeNoPrivileges() && privileges().length > 0}>
      <section class="relative mt-6 flex flex-col gap-2 px-4">
        <SectionTitle title={t("club.redeem_with_points")} href={to("rewards")} />
        {/* แสดงสูงสุด 4 ใบ → มือถือ/แท็บเล็ต 2×2 · คอลัมน์กว้าง (Desktop) 1×4 — ไม่ใช้ 3 คอลัมน์ (ใบที่ 4 จะค้างแถวเดียว) */}
        <div class="grid grid-cols-2 gap-4 frame-lg:grid-cols-4">
          <For each={privileges()}>
            {(p) => (
              <RewardGridCard
                href={to(`rewards/${p.id}`)}
                image={{ colors: p.cover, src: p.image }}
                title={p.title}
                cost={p.points}
                unit="points"
                balance={session.customer.points}
                overlay={overlayOf(p)}
              />
            )}
          </For>
        </div>
      </section>
      </Show>

      {/* คูปองของฉัน · พร้อมใช้ (เจ้าของขอ 2026-12-11 · ต่อจากส่วนใช้คะแนนแลกสินค้า · ตาม Figma Logic box §14)
          - ยังไม่เคยมีคูปอง → ไม่แสดงส่วนนี้
          - มีคูปองพร้อมใช้ → การ์ดคูปอง เรียงหมดอายุใกล้สุดก่อน · มือถือ/แท็บเล็ต 2 ใบ · คอลัมน์กว้าง 4 ใบ · "ดูทั้งหมด" → คูปองของฉัน
          - เคยมีแต่ใช้/หมดอายุหมดแล้ว → สถานะว่าง + ปุ่มแลกคะแนนเป็นคูปอง
          ดูทั้ง 3 สถานะได้จากเมนู prototype › คูปองของฉัน */}
      <Show when={session.myCoupons.length > 0}>
        <section class="mt-6 flex flex-col gap-2 px-4">
          <SectionTitle title={t("home.my_coupon")} href={to("wallet/coupons")} />
          <Show
            when={readyCoupons().length > 0}
            fallback={
              <div class="rounded-2xl bg-white shadow-card">
                <EmptyData class="py-6" icon={IconTicket} title={t("home.no_ready_coupons")} description={t("core.no_coupons_desc")} action={{ label: t("core.redeem_coupon_cta"), href: to("rewards/points-to-coupon") }} />
              </div>
            }
          >
            <div class={couponTicketGridClass}>
              {/* แสดง 4 ใบทุกขนาดจอ · ตั๋วแบบ ecom: มือถือเรียง 1 คอลัมน์ · จอใหญ่ 2×2 (เจ้าของ 2026-12-14) */}
              <For each={readyCoupons()}>{(c) => <FigmaCouponCard coupon={c} href={to(`wallet/coupons/${c.id}`)} />}</For>
            </div>
          </Show>
        </section>
      </Show>

      <div class="h-6" aria-hidden="true" />
      <BottomNavSpacer />
      <BottomNav />

      {/* popup ต้อนรับ (Figma Popup welcome 1346:5123): รูป + X · ☐ ไม่ต้องแสดงอีก · ปิดหน้าต่างนี้ */}
      <WelcomePopup open={welcome()} onClose={() => setWelcome(false)} />
      <Toast text={toast()} />
    </div>
  );
}
