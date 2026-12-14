import { createSignal } from "solid-js";
import { sessionActions } from "~/lib/session";
import { platformService } from "~/services/platform-service";

/**
 * ภารกิจสำคัญ "เชื่อมต่อแพลตฟอร์มออนไลน์ 1 แพลตฟอร์ม รับ 10 คะแนน" (2026-12-01 · เปลี่ยนจากคอยน์เป็นคะแนน 2026-12-02)
 * - แสดงให้สมาชิกทุกคนเห็นเสมอ (เจ้าของ 2026-12-14): ยังไม่สำเร็จ = การ์ดแรก (ป้ายแดง "ภารกิจสำคัญ") · สำเร็จแล้ว = การ์ดเดิม + "สำเร็จ" สีเขียว ต่อท้ายรายการ
 * - เชื่อมต่อสำเร็จครั้งแรก → ได้ 10 คะแนนครั้งเดียว (เก็บสถานะใน localStorage)
 */
export const CONNECT_MISSION_POINTS = 10;
const KEY = "charmiss-prototype-connect-mission-v1";
const [claimed, setClaimed] = createSignal(false);

export const connectMission = {
  restore() {
    try {
      setClaimed(localStorage.getItem(KEY) === "claimed");
    } catch {
      /* ignore */
    }
  },
  /** สำเร็จแล้ว = เคยรับรางวัล หรือเชื่อมต่อแพลตฟอร์มไว้แล้วอย่างน้อย 1 แพลตฟอร์ม */
  done: () => claimed() || platformService.list().some((p) => p.is_enabled && p.status),
  /** ยังไม่สำเร็จ (ขึ้นการ์ดแรก/การ์ดหัวหน้าภารกิจ) — การ์ดภารกิจสำคัญแสดงเสมอ ไม่ว่าสถานะไหน */
  visible: () => !connectMission.done(),
  /** เรียกหลังเชื่อมต่อสำเร็จ — คืนจำนวนคะแนนที่ได้ (0 = เคยรับแล้ว) */
  claim(): number {
    if (claimed()) return 0;
    setClaimed(true);
    try {
      localStorage.setItem(KEY, "claimed");
    } catch {
      /* ignore */
    }
    sessionActions.addPoints(CONNECT_MISSION_POINTS, { key: "hist.earned_connect_mission", params: { points: CONNECT_MISSION_POINTS } }, { key: "hist.src_mission" });
    return CONNECT_MISSION_POINTS;
  },
};
