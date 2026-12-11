import { createSignal, For, Show } from "solid-js";
import { PillTabs, StickyTabBar } from "~/components/ui/pill-tabs";
import { FigmaCouponCard } from "~/components/figma/coupon-card";
import { IconTicket } from "~/components/ui/icons";
import { EmptyData } from "~/components/ui/empty-data";
import { useI18n } from "~/lib/i18n";
import { session } from "~/lib/session";
import { usePartnerPath } from "~/lib/theme";
import { cardGridClass } from "~/components/ui/card";

/**
 * เนื้อหา "คูปองของฉัน" — หน้าเดี่ยว /wallet/coupons (2026-12-02 · เดิมเป็นแท็บในหน้าสิทธิพิเศษ) · รวมคูปองที่ได้ฟรี
 * ไม่มีตัวเรียง/ตัวกรองแล้ว (2026-12-02 — เดิม "เรียงลำดับโดย" ซึ่งจริงๆ เป็นตัวกรอง · คูปองต่อคนมีไม่กี่ใบ)
 * แท็บ พร้อมใช้ | ใช้แล้ว/หมดอายุ (เจ้าของขอ 2026-12-02 · sticky ตาม DSL)
 *   พร้อมใช้: เรียงวันหมดอายุใกล้สุดก่อน (ใบที่ควรรีบใช้อยู่บน) · ใช้แล้ว/หมดอายุ: ล่าสุดก่อน
 * การ์ดคูปอง 2 คอลัมน์ → /wallet/coupons/:id
 */
export function MyCoupons() {
  const { t } = useI18n();
  const to = usePartnerPath();
  const [tab, setTab] = createSignal<"ready" | "done">("ready");
  const list = () => {
    const all = session.myCoupons;
    return tab() === "ready"
      ? all.filter((c) => c.status === "available").sort((a, b) => a.expires_at.localeCompare(b.expires_at))
      : all.filter((c) => c.status !== "available").sort((a, b) => b.expires_at.localeCompare(a.expires_at));
  };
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
