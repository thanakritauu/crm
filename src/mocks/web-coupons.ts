import type { Coupon, WebCouponTerms } from "./coupons";

/**
 * คูปองเว็บ Charmiss ที่ CRM แจก (2026-12-14) — 2 ประเภท × กลุ่มผู้ใช้
 * ประเภท (benefit): discount = คูปองส่วนลด · free_shipping = คูปองส่งฟรี
 * กลุ่ม (audience):
 *   new       ลูกค้าใหม่ = ยังไม่เคยมีคำสั่งซื้อที่เว็บ Charmiss (เว็บส่งข้อมูลมา · prototype: customer.has_web_order)
 *   returning ลูกค้าเก่า = เคยซื้อที่เว็บ Charmiss แล้ว
 *   everyone  สำหรับทุกคน (ใช้ได้ทั้งคนที่ไม่ใช่สมาชิกที่เว็บ — ใน CRM ทุกคนได้)
 *   member    สำหรับสมาชิก Charmiss Club
 *   tier      สมาชิกระดับ Glow / Radiance / Icon (ระดับปัจจุบัน)
 * กลุ่มเป็นกติกาการแจกเท่านั้น — คูปองของฉันไม่แสดงกลุ่ม (คูปองที่อยู่ในเมนู = ได้สิทธิ์แล้ว · 2026-12-14)
 *   ชื่อคูปอง = แบบเว็บ Charmiss (webCouponLabel: "ลด 10% (สูงสุด ฿150)" / "ส่งฟรีทั้งหมด") · เงื่อนไขสร้างจาก terms ด้วยถ้อยคำเดียวกับเว็บ Charmiss (lib/coupon-text · 2026-12-14)
 * กติกาแจก: แจกเฉพาะคนที่ตรงกลุ่ม ครั้งเดียวต่อแคมเปญ · ได้แล้วใช้ต่อได้แม้ภายหลังเปลี่ยนกลุ่ม/ระดับ
 *   (เลื่อนระดับ → ได้คูปองของระดับใหม่เพิ่ม · ซื้อครั้งแรกแล้ว → คูปองลูกค้าใหม่ที่ถืออยู่ยังอยู่)
 * Mock: ระบบจริง CRM เป็นตัวออกคูปอง/โค้ด (โค้ดต่อสมาชิก) — โค้ดที่นี่เป็นค่าตัวอย่าง
 */
export type WebCouponBenefit = "discount" | "free_shipping";
export type CouponAudience = "new" | "returning" | "everyone" | "member" | "tier";
export type CouponTier = "glow" | "radiance" | "icon";

export type WebCouponCampaign = Pick<Coupon, "title" | "discount" | "description" | "code" | "expires_at" | "cover"> & {
  id: string;
  /** ข้อมูลแบบ ecom → เงื่อนไขสร้างอัตโนมัติ (lib/coupon-text) */
  terms: WebCouponTerms;
  benefit: WebCouponBenefit;
  audience: CouponAudience;
  tier?: CouponTier;
};

