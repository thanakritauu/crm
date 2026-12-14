import type { Coupon, CouponPlatform } from "~/mocks/coupons";

/** ชื่อแพลตฟอร์มบนป้าย/ข้อความคูปอง */
export const COUPON_PLATFORM_NAMES: Record<CouponPlatform, string> = { shopee: "Shopee", lazada: "Lazada", tiktok: "TikTok Shop" };

type T = (key: string, params?: Record<string, string | number>) => string;

/** ป้ายช่องทางใช้คูปอง (การ์ด + หน้ารายละเอียด): หน้าร้าน Charmiss · เว็บ Charmiss · Shopee/Lazada/TikTok Shop · ชื่อร้านพาร์ทเนอร์ */
export const couponChannelLabel = (c: Coupon, t: T) =>
  c.channel === "platform"
    ? COUPON_PLATFORM_NAMES[c.platform ?? "shopee"]
    : c.channel === "partner"
      ? (c.partner ?? t("core.channel_partner"))
      : t(c.channel === "web" ? "core.channel_web" : "core.channel_store");

/** ขั้นตอน "วิธีใช้" ตามช่องทาง */
export const couponHowTo = (c: Coupon, t: T) => {
  switch (c.channel) {
    case "web":
      // journey เว็บ Charmiss: ไปเว็บ → เข้าสู่ระบบบัญชีเดียวกัน → ตะกร้า → หน้าชำระเงิน → ใช้แล้วอัตโนมัติ
      // ขั้น 2–3 ใช้ถ้อยคำเดียวกับ "วิธีใช้คูปอง" ของเว็บ Charmiss (ecom routes/coupons.tsx · 2026-12-14)
      return c.kind === "reward"
        ? [t("core.howto_web_1"), t("core.howto_reward_web_2", { name: c.title }), t("core.howto_web_4")]
        : [t("core.howto_web_1"), t("core.howto_web_2"), t("core.howto_web_3"), t("core.howto_web_4")];
    case "platform":
      return [t("core.howto_copy_code"), t("core.howto_platform_2", { platform: COUPON_PLATFORM_NAMES[c.platform ?? "shopee"] }), t("core.howto_platform_3")];
    case "partner":
      return [t("core.coupon_howto_1"), t("core.howto_partner_2", { partner: c.partner ?? t("core.channel_partner") }), t("core.coupon_howto_3")];
    default:
      return [t("core.coupon_howto_1"), t("core.coupon_howto_2"), t("core.coupon_howto_3")];
  }
};

