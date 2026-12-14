import { session } from "~/lib/session";
import { platformConfigs, platformState, platformStoreActions, type PlatformConfig, type PlatformKey } from "~/mocks/platforms";

/**
 * ต้นฉบับ: loyalty-mapping-service + customer-service (verify order / bind)
 * เชื่อมต่อด้วย "หมายเลขคำสั่งซื้อ + เบอร์โทรศัพท์" อย่างเดียว — ไม่มีคำถามยืนยันแล้ว (เจ้าของ 2026-12-14)
 *   เบอร์ = หลักฐานความเป็นเจ้าของคำสั่งซื้อ: ต้องตรงกับเบอร์ของบัญชีสมาชิก ไม่ตรง = ปฏิเสธการเชื่อมต่อ (เจ้าของ 2026-12-14)
 *   ระบบจริง: ตรวจว่าเบอร์ผู้สั่งในคำสั่งซื้อ (จากแพลตฟอร์ม) = เบอร์ที่กรอก = เบอร์สมาชิก
 * Prototype จำลองผลตามกติกานี้ (ตามลำดับ):
 *  - แพลตฟอร์มปิดอยู่ → platform_disabled
 *  - สมาชิกยังไม่มีเบอร์ในข้อมูลส่วนตัว → phone_required
 *  - หมายเลขคำสั่งซื้อสั้นกว่า 6 ตัว → order_not_found
 *  - เบอร์ที่กรอก ≠ เบอร์สมาชิก → phone_mismatch
 *  - หมายเลขคำสั่งซื้อเดียวกับที่เชื่อมอยู่แล้ว (แพลตฟอร์มใดก็ได้) → self_mapped (บัญชีนี้เคยเชื่อมต่อกับ Charmiss แล้ว)
 *  - ขึ้นต้นด้วย "U" → other_mapped (บัญชีแพลตฟอร์มนี้ถูกสมาชิกคนอื่นเชื่อมต่อแล้ว)
 *  - อื่น ๆ → เชื่อมต่อสำเร็จ · platform_id = เบอร์โทร (ทุกแพลตฟอร์ม)
 */
export type PlatformItem = PlatformConfig & { status: boolean; order_id?: string; platform_id?: string };

export type BindStatus = "success" | "platform_disabled" | "phone_required" | "order_not_found" | "phone_mismatch" | "self_mapped" | "other_mapped";

export const normalizePlatform = (p: string | undefined): PlatformKey | undefined => {
  const v = String(p ?? "").trim().toLowerCase();
  const key = v === "line_myshop" || v === "line_my_shop" ? "line" : v;
  return platformConfigs.some((c) => c.platform === key) ? (key as PlatformKey) : undefined;
};

export const platformService = {
  list: (): PlatformItem[] =>
    [...platformConfigs]
      .sort((a, b) => a.priority - b.priority)
      .map((c) => {
        const b = platformState.bindings[c.platform];
        return { ...c, status: !!b, order_id: b?.order_id, platform_id: b?.platform_id };
      }),

  get: (platform: PlatformKey) => platformService.list().find((p) => p.platform === platform),

  /** ตรวจคำสั่งซื้อ + เบอร์ แล้วผูกบัญชีในขั้นเดียว · phone = ตัวเลข 10 หลัก */
  bind(platform: PlatformKey, orderNumber: string, phone: string): { result: boolean; status: BindStatus } {
    const order = orderNumber.trim();
    const cfg = platformConfigs.find((c) => c.platform === platform);
    if (!cfg?.is_enabled) return { result: false, status: "platform_disabled" };
    const memberPhone = session.customer.phone;
    if (!memberPhone) return { result: false, status: "phone_required" };
    if (order.length < 6) return { result: false, status: "order_not_found" };
    if (phone !== memberPhone) return { result: false, status: "phone_mismatch" };
    if (Object.values(platformState.bindings).some((b) => b?.order_id === order)) return { result: false, status: "self_mapped" };
    if (/^u/i.test(order)) return { result: false, status: "other_mapped" };
    platformStoreActions.bind(platform, { order_id: order, platform_id: phone, bound_at: new Date().toISOString() });
    return { result: true, status: "success" };
  },

  unbind(platform: PlatformKey) {
    platformStoreActions.unbind(platform);
  },
};
