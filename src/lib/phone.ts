/**
 * เบอร์มือถือ — กฎเดียวทั้งแอป (เจ้าของ 2026-12-11)
 * - เก็บ: ตัวเลขล้วน 10 หลัก เช่น 0812345678
 * - แสดง/พิมพ์: 081 234 5678
 * - ถูกต้อง: มือถือไทย 10 หลัก ขึ้นต้น 06 / 08 / 09 (ต้องรับ OTP ทาง SMS ได้)
 * - วางเบอร์: ตัดช่องว่าง/ขีด · +66 หรือ 66 นำหน้า → 0 (เช่น +66 81-234-5678 → 0812345678)
 * ใช้ที่: ยืนยันเบอร์ + OTP · สมัครสมาชิก · ข้อมูลส่วนตัว · ที่อยู่จัดส่ง (ผ่าน PhoneInput)
 */
export function normalizePhone(raw: string): string {
  let d = raw.replace(/\D/g, "");
  // รหัสประเทศไทย: 66 + 9 หลัก (ไม่มี 0) → 0 + 9 หลัก
  if (d.startsWith("66") && d.length >= 11) d = `0${d.slice(2)}`;
  return d.slice(0, 10);
}

export const isThaiMobile = (digits: string) => /^0[689]\d{8}$/.test(digits);

/** 0812345678 → 081 234 5678 (พิมพ์ไม่ครบก็จัดกลุ่มตามที่มี) */
export const formatPhone = (digits: string) =>
  digits.replace(/^(\d{3})(\d{1,3})?(\d{1,4})?$/, (_, a, b, c) => [a, b, c].filter(Boolean).join(" "));

/** ซ่อน 4 ตัวท้าย: 081 234 xxxx */
export const maskPhone = (digits: string) => `${digits.slice(0, 3)} ${digits.slice(3, 6)} xxxx`;
