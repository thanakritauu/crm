import { createSignal } from "solid-js";
import { intlLocale, translate } from "~/lib/i18n";
import { session } from "~/lib/session";
import { CONSENT_VERSION, CONSENT_VERSION_NO } from "~/mocks/policy";
import { formatDate } from "~/lib/utils";

/**
 * ความยินยอมตามนโยบายคุ้มครองข้อมูลส่วนบุคคล (PDPA) — 2026-12-11 (เจ้าของ)
 * - จำเป็น: ยอมรับก่อนสมัครสมาชิก / เข้าสู่ระบบ · บันทึกวันเวลาที่ยอมรับ + ฉบับนโยบาย (session.consent)
 * - ถอนความยินยอม (หน้านโยบายในโปรไฟล์) → ออกจากระบบ ใช้งานไม่ได้ · เข้าสู่ระบบครั้งถัดไปต้องยอมรับใหม่
 * - นโยบายอัปเดต (ฉบับใหม่) → popup ให้ยอมรับใหม่ทุกครั้ง (ConsentUpdateModal)
 * - ไม่บังคับ: รับข่าวสาร (session.marketing) สมัคร/ยกเลิกได้ ไม่กระทบการใช้งาน
 * คำบนปุ่มตามกฎ opt-in = ยอมรับ / สมัครรับ · opt-out = ปฏิเสธ / ถอน / ยกเลิกรับ
 * - ฉบับนโยบาย = เลขฉบับ + วันที่ประกาศใช้ แสดงเป็น "ฉบับที่ 4 วันที่ 17 พ.ย. 2569" ทุกจุด (versionText · 2026-12-14)
 * Prototype: ไม่มี backend — เก็บใน localStorage · จำลองการอัปเดตนโยบายได้จากเมนู prototype (แต่ละครั้ง = ฉบับใหม่ เลข +1)
 */
type PolicyVersion = { no: number; date: string };
const VERSION_KEY = "charmiss-prototype-consent-versions";
const BASE: PolicyVersion = { no: CONSENT_VERSION_NO, date: CONSENT_VERSION };
/** ฉบับที่จำลองประกาศเพิ่ม (เก่า → ใหม่) — ว่าง = ใช้ฉบับตั้งต้น */
const [simulated, setSimulated] = createSignal<PolicyVersion[]>([]);
const save = (list: PolicyVersion[]) => {
  setSimulated(list);
  try {
    if (list.length) localStorage.setItem(VERSION_KEY, JSON.stringify(list));
    else localStorage.removeItem(VERSION_KEY);
  } catch {
    /* ignore */
  }
};
const current = () => simulated().at(-1) ?? BASE;

export const consentService = {
  /** โหลดฉบับที่จำลองอัปเดตไว้ — เรียกตอนเปิดแอป */
  restore() {
    try {
      const raw = JSON.parse(localStorage.getItem(VERSION_KEY) ?? "[]");
      setSimulated(Array.isArray(raw) ? raw : []);
      localStorage.removeItem("charmiss-prototype-consent-version"); // คีย์เดิม (ก่อนมีเลขฉบับ)
    } catch {
      /* ignore */
    }
  },
  /** ฉบับนโยบายปัจจุบัน (วันที่ประกาศ ใช้เป็นรหัสฉบับที่บันทึกตอนยอมรับ) */
  version: () => current().date,
  /** เลขฉบับ + วันที่ ของรหัสฉบับ (วันที่) — ไม่รู้จัก = ไม่มีเลข (แสดงแค่วันที่) */
  versionInfo: (date: string): { no?: number; date: string } => [BASE, ...simulated()].find((v) => v.date === date) ?? { date },
  /** ยอมรับฉบับปัจจุบันแล้ว */
  isValid: () => !!session.consent && session.consent.version === consentService.version(),
  /** เคยยอมรับฉบับเก่า (นโยบายอัปเดต) — ต่างจากยังไม่เคยยอมรับ/ถอนแล้ว */
  isOutdated: () => !!session.consent && session.consent.version !== consentService.version(),

  /** prototype: ประกาศนโยบายฉบับใหม่ (วันนี้) */
  simulateUpdate() {
    save([...simulated(), { no: current().no + 1, date: new Date().toISOString() }]);
  },
  /** prototype: กลับเป็นฉบับตั้งต้น */
  reset() {
    save([]);
  },
};

/** วันที่ / เวลา แยกกัน สำหรับข้อความ "ยอมรับเมื่อ … เวลา … น." */
export const consentDate = (iso: string) => formatDate(iso);
export const consentTime = (iso: string) =>
  new Date(iso).toLocaleTimeString(intlLocale(), { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Bangkok" });

/** "ฉบับที่ 4 วันที่ 17 พ.ย. 2569" — ใช้คำนี้ทุกจุด (เจ้าของ 2026-12-14) · ไม่มีเลขฉบับ = "ฉบับวันที่ …" */
export const versionText = (date: string) => {
  const v = consentService.versionInfo(date);
  return v.no ? translate("consent.version_full", { no: v.no, date: consentDate(v.date) }) : translate("consent.version_date_only", { date: consentDate(v.date) });
};
