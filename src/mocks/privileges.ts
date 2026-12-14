/** สิทธิพิเศษ (ต้นฉบับ: product-privilage + privilage/detail) */
export type Privilege = {
  id: string;
  title: string;
  points: number;
  /** สิทธิ์คงเหลือ (ต้นฉบับ reward.limit) */
  remaining: number;
  total: number;
  redeem_start: string;
  redeem_end: string;
  cover: [string, string];
  /** รูปตัวอย่าง (จากภารกิจจริงของ Charmiss Club ใน public/images/missions) — ไม่มี = ภาพไล่สี */
  image?: string;
  description: string;
  conditions: string[];
  /** ป้ายหมวด (ต้นฉบับ /api/club/tag-product/get-all) */
  tag?: string;
  /** coupon → ปุ่ม "แลกคูปอง", item → "แลกสินค้า" */
  reward_type?: "item" | "coupon";
  /** reward_type = coupon: คูปองที่ได้ใช้ที่ไหน (ค่าเริ่มต้น web) */
  coupon_channel?: import("./coupons").CouponChannel;
  coupon_platform?: import("./coupons").CouponPlatform;
  /** reward_type = coupon: คูปองใช้ได้กี่วันนับจากวันแลก (ค่าเริ่มต้น 30) — ไม่ใช้วันปิดแลกสิทธิ์ (แลกวันสุดท้ายจะหมดอายุวันเดียวกัน) */
  coupon_valid_days?: number;
  /** หมวดสินค้า (face / eyes / lips) + ป้ายหมวดเพิ่ม — ชิปหน้าสิทธิพิเศษ (ตาม UAT 2026-12-02) */
  category?: string;
  labels?: ("popular" | "new")[];
  /** ตัวเลือกที่ต้องเลือกก่อนแลก เช่น เฉดสี (ตาม UAT · 2026-12-02) */
  options?: { label: string; values: string[] };
  /** สิทธิ์ตามระดับสมาชิก: ระดับต่ำสุดที่แลกได้ (ไม่มี = ทุกระดับ · เจ้าของให้รวมไว้ในเมนูสิทธิพิเศษ 2026-12-02) */
  tier?: "glow" | "radiance" | "icon";
  how_to?: string[];
  more?: string;
  /** นาทีที่รหัสรับสิทธิ์หน้าร้านมีอายุ (ต้นฉบับ time_exchange, ค่าเริ่มต้น 15) */
  time_exchange?: number;
};

export const privilegeTags = [
  { id: "0", name: "ทั้งหมด" },
  { id: "item", name: "สินค้าชิ้นเดียว" },
  { id: "coupon", name: "coupon" },
];

