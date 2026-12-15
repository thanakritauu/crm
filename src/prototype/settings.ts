import { applyFreshVisit } from "./fresh-visit";
import { createSignal } from "solid-js";

/**
 * ตัวเลือกของ prototype (เก็บใน localStorage) — ไม่ใช่ส่วนของแอปจริง
 * pointsExpire: แสดงหน้าประวัติคะแนนแบบ "คะแนนมีวันหมดอายุ" (3 แท็บ) ตาม Figma Point History_Expire
 */
const KEY = "charmiss-prototype-settings";
// ค่าเริ่มต้น = ปิด (เจ้าของ 2026-12-14 · เดิมเปิดตาม UAT 2026-12-02) — ไม่มีบรรทัด "คะแนนใกล้หมดอายุ" ในการ์ด · ไม่มีแท็บ "หมดอายุ" · ไม่มีแจ้งเตือนคะแนนใกล้หมดอายุ
// เก็บในชื่อ expireOn — ค่าเดิม pointsExpire ไม่อ่านแล้ว ทุกเครื่องจึงเริ่มที่ปิด
const [pointsExpire, setPointsExpireSignal] = createSignal(false);
// outsideLine (จำลองเปิดนอก LINE + ปุ่มเบอร์มือถือ) เอาออกแล้ว — ไม่มีเข้าสู่ระบบ/ลงทะเบียนด้วยเบอร์ (เจ้าของ 2026-12-11)
/** tierSystem: มีระบบระดับสมาชิก (ปิด = ไม่มีระดับเลย: ไม่มีการ์ดระดับหน้าแรก/เมนูในโปรไฟล์ · หน้าระดับแสดงว่ายังไม่มี) */
const [tierSystem, setTierSystemSignal] = createSignal(true);
/** showTierCard: แสดงการ์ด "ระดับของคุณ" ในหน้าแรก (ใช้เมื่อมีระบบระดับ) */
const [showTierCard, setShowTierCardSignal] = createSignal(true);
/** showWelcome: popup ต้อนรับขึ้นเองเมื่อเปิดหน้าแรก (ปิด = ไม่ขึ้น · สมาชิกใหม่หลังสมัครยังเห็น)
 *  ค่าเริ่มต้น = ปิด (เจ้าของ 2026-12-14) · เก็บในชื่อ welcomeOn — ค่าเดิม showWelcome ไม่อ่านแล้ว ทุกเครื่องจึงเริ่มที่ปิด */
const [showWelcome, setShowWelcomeSignal] = createSignal(false);
// หน้าแรกพื้นชมพูเข้ม + การ์ดขาวเสมอ — สวิตช์ homeDark เอาออกแล้ว (เจ้าของ 2026-12-09)
// การ์ดยอดหน้าแรก = คะแนนอย่างเดียวเสมอ — สวิตช์ คะแนน/คอยน์ เอาออกแล้ว (เจ้าของกำหนด 2026-12-01: คอยน์ไม่แสดงหน้าแรก)
/** homeNoPrivileges: จำลองยังไม่มีสิทธิพิเศษให้แสดงที่หน้าแรก → ซ่อนส่วน "ใช้คะแนนแลกสินค้า" ทั้งส่วน (เจ้าของขอ 2026-12-02 · ค่าเริ่มต้น ปิด) */
const [homeNoPrivileges, setHomeNoPrivilegesSignal] = createSignal(false);
/** homeNoMissions: จำลองยังไม่มีภารกิจให้แสดงที่หน้าแรก → ซ่อนส่วน "ภารกิจ" ทั้งส่วน รวมการ์ดภารกิจสำคัญ (เจ้าของขอ 2026-12-04 · ค่าเริ่มต้น ปิด) */
const [homeNoMissions, setHomeNoMissionsSignal] = createSignal(false);
/** minAgeOverride: ลองเปลี่ยนอายุขั้นต่ำจากเมนู prototype (null = ใช้ค่าจาก theme.min_age) */
const [minAgeOverride, setMinAgeOverrideSignal] = createSignal<number | null>(null);
/** missionHeaderCard: การ์ดในหัวหน้าภารกิจ — auto = ตามลำดับ (สำคัญ → กำลังทำภารกิจเดียว → ใกล้สำเร็จ · การ์ดสรุปเอาออก 2026-12-14) · อื่นๆ = บังคับแบบนั้น (เจ้าของขอ 2026-12-14) */
export type MissionHeaderCard = "auto" | "important" | "in_progress" | "near_done" | "empty";
const [missionHeaderCard, setMissionHeaderCardSignal] = createSignal<MissionHeaderCard>("auto");
/** slowLoading: จำลองเวลาโหลดข้อมูลจาก API ทุกครั้งที่เปิดหน้า → เห็น skeleton (ข้อมูลใน prototype อยู่ในเครื่อง เปิดได้ทันที · เจ้าของ 2026-12-15 · ค่าเริ่มต้น เปิด) */
const [slowLoading, setSlowLoadingSignal] = createSignal(true);
export { minAgeOverride, missionHeaderCard, slowLoading };
export { homeNoMissions, homeNoPrivileges, pointsExpire, showTierCard, showWelcome, tierSystem };

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify({ expireOn: pointsExpire(), tierSystem: tierSystem(), showTierCard: showTierCard(), welcomeOn: showWelcome(), homeNoPrivileges: homeNoPrivileges(), homeNoMissions: homeNoMissions(), minAgeOverride: minAgeOverride(), missionHeaderCard: missionHeaderCard(), slowLoading: slowLoading() }));
  } catch {
    /* ignore */
  }
}

export function restorePrototypeSettings() {
  applyFreshVisit();
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    setPointsExpireSignal(s.expireOn === true);
    // สวิตช์ "มีระบบระดับสมาชิก" เอาออกจากเมนู prototype แล้ว (2026-11-26) → มีระบบระดับเสมอ (ไม่อ่านค่าเก่าที่อาจปิดไว้)
    setTierSystemSignal(true);
    setShowTierCardSignal(s.showTierCard !== false);
    setShowWelcomeSignal(s.welcomeOn === true);
    setHomeNoPrivilegesSignal(!!s.homeNoPrivileges);
    setHomeNoMissionsSignal(!!s.homeNoMissions);
    setMinAgeOverrideSignal(typeof s.minAgeOverride === "number" ? s.minAgeOverride : null);
    setSlowLoadingSignal(s.slowLoading !== false);
    setMissionHeaderCardSignal(["important", "in_progress", "near_done", "empty"].includes(s.missionHeaderCard) ? s.missionHeaderCard : "auto");
  } catch {
    /* ignore */
  }
}

export function setPointsExpire(v: boolean) {
  setPointsExpireSignal(v);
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
    return JSON.parse(localStorage.getItem(KEY) ?? "{}").welcomeOn === true;
  } catch {
    return false;
  }
}

export function setSlowLoading(v: boolean) {
  setSlowLoadingSignal(v);
  save();
}

export function setHomeNoMissions(v: boolean) {
  setHomeNoMissionsSignal(v);
  save();
}

export function setHomeNoPrivileges(v: boolean) {
  setHomeNoPrivilegesSignal(v);
  save();
}


export function setMissionHeaderCard(v: MissionHeaderCard) {
  setMissionHeaderCardSignal(v);
  save();
}

export function setMinAgeOverride(v: number | null) {
  setMinAgeOverrideSignal(v);
  save();
}
