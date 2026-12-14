import { FilterChip } from "~/components/ui/filter-chip";
import { createSignal, For, Show } from "solid-js";
import { PillTabs, StickyTabBar } from "~/components/ui/pill-tabs";
import { couponTicketGridClass, FigmaCouponCard } from "~/components/figma/coupon-card";
import { IconTicket } from "~/components/ui/icons";
import { EmptyData } from "~/components/ui/empty-data";
import { SortSheet } from "~/components/ui/sort-sheet";
import { useI18n } from "~/lib/i18n";
import { session } from "~/lib/session";
import { usePartnerPath } from "~/lib/theme";
import type { Coupon } from "~/mocks/coupons";

type Tab = "ready" | "done";
type Sort = "soon" | "received";

/** ตัวกรองช่องทางมี 2 กลุ่ม (เจ้าของ 2026-12-14): เว็บ Charmiss | ช่องทางอื่น (หน้าร้าน · Shopee/Lazada/TikTok · ร้านพาร์ทเนอร์) */
type Channel = "all" | "web" | "other";
const channelKey = (c: Coupon): Channel => (c.channel === "web" ? "web" : "other");
/** คูปองเว็บ Charmiss ขึ้นก่อน (priority หลัก · 2026-12-14) */
const webFirst = (a: Coupon, b: Coupon) => Number(b.channel === "web") - Number(a.channel === "web");
/** เวลาที่ได้รับคูปอง = received_at (บันทึกตอนเข้าบัญชี · 2026-12-14) · ไม่มี (ข้อมูลตั้งต้น/บันทึกก่อนมีฟิลด์) = valid_from
 *  เทียบแค่ส่วนวันที่ก่อน แล้วค่อยเทียบเวลา — คูปองที่มีแค่วันที่จึงอยู่หลังคูปองวันเดียวกันที่รู้เวลา */
const receivedAt = (c: Coupon) => c.received_at ?? c.valid_from ?? "";
/** ใช้แล้ว/หมดอายุ: ล่าสุดก่อนอัตโนมัติ (วันที่ใช้ · หมดอายุ = วันหมดอายุ) แบบหน้าประวัติ — ไม่มีตัวเรียง (เจ้าของ 2026-12-14) */
// ใช้แล้วแต่ไม่มีวันที่ใช้ (ข้อมูลเก่า) = ใช้วันที่ได้รับแทน · ข้อจำกัด: ไม่ใช่วันที่ใช้จริง
const endedAt = (c: Coupon) => (c.status === "used" ? (c.used_at ?? c.valid_from ?? c.expires_at) : c.expires_at);

/**
 * เนื้อหา "คูปองของฉัน" — หน้าเดี่ยว /wallet/coupons · จุดรวมคูปองทุกแหล่ง
 * แท็บ พร้อมใช้ | ใช้แล้ว/หมดอายุ + ตัวกรองแบบเมนูสิทธิพิเศษ (เจ้าของ 2026-12-14) อยู่ในแถบ sticky:
 *   ชิป dropdown [ช่องทาง: ทั้งหมด ▾] + (แท็บพร้อมใช้เท่านั้น) [เรียง: ใกล้หมดอายุก่อน ▾] → bottom sheet ตัวเลือกเดียว (SortSheet)
 *   ข้อความ "<หมวดหมู่>: <ค่า>" เสมอ (FilterChip · DSL) · ค่าเริ่มต้น = ขอบเทา ตัวเทา · เลือกค่าอื่น = ม่วงอ่อน ตัวม่วง
 *   ช่องทาง = ทั้งหมด | เว็บ Charmiss | ช่องทางอื่น (เลือกได้เสมอ ไม่มีคูปองในกลุ่มนั้น = หน้าว่าง)
 *   เรียง (พร้อมใช้): ใกล้หมดอายุก่อน (ค่าเริ่มต้น · เว็บ Charmiss ขึ้นก่อน) | ได้รับล่าสุด — เลิก "หมดอายุช้าสุดก่อน" (เจ้าของ 2026-12-14)
 *   ใช้แล้ว/หมดอายุ: ไม่มีตัวเรียง · ล่าสุดก่อนอัตโนมัติ (วันที่ใช้ / วันหมดอายุ)
 * การ์ดคูปอง 2 คอลัมน์ → /wallet/coupons/:id
 */
