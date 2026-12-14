import { createSignal } from "solid-js";
import { sessionActions } from "~/lib/session";
import { platformService } from "~/services/platform-service";
import { applyFreshVisit } from "~/prototype/fresh-visit";

/**
 * ภารกิจสำคัญ "เชื่อมต่อแพลตฟอร์มออนไลน์ 1 แพลตฟอร์ม รับ 10 คะแนน" (2026-12-01 · เปลี่ยนจากคอยน์เป็นคะแนน 2026-12-02)
 * - แสดงเป็นการ์ดแรกของภารกิจที่กำลังทำในหน้าแรก (ป้ายแดง "ภารกิจสำคัญ") จนกว่าจะเชื่อมต่อได้ 1 แพลตฟอร์ม
 * - เชื่อมต่อสำเร็จครั้งแรก → ได้ 10 คะแนนครั้งเดียว (เก็บสถานะใน localStorage)
 */
export const CONNECT_MISSION_POINTS = 10;
const KEY = "charmiss-prototype-connect-mission-v1";
const [claimed, setClaimed] = createSignal(false);

export const connectMission = {
  restore() {
    applyFreshVisit();
    try {
      setClaimed(localStorage.getItem(KEY) === "claimed");
    } catch {
      /* ignore */
    }
  },
  /** แสดงการ์ดเมื่อยังไม่เคยรับรางวัล และยังไม่ได้เชื่อมต่อแพลตฟอร์มใดเลย */
  visible: () => !claimed() && !platformService.list().some((p) => p.is_enabled && p.status),
  /** เริ่ม flow ใหม่ใน prototype = ภารกิจสำคัญกลับมาให้ทำอีก (เดิมค้างสถานะ "รับแล้ว" ข้าม flow · 2026-12-14) */
  reset() {
    setClaimed(false);
    try {
      localStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
  },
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
