import { A, useLocation, useNavigate } from "@solidjs/router";
import { createSignal, For, onCleanup, onMount, Show, type JSX } from "solid-js";
import { LanguageSheet } from "~/components/figma/language-sheet";
import { BalanceBar, BalanceSplit } from "~/components/ui/balance-bar";
import { BottomNav, BottomNavSpacer } from "~/components/layout/bottom-nav";
import { Button } from "~/components/ui/button";
import { Card } from "~/components/ui/card";
import { AlertDialog } from "~/components/ui/modal";
import { useI18n } from "~/lib/i18n";
import { session, sessionActions } from "~/lib/session";
import { usePartnerPath } from "~/lib/theme";
import { cn } from "~/lib/utils";
import { Toast } from "~/components/ui/toast";
import { showTierCard, tierSystem } from "~/prototype/settings";
import { Avatar } from "~/components/ui/avatar";
import { takeFlash } from "~/lib/navigation";
import { UnreadBadge } from "~/components/layout/notification-bell";
import { IconBell, IconChevronRight, IconCoins, IconCrown, IconGift, IconHistory, IconLogout, IconMapPin, IconSettings, IconShield, IconLink, IconTicket, IconUser, IconPen } from "~/components/ui/icons";

/**
 * /:partner/profile — โปรไฟล์ + เมนูบัญชี (มี BottomNav)
 * ต้นฉบับ: index-4238b4cb — แถบสี h-[90px] + รูปโปรไฟล์ 64px + ชื่อ, เมนูเป็นกลุ่ม (หัวกลุ่ม 12px #637381)
 *   แถว: ไอคอน 20px + ชื่อ 16/500 py-[16px] + ลูกศรขวา, เส้นคั่น border-[#EBEBEB]
 *   กลุ่ม "โปรไฟล์": ข้อมูลส่วนตัว, ที่อยู่จัดส่ง (pick-address), แลกคะแนนเป็นคูปอง (exchange-point)
 *   กลุ่ม "การตั้งค่า": เชื่อมต่อแพลตฟอร์มออนไลน์, ภาษา (เปิด dialog เลือกภาษา)
 *   guest → การ์ด bg-secondary-surface "คุณยังไม่ได้เป็นสมาชิก" + ปุ่มสมัครสมาชิก, เมนูกดไม่ได้
 *   กลับมาจากหน้าแก้ไขพร้อม state.status → toast "อัปเดตข้อมูล สำเร็จ" 3 วินาที
 * Figma (871:4783): แถบชมพู 171px + การ์ดคะแนนรวม + เมนู + bottom sheet เลือกภาษา — เก็บเมนู "แลกคะแนนเป็นคูปอง" ของเว็บจริงไว้
 * (เดิม) Prototype: ตัด exchange-point (ยังไม่มีหน้า), เพิ่มกลุ่ม "กิจกรรมของฉัน" (คูปอง/ประวัติคะแนน/ประวัติคอยน์)
 *   และ การตั้งค่า / นโยบาย / ออกจากระบบ (sessionActions.logout → landing) ตาม brief
 *   ที่อยู่จัดส่ง → personal-information/address (แทน pick-address)
 */
type MenuItem = { name: string; icon: () => JSX.Element; path?: string; onClick?: () => void; danger?: boolean; badge?: () => JSX.Element };

/** ไอคอนเมนู 16px — Solar Linear (สี = text-gray ผ่าน currentColor) */
const Icons = {
  user: () => <IconUser size={16} />,
  crown: () => <IconCrown size={16} />,
  bell: () => <IconBell size={16} />,
  pin: () => <IconMapPin size={16} />,
  ticket: () => <IconTicket size={16} />,
  history: () => <IconHistory size={16} />,
  coin: () => <IconCoins size={16} />,
  gift: () => <IconGift size={16} />,
  link: () => <IconLink size={16} />,
  globe: () => <img src={session.language === "en" ? "/images/figma/flag-en.png" : "/images/figma/flag-th.png"} alt="" width="16" height="16" class="rounded-full" />,
  gear: () => <IconSettings size={16} />,
  shield: () => <IconShield size={16} />,
  logout: () => <IconLogout size={16} />,
};