export function MyCoupons() {
  const { t } = useI18n();
  const to = usePartnerPath();
  const [tab, setTabRaw] = createSignal<Tab>("ready");
  const [channel, setChannel] = createSignal<Channel>("all");
  // ค่าเริ่มต้น = ได้รับล่าสุด (เจ้าของ 2026-12-14)
  const [sort, setSort] = createSignal<Sort>("received");
  const [sheet, setSheet] = createSignal<"channel" | "sort" | undefined>();
  const setTab = (v: Tab) => {
    setTabRaw(v);
    setChannel("all");
    setSort("received");
  };

  const tabList = () => session.myCoupons.filter((c) => (tab() === "ready" ? c.status === "available" : c.status !== "available"));
  const channelOptions = (): { type: Channel; title: string }[] => [
    { type: "all", title: t("common.all") },
    { type: "web", title: t("core.filter_web") },
    { type: "other", title: t("core.filter_other") },
  ];
  const sortOptions = (): { type: Sort; title: string }[] => [
    { type: "received", title: t("core.sort_received_latest") },
    { type: "soon", title: t("core.sort_expiry_soon") },
  ];
  const activeChannel = channel;
  const list = () =>
    tabList()
      .filter((c) => activeChannel() === "all" || channelKey(c) === activeChannel())
      .map((c, i) => ({ c, i }))
      .sort(({ c: a, i: ia }, { c: b, i: ib }) => {
        if (tab() === "done") return endedAt(b).localeCompare(endedAt(a));
        // ได้รับล่าสุด: เวลาที่ได้รับ ใหม่ → เก่า · เท่ากัน = ลำดับเดิมในบัญชี
        if (sort() === "received") return receivedAt(b).localeCompare(receivedAt(a)) || ia - ib;
        return webFirst(a, b) || a.expires_at.localeCompare(b.expires_at);
      })
      .map(({ c }) => c);
  const channelLabel = () => channelOptions().find((o) => o.type === activeChannel())?.title ?? "";
  const sortLabel = () => sortOptions().find((o) => o.type === sort())?.title ?? "";
  return (
    <>
      <StickyTabBar class="pt-4">
        <PillTabs
          value={tab()}
          onChange={setTab}
          items={[
            { value: "ready", label: t("rw.tab_ready") },
            { value: "done", label: t("rw.tab_used_expired") },
          ]}
        />
        <Show when={tabList().length > 0}>
          <div class="flex items-center gap-2">
            {/* DSL ชิปตัวกรอง: "<หมวดหมู่>: <ค่าที่เลือก>" เสมอ (เจ้าของ 2026-12-14) */}
            <FilterChip label={t("core.coupon_filter_channel")} value={channelLabel()} active={activeChannel() !== "all"} onClick={() => setSheet("channel")} />
            <Show when={tab() === "ready"}>
              <FilterChip label={t("rw.filter_sort")} value={sortLabel()} active={sort() !== "received"} onClick={() => setSheet("sort")} />
            </Show>
          </div>
        </Show>
      </StickyTabBar>
      <SortSheet
        open={sheet() === "channel"}
        onOpenChange={(o) => !o && setSheet(undefined)}
        value={activeChannel()}
        options={channelOptions()}
        onChange={setChannel}
        title={t("core.coupon_channel_title")}
      />
      <SortSheet open={sheet() === "sort"} onOpenChange={(o) => !o && setSheet(undefined)} value={sort()} options={sortOptions()} onChange={setSort} />
      <div class="flex flex-col gap-4 px-4 pb-4 pt-2">
        <Show
          when={list().length}
          fallback={
            <div class="pt-12">
              {/* แท็บพร้อมใช้ว่าง = ชวนแลกคูปอง · แท็บใช้แล้ว/หมดอายุว่าง = ไม่มีปุ่ม */}
              {/* กรองช่องทางแล้วไม่มี = บอกว่าไม่มีในช่องทางนี้ (ไม่มีปุ่ม) */}
              <Show when={tab() === "ready" && activeChannel() === "all"} fallback={<EmptyData icon={IconTicket} title={activeChannel() === "all" ? t("core.no_coupons_yet") : t("core.no_coupons_in_channel")} />}>
                <EmptyData icon={IconTicket} title={t("core.no_coupons_yet")} description={t("core.no_coupons_desc")} action={{ label: t("core.redeem_coupon_cta"), href: to("rewards/points-to-coupon") }} />
              </Show>
            </div>
          }
        >
          <div class={couponTicketGridClass}>
            <For each={list()}>{(c) => <FigmaCouponCard coupon={c} href={to(`wallet/coupons/${c.id}`)} />}</For>
          </div>
        </Show>
      </div>
    </>
  );
}
