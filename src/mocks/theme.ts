/** ข้อมูลจำลองของ GET /api/theme?partner=charmiss (ค่าจริง ณ วันที่ตรวจ) */
export type ThemeColorSet = { base: string; light: string; dark: string };
export type PartnerTheme = {
  client_name: string;
  primary: ThemeColorSet;
  secondary: ThemeColorSet;
  teriary: ThemeColorSet;
  card_style: number;
  logo: string;
  display_name: string;
  /** รูปปุ่มกลางของ bottom nav (สะสมคะแนน) */
  image_point: string;
  /** รูปเหรียญคอยน์ */
  image_coin: string;
  is_active: boolean;
  is_active_loyalty: boolean;
  is_coupon: boolean;
  is_privilage: boolean;
  /**
   * อายุขั้นต่ำที่สมัคร/ใช้งานได้ (ปี) · 0 = ไม่จำกัด — ตั้งค่าต่อแบรนด์ (2026-12-11)
   * Prototype: ยังไม่มีใน API จริง (เพิ่มเอง) · ระบบจริงต้องเพิ่มใน theme/registration_settings และตรวจซ้ำฝั่ง backend
   */
  min_age: number;
  /**
   * เว็บ Charmiss (Ecom) — ปุ่ม "ไปช้อปที่เว็บ Charmiss" ในคูปองเว็บ เปิด `${ecom_url}?coupon=<โค้ด>` (2026-12-14)
   * ตกลงกับทีม DEV: เว็บอ่าน ?coupon= แล้วเลือกคูปองนั้นให้ในหน้าชำระเงิน · URL ยังเป็นค่าสมมติ — เปลี่ยนเป็นของจริงที่นี่
   */
  ecom_url: string;
};

export const themes: Record<string, PartnerTheme> = {
  charmiss: {
    client_name: "charmiss",
    primary: { base: "#F1336E", light: "#fcd6e2", dark: "#480f21" },
    secondary: { base: "#7650FF", light: "#e4dcff", dark: "#23184d" },
    teriary: { base: "#FF9300", light: "#ffe9cc", dark: "#4d2c00" },
    card_style: 1,
    logo: "/images/logo.png",
    display_name: "Charmiss Club", // ตัวพิมพ์ใหญ่ตามชื่อแบรนด์ (เดิม "charmiss club" · 2026-11-28)
    image_point: "/images/icons/point.png",
    image_coin: "/images/coin.jpg",
    is_active: true,
    is_active_loyalty: true,
    is_coupon: true,
    is_privilage: true,
    min_age: 13,
    ecom_url: "https://www.charmiss.co",
  },
};
