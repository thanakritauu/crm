/** คูปอง (ต้นฉบับ: coupon-service, MyCoupon) */
export type CouponStatus = "available" | "used" | "expired";
/**
 * ช่องทางใช้คูปอง (เจ้าของ 2026-12-14) — "คูปองของฉัน" เป็นจุดรวมคูปองทุกแหล่ง แยกตามที่ใช้:
 * - store    หน้าร้าน Charmiss (เผื่อไว้ · ตอนนี้ยังไม่มี) → กดใช้ → QR/บาร์โค้ด/โค้ด 10 นาที
 * - web      เว็บ Charmiss (Ecom) → คัดลอกโค้ดไปกรอกตอนชำระเงิน · ระบบจริง: เว็บส่งผลกลับ → "ใช้แล้ว" อัตโนมัติ
 * - platform Shopee / Lazada / TikTok (ตัวอย่างคูปองเอาออกแล้ว 2026-12-14 · รองรับไว้) → คัดลอกโค้ด · ผู้ใช้กด "ฉันใช้โค้ดนี้แล้ว" เอง (ระบบเราไม่เห็นการใช้ในแอปแพลตฟอร์ม)
 * - partner  ร้านพาร์ทเนอร์ (เช่น Starbucks) → กดใช้ → QR/บาร์โค้ด/โค้ด 10 นาที แสดงที่ร้านพาร์ทเนอร์
 */
export type CouponChannel = "store" | "web" | "platform" | "partner";
export type CouponPlatform = "shopee" | "lazada" | "tiktok";
/** ช่องทางที่ต้องแสดงรหัสให้พนักงาน (กดใช้ → รหัสอายุ 10 นาที) · ที่เหลือ = โค้ดออนไลน์ให้คัดลอก */
export const isInStoreChannel = (c: CouponChannel) => c === "store" || c === "partner";
/**
 * ข้อมูลคูปองเว็บแบบเดียวกับเว็บ Charmiss (ecom Coupon · 2026-12-14) — ใช้สร้างข้อความบนการ์ด/เงื่อนไขให้ตรงกับเว็บ (lib/coupon-text)
 * kind: discount = คูปองส่วนลด (ลดจากยอดสินค้า) · shipping = คูปองส่งฟรี (ลดค่าจัดส่ง)
 */
export type WebCouponTerms = {
  kind: "discount" | "shipping";
  /** discount: ลดเป็นเงิน / ลดเป็น % */
  discountType?: "baht" | "percent";
  /** บาท หรือ % */
  amount?: number;
  /** percent: ลดสูงสุด (บาท) */
  maxDiscount?: number;
  /** shipping: ลดค่าส่งสูงสุด (บาท) · ไม่ระบุ = ส่งฟรีทั้งหมด */
  shippingCap?: number;
  /** ยอดสินค้าขั้นต่ำ · ไม่ระบุ = ไม่มีขั้นต่ำ */
  minSpend?: number;
  /** ใช้ได้กี่ครั้งต่อบัญชี · ไม่ระบุ = 1 */
  perCustomerLimit?: number;
  /** ใช้ร่วมกับคูปองส่วนลดอื่นได้ (ecom ค่าเริ่มต้น = ไม่ได้) */
  stacksWithCoupons?: boolean;
  /** เฉพาะคำสั่งซื้อแรกที่เว็บ */
  firstOrderOnly?: boolean;
};
export type Coupon = {
  id: string;
  title: string;
  /** ข้อความส่วนลดตัวใหญ่บนการ์ด */
  discount: string;
  description: string;
  code: string;
  points: number;
  expires_at: string;
  status: CouponStatus;
  /** ใช้ที่ไหน — ดู CouponChannel */
  channel: CouponChannel;
  /** channel = platform */
  platform?: CouponPlatform;
  /** channel = partner: ชื่อร้านพาร์ทเนอร์ */
  partner?: string;
  cover: [string, string];
  /** รูปตัวอย่าง (จากภารกิจจริงของ Charmiss Club ใน public/images/missions) — ไม่มี = ภาพไล่สี */
  image?: string;
  conditions: string[];
  /** แท็บ "การใช้คูปอง" ในหน้า detail (ต้นฉบับ coupon_info.how_to) */
  how_to?: string[];
  /** แท็บ "เพิ่มเติม" (ต้นฉบับ coupon_info.more) */
  more?: string;
  /** วันเริ่มใช้ได้ (ต้นฉบับ valid_from / reward_info.start_use) */
  valid_from?: string;
  /** channel = web: คูปองส่วนลด / คูปองส่งฟรี (mocks/web-coupons) */
  benefit?: import("./web-coupons").WebCouponBenefit;
  /** กลุ่มผู้ใช้ที่ได้รับ (คูปองแคมเปญเว็บ) — ป้ายบนการ์ด/หน้ารายละเอียด */
  audience?: import("./web-coupons").CouponAudience;
  tier?: import("./web-coupons").CouponTier;
  /** คูปองเว็บ: ข้อมูลแบบ ecom (ไม่มี = อ่านจากข้อความ discount) */
  terms?: WebCouponTerms;
  /** reward = รหัสรับของรางวัล (ภารกิจ) · ไม่ระบุ = โค้ดส่วนลด/คูปอง */
  kind?: "reward";
  /** เวลาที่กดยืนยันใช้คูปอง */
  used_at?: string;
  /** เวลาที่คูปองเข้าบัญชี (ISO) — ใช้เรียง "ได้รับล่าสุด" · ไม่มี (ข้อมูลตั้งต้น/เก่า) = ใช้ valid_from */
  received_at?: string;
  /** รหัสใช้คูปองดูซ้ำได้ถึงเวลานี้ (ยืนยัน + 10 นาที) */
  code_expires_at?: string;
};

