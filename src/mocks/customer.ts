/** ข้อมูลจำลองของสมาชิกที่ล็อกอิน (ต้นฉบับ: customer-service / customer_event_point) */
export type Customer = {
  id: string;
  /** รหัสสมาชิก (รูปแบบ charmiss + เลข 9 หลัก เช่น charmiss000000005) — แสดงใต้ชื่อในหน้าแรก */
  member_code: string;
  line_display_name: string;
  name: string;
  surname: string;
  phone: string;
  email: string;
  birthday: string; // YYYY-MM-DD
  gender: "female" | "male" | "unspecified";
  id_card?: string;
  profile_image: string;
  tier: string;
  member_since: string;
  /** คะแนน (point) — ใช้แลกรางวัล / สิทธิพิเศษ */
  points: number;
  /** คอยน์ — ได้จากภารกิจ */
  coins: number;
  stats: { monthly_points: number; checkin_streak: number; owner_shop: string };
  address: Address;
  /** เคยมีคำสั่งซื้อที่เว็บ Charmiss แล้ว = ลูกค้าเก่า (เว็บส่งข้อมูลมา) · false = ลูกค้าใหม่ — ใช้แจกคูปองเว็บตามกลุ่ม */
  has_web_order: boolean;
};

export type Address = {
  detail: string;
  province: string;
  district: string;
  sub_district: string;
  zipcode: string;
};

export const customer: Customer = {
  id: "cus-0001",
  member_code: "charmiss000000005",
  line_display_name: "Ploy 🌸",
  name: "พลอย",
  surname: "ใจดี",
  phone: "0812345678",
  email: "ploy@example.com",
  birthday: "1998-03-14",
  gender: "female",
  // ค่าเริ่มต้น = ไม่มีรูปโปรไฟล์ → Avatar แสดงวงขาว + ไอคอนผู้ใช้ (เจ้าของกำหนด 2026-12-01)
  profile_image: "",
  tier: "Pink Member",
  has_web_order: true,
  member_since: "2025-06-01",
  points: 1250,
  coins: 320,
  stats: { monthly_points: 180, checkin_streak: 4, owner_shop: "Charmiss Siam" },
  address: {
    detail: "99/9 ซอยสุขุมวิท 21",
    province: "กรุงเทพมหานคร",
    district: "วัฒนา",
    sub_district: "คลองเตยเหนือ",
    zipcode: "10110",
  },
};

/**
 * prototype: เบอร์ที่เป็นสมาชิกอยู่แล้ว (ระบบจริง = backend ค้นจากเบอร์) — สมัครด้วยเบอร์นี้ → พบบัญชีเดิม → รวมบัญชี
 * 0812345678 = สมาชิกตัวอย่าง (พลอย) · 0811111111 = เบอร์ทดสอบเดิม "เบอร์นี้ถูกใช้สมัครแล้ว"
 */
export const EXISTING_MEMBER_PHONES = ["0812345678", "0811111111"];
export const isExistingMemberPhone = (phone: string) => EXISTING_MEMBER_PHONES.includes(phone);
