import { pendingRegister } from "~/lib/pending-register";
import { createSignal } from "solid-js";
import { resetSession, sessionActions } from "~/lib/session";
import { platformStoreActions } from "~/mocks/platforms";
import { connectMission } from "~/services/connect-mission";
import { resetExchangeState } from "~/services/history-service";
import { earnService } from "~/services/earn-service";
import { addressService } from "~/services/address-service";
import { missionService } from "~/services/mission-service";
import { consentService } from "~/services/consent-service";
import { resetWelcome } from "~/components/home/welcome-popup";
import { resetRefreshCooldown } from "~/components/platform/platform-refresh-button";

/**
 * 2 flow ของ prototype (เจ้าของ 2026-12-11) — เริ่มจากหน้าเข้าสู่ระบบเสมอ ข้อมูลเริ่มใหม่ทั้งหมด
 * - new: ลูกค้าใหม่ → LINE → ยอมรับนโยบาย → เบอร์ + OTP → ระบบตรวจเบอร์: ไม่พบ → กรอกชื่อ → หน้าแรก + popup ต้อนรับ (คะแนน 0) · พบ (081 234 5678) → รวมบัญชีเดิม
 * - existing: ลูกค้าเดิม สมัครแล้ว → LINE → หน้าแรก (ข้อมูลสมาชิกตัวอย่าง) · นโยบายอัปเดต → popup ยอมรับก่อน
 * สมัครสำเร็จแล้ว = กลายเป็นลูกค้าเดิม: ออกจากระบบแล้วเข้าใหม่ → หน้าแรกทันที
 */
export type FlowKind = "new" | "existing";
const KEY = "charmiss-prototype-flow";
const read = (): FlowKind => {
  try {
    return localStorage.getItem(KEY) === "new" ? "new" : "existing";
  } catch {
    return "existing";
  }
};
const [flow, setFlowSignal] = createSignal<FlowKind>("existing");
export { flow };
export const restoreFlow = () => setFlowSignal(read());

export function startFlow(kind: FlowKind) {
  resetRefreshCooldown();
  resetExchangeState();
  platformStoreActions.reset();
  connectMission.reset();
  earnService.reset();
  consentService.reset();
  resetWelcome();
  pendingRegister.clear();
  if (kind === "new") {
    sessionActions.startNewUser();
    missionService.startFresh();
  } else {
    resetSession();
    sessionActions.startExistingUser();
    missionService.reset();
  }
  // ที่อยู่: ลูกค้าใหม่ไม่มี · ลูกค้าเดิมใช้ที่อยู่ในข้อมูลสมาชิก (สร้างใหม่ตอนเปิดหน้าที่อยู่)
  addressService.reset();
  setFlowSignal(kind);
  try {
    localStorage.setItem(KEY, kind);
  } catch {
    /* ignore */
  }
}

export const flowLabels: Record<FlowKind, { title: string; desc: string }> = {
  new: { title: "ลูกค้าใหม่", desc: "ยอมรับนโยบาย → เบอร์ + OTP → สมัคร (คะแนน 0) · ใช้เบอร์ 081 234 5678 = พบบัญชีเดิม → รวมบัญชี" },
  existing: { title: "ลูกค้าเดิม", desc: "สมัครสมาชิกแล้ว · LINE → หน้าแรก พร้อมคะแนน/ประวัติ" },
};
