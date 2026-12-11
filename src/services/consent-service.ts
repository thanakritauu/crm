import { createSignal } from "solid-js";
import { intlLocale } from "~/lib/i18n";
import { session } from "~/lib/session";
import { CONSENT_VERSION } from "~/mocks/policy";
import { formatDate } from "~/lib/utils";

/**
 * ความยินยอมตามนโยบายคุ้มครองข้อมูลส่วนบุคคล (PDPA) — 2026-12-11 (เจ้าของ)
 * - จำเป็น: ยอมรับก่อนสมัครสมาชิก / เข้าสู่ระบบ · บันทึกวันเวลาที่ยอมรับ + ฉบับนโยบาย (session.consent)
 * - ถอนความยินยอม (หน้านโยบายในโปรไฟล์) → ออกจากระบบ ใช้งานไม่ได้ · เข้าสู่ระบบครั้งถัดไปต้องยอมรับใหม่
 * - นโยบายอัปเดต (ฉบับใหม่) → popup ให้ยอมรับใหม่ทุกครั้ง (ConsentUpdateModal)
 * - ไม่บังคับ: รับข่าวสาร (session.marketing) สมัคร/ยกเลิกได้ ไม่กระทบการใช้งาน
 * คำบนปุ่มตามกฎ opt-in = ยอมรับ / สมัครรับ · opt-out = ปฏิเสธ / ถอน / ยกเลิกรับ
 * Prototype: ไม่มี backend — เก็บใน localStorage · จำลองการอัปเดตนโยบายได้จากเมนู prototype
 */
const VERSION_KEY = "charmiss-prototype-consent-version";
const [override, setOverride] = createSignal<string | undefined>();

export const consentService = {
  /** โหลดฉบับที่จำลองอัปเดตไว้ — เรียกตอนเปิดแอป */
  restore() {
    try {
      setOverride(localStorage.getItem(VERSION_KEY) ?? undefined);
    } catch {
      /* ignore */
    }
  },
  /** ฉบับนโยบายปัจจุบัน */
  version: () => override() ?? CONSENT_VERSION,
  /** ยอมรับฉบับปัจจุบันแล้ว */
  isValid: () => !!session.consent && session.consent.version === consentService.version(),
  /** เคยยอมรับฉบับเก่า (นโยบายอัปเดต) — ต่างจากยังไม่เคยยอมรับ/ถอนแล้ว */
  isOutdated: () => !!session.consent && session.consent.version !== consentService.version(),

  /** prototype: ประกาศนโยบายฉบับใหม่ (วันนี้) */
  simulateUpdate() {
    const v = new Date().toISOString();
    setOverride(v);
    try {
      localStorage.setItem(VERSION_KEY, v);
    } catch {
      /* ignore */
    }
  },
  /** prototype: กลับเป็นฉบับตั้งต้น */
  reset() {
    setOverride(undefined);
    try {
      localStorage.removeItem(VERSION_KEY);
    } catch {
      /* ignore */
    }
  },
};

/** วันที่ / เวลา แยกกัน สำหรับข้อความ "ยอมรับเมื่อ … เวลา … น." */
export const consentDate = (iso: string) => formatDate(iso);
export const consentTime = (iso: string) =>
  new Date(iso).toLocaleTimeString(intlLocale(), { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Bangkok" });
