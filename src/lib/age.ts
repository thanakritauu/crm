import { themes } from "~/mocks/theme";
import { minAgeOverride } from "~/prototype/settings";
import { DEFAULT_PARTNER } from "~/lib/theme";

/**
 * อายุขั้นต่ำ (2026-12-11) — ค่ามาจาก theme.min_age ของแบรนด์ · 0 = ไม่จำกัด
 * ใช้ที่: ปฏิทินวันเกิด (กดวันที่อายุไม่ถึงไม่ได้) · หน้าสมัครสมาชิก · หน้าข้อมูลส่วนตัว (ตรวจซ้ำตอนบันทึก)
 * นับอายุจาก วัน/เดือน/ปีเกิดจริง: เกิด 20 ธ.ค. 2556 ครบ 13 ปีวันที่ 20 ธ.ค. 2569
 */
export function minAge(): number {
  return minAgeOverride() ?? themes[DEFAULT_PARTNER].min_age;
}

const parse = (value: string) => {
  const [y, m, d] = value.split("-").map(Number);
  return { y, m, d };
};

/** อายุ (ปีเต็ม) ณ วันที่ today */
export function ageOn(birthday: string, today = new Date()): number {
  const { y, m, d } = parse(birthday);
  const beforeBirthday = today.getMonth() + 1 < m || (today.getMonth() + 1 === m && today.getDate() < d);
  return today.getFullYear() - y - (beforeBirthday ? 1 : 0);
}

/** วันเกิดล่าสุดที่ยังอายุถึง (= วันนี้ ย้อนไป min ปี) · วันนี้ 29 ก.พ. แต่ปีนั้นไม่มี → 28 ก.พ. (ไม่ล้นไป 1 มี.ค.) */
export function latestBirthday(min = minAge(), today = new Date()): Date {
  const y = today.getFullYear() - min;
  const lastDay = new Date(y, today.getMonth() + 1, 0).getDate();
  return new Date(y, today.getMonth(), Math.min(today.getDate(), lastDay));
}

export const isOldEnough = (birthday: string, min = minAge()) => !birthday || min <= 0 || ageOn(birthday) >= min;
