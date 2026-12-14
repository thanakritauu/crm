import type { Coupon, WebCouponTerms } from "~/mocks/coupons";
import { intlLocale } from "~/lib/i18n";

/**
 * ข้อความคูปองเว็บ Charmiss แบบเดียวกับเว็บ Charmiss (Ecom) — คูปองสองระบบอ่านเหมือนกัน (2026-12-14)
 * อ้างอิง (อ่านอย่างเดียว ไม่แก้): charmiss-ecommerce
 *   - lib/cartSelectors.ts couponLabels → บรรทัดใหญ่ "ลด ฿100" / "ลด 10%" / "ส่งฟรี" + "สูงสุด ฿200" / "ทุกขนส่ง"
 *   - components/shared/CouponCard.tsx → "ขั้นต่ำ ฿500" / "ไม่มีขั้นต่ำ" · "ใช้ได้ถึง 31 ธ.ค." / "เหลือ 2 วัน" / "หมดอายุวันนี้" (≤ 3 วัน = สีเตือน)
 *   - components/shared/CouponDetailSheet.tsx → รายการเงื่อนไขที่สร้างจากข้อมูลคูปอง
 */

type T = (key: string, params?: Record<string, string | number>) => string;

const baht = (n: number) => `฿${n.toLocaleString("th-TH")}`;

/** ข้อมูลคูปองแบบ ecom — คูปองเว็บที่บันทึกไว้ก่อนมี terms อ่านจากข้อความมูลค่า ("฿50" / "12%" / "ส่งฟรี") · รหัสรับของรางวัล = ไม่มี (ecom ไม่มีประเภทนี้) */
export function couponTerms(c: Coupon): WebCouponTerms | undefined {
  if (c.channel !== "web" || c.kind === "reward") return undefined;
  if (c.terms) return c.terms;
  if (c.benefit === "free_shipping" || c.discount === "ส่งฟรี") return { kind: "shipping" };
  const pct = c.discount.match(/^(\d+)%$/);
  if (pct) return { kind: "discount", discountType: "percent", amount: Number(pct[1]) };
  const thb = c.discount.match(/^฿([\d,]+)$/);
  if (thb) return { kind: "discount", discountType: "baht", amount: Number(thb[1].replace(/,/g, "")) };
  return undefined;
}

/** บรรทัดใหญ่ + บรรทัดย่อยบนภาพคูปอง: ลด 10% · สูงสุด ฿150 / ส่งฟรี · ทุกขนส่ง — คูปองช่องทางอื่นใช้ "ลด" นำหน้าตัวเลขเหมือนกัน */
export function couponAmount(c: Coupon, t: T): { amount: string; cap?: string } {
  const terms = couponTerms(c);
  if (terms?.kind === "shipping")
    return { amount: t("coupon.free_shipping"), cap: terms.shippingCap ? t("coupon.cap", { amount: baht(terms.shippingCap) }) : t("coupon.all_carriers") };
  if (terms?.amount) {
    const value = terms.discountType === "percent" ? `${terms.amount}%` : baht(terms.amount);
    return { amount: t("coupon.amount_off", { value }), cap: terms.maxDiscount ? t("coupon.cap", { amount: baht(terms.maxDiscount) }) : undefined };
  }
  if (c.discount === "FREE") return { amount: t("coupon.free") };
  if (c.discount === "ส่งฟรี") return { amount: t("coupon.free_shipping") };
  if (/^(฿[\d,]+|\d+%)$/.test(c.discount)) return { amount: t("coupon.amount_off", { value: c.discount }) };
  return { amount: c.discount };
}

/** "ขั้นต่ำ ฿599" / "ไม่มีขั้นต่ำ" */
export const couponMinLabel = (terms: WebCouponTerms, t: T) => (terms.minSpend ? t("coupon.min_spend", { amount: baht(terms.minSpend) }) : t("coupon.no_min"));

/** วันเตือน (ecom URGENT_DAYS) */
const URGENT_DAYS = 3;

