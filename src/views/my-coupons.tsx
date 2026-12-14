import { createSignal, For, Show } from "solid-js";
import { PillTabs, StickyTabBar } from "~/components/ui/pill-tabs";
import { FigmaCouponCard } from "~/components/figma/coupon-card";
import { IconTicket } from "~/components/ui/icons";
import { EmptyData } from "~/components/ui/empty-data";
import { Button } from "~/components/ui/button";
import { useI18n } from "~/lib/i18n";
import { session } from "~/lib/session";
import { usePartnerPath } from "~/lib/theme";
import { cn } from "~/lib/utils";
import { cardGridClass } from "~/components/ui/card";
import type { Coupon } from "~/mocks/coupons";

type Filter = "web" | "other";

const matches = (c: Coupon, f: Filter) => (f === "web" ? c.channel === "web" : c.channel !== "web");

/** คูปองเว็บ Charmiss ขึ้นก่อน (priority หลัก · 2026-12-14) */
const webFirst = (a: Coupon, b: Coupon) => Number(b.channel === "web") - Number(a.channel === "web");

/**
 * เนื้อหา "คูปองของฉัน" — หน้าเดี่ยว /wallet/coupons · จุดรวมคูปองทุกแหล่ง
 * แท็บ พร้อมใช้ | ใช้แล้ว/หมดอายุ (sticky ตาม DSL)
 *   พร้อมใช้: คูปองเว็บ Charmiss ก่อน แล้ววันหมดอายุใกล้สุดก่อน · ใช้แล้ว/หมดอายุ: เว็บก่อน แล้วล่าสุดก่อน
 * ชิป (เจ้าของ 2026-12-14): เว็บ Charmiss (รวมส่วนลด + ส่งฟรี) | ช่องทางอื่น — เริ่มที่เว็บ Charmiss
 *   แท็บนั้นไม่มีคูปองเว็บแต่มีช่องทางอื่น → เลือกช่องทางอื่นให้
 * การ์ดคูปอง 2 คอลัมน์ → /wallet/coupons/:id
 */
export function MyCoupons() {
  const { t } = useI18n();
  const to = usePartnerPath();
  const [tab, setTab] = createSignal<"ready" | "done">("ready");
  const [filter, setFilter] = createSignal<Filter>("web");
  const tabList = () => {
    const all = session.myCoupons;
    return tab() === "ready"
      ? all.filter((c) => c.status === "available").sort((a, b) => webFirst(a, b) || a.expires_at.localeCompare(b.expires_at))
      : all.filter((c) => c.status !== "available").sort((a, b) => webFirst(a, b) || b.expires_at.localeCompare(a.expires_at));
  };
  const filters = (): { value: Filter; label: string }[] => [
    { value: "web", label: t("core.filter_web") },
    { value: "other", label: t("core.filter_other") },
  ];
  // ชิปที่เลือกไม่มีคูปองในแท็บนี้ แต่อีกชิปมี → ใช้อีกชิป
  const active = (): Filter => {
    const has = (f: Filter) => tabList().some((c) => matches(c, f));
    const other: Filter = filter() === "web" ? "other" : "web";
    return !has(filter()) && has(other) ? other : filter();
  };
  const list = () => tabList().filter((c) => matches(c, active()));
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
    </StickyTabBar>
    <div class="flex flex-col gap-4 px-4 pb-4 pt-2">
      <Show when={tabList().length > 0}>
        <div class="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none]">
          <For each={filters()}>
            {(f) => (
              <Button
                size="chip"
                variant="outline"
                class={cn("shrink-0 text-12 font-normal", active() === f.value ? "border-secondary-surface bg-secondary-surface text-secondary" : "border-stroke text-gray")}
                aria-pressed={active() === f.value}
                onClick={() => setFilter(f.value)}
              >
                {f.label}
              </Button>
            )}
          </For>
        </div>
      </Show>
      <Show
        when={list().length}
        fallback={
          <div class="pt-12">
            {/* แท็บพร้อมใช้ว่าง = ชวนแลกคูปอง · แท็บใช้แล้ว/หมดอายุว่าง = ไม่มีปุ่ม */}
            <Show when={tab() === "ready"} fallback={<EmptyData icon={IconTicket} title={t("core.no_coupons_yet")} />}>
              <EmptyData icon={IconTicket} title={t("core.no_coupons_yet")} description={t("core.no_coupons_desc")} action={{ label: t("core.redeem_coupon_cta"), href: to("rewards/points-to-coupon") }} />
            </Show>
          </div>
        }
      >
        <div class={cardGridClass}>
          <For each={list()}>{(c) => <FigmaCouponCard coupon={c} href={to(`wallet/coupons/${c.id}`)} />}</For>
        </div>
      </Show>
    </div>
    </>
  );
}