/** อายุรหัสหลังกดยืนยันใช้คูปอง (นาที) — ตามข้อความยืนยันใน Figma "หมดอายุภายใน 10 นาที" */
export const COUPON_CODE_VALID_MINUTES = 10;

/** อายุรหัสใช้คูปองหน้าร้าน (นาที) — ต้นฉบับมาจาก code_settings ของแคตตาล็อก */
export const COUPON_CODE_EXPIRE_MINUTES = 15;

/** คูปองที่แลกได้ (หน้า /coupon) — ชื่อขึ้นต้นด้วย "คูปอง" ทุกใบ (2026-12-01) */
export const couponCatalog: Coupon[] = [
  { id: "c-101", title: "คูปองส่วนลด 15% ทุกรายการ", discount: "15%", description: "ใช้ได้ที่ Charmiss Official Store บน Shopee", code: "", points: 200, expires_at: "2026-12-31", status: "available", channel: "platform", platform: "shopee", cover: ["#FCD6E2", "#F1336E"], conditions: ["ขั้นต่ำ 500 บาท", "ใช้ได้ 1 ครั้ง"], image: "/images/missions/m01.jpg" },
  { id: "c-102", title: "คูปองลด 100 บาท", discount: "฿100", description: "ใช้ได้ที่หน้าร้าน Charmiss ทุกสาขา", code: "", points: 300, expires_at: "2026-12-31", status: "available", channel: "store", cover: ["#FFE9CC", "#FF9300"], conditions: ["ขั้นต่ำ 799 บาท"], image: "/images/missions/m02.jpg" },
  { id: "c-103", title: "คูปองส่งฟรี", discount: "FREE", description: "ส่งฟรีไม่มีขั้นต่ำ บน Lazada", code: "", points: 80, expires_at: "2026-11-30", status: "available", channel: "platform", platform: "lazada", cover: ["#E4DCFF", "#7650FF"], conditions: ["ใช้ได้ 1 ครั้ง"], image: "/images/missions/m15.png" },
];

/** คูปองของฉัน (หน้า /coupon/my-coupons) */
export const myCoupons: Coupon[] = [
  // ข้อความ/เงื่อนไขเขียนตามวิธีใช้จริงของแต่ละช่องทาง (ไม่ใช้ข้อความตัวอย่างจาก Figma · 2026-12-14)
  { id: "c-001", title: "คูปอง Starbucks เครื่องดื่มฟรี", discount: "FREE", description: "รับเครื่องดื่มฟรี 1 แก้ว ที่ร้าน Starbucks ที่ร่วมรายการ", code: "AA8576958430", points: 0, valid_from: "2026-11-01", expires_at: "2026-12-31", status: "available", channel: "partner", partner: "Starbucks", cover: ["#E0F2FE", "#7DD3FC"], conditions: ["ใช้ได้ที่ร้าน Starbucks ที่ร่วมรายการ", "กด \"ใช้คูปอง\" ต่อหน้าพนักงาน แล้วแสดงรหัสภายใน 10 นาที", "ใช้ได้ 1 ครั้ง"] },
  { id: "c-003", title: "คูปอง Starbucks เครื่องดื่มฟรี", discount: "FREE", description: "รับเครื่องดื่มฟรี 1 แก้ว ที่ร้าน Starbucks ที่ร่วมรายการ", code: "AA1234567890", points: 0, valid_from: "2026-09-01", expires_at: "2026-12-31", status: "used", used_at: "2026-09-15T10:00:00+07:00", channel: "partner", partner: "Starbucks", cover: ["#E5E7EB", "#9CA3AF"], conditions: ["ใช้ได้ที่ร้าน Starbucks ที่ร่วมรายการ", "กด \"ใช้คูปอง\" ต่อหน้าพนักงาน แล้วแสดงรหัสภายใน 10 นาที", "ใช้ได้ 1 ครั้ง"] },
  // ตัวอย่างช่องทางอื่น (2026-12-14): Shopee · TikTok · คูปองเว็บ Charmiss แจกจาก mocks/web-coupons ตามกลุ่มผู้ใช้
];
