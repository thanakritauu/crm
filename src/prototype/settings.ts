import { createSignal } from "solid-js";

/**
 * ตัวเลือกของ prototype (เก็บใน localStorage) — ไม่ใช่ส่วนของแอปจริง
 * pointsExpire: แสดงหน้าประวัติคะแนนแบบ "คะแนนมีวันหมดอายุ" (3 แท็บ) ตาม Figma Point History_Expire
 * outsideLine: จำลองเปิดแอปนอก LINE — หน้าเข้าสู่ระบบมีปุ่ม "เบอร์มือถือ" เพิ่ม (Figma Select_Register)
 */
const KEY = "charmiss-prototype-settings";
// ค่าเริ่มต้น = เปิด (ตาม UAT/production: มีคะแนนหมดอายุ · 2026-12-02)
const [pointsExpire, setPointsExpireSignal] = createSignal(true);
const [outsideLine, setOutsideLineSignal] = createSignal(false);
/** tierSystem: มีระบบระดับสมาชิก (ปิด = ไม่มีระดับเลย: ไม่มีการ์ดระดับหน้าแรก/เมนูในโปรไฟล์ · หน้าระดับแสดงว่ายังไม่มี) */
const [tierSystem, setTierSystemSignal] = createSignal(true);
/** showTierCard: แสดงการ์ด "ระดับของคุณ" ในหน้าแรก (ใช้เมื่อมีระบบระดับ) */
const [showTierCard, setShowTierCardSignal] = createSignal(true);
/** showWelcome: popup ต้อนรับขึ้นเองเมื่อเปิดหน้าแรก (ปิด = ไม่ขึ้น · สมาชิกใหม่หลังสมัครยังเห็น) */
const [showWelcome, setShowWelcomeSignal] = createSignal(true);
// หน้าแรกพื้นชมพูเข้ม + การ์ดขาวเสมอ — สวิตช์ homeDark เอาออกแล้ว (เจ้าของ 2026-12-09)
// การ์ดยอดหน้าแรก = คะแนนอย่างเดียวเสมอ — สวิตช์ คะแนน/คอยน์ เอาออกแล้ว (เจ้าของกำหนด 2026-12-01: คอยน์ไม่แสดงหน้าแรก)
/** homeNoPrivileges: จำลองยังไม่มีสิทธิพิเศษให้แสดงที่หน้าแรก → ซ่อนส่วน "ใช้คะแนนแลกสินค้า" ทั้งส่วน (เจ้าของขอ 2026-12-02 · ค่าเริ่มต้น ปิด) */
const [homeNoPrivileges, setHomeNoPrivilegesSignal] = createSignal(false);
/** homeNoMissions: จำลองยังไม่มีภารกิจให้แสดงที่หน้าแรก → ซ่อนส่วน "ภารกิจ" ทั้งส่วน รวมการ์ดภารกิจสำคัญ (เจ้าของขอ 2026-12-04 · ค่าเริ่มต้น ปิด) */
const [homeNoMissions, setHomeNoMissionsSignal] = createSignal(false);
/** minAgeOverride: ลองเปลี่ยนอายุขั้นต่ำจากเมนู prototype (null = ใช้ค่าจาก theme.min_age) */
const [minAgeOverride, setMinAgeOverrideSignal] = createSignal<number | null>(null);
export { minAgeOverride };
export { homeNoMissions, homeNoPrivileges, outsideLine, pointsExpire, showTierCard, showWelcome, tierSystem };

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify({ pointsExpire: pointsExpire(), outsideLine: outsideLine(), tierSystem: tierSystem(), showTierCard: showTierCard(), showWelcome: showWelcome(), homeNoPrivileges: homeNoPrivileges(), homeNoMissions: homeNoMissions(), minAgeOverride: minAgeOverride() }));
  } catch {
    /* ignore */
  }
}

export function restorePrototypeSettings() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    setPointsExpireSignal(s.pointsExpire !== false);
    setOutsideLineSignal(!!s.outsideLine);
    // สวิตช์ "มีระบบระดับสมาชิก" เอาออกจากเมนู prototype แล้ว (2026-11-26) → มีระบบระดับเสมอ (ไม่อ่านค่าเก่าที่อาจปิดไว้)
    setTierSystemSignal(true);
    setShowTierCardSignal(s.showTierCard !== false);
    setShowWelcomeSignal(s.showWelcome !== false);
    setHomeNoPrivilegesSignal(!!s.homeNoPrivileges);
    setHomeNoMissionsSignal(!!s.homeNoMissions);
    setMinAgeOverrideSignal(typeof s.minAgeOverride === "number" ? s.minAgeOverride : null);
  } catch {
    /* ignore */
  }
}

export function setPointsExpire(v: boolean) {
  setPointsExpireSignal(v);
  save();
}

export function setOutsideLine(v: boolean) {
  setOutsideLineSignal(v);
  save();
}

export function setTierSystem(v: boolean) {
  setTierSystemSignal(v);
  save();
}

export function setShowTierCard(v: boolean) {
  setShowTierCardSignal(v);
  save();
}

export function setShowWelcome(v: boolean) {
  setShowWelcomeSignal(v);
  save();
}

/** อ่านค่าจาก localStorage ตรงๆ — หน้าแรกเช็กตอน mount ซึ่งอาจมาก่อนเมนู prototype จะ restore */
export function welcomeEnabled() {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "{}").showWelcome !== false;
  } catch {
    return true;
  }
}

export function setHomeNoMissions(v: boolean) {
  setHomeNoMissionsSignal(v);
  save();
}

export function setHomeNoPrivileges(v: boolean) {
  setHomeNoPrivilegesSignal(v);
  save();
}


export function setMinAgeOverride(v: number | null) {
  setMinAgeOverrideSignal(v);
  save();
}