export default function Profile() {
  const { t } = useI18n();
  const to = usePartnerPath();
  const navigate = useNavigate();
  const location = useLocation<{ status?: "success" | "failed"; update?: string }>();
  const [languageOpen, setLanguageOpen] = createSignal(false);
  const [logoutOpen, setLogoutOpen] = createSignal(false);
  const [toast, setToast] = createSignal<{ ok: boolean; text: string }>();

  onMount(() => {
    const sent = takeFlash<{ status?: "success" | "failed"; update?: string }>() ?? location.state;
    const status = sent?.status;
    if (status !== "success" && status !== "failed") return;
    const ok = status === "success";
    const isUpdate = !!sent?.update;
    setToast({
      ok,
      text: t(isUpdate ? (ok ? "profile.update_success" : "profile.update_failed") : ok ? "profile.address_success" : "profile.address_failed"),
    });
    const timer = setTimeout(() => setToast(undefined), 3000);
    onCleanup(() => clearTimeout(timer));
  });

  const isGuest = () => !session.isMember;

  /**
   * เมนู: โปรไฟล์ (ข้อมูลส่วนตัว / ที่อยู่) · กระเป๋าของฉัน (คูปองของฉัน / ประวัติ) · การตั้งค่า (แพลตฟอร์ม / นโยบาย / ภาษา)
   * "แลกคะแนนเป็นคูปอง" ย้ายไปหน้าแลกรางวัล (แท็บคูปอง) เพราะเป็นเรื่องการแลก ไม่ใช่ข้อมูลผู้ใช้
   */
  const groups = (): { group: string; menu: MenuItem[] }[] => [
    // กลุ่มคูปองและประวัติอยู่บนสุด (ตัดสินใจ 2026-11-25)
    {
      group: t("rw.wallet_group"),
      menu: [
        // คูปองของฉัน: แสดงเมื่อเคยแลกคูปองแล้ว → แท็บคูปองของฉันในหน้าแลกรางวัล
        ...(session.myCoupons.length ? [{ name: t("home.my_coupon"), icon: Icons.ticket, path: "wallet/coupons" }] : []),
        // ลำดับ (ตัดสินใจ 2026-11-25): คูปองของฉัน · แลกคะแนนเป็นคูปอง · ประวัติคะแนนและคอยน์ · ประวัติการแลกของรางวัล
        { name: t("profile.exchange_points_menu"), icon: Icons.coin, path: "rewards/points-to-coupon" },
        // ไม่มีเมนูประวัติคะแนน/คอยน์ (เจ้าของเอาออก 2026-12-02) — ประวัติคะแนน = "ดูประวัติ >" บนการ์ดคะแนน · ประวัติคอยน์ = แถบ "ดูประวัติคอยน์" หน้าภารกิจ
        // ทางลัดไปแท็บ "ประวัติการแลก" ในเมนูสิทธิพิเศษ (ที่อยู่จริงอยู่ในเมนูสิทธิพิเศษ · sitemap 2026-12-02)
        { name: t("rw.my_redemptions"), icon: Icons.gift, path: "rewards?type=history" },
      ],
    },
    {
      group: t("profile.profile_group"),
      menu: [
        // ข้อมูลส่วนตัว ย้ายเป็นปุ่มแคปซูลขาวชิดขวาในส่วนหัว (เจ้าของ 2026-12-04)
        ...(tierSystem() ? [{ name: t("tier.title"), icon: Icons.crown, path: "profile/tier" }] : []),
        { name: t("profile.shipping_address"), icon: Icons.pin, path: "profile/addresses" },
        // การแจ้งเตือน + ป้ายตัวเลขที่ยังไม่อ่าน — ย้ายออกจากหมวดการตั้งค่า (ไม่ใช่การตั้งค่า · 2026-11-26)
        { name: t("notification.title"), icon: Icons.bell, path: "notifications", badge: () => <UnreadBadge /> },
      ],
    },
    {
      group: t("profile.settings_group"),
      menu: [
        // เชื่อมต่อแพลตฟอร์มออนไลน์อยู่บนสุดของหมวดการตั้งค่า (2026-11-26)
        { name: t("profile.connect_platform"), icon: Icons.link, path: "profile/platforms" },
        { name: t("common.privacy_policy"), icon: Icons.shield, path: "profile/privacy" },
        {
          name: session.language === "en" ? t("profile.language_english") : t("profile.language_thai"),
          icon: Icons.globe,
          onClick: () => setLanguageOpen(true),
        },
      ],
    },
  ];

  const open = (item: MenuItem) => {
    if (isGuest() && !item.danger) return;
    if (item.onClick) return item.onClick();
    if (item.path) navigate(to(item.path), { state: { profile: true } });
  };

  const logout = () => {
    sessionActions.logout();
    navigate(to("welcome"), { replace: true });
  };

  return (
    <div class="min-h-screen bg-white">
      {/* ส่วนหัว (Figma Profile_Member 871:4784): รูป 64px + ชื่อ 18/700 สีขาว
          พื้นชมพูคลุมลงมาถึงใต้การ์ดคะแนน|คอยน์ (เหมือนหน้าแรก — 2026-11-26) · โค้งล่าง rounded-b-3xl (DSL) · เว้นล่าง 16 เท่าซ้ายขวา */}
      <div class="flex w-full flex-col gap-4 rounded-b-3xl bg-primary px-4 pb-4 pt-6">
        {/* รูป | ชื่อ / ID — วางแบบทักทายหน้าแรก (เจ้าของ 2026-12-04): รูป 64 ซ้าย · ชื่อ 18/Semi ขาว · รหัสสมาชิก 12 ขาว · ปุ่มแคปซูลขาว "ข้อมูลส่วนตัว" ชิดขวา */}
        {/* ชื่อ + รหัสสมาชิกชิดกัน (ไม่มีช่องว่าง · เจ้าของ 2026-12-04 — เดิมรหัสอยู่แถวเดียวกับปุ่ม สูง 32 เลยห่างจากชื่อ) · ปุ่ม "ข้อมูลส่วนตัว" ชิดขวา กึ่งกลางแนวตั้งกับรูป */}
        <div class="flex items-center gap-2">
          <Avatar size={64} guest={isGuest()} />
          <div class="flex min-w-0 flex-1 flex-col">
            <p class="truncate text-18 font-semibold text-white">
              {isGuest() ? t("me.guest_name") : session.customer.name ? `${session.customer.name} ${session.customer.surname}` : session.customer.line_display_name}
            </p>
            {/* รหัสสมาชิก (ย้ายมาจากหน้าแรก — ที่นั่นเป็นปุ่มเชื่อมต่อแพลตฟอร์มแทน · 2026-12-01) */}
            <Show when={!isGuest()}>
              <p class="truncate text-12 text-white">{session.customer.member_code}</p>
            </Show>
          </div>
          <Show when={!isGuest()}>
            <A
              href={to("profile/info")}
              state={{ profile: true }}
              class="flex h-8 shrink-0 items-center gap-1 rounded-full bg-white px-2 text-12 font-medium text-dark shadow-card"
            >
              <IconPen size={16} class="shrink-0" />
              <span>{t("profile.edit_personal_info")}</span>
            </A>
          </Show>
        </div>
        {/* คะแนน | คอยน์ — ทำงานเหมือนการ์ดหน้าแรกเสมอ (ตัดสินใจ 2026-11-25): กดได้แค่ ">" → ประวัติคะแนน/คอยน์ · ตัวเลขนับขึ้น */}
        <Show when={!isGuest()} fallback={<BalanceBar unit="points" inline history={false} />}>
          {/* การ์ดคะแนน | ระดับสมาชิก แบบหน้าแรกทุกจุด รวม ">" (เจ้าของ 2026-12-04: ตอนแรกไม่มี ">" แล้วขอให้มีเหมือนกันทั้งหมด · แทนการ์ดที่มีปุ่ม "ดูประวัติคะแนน") */}
          <BalanceSplit size="lg" tone="white" only="points" tierInline={tierSystem() && showTierCard()} />
        </Show>
      </div>

      <div class="mt-4 flex flex-col gap-4 px-4">

        {/* ยังไม่เป็นสมาชิก (Figma Profile_Guest 871:4904) */}
        <Show when={isGuest()}>
          <Card class="flex items-center justify-between gap-2 p-4">
            <div class="w-[210px] max-w-[65%]">
              <p class="text-14 font-semibold text-dark">{t("me.guest_title")}</p>
              <p class="mt-1 text-14 text-gray">{t("me.guest_description")}</p>
            </div>
            <Button variant="primary" size="sm" onClick={() => navigate(to("auth/member-check"))}>
              {t("profile.register_button")}
            </Button>
          </Card>
          {/* Guest เปลี่ยนภาษาได้ */}
          <button type="button" onClick={() => setLanguageOpen(true)} class="flex w-full items-center justify-between border-b border-stroke py-4 text-left">
            <span class="flex items-center gap-4">
              <span class="flex size-4 items-center justify-center text-gray">{Icons.globe()}</span>
              <span class="text-16 font-medium text-dark">{session.language === "en" ? t("profile.language_english") : t("profile.language_thai")}</span>
            </span>
            <IconChevronRight size={24} class="text-gray" />
          </button>
        </Show>

        <Show when={!isGuest()}>
          <div class="flex flex-col gap-6">
            <For each={groups()}>
              {(g) => (
                <div class="flex flex-col">
                  <p class="text-12 font-semibold text-gray">{g.group}</p>
                  <For each={g.menu}>
                    {(item) => (
                      <button
                        type="button"
                        onClick={() => open(item)}
                        class="flex w-full items-center justify-between border-b border-stroke py-4 text-left"
                      >
                        <span class="flex items-center gap-4">
                          <span class="flex size-4 items-center justify-center text-gray">{item.icon()}</span>
                          <span class={cn("text-16 font-medium", item.danger ? "text-error" : "text-dark")}>{item.name}</span>
                        </span>
                        <Show when={!item.danger}>
                          <span class="flex items-center gap-2">
                            {item.badge?.()}
                            <IconChevronRight size={24} class="text-gray" />
                          </span>
                        </Show>
                      </button>
                    )}
                  </For>
                </div>
              )}
            </For>
          </div>
        </Show>

        {/* ออกจากระบบ (ทั้งสมาชิกและ Guest) → ยืนยัน → กลับหน้า landing */}
        <button
          type="button"
          onClick={() => setLogoutOpen(true)}
          class="flex w-full items-center gap-4 border-b border-stroke py-4 text-left"
        >
          <span class="flex size-4 items-center justify-center text-error">{Icons.logout()}</span>
          <span class="text-16 font-medium text-error">{t("me.logout_title")}</span>
        </button>
      </div>

      {/* toast (Figma Style=Style4 875:8405): พื้นเขียวอ่อน มุม 16 + วงกลมเขียว 20px + ข้อความ 14/Medium */}
      <Toast text={toast()?.text} tone={toast()?.ok === false ? "error" : "success"} />

      <LanguageSheet open={languageOpen()} onOpenChange={setLanguageOpen} />

      <AlertDialog
        open={logoutOpen()}
        onOpenChange={setLogoutOpen}
        title={t("me.logout_title")}
        description={t("me.logout_description")}
        icon={Icons.logout()}
        cancelText={t("common.cancel")}
        confirmText={t("common.confirm")}
        onConfirm={logout}
      />

      <BottomNavSpacer />
      <BottomNav />
    </div>
  );
}
