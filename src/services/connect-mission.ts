import { createSignal } from "solid-js";
import { sessionActions } from "~/lib/session";
import { platformService } from "~/services/platform-service";

/**
 * ภารกิจสำคัญ "เชื่อมต่อแพลตฟอร์มออนไลน์ 1 แพลตฟอร์ม รับ 10 คอยน์" (2026-12-01)
 * - แสดงเป็นการ์ดแรกของภารกิจที่กำลังทำในหน้าแรก (ป้ายแดง "ภารกิจสำคัญ") จนกว่าจะเชื่อมต่อได้ 1 แพลตฟอร์ม
 * - เชื่อมต่อสำเร็จครั้งแรก → ได้ 10 คอยน์ครั้งเดียว (เก็บสถานะใน localStorage)
 */
export const CONNECT_MISSION_COINS = 10;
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
  /** แสดงการ์ดเมื่อยังไม่เคยรับรางวัล และยังไม่ได้เชื่อมต่อแพลตฟอร์มใดเลย */
  visible: () => !claimed() && !platformService.list().some((p) => p.is_enabled && p.status),
  /** เรียกหลังเชื่อมต่อสำเร็จ — คืนจำนวนคอยน์ที่ได้ (0 = เคยรับแล้ว) */
  claim(): number {
    if (claimed()) return 0;
    setClaimed(true);
    try {
      localStorage.setItem(KEY, "claimed");
    } catch {
      /* ignore */
    }
    sessionActions.addCoins(CONNECT_MISSION_COINS, { key: "loyalty.history_mission", params: { name: "เชื่อมต่อแพลตฟอร์มออนไลน์" } });
    return CONNECT_MISSION_COINS;
  },
};
