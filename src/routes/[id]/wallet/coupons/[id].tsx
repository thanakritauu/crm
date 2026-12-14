import { useNavigate, useParams } from "@solidjs/router";
import { createSignal, onCleanup, onMount, Show } from "solid-js";
import { CodeDialog } from "~/components/coupon/code-dialog";
import { ConfirmModal } from "~/components/ui/modal";
import { Button } from "~/components/ui/button";
import { useI18n } from "~/lib/i18n";
import { session, sessionActions } from "~/lib/session";
import { usePartnerPath } from "~/lib/theme";
import { cn, formatDate, formatTime } from "~/lib/utils";
import { PageHeader } from "~/components/layout/page-header";
import { EmptyData } from "~/components/ui/empty-data";
import { IconCheck, IconCheckCircle, IconClock, IconCopy, IconGlobe, IconShop, IconTicket } from "~/components/ui/icons";
import { isInStoreChannel } from "~/mocks/coupons";
import { couponChannelLabel, couponHowTo } from "~/lib/coupon-channel";
import { couponTerms, couponTitle, webCouponConditions } from "~/lib/coupon-text";
import { themes } from "~/mocks/theme";
import { DEFAULT_PARTNER } from "~/lib/theme";
import { InfoTabs } from "~/components/ui/info-tabs";
import { CouponBadges, CouponTile, couponToneText } from "~/components/figma/coupon-card";
import { DetailActionBar, DetailLayout, DetailMeta } from "~/components/detail/detail-layout";
import { useBackWith } from "~/lib/navigation";

/**
 * /:partner/coupon/my-coupons/detail/:id — รายละเอียดคูปอง (Figma "Coupon_Detail" 583:1865)
 * ใช้ template หน้ารายละเอียด (components/detail/detail-layout) แบบไม่มีรูปปก (เจ้าของ 2026-12-14): header ชมพู "คูปองของฉัน"
 *   · หัวแบบตั๋วคูปองขยาย (ช่อง 64 + ชื่อ + ป้าย เหมือนการ์ด · ใช้แล้ว/หมดอายุ = ป้ายเทา + จาง) · รายละเอียด
 *   · ระยะเวลาใช้คูปอง · แท็บ "วิธีใช้ / เงื่อนไข" (เดิมพับ/ขยาย) · ปุ่ม "ใช้คูปอง"
 * แยกวิธีใช้ตามช่องทาง (2026-12-14 · mocks/coupons CouponChannel):
 *   - หน้าร้าน / พาร์ทเนอร์: flow ด้านล่าง (QR/บาร์โค้ด/โค้ด 10 นาที)
 *   - เว็บ Charmiss: กล่องโค้ด (ไอคอนคัดลอกข้างโค้ด · 2026-12-14) + "คูปองนี้จะแสดงในหน้าชำระเงินของเว็บ…" · ปุ่ม "ไปช้อปที่เว็บ Charmiss" (เปิด ecom_url?coupon=โค้ด)
 *     "ใช้งานแล้ว" มาจากเว็บแจ้งกลับ + แจ้งเตือน (prototype: เมนู "จำลองเว็บ Charmiss แจ้งใช้คูปองแล้ว")
 *   - Shopee/Lazada/TikTok: กล่องโค้ด + "คัดลอกโค้ด" + "ฉันใช้โค้ดนี้แล้ว" (ผู้ใช้แจ้งเอง)
 * Flow: ใช้คูปอง → Confirm (583:4329) → คูปองเป็น "ใช้งานแล้ว" ทันที → Modal รหัส QR/บาร์โค้ด/โค้ด
 *   ภายใน 10 นาทีหลังยืนยัน กลับมาหน้านี้กด "แสดงรหัส" ดูรหัสเดิมได้ (เวลาเดินต่อ) · หลังจากนั้นปุ่มเทา
 * รูป (Figma 1615:5197 / 1615:5255 / 1062:4800): ใช้แล้ว/หมดอายุ = ทับดำโปร่ง + ข้อความ 18/Semi สีขาว
 *   รูปโหลดไม่ได้ = พื้น Text/Placeholder + ไอคอน APIError 100px
 */

