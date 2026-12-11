import { emitEarned } from "~/components/layout/fly-to-home";
import { translate } from "~/lib/i18n";
import { createStore, produce } from "solid-js/store";
import { customer as initialCustomer, type Customer } from "~/mocks/customer";
import { myCoupons as initialCoupons, couponCatalog, COUPON_CODE_VALID_MINUTES, type Coupon } from "~/mocks/coupons";
import { redeemHistory as initialRedeem, pointHistory as initialPointHistory, coinHistory as initialCoinHistory, type RedeemRecord, type PointTransaction } from "~/mocks/history";
import { notifications as initialNotifications, type AppNotification } from "~/mocks/notifications";
import { rewards } from "~/mocks/rewards";
import { privileges } from "~/mocks/privileges";
import { CONSENT_VERSION } from "~/mocks/policy";
import { tierStatus, tierAllows } from "~/services/tier-service";

/**
 * สถานะจำลองของผู้ใช้ (แทน backend) — เก็บใน localStorage เพื่อให้คลิกต่อเนื่องได้
 * ต้นฉบับ: ข้อมูลมาจาก API ผ่าน services/* และ cookie/LINE session
 * กด "รีเซ็ตข้อมูลจำลอง" ในเมนู prototype เพื่อเริ่มใหม่
 */
type SessionState = {
  loggedIn: boolean;
  isMember: boolean;
  customer: Customer;
  myCoupons: Coupon[];
  redeemHistory: RedeemRecord[];
  pointHistory: PointTransaction[];
  coinHistory: PointTransaction[];
  notifications: AppNotification[];
  /** ใบเสร็จ (ถ่ายรูป) ที่ส่งรอเจ้าหน้าที่ตรวจ — ครบเวลาแล้วอนุมัติ ได้คะแนน + แจ้งเตือน (notificationService.syncTimed) */
  receiptReviews: { id: string; submitted_at: string; points: number; status: "pending" | "approved" }[];
  language: "th" | "en";
  /** ความยินยอมนโยบายความเป็นส่วนตัว (จำเป็น) — null = ยังไม่ยอมรับ / ถอนแล้ว (consent-service) */
  consent: { version: string; accepted_at: string } | null;
  /** รับข่าวสาร (ไม่บังคับ) — updated_at = เวลาที่สมัคร/ยกเลิกล่าสุด */
  marketing: { subscribed: boolean; updated_at: string } | null;
};

const STORAGE_KEY = "charmiss-prototype-session-v2";

const initialState = (): SessionState => ({
  loggedIn: true,
  isMember: true,
  customer: structuredClone(initialCustomer),
  myCoupons: structuredClone(initialCoupons),
  redeemHistory: structuredClone(initialRedeem),
  pointHistory: structuredClone(initialPointHistory),
  coinHistory: structuredClone(initialCoinHistory),
  notifications: structuredClone(initialNotifications),
  receiptReviews: [],
  language: "th",
  // สมาชิกตัวอย่างยอมรับนโยบายฉบับปัจจุบันไว้แล้ว
  consent: { version: CONSENT_VERSION, accepted_at: "2026-11-17T10:12:00+07:00" },
  marketing: { subscribed: true, updated_at: "2026-11-17T10:12:00+07:00" },
});

const [session, setSession] = createStore<SessionState>(initialState());
export { session };

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  } catch {
    /* private mode ฯลฯ — ใช้ค่าในหน่วยความจำต่อ */
  }
}

