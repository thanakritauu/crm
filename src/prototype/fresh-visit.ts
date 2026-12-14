/**
 * เปิดลิงก์ prototype รอบใหม่ = เห็นการ์ดภารกิจสำคัญ (เชื่อมต่อแพลตฟอร์ม) เสมอ ทั้งหน้าแรกและหน้าภารกิจ (เจ้าของ 2026-12-14)
 * กติกาการ์ดยังเหมือนเดิม: เชื่อมต่อแพลตฟอร์มแล้ว/รับคะแนนแล้ว = การ์ดหาย · prototype "หน้าแรกยังไม่มีภารกิจ" / "ไม่มีภารกิจเลย" = การ์ดหาย
 * แต่คนที่เปิดลิงก์มารีวิวอาจเคยลองไว้ในเครื่อง → ทุกครั้งที่เปิดลิงก์ในแท็บใหม่ (sessionStorage ว่าง) ล้างเฉพาะสิ่งที่ทำให้การ์ดหาย:
 *   - สถานะรับคะแนนภารกิจสำคัญ · การเชื่อมต่อแพลตฟอร์มทั้งหมด
 *   - ตัวเลือก prototype "หน้าแรกยังไม่มีภารกิจ" (ปิด) · การ์ดหัวหน้าภารกิจ (กลับเป็นอัตโนมัติ)
 * ระหว่างแท็บเดิม (รีเฟรช/เปลี่ยนหน้า) ไม่ล้าง → ลองเชื่อมต่อแล้วเห็นการ์ดหายได้ตามจริง
 * ข้อมูลอื่น (คะแนน ประวัติ คูปอง flow ที่เลือก) ไม่แตะ
 * เรียกจากทุกจุดที่อ่านค่าเหล่านี้ (connectMission.restore · restorePlatformState · restorePrototypeSettings) — จุดแรกที่ถูกเรียกเป็นคนล้าง ครั้งเดียวต่อการโหลด
 */
const VISIT_KEY = "charmiss-prototype-visit";
const CONNECT_MISSION_KEY = "charmiss-prototype-connect-mission-v1";
const PLATFORMS_KEY = "charmiss-prototype-platforms-v1";
const SETTINGS_KEY = "charmiss-prototype-settings";

let checked = false;

export function applyFreshVisit() {
  if (checked) return;
  checked = true;
  try {
    if (sessionStorage.getItem(VISIT_KEY)) return;
    sessionStorage.setItem(VISIT_KEY, "1");
    localStorage.removeItem(CONNECT_MISSION_KEY);
    localStorage.removeItem(PLATFORMS_KEY);
    const s = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? "{}");
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...s, homeNoMissions: false, missionHeaderCard: "auto" }));
  } catch {
    /* ignore */
  }
}