export const webCouponCampaigns: WebCouponCampaign[] = [
  { id: "new-100", benefit: "discount", audience: "new", title: "ลด ฿100", discount: "฿100", description: "ส่วนลด 100 บาท สำหรับคำสั่งซื้อแรกที่เว็บ Charmiss", code: "CHMNEW100", expires_at: "2027-01-31", cover: ["#FCD6E2", "#F1336E"], terms: { kind: "discount", discountType: "baht", amount: 100, minSpend: 499, firstOrderOnly: true } },
  { id: "ret-10", benefit: "discount", audience: "returning", title: "ลด 10% (สูงสุด ฿150)", discount: "10%", description: "ส่วนลด 10% เมื่อสั่งซื้อที่เว็บ Charmiss ครบ 599 บาท", code: "CHMBACK10", expires_at: "2027-01-31", cover: ["#FCD6E2", "#F1336E"], terms: { kind: "discount", discountType: "percent", amount: 10, maxDiscount: 150, minSpend: 599 } },
  { id: "all-ship", benefit: "free_shipping", audience: "everyone", title: "ส่งฟรีทั้งหมด", discount: "ส่งฟรี", description: "ส่งฟรีเมื่อสั่งซื้อที่เว็บ Charmiss ครบ 299 บาท", code: "CHMSHIP299", expires_at: "2026-12-31", cover: ["#E4DCFF", "#7650FF"], terms: { kind: "shipping", minSpend: 299 } },
  { id: "member-50", benefit: "discount", audience: "member", title: "ลด ฿50", discount: "฿50", description: "ส่วนลด 50 บาท เมื่อสั่งซื้อที่เว็บ Charmiss ครบ 399 บาท", code: "CHMCLUB50", expires_at: "2027-01-31", cover: ["#FCD6E2", "#F1336E"], terms: { kind: "discount", discountType: "baht", amount: 50, minSpend: 399 } },
  { id: "glow-ship", benefit: "free_shipping", audience: "tier", tier: "glow", title: "ส่งฟรีทั้งหมด", discount: "ส่งฟรี", description: "ส่งฟรีเมื่อสั่งซื้อที่เว็บ Charmiss ครบ 199 บาท", code: "CHMGLOWSHIP", expires_at: "2027-01-31", cover: ["#E4DCFF", "#7650FF"], terms: { kind: "shipping", minSpend: 199 } },
  { id: "radiance-12", benefit: "discount", audience: "tier", tier: "radiance", title: "ลด 12% (สูงสุด ฿300)", discount: "12%", description: "ส่วนลด 12% เมื่อสั่งซื้อที่เว็บ Charmiss ครบ 699 บาท", code: "CHMRAD12", expires_at: "2027-01-31", cover: ["#FCD6E2", "#F1336E"], terms: { kind: "discount", discountType: "percent", amount: 12, maxDiscount: 300, minSpend: 699 } },
  { id: "radiance-ship", benefit: "free_shipping", audience: "tier", tier: "radiance", title: "ส่งฟรีทั้งหมด", discount: "ส่งฟรี", description: "ส่งฟรีไม่มีขั้นต่ำที่เว็บ Charmiss", code: "CHMRADSHIP", expires_at: "2027-01-31", cover: ["#E4DCFF", "#7650FF"], terms: { kind: "shipping" } },
  { id: "icon-15", benefit: "discount", audience: "tier", tier: "icon", title: "ลด 15% (สูงสุด ฿500)", discount: "15%", description: "ส่วนลด 15% เมื่อสั่งซื้อที่เว็บ Charmiss ครบ 999 บาท", code: "CHMICON15", expires_at: "2027-01-31", cover: ["#FCD6E2", "#F1336E"], terms: { kind: "discount", discountType: "percent", amount: 15, maxDiscount: 500, minSpend: 999 } },
  { id: "icon-ship", benefit: "free_shipping", audience: "tier", tier: "icon", title: "ส่งฟรีทั้งหมด", discount: "ส่งฟรี", description: "ส่งฟรีไม่มีขั้นต่ำที่เว็บ Charmiss", code: "CHMICONSHIP", expires_at: "2027-01-31", cover: ["#E4DCFF", "#7650FF"], terms: { kind: "shipping" } },
];

/** ผู้ใช้คนนี้ตรงกลุ่มของแคมเปญไหม */
export const isEligibleForCampaign = (c: WebCouponCampaign, who: { hasWebOrder: boolean; tier: CouponTier }) =>
  c.audience === "everyone" ||
  c.audience === "member" ||
  (c.audience === "new" && !who.hasWebOrder) ||
  (c.audience === "returning" && who.hasWebOrder) ||
  (c.audience === "tier" && c.tier === who.tier);


/**
 * ชื่อคูปองแบบเว็บ Charmiss (ecom cartSelectors couponLabels().label · 2026-12-14):
 * "ลด ฿100" · "ลด 10% (สูงสุด ฿150)" · "ส่งฟรีทั้งหมด" · "ส่งฟรี (ลดค่าส่งสูงสุด ฿60)"
 * ภาษาไทยอย่างเดียว — ใช้เป็นชื่อที่บันทึกไว้/ในข้อความแจ้งเตือน · หน้าจอใช้ couponTitle (lib/coupon-text) ที่แปลภาษาได้
 */
export function webCouponLabel(terms: WebCouponTerms): string {
  const baht = (n: number) => `฿${n.toLocaleString("th-TH")}`;
  if (terms.kind === "shipping") return terms.shippingCap ? `ส่งฟรี (ลดค่าส่งสูงสุด ${baht(terms.shippingCap)})` : "ส่งฟรีทั้งหมด";
  const amount = `ลด ${terms.discountType === "percent" ? `${terms.amount ?? 0}%` : baht(terms.amount ?? 0)}`;
  return terms.maxDiscount ? `${amount} (สูงสุด ${baht(terms.maxDiscount)})` : amount;
}