/** เรียกครั้งเดียวหลัง mount (ฝั่ง client) เพื่อโหลดสถานะที่เคยบันทึก */
export function restoreSession() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      const base = initialState();
      // รวม customer แบบลึก เพื่อให้ฟิลด์ใหม่ใน mock ไม่หายเมื่อมีข้อมูลเก่าใน localStorage
      // การแจ้งเตือนแบบเก่า (ไม่มี key) → ใช้ชุดตั้งต้นใหม่
      let notis: AppNotification[] = Array.isArray(saved.notifications) && saved.notifications.every((n: AppNotification) => n.key) ? saved.notifications : base.notifications;
      // แจ้งเตือนคะแนนจากแพลตฟอร์มแบบเก่า (รวมหลายแพลตฟอร์มในข้อความเดียว) → แยก 1 รายการต่อแพลตฟอร์ม แบ่งคำสั่งซื้อ/คะแนนเท่าๆ กัน (เจ้าของ 2026-12-04)
      notis = notis.flatMap((n) => {
        if (n.key !== "earn_platform" || typeof n.params?.platforms !== "string") return [n];
        const names = n.params.platforms.split(",").map((x) => x.trim()).filter(Boolean);
        const count = Math.max(1, Math.round(Number(n.params.count) / names.length));
        const points = Math.round(Number(n.params.points) / names.length);
        return names.map((platform, i) => ({ ...n, id: `${n.id}-${i}`, params: { points, count, platform } }));
      });
      // แจ้งเตือนภารกิจสำเร็จแบบเก่า (ไม่มีจำนวนคอยน์) → ใส่จำนวนจาก mock (ข้อความใหม่ "ได้รับ X คอยน์" · 2026-12-02)
      for (const n of notis) if (n.key === "seed_mission_done" && n.params?.coins === undefined) n.params = { ...n.params, coins: 20 };
      // คะแนนใกล้หมดอายุที่บันทึกไว้แบบเก่า (type other = เห็นเฉพาะ "ทั้งหมด") → แท็บ "คะแนน" (2026-12-02)
      for (const n of notis) if (n.key === "points_expiring") n.type = "earn";
      // ประวัติการแลกตั้งต้นที่บันทึกไว้ก่อนมีรูป → เติมรูปจาก mock (2026-12-02)
      if (Array.isArray(saved.redeemHistory)) {
        // รายการตั้งต้นคืนคะแนน rh-3 (Brookie Brow) เอาออก (เจ้าของ 2026-12-02)
        saved.redeemHistory = (saved.redeemHistory as RedeemRecord[]).filter((r) => r.id !== "rh-3");
        for (const r of saved.redeemHistory as RedeemRecord[]) if (!r.image) r.image = initialRedeem.find((x) => x.id === r.id)?.image;
      }
      const customer = { ...base.customer, ...saved.customer };
      // รูปโปรไฟล์จำลองเดิม → ค่าเริ่มต้นใหม่ (ไม่มีรูป · 2026-12-01)
      if (["/images/default-profile.png", "/images/figma/home-avatar.png"].includes(customer.profile_image)) customer.profile_image = base.customer.profile_image;
      // รหัสสมาชิกแก้ไม่ได้ → ข้อมูลเก่าที่ไม่มี/ผิดรูปแบบใช้ค่าจาก mock (รูปแบบ charmiss + เลข 9 หลัก)
      if (!/^charmiss\d{9}$/.test(customer.member_code ?? "")) customer.member_code = base.customer.member_code;
      setSession({ ...base, ...saved, notifications: notis, customer });
    }
    sessionActions.expireCoupons();
  } catch {
    /* ignore */
  }
}

export function resetSession() {
  setSession(initialState());
  persist();
}

const now = () => new Date().toISOString();

/** ข้อความประวัติ: string (ข้อความตรง) หรือ { key, params } (แปลตามภาษาตอนแสดง — ดู txText) */
export type HistoryMsg = string | { key: string; params?: Record<string, string | number> };
/** แปลง HistoryMsg เป็นฟิลด์ของ PointTransaction (title สำรองเป็นภาษาไทยตอนบันทึก) */
function msgFields(title: HistoryMsg, source: HistoryMsg) {
  const tt = typeof title === "string" ? { title } : { title: translate(title.key, title.params), key: title.key, params: title.params };
  const ss = typeof source === "string" ? { source } : { source: translate(source.key), source_key: source.key };
  return { ...tt, ...ss };
}