/** บรรทัดวันหมดอายุ: ใช้ได้ถึง 31 ม.ค. · เหลือ 2 วัน / หมดอายุวันนี้ (เตือน) · หมดอายุ 31 ต.ค. (เลยแล้ว) — หมดเวลา 23:59 น. วันสุดท้าย (เวลาไทย) */
export function couponExpiryNote(expiresAt: string, t: T, now = Date.now()): { text: string; urgent?: boolean } {
  const end = Date.parse(`${expiresAt.slice(0, 10)}T23:59:59+07:00`);
  const date = new Date(end).toLocaleDateString(intlLocale(), { day: "numeric", month: "short", timeZone: "Asia/Bangkok" });
  const left = end - now;
  if (left < 0) return { text: t("coupon.expired_on", { date }) };
  const days = Math.ceil(left / 86_400_000);
  if (days <= 1) return { text: t("coupon.expires_today"), urgent: true };
  if (days <= URGENT_DAYS) return { text: t("coupon.days_left", { days }), urgent: true };
  return { text: t("coupon.valid_until", { date }) };
}

/** เงื่อนไขคูปองเว็บ — ลำดับและถ้อยคำตาม CouponDetailSheet ของ ecom */
export function webCouponConditions(terms: WebCouponTerms, t: T): string[] {
  const perCustomer = t("coupon.cond_per_customer", { n: terms.perCustomerLimit ?? 1 });
  const withMin = (what: string) => (terms.minSpend ? t("coupon.cond_min", { what, min: baht(terms.minSpend) }) : t("coupon.cond_no_min", { what }));
  if (terms.kind === "shipping")
    return [
      withMin(terms.shippingCap ? t("coupon.cond_ship_cap", { cap: baht(terms.shippingCap) }) : t("coupon.cond_ship_all")),
      ...(terms.firstOrderOnly ? [t("coupon.cond_first_order")] : []),
      t("coupon.cond_ship_carriers"),
      t("coupon.cond_ship_one"),
      t("coupon.cond_ship_already"),
      perCustomer,
      t("coupon.cond_where"),
    ];
  const what =
    terms.discountType === "percent"
      ? terms.maxDiscount
        ? t("coupon.cond_pct_cap", { pct: terms.amount ?? 0, cap: baht(terms.maxDiscount) })
        : t("coupon.cond_pct", { pct: terms.amount ?? 0 })
      : t("coupon.cond_baht", { amount: baht(terms.amount ?? 0) });
  return [
    withMin(what),
    t("coupon.cond_base"),
    t("coupon.cond_all_items"),
    ...(terms.firstOrderOnly ? [t("coupon.cond_first_order")] : []),
    terms.stacksWithCoupons ? t("coupon.cond_stack") : t("coupon.cond_no_stack"),
    perCustomer,
    t("coupon.cond_points"),
    t("coupon.cond_where"),
  ];
}

/** ชื่อคูปอง — ใช้เหมือนกันทั้งบนตั๋วคูปองและหัวข้อหน้ารายละเอียด (เจ้าของ 2026-12-14)
 * คูปองเว็บบอกว่าลด + ใช้ที่ไหน: "ลด 10% ที่เว็บ Charmiss" / "ลด ฿50 ที่เว็บ Charmiss" / "ส่งฟรีที่เว็บ Charmiss" · อื่น ๆ = ชื่อเดิม
 * เพดาน ("สูงสุด ฿150"/"ทุกขนส่ง") ไม่อยู่ในชื่อ — แสดงเป็นป้าย (couponAmount().cap) บนตั๋วและบนภาพปกหน้ารายละเอียด */
export function couponTitle(c: Coupon, t: T): string {
  const terms = couponTerms(c);
  if (!terms) return c.title;
  if (terms.kind === "shipping") return t("coupon.ship_all");
  return t("coupon.web_title", { amount: t("coupon.amount_off", { value: terms.discountType === "percent" ? `${terms.amount ?? 0}%` : baht(terms.amount ?? 0) }) });
}

/** ประเภทคูปองสำหรับสี/ไอคอนแบบ ecom (เจ้าของ 2026-12-14): ส่วนลด = แดง + ป้าย % · ส่งฟรี = เขียว + รถส่งของ · อื่น ๆ (ของฟรี/รหัสรับของรางวัล) = ชมพูเดิม */
export function couponTone(c: Coupon): "discount" | "shipping" | undefined {
  const terms = couponTerms(c);
  if (terms) return terms.kind;
  if (c.kind === "reward") return undefined;
  if (c.benefit === "free_shipping" || c.discount === "ส่งฟรี" || /ส่งฟรี/.test(c.title)) return "shipping";
  if (/^(฿[\d,]+|\d+%)$/.test(c.discount)) return "discount";
  return undefined;
}