export default function CouponDetail() {
  const { t } = useI18n();
  const params = useParams();
  const navigate = useNavigate();
  const backWith = useBackWith();
  const to = usePartnerPath();
  const coupon = () => session.myCoupons.find((c) => c.id === params.id);
  const [confirm, setConfirm] = createSignal(false);
  const [codeOpen, setCodeOpen] = createSignal(false);
  const [markOpen, setMarkOpen] = createSignal(false);
  // ผลคัดลอกโค้ด — ถ้อยคำแบบเว็บ Charmiss: "คัดลอกโค้ดแล้ว" / "คัดลอกไม่สำเร็จ ลองกดค้างที่โค้ดเพื่อคัดลอก" (2026-12-14)
  // สำเร็จ = ไอคอนคัดลอกกลายเป็น ✓ เขียวเด้งเข้า + "คัดลอกโค้ดแล้ว" ลอยขึ้น 2.5 วินาที แล้วกลับเป็นไอคอนคัดลอก · กดซ้ำ = เล่นใหม่ (2026-12-14)
  const [copied, setCopied] = createSignal<"" | "ok" | "fail">("");
  let copiedTimer: ReturnType<typeof setTimeout> | undefined;
  onCleanup(() => clearTimeout(copiedTimer));
  const copy = async (code: string) => {
    clearTimeout(copiedTimer);
    setCopied("");
    try {
      await navigator.clipboard.writeText(code);
      setCopied("ok");
    } catch {
      setCopied("fail");
    }
    copiedTimer = setTimeout(() => setCopied(""), 2500);
  };
  // นาฬิกาสำหรับเช็กว่ายังดูรหัสซ้ำได้หรือไม่
  const [now, setNow] = createSignal(Date.now());
  onMount(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    onCleanup(() => clearInterval(timer));
  });
  // แสดงหลังโหลดในเบราว์เซอร์เท่านั้น — เปิดลิงก์ตรง/รีเฟรชแล้ว HTML จากเซิร์ฟเวอร์ (ข้อมูลตั้งต้น) ไม่ตรงกับคูปองใน localStorage → Hydration Mismatch (2026-11-28)
  const [mounted, setMounted] = createSignal(false);
  onMount(() => setMounted(true));
  const usable = () => coupon()?.status === "available";
  /** หน้าร้าน/พาร์ทเนอร์ = แสดงรหัสให้พนักงาน · เว็บ/แพลตฟอร์ม = โค้ดออนไลน์ให้คัดลอก */
  const inStore = () => isInStoreChannel(coupon()?.channel ?? "web");
  /** ลิงก์เว็บ Charmiss พร้อมโค้ด — เว็บอ่าน ?coupon= แล้วเลือกคูปองให้ในหน้าชำระเงิน */
  const webCouponUrl = (code: string) => {
    const url = new URL(themes[DEFAULT_PARTNER].ecom_url);
    url.searchParams.set("coupon", code);
    return url.toString();
  };
  const statusText = () => (coupon()?.status === "used" ? t("coupon.stamp_used") : t("coupon.stamp_expired"));
  const canReopenCode = () => {
    const c = coupon();
    return c?.status === "used" && !!c.code_expires_at && new Date(c.code_expires_at).getTime() > now();
  };

  return (
    <Show when={mounted()}>
    <Show
      when={coupon()}
      fallback={
        <div class="min-h-screen bg-white">
          <PageHeader class="mb-4" title={t("core.coupon_detail_title")} backTo="wallet/coupons" />
          <EmptyData icon={IconTicket} class="pt-16" title={t("core.coupon_not_found")} />
        </div>
      }
    >
      {(c) => (
        <DetailLayout
          title={t("core.coupon_detail_title")}
          backTo="wallet/coupons"
        >
          {/* ไม่มีรูปปก (เจ้าของ 2026-12-14): หัวแบบตั๋วคูปองขยาย — ช่องสี่เหลี่ยมจัตุรัส 64 (รูป/ไอคอน) | ชื่อ 18/Semi สีตามประเภท + ป้าย (สถานะ · เพดาน · ใช้ที่เว็บ) */}
          <div class={cn("flex items-center gap-4", c().status === "expired" && "grayscale", !usable() && "opacity-70")}>
            <CouponTile coupon={c()} />
            <div class="flex min-w-0 flex-col gap-1">
              <h1 class={cn("text-18 font-semibold", couponToneText(c()))}>{couponTitle(c(), t)}</h1>
              <CouponBadges coupon={c()} status={usable() ? undefined : statusText()} />
            </div>
          </div>
          <Show when={c().description}>
            <p class="whitespace-pre-line text-14 text-gray">{c().description}</p>
          </Show>
          <DetailMeta
            items={[
              {
                icon: IconTicket,
                text: c().valid_from ? `${t("common.coupon_use.period_label")}: ${formatDate(c().valid_from!)} - ${formatDate(c().expires_at)}` : t("common.coupon_use.valid_until", { date: formatDate(c().expires_at) }),
              },
              { icon: c().channel === "web" ? IconGlobe : IconShop, text: `${t("core.use_at")}: ${couponChannelLabel(c(), t)}` },
              // ใช้แล้ว: วันที่ + เวลาที่ใช้ (เจ้าของ 2026-12-14) — used_at บันทึกตอนกดใช้/แจ้งใช้แล้ว/เว็บแจ้งกลับ · ไม่มีข้อมูล = ไม่แสดง
              c().status === "used" && !!c().used_at && { icon: IconClock, text: t("core.used_on", { date: formatDate(c().used_at!), time: formatTime(c().used_at!) }) },
            ]}
          />
          {/* โค้ดออนไลน์ (เว็บ/แพลตฟอร์ม) — แสดงเฉพาะตอนพร้อมใช้ */}
          <Show when={!inStore() && usable()}>
            <div class="flex w-full flex-col items-center rounded-2xl bg-secondary-surface p-4">
              <span class="text-12 font-semibold text-gray">{c().kind === "reward" ? t("mission.coupon_code_title") : t("core.discount_code_label")}</span>
              {/* โค้ด + ไอคอนคัดลอก (แทนปุ่ม "คัดลอกโค้ด" ด้านล่าง · 2026-12-14) */}
              <div class="my-1 flex items-center gap-2">
                <span class="select-all font-mono text-18 font-semibold tracking-wider text-secondary">{c().code}</span>
                <button type="button" class="hit-area text-secondary" onClick={() => copy(c().code)} aria-label={t("coupon.copy_code_aria")} title={t("coupon.copy_code_aria")}>
                  <Show when={copied() === "ok"} fallback={<IconCopy size={20} />}>
                    <IconCheck size={20} class="text-success motion-safe:animate-pop-in" />
                  </Show>
                </button>
              </div>
              <Show when={copied() === "ok"}>
                <p role="status" class="flex items-center gap-1 text-12 font-semibold text-success motion-safe:animate-fade-up">
                  <IconCheckCircle size={16} />
                  {t("core.code_copied")}
                </p>
              </Show>
              <Show when={c().channel === "web"}>
                <p class="mt-1 text-center text-12 text-gray">{t("core.web_checkout_note")}</p>
              </Show>
              <Show when={copied() === "fail"}>
                <p role="alert" class="mt-1 text-center text-12 text-error">{t("coupon.copy_failed")}</p>
              </Show>
            </div>
          </Show>
          <InfoTabs
            hideEmpty
            items={[
              { value: "howto", label: t("core.coupon_howto"), content: couponHowTo(c(), t) },
              // คูปองเว็บ: เงื่อนไขสร้างจากข้อมูลคูปอง ถ้อยคำเดียวกับเว็บ Charmiss (lib/coupon-text)
              { value: "condition", label: t("common.condition"), content: couponTerms(c()) ? webCouponConditions(couponTerms(c())!, t) : c().conditions },
            ]}
          />

          <DetailActionBar>
            <Show
              when={inStore()}
              fallback={
                <>
                  {/* เว็บ Charmiss: ปุ่มหลัก = ไปเว็บ (เลือกคูปองให้ในหน้าชำระเงิน) · ปุ่มรอง = คัดลอกโค้ด */}
                  <Show when={c().channel === "web" && usable()}>
                    <Button size="block" onClick={() => window.open(webCouponUrl(c().code), "_blank", "noopener")}>
                      {t("core.go_to_web")}
                    </Button>
                  </Show>
                  {/* ใช้ไม่ได้แล้ว → ปุ่มสถานะ (ปิด) */}
                  <Show when={!usable()}>
                    <Button size="block" disabled>
                      {statusText()}
                    </Button>
                  </Show>
                  <Show when={c().channel === "platform" && usable()}>
                    <Button size="block" onClick={() => setMarkOpen(true)}>
                      {t("core.mark_used")}
                    </Button>
                  </Show>
                </>
              }
            >
            <Show
              when={canReopenCode()}
              fallback={
                <Button size="block" disabled={!usable()} onClick={() => setConfirm(true)}>
                  {c().status === "used"
                    ? t("coupon.stamp_used")
                    : c().status === "expired"
                      ? t("coupon.stamp_expired")
                      : t("common.coupon_use.use_button")}
                </Button>
              }
            >
              <Button size="block" onClick={() => setCodeOpen(true)}>
                {t("core.show_code")}
              </Button>
            </Show>
            </Show>
          </DetailActionBar>

          <ConfirmModal
            open={markOpen()}
            onOpenChange={setMarkOpen}
            icon={<IconTicket size={20} />}
            title={t("core.mark_used_confirm_title")}
            description={t("core.mark_used_confirm_desc")}
            onConfirm={() => sessionActions.markCouponUsed(c().id)}
          />

          <ConfirmModal
            open={confirm()}
            onOpenChange={setConfirm}
            icon={<IconTicket size={20} />}
            title={t("common.coupon_use.confirm_title")}
            // ข้อความต้นฉบับใช้ {minutes} (วงเล็บเดี่ยว) → แทนค่าเองด้วย
            description={t("common.coupon_use.confirm_desc", { minutes: 10 }).replace("{minutes}", "10")}
            onConfirm={() => {
              sessionActions.useCoupon(c().id);
              setCodeOpen(true);
            }}
          />
          <CodeDialog
            open={codeOpen()}
            onOpenChange={setCodeOpen}
            title={c().title}
            code={c().code}
            expiresAt={c().code_expires_at ?? Date.now() + 600_000}
            backText={t("core.back_to_my_coupons")}
            onBack={() => backWith("wallet/coupons")}
          />
        </DetailLayout>
      )}
    </Show>
    </Show>
  );
}