/** เพิ่มการแจ้งเตือน (ใหม่สุดอยู่บน) · ref ซ้ำ = ไม่เพิ่ม — เรียกภายใน produce */
function addNotification(s: SessionState, n: Omit<AppNotification, "id" | "read" | "date"> & { date?: string }) {
  if (n.ref && s.notifications.some((x) => x.ref === n.ref)) return;
  const item: AppNotification = { ...n, id: `n-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, date: n.date ?? now(), read: false };
  // เรียงตามวันที่ (สถานะจัดส่งที่ย้อนเติมทีหลังจะเข้าตำแหน่งตามเวลา)
  const t = new Date(item.date).getTime();
  const i = s.notifications.findIndex((x) => new Date(x.date).getTime() <= t);
  if (i === -1) s.notifications.push(item);
  else s.notifications.splice(i, 0, item);
}
const randomCode = (prefix: string) => `${prefix}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;

/**
 * แลกสิทธิพิเศษนี้ได้ไหม — กติกาเดียวกับปุ่มในหน้ารายละเอียด (สมาชิก · ช่วงเวลาแลก · สิทธิ์คงเหลือ · คะแนนพอ · ระดับสมาชิก · เลือกตัวเลือกแล้ว)
 * ใช้ทั้งหน้าสรุปการแลก (เปิดตรงด้วย URL ได้) และ redeemPrivilege — เดิมหน้าสรุปตรวจแค่คะแนน/สิทธิ์คงเหลือ (2026-12-11)
 */
export function canRedeemPrivilege(privilegeId: string, option?: string, now = new Date()): boolean {
  const p = privileges.find((x) => x.id === privilegeId);
  if (!p || !session.isMember || p.remaining <= 0 || session.customer.points < p.points) return false;
  if (now > new Date(`${p.redeem_end}T23:59:59+07:00`) || now < new Date(`${p.redeem_start}T00:00:00+07:00`)) return false;
  if (!tierAllows(p.tier)) return false;
  if (p.options && !(option && p.options.values.includes(option))) return false;
  return true;
}

export const sessionActions = {
  login() {
    setSession("loggedIn", true);
    persist();
  },
  logout() {
    setSession("loggedIn", false);
    persist();
  },
  /**
   * prototype "ลูกค้าใหม่" (ยังไม่เคยเป็นสมาชิก · 2026-12-11): บัญชี LINE ใหม่ ยังไม่ได้เข้าสู่ระบบ/สมัคร
   * คะแนน/คอยน์ 0 · ไม่มีประวัติ คูปอง การแจ้งเตือน ที่อยู่ · ยังไม่ยอมรับนโยบาย · รหัสสมาชิกใหม่
   * ชื่อ/เบอร์ได้จากฟอร์มสมัคร · วันเกิด/อีเมลกรอกเองที่ข้อมูลส่วนตัว
   */
  startNewUser() {
    const base = initialState();
    setSession({
      ...base,
      loggedIn: false,
      isMember: false,
      customer: {
        ...base.customer,
        id: "cus-new",
        member_code: "charmiss000000128",
        line_display_name: "Mint",
        name: "",
        surname: "",
        phone: "",
        email: "",
        birthday: "",
        gender: "unspecified",
        id_card: undefined,
        profile_image: "",
        member_since: new Date().toISOString().slice(0, 10),
        points: 0,
        coins: 0,
        stats: { monthly_points: 0, checkin_streak: 0, owner_shop: "" },
        address: { detail: "", province: "", district: "", sub_district: "", zipcode: "" },
      },
      myCoupons: [],
      redeemHistory: [],
      pointHistory: [],
      coinHistory: [],
      notifications: [],
      receiptReviews: [],
      language: session.language,
      consent: null,
      marketing: null,
    });
    persist();
  },
  /** prototype "ลูกค้าเดิม": บัญชีสมาชิกตัวอย่าง (มีคะแนน/ประวัติ) ยังไม่ได้เข้าสู่ระบบ — ยอมรับนโยบายฉบับปัจจุบันไว้แล้ว */
  startExistingUser() {
    setSession({ ...initialState(), loggedIn: false, language: session.language });
    persist();
  },
  /** รวมบัญชีเดิม (เคยเป็นสมาชิกช่องทางอื่น · ยืนยันเบอร์แล้ว) → ข้อมูลสมาชิกเดิม · ความยินยอมที่เพิ่งให้ยังอยู่ */
  loadExistingAccount() {
    const { consent, marketing, language } = session;
    setSession({ ...initialState(), loggedIn: true, isMember: true, consent, marketing, language });
    persist();
  },
  /** ยอมรับนโยบายฉบับ `version` (+ เลือกรับข่าวสารได้) — บันทึกวันเวลา */
  acceptConsent(version: string, marketing?: boolean) {
    const at = new Date().toISOString();
    setSession("consent", { version, accepted_at: at });
    if (marketing !== undefined) setSession("marketing", { subscribed: marketing, updated_at: at });
    persist();
  },
  /** ถอนความยินยอม → ล้างการยอมรับ + ออกจากระบบ (เข้าสู่ระบบครั้งถัดไปต้องยอมรับใหม่) */
  withdrawConsent() {
    setSession({ consent: null, loggedIn: false });
    persist();
  },
  /** สมัคร / ยกเลิกรับข่าวสาร (ไม่กระทบการใช้งาน) */
  setMarketing(subscribed: boolean) {
    setSession("marketing", { subscribed, updated_at: new Date().toISOString() });
    persist();
  },
  setMember(isMember: boolean) {
    setSession("isMember", isMember);
    persist();
  },
  updateCustomer(patch: Partial<Customer>) {
    setSession("customer", (c) => ({ ...c, ...patch }));
    persist();
  },
  setLanguage(language: "th" | "en") {
    setSession("language", language);
    persist();
  },
  markNotificationsRead() {
    if (!session.notifications.some((n) => !n.read)) return;
    setSession("notifications", (n) => !n.read, "read", true);
    persist();
  },

  /** เพิ่มการแจ้งเตือนจากภายนอก (notification-service / เมนู prototype) */
  pushNotification(n: Omit<AppNotification, "id" | "read" | "date"> & { date?: string }) {
    if (n.ref && session.notifications.some((x) => x.ref === n.ref)) return;
    setSession(produce((s) => addNotification(s, n)));
    persist();
  },

  /** เมนู prototype: ล้างทั้งหมด (ดูสถานะว่าง) / กลับเป็นชุดตั้งต้น */
  setNotifications(list: "empty" | "seed") {
    setSession("notifications", list === "empty" ? [] : structuredClone(initialNotifications));
    persist();
  },

  /** แลกของรางวัลด้วยคะแนน — คืน false ถ้าคะแนนไม่พอหรือของหมด */
  redeemReward(rewardId: string, address?: RedeemRecord["address"]): boolean {
    const reward = rewards.find((r) => r.id === rewardId);
    // Guest แลกไม่ได้ (เดิมเปิด URL หน้าสรุปตรง ๆ แล้วกดยืนยันได้ · 2026-12-11)
    if (!session.isMember || !reward || reward.stock <= 0 || session.customer.points < reward.points) return false;
    setSession(
      produce((s) => {
        s.customer.points -= reward.points;
        s.redeemHistory.unshift({ id: `rh-${Date.now()}`, name: reward.name, points: reward.points, date: now(), status: "pending", kind: "reward", address });
        addNotification(s, { key: "redeem_reward", params: { name: reward.name, points: reward.points }, type: "redeem", icon: "gift", link: "rewards?type=history" });
        s.pointHistory.unshift({ id: `ph-${Date.now()}`, amount: -reward.points, date: now(), ...msgFields({ key: "hist.used_points", params: { points: reward.points, name: reward.name } }, { key: "hist.src_reward" }) });
      }),
    );
    persist();
    return true;
  },

  /** แลกคูปองด้วยคะแนน — คืนคูปองใหม่ หรือ undefined ถ้าคะแนนไม่พอ */
  redeemCoupon(couponId: string): Coupon | undefined {
    const c = couponCatalog.find((x) => x.id === couponId);
    if (!c || session.customer.points < c.points) return undefined;
    const coupon: Coupon = { ...c, id: `c-${Date.now()}`, code: randomCode("CHM"), status: "available" };
    setSession(
      produce((s) => {
        s.customer.points -= c.points;
        s.myCoupons.unshift(coupon);
        s.redeemHistory.unshift({ id: `rh-${Date.now()}`, name: c.title, points: c.points, date: now(), status: "completed", kind: "coupon" });
        addNotification(s, { key: "redeem_coupon", params: { name: c.title, points: c.points }, type: "redeem", icon: "gift", link: `wallet/coupons/${coupon.id}` });
        s.pointHistory.unshift({ id: `ph-${Date.now()}`, amount: -c.points, date: now(), ...msgFields({ key: "hist.used_points", params: { points: c.points, name: c.title } }, { key: "hist.src_coupon" }) });
      }),
    );
    persist();
    return coupon;
  },

  /**
   * แลกคะแนนเป็นคูปองส่วนลด (หน้า exchange-point) — ตัดคะแนน, เพิ่มคูปองใน "คูปองของฉัน" และประวัติคะแนน
   * (ประวัติการแลกของรายการนี้เก็บใน history-service)
   */
  exchangePointsToCoupon(points: number, discount: number, code: string, validityDays = 30) {
    const expires = new Date(Date.now() + validityDays * 86_400_000).toISOString().slice(0, 10);
    const couponId = `c-ex-${Date.now()}`;
    setSession(
      produce((s) => {
        s.customer.points -= points;
        addNotification(s, { key: "redeem_coupon", params: { name: `คูปองส่วนลด ฿${discount}`, points }, type: "redeem", icon: "gift", link: `wallet/coupons/${couponId}` });
        s.myCoupons.unshift({
          id: couponId,
          title: `คูปองส่วนลด ฿${discount}`,
          discount: `฿${discount}`,
          description: "คูปองจากการแลกคะแนน",
          code,
          points,
          valid_from: new Date().toISOString().slice(0, 10), // ใช้ได้ตั้งแต่วันที่แลก (เดิมไม่มี → ช่วงเวลาโชว์วันหมดอายุซ้ำ 2 ครั้ง)
          expires_at: expires,
          status: "available",
          cover: ["#FFE9CC", "#FF9300"],
          conditions: ["ใช้ได้ 1 ครั้ง"],
        });
        s.pointHistory.unshift({ id: `ph-${Date.now()}`, amount: -points, date: now(), ...msgFields({ key: "hist.used_points_discount", params: { points, discount } }, { key: "hist.src_coupon" }) });
      }),
    );
    persist();
  },

  /** ใช้คูปอง (ที่หน้าร้าน) */
  /** กดยืนยันใช้คูปอง → ใช้งานแล้วทันที · ดูรหัสซ้ำได้อีก 10 นาที */
  useCoupon(couponId: string) {
    const now = new Date();
    const expires = new Date(now.getTime() + COUPON_CODE_VALID_MINUTES * 60_000);
    setSession("myCoupons", (c) => c.id === couponId, (c) => ({ ...c, status: "used" as const, used_at: now.toISOString(), code_expires_at: expires.toISOString() }));
    persist();
  },

  /** คูปองพร้อมใช้ที่เลยวันหมดอายุ (สิ้นวัน expires_at) → หมดอายุ */
  expireCoupons() {
    const now = Date.now();
    const isPast = (c: Coupon) => c.status === "available" && new Date(`${c.expires_at.slice(0, 10)}T23:59:59+07:00`).getTime() < now;
    if (!session.myCoupons.some(isPast)) return;
    setSession("myCoupons", isPast, "status", "expired");
    persist();
  },

  /** เมนู prototype: สลับข้อมูลคูปองเพื่อดู 3 สถานะของส่วน "คูปองของฉัน" ในหน้าแรก (Figma Logic box) */
  setCouponScenario(scenario: "has" | "all_used" | "none") {
    const base = structuredClone(initialCoupons);
    const list =
      scenario === "none" ? [] : scenario === "all_used" ? base.map((c) => (c.status === "available" ? { ...c, status: "used" as const } : c)) : base;
    setSession("myCoupons", list);
    persist();
  },

  /** แลกสิทธิพิเศษ */
  /** แลกสิทธิพิเศษ → คืน id รายการประวัติการแลก (false = แลกไม่ได้) */
  redeemPrivilege(privilegeId: string, opts: Pick<RedeemRecord, "method" | "address" | "code" | "option"> = {}): string | false {
    const p = privileges.find((x) => x.id === privilegeId);
    if (!p || !canRedeemPrivilege(privilegeId, opts.option)) return false;
    const recordId = `rh-${Date.now()}`;
    const couponId = `c-pv-${Date.now()}`;
    setSession(
      produce((s) => {
        s.customer.points -= p.points;
        s.redeemHistory.unshift({
          id: recordId,
          name: p.title,
          points: p.points,
          date: now(),
          status: opts.method === "delivery" ? "pending" : "completed",
          kind: "privilege",
          privilege_id: p.id,
          ...opts,
        });
        // แจ้งเตือนการแลก (จัดส่งถึงบ้าน: ขั้นถัดไป "นำส่ง/ได้รับแล้ว" เติมโดย notificationService.syncDelivery)
        const detail = `rewards/${p.id}?redeem=${recordId}`;
        if (p.reward_type === "coupon")
          addNotification(s, { key: "redeem_coupon", params: { name: p.title, points: p.points }, type: "redeem", icon: "gift", link: `wallet/coupons/${couponId}`, ref: recordId });
        else if (opts.method === "delivery")
          addNotification(s, { key: "preparing", params: { name: p.title, points: p.points }, type: "redeem", icon: "gift", link: detail, ref: `${recordId}:preparing` });
        else addNotification(s, { key: "redeem_pickup", params: { name: p.title, points: p.points }, type: "redeem", icon: "gift", link: detail, ref: recordId });
        if (p.points > 0)
          s.pointHistory.unshift({ id: `ph-${Date.now()}`, amount: -p.points, date: now(), ...msgFields({ key: "hist.used_points", params: { points: p.points, name: p.title } }, { key: "hist.src_privilege" }) });
        // สิทธิ์ประเภทคูปอง → เข้า "คูปองของฉัน"
        if (p.reward_type === "coupon")
          s.myCoupons.unshift({
            id: couponId,
            title: p.title,
            discount: p.title.match(/\d+%/)?.[0] ? `-${p.title.match(/\d+%/)![0]}` : "COUPON",
            description: p.description,
            code: randomCode("PRV"),
            points: p.points,
            expires_at: p.redeem_end,
            status: "available",
            cover: p.cover,
            conditions: p.conditions,
          });
      }),
    );
    persist();
    return recordId;
  },

  /** ได้รับคะแนน (สะสมคะแนน) + บันทึกประวัติคะแนน */
  addPoints(amount: number, title: HistoryMsg, source: HistoryMsg) {
    const tierBefore = tierStatus().current.id;
    setSession(
      produce((s) => {
        s.customer.points += amount;
        s.pointHistory.unshift({ id: `ph-${Date.now()}`, amount, date: now(), ...msgFields(title, source) });
      }),
    );
    persist();
    // ขึ้นระดับสมาชิก → แจ้งเตือน (แท็บ "ทั้งหมด" เท่านั้น · 2026-11-27)
    const tierAfter = tierStatus().current.id;
    if (tierAfter !== tierBefore)
      sessionActions.pushNotification({ key: "tier_up", params: { level: translate(`tier.name_${tierAfter}`) }, type: "other", icon: "megaphone", link: "profile/tier", ref: `tier:${tierAfter}:${Date.now()}` });
    // เหรียญ P ปลิวไปที่ยอดคะแนนหน้าสะสมคะแนน (ถ้าอยู่หน้านั้น) ไม่งั้นปุ่มหน้าแรก
    emitEarned("points", amount, "points");
  },

  /** ส่งรูปใบเสร็จให้เจ้าหน้าที่ตรวจ (ยังไม่ได้คะแนน) */
  submitReceiptReview(points: number) {
    setSession("receiptReviews", (list) => [...list, { id: `rv-${Date.now()}`, submitted_at: now(), points, status: "pending" as const }]);
    persist();
  },
  /** เจ้าหน้าที่อนุมัติใบเสร็จ → ได้คะแนน + แจ้งเตือนแท็บสะสมคะแนน */
  approveReceiptReview(id: string) {
    const r = session.receiptReviews.find((x) => x.id === id && x.status === "pending");
    if (!r) return;
    setSession("receiptReviews", (x) => x.id === id, "status", "approved");
    sessionActions.addPoints(r.points, { key: "hist.earned_receipt_photo", params: { points: r.points } }, { key: "hist.src_receipt" });
    sessionActions.pushNotification({ key: "receipt_approved", params: { points: r.points }, type: "earn", icon: "coins", link: "wallet/points-history", ref: `receipt:${id}` });
  },

  /** ได้รับคอยน์จากภารกิจ */
  /** ลงประวัติคอยน์ของภารกิจสะสมคอยน์ (คอยน์อยู่ในภารกิจ ไม่เปลี่ยนยอดคอยน์รวม) */
  logCoins(amount: number, title: HistoryMsg) {
    setSession(
      produce((s) => {
        s.coinHistory.unshift({ id: `ch-${Date.now()}`, amount, date: now(), ...msgFields(title, { key: "hist.src_mission" }) });
      }),
    );
    persist();
  },
  addCoins(amount: number, title: HistoryMsg) {
    setSession(
      produce((s) => {
        s.customer.coins += amount;
        s.coinHistory.unshift({ id: `ch-${Date.now()}`, amount, date: now(), ...msgFields(title, { key: "hist.src_mission" }) });
      }),
    );
    persist();
    // เหรียญ C ปลิวไปที่ยอดคอยน์หน้าภารกิจ (ถ้าอยู่หน้านั้น) ไม่งั้นปุ่ม "ภารกิจ" ในเมนูล่าง — ไม่ไปหน้าแรก (2026-11-27)
    emitEarned("coins", amount, "coins");
  },
};