export const privileges: Privilege[] = [
  // ของขวัญสมาชิกใหม่ ใช้ 0 คะแนน เลือกเฉดสีได้ (ตาม UAT "สมัครสมาชิกครั้งแรก ได้คุชชั่นซองแดง…" · 2026-12-02)
  { id: "p-000", category: "face", labels: ["new"], title: "สมัครสมาชิกครั้งแรก รับฟรี! คุชชั่นซองแดง (เลือกเฉดสีได้)", points: 0, remaining: 1, total: 1, redeem_start: "2026-11-01", redeem_end: "2026-12-31", cover: ["#FCD6E2", "#E11D48"], description: "ของขวัญต้อนรับสมาชิกใหม่ แลกได้ 1 ครั้งต่อสมาชิก", conditions: ["สำหรับสมาชิกใหม่ แลกได้ 1 ครั้ง", "เลือกเฉดสีก่อนแลก"], tag: "item", reward_type: "item", how_to: ["เลือกเฉดสี", "กดแลกรับ แล้วเลือกรับที่หน้าร้านหรือจัดส่ง"], options: { label: "เลือกเฉดสี", values: ["01 Ivory", "02 Natural", "03 Beige"] }, image: "/images/missions/m03.jpg" },
  { id: "p-005", category: "lips", tier: "radiance", title: "Charmiss Juicy Lip Tint ราคาพิเศษสำหรับสมาชิก Radiance", points: 150, remaining: 40, total: 100, redeem_start: "2026-11-20", redeem_end: "2026-12-31", cover: ["#FCD6E2", "#F1336E"], description: "สิทธิ์เฉพาะสมาชิกระดับ Radiance ขึ้นไป แลกลิปทินท์ 1 ชิ้น", conditions: ["เฉพาะสมาชิกระดับ Radiance และ Icon", "1 สิทธิ์ต่อสมาชิก"], tag: "item", reward_type: "item", how_to: ["กดแลกสิทธิ์", "เลือกรับที่หน้าร้านหรือจัดส่ง"], image: "/images/missions/m05.jpg" },
  { id: "p-006", category: "face", tier: "icon", title: "Charmiss Icon Box ชุดพิเศษก่อนใคร", points: 800, remaining: 10, total: 10, redeem_start: "2026-11-20", redeem_end: "2026-12-31", cover: ["#FFF1F5", "#FCD6E2"], description: "สิทธิ์เฉพาะสมาชิกระดับ Icon ได้รับชุดสินค้าใหม่ก่อนวางขาย", conditions: ["เฉพาะสมาชิกระดับ Icon", "1 สิทธิ์ต่อสมาชิก"], tag: "item", reward_type: "item", how_to: ["กดแลกสิทธิ์", "เลือกรับที่หน้าร้านหรือจัดส่ง"], image: "/images/missions/m09.jpg" },
  { id: "p-001", category: "face", labels: ["new"], title: "ใช้ 200 คะแนน แลกรับ Crystal Cube ฟรี! 1 ชิ้น มูลค่า 399.-", points: 200, remaining: 1, total: 1, redeem_start: "2026-11-01", redeem_end: "2026-12-31", cover: ["#FCD6E2", "#F1336E"], description: "ของขวัญวันเกิดสำหรับสมาชิก", conditions: ["รับได้ในเดือนเกิด"], tag: "item", reward_type: "item", how_to: ["กดแลกสิทธิ์ในเดือนเกิด", "แสดงรหัสที่หน้าร้าน"], image: "/images/figma/privilege-1.png" },
  { id: "p-002", category: "lips", labels: ["popular"], title: "ใช้ 200 คะแนน แลกรับ Glitter Lip Gloss ฟรี! 1 ชิ้น มูลค่า 399.-", points: 200, remaining: 6, total: 20, redeem_start: "2026-11-01", redeem_end: "2026-12-10", cover: ["#E4DCFF", "#7650FF"], description: "ลิปกลอสประกายกลิตเตอร์ ขนาดปกติ 1 ชิ้น มูลค่า 399 บาท", conditions: ["1 สิทธิ์ต่อสมาชิก", "จำนวนจำกัด 20 ชิ้น"], tag: "item", reward_type: "item", how_to: ["กดแลกสิทธิ์", "เลือกรับที่หน้าร้านหรือจัดส่ง", "แสดงรหัสกับพนักงาน หรือรอรับสินค้าที่บ้าน"], more: "รับจำนวนจำกัด 20 ชิ้น", image: "/images/figma/privilege-2.png" },
  { id: "p-003", title: "คูปองส่วนลด 20% Member Day", points: 150, remaining: 50, total: 100, redeem_start: "2026-11-15", redeem_end: "2026-11-30", cover: ["#FFE9CC", "#FF9300"], description: "ส่วนลดพิเศษวันสมาชิก", conditions: ["ใช้ได้ที่เว็บ Charmiss", "คูปองมีอายุ 30 วันนับจากวันที่แลก", "ใช้ได้ 1 ครั้ง"], tag: "coupon", reward_type: "coupon", coupon_channel: "web", coupon_valid_days: 30, how_to: ["กดแลกคูปอง", "คูปองจะอยู่ในเมนูคูปองของฉัน"], image: "/images/missions/m15.png" },
  { id: "p-004", category: "face", title: "Charmiss Beauty Box (Limited)", points: 2000, remaining: 0, total: 30, redeem_start: "2026-11-01", redeem_end: "2026-12-31", cover: ["#FFF1F5", "#FCD6E2"], description: "กล่องรวมไอเทมขายดี 5 ชิ้น", conditions: ["1 สิทธิ์ต่อสมาชิก"], tag: "item", reward_type: "item", image: "/images/missions/m07.jpg" },
];
