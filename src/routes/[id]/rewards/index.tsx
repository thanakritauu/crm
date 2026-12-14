import { TabHeader } from "~/components/layout/tab-header";
import { Navigate, useSearchParams } from "@solidjs/router";
import { createSignal, For, Match, Show, Switch } from "solid-js";
import { BottomNav, BottomNavSpacer } from "~/components/layout/bottom-nav";
import { privilegeState } from "~/components/privilege/privilege-card";
import { Button } from "~/components/ui/button";
import { EmptyData } from "~/components/ui/empty-data";
import { IconChevronDown, IconGift, IconTicket } from "~/components/ui/icons";
import { BalanceSplit } from "~/components/ui/balance-bar";
import { showTierCard, tierSystem } from "~/prototype/settings";
import { PillTabs, StickyTabBar } from "~/components/ui/pill-tabs";
import { RewardGridCard } from "~/components/ui/reward-grid-card";
import { SortSheet } from "~/components/ui/sort-sheet";
import { useI18n } from "~/lib/i18n";
import { session } from "~/lib/session";
import { usePartnerPath } from "~/lib/theme";
import { formatDate } from "~/lib/utils";
import type { Privilege } from "~/mocks/privileges";
import { privilegeService, type PrivilegeSort } from "~/services/privilege-service";
import { rewardService } from "~/services/reward-service";
import { rewardCategories } from "~/mocks/rewards";
import { cn } from "~/lib/utils";
import { CountBadge } from "~/components/ui/count-badge";
import { ExchangePointsBanner } from "~/components/coupon/exchange-points-bar";
import { exchangeSettings } from "~/services/history-service";
import { A } from "@solidjs/router";
import { RedemptionList } from "~/views/redemption-list";
import { tierAllows } from "~/services/tier-service";
import { cardGridClass } from "~/components/ui/card";

/**
 * /:partner/rewards — สิทธิพิเศษ (แท็บในแถบล่าง)
 * Sitemap (เจ้าของอนุมัติ 2026-12-02): ทุกอย่างที่ได้จาก "คะแนน" อยู่ในเมนูนี้ที่เดียว — ของรางวัลจากคอยน์อยู่ในภารกิจ
 * ลำดับ: ก้อนชมพู (ปุ่มแคปซูลคูปองของฉันมุมขวาบน + ตัวเลขคูปองพร้อมใช้) + การ์ดคะแนน|ระดับ แบบหน้าแรก → แบนเนอร์แลกคะแนนเป็นคูปอง → แท็บ (sticky) → ชิปตัวกรอง → รายการ (2026-12-04)
 * แท็บตาม production: สิทธิพิเศษ | ประวัติการแลก
 *   ?type= (ไม่ใส่) สิทธิพิเศษ: ชิป [หมวด ▾] [เรียง ▾] · สินค้า + คูปองที่แลกด้วยคะแนน + ของฟรี + สิทธิ์ตามระดับสมาชิก
 *   ?type=history ประวัติการแลก (เดิม /wallet/redemptions ส่งต่อมาที่นี่)
 *   ?type=mine (URL เดิม) → /wallet/coupons (คูปองของฉันเป็นหน้าเดี่ยวอีกครั้ง)
 * ?type=coupons / privileges (URL เดิม) → แท็บสิทธิพิเศษ
 */
type Type = "products" | "history";

export default function RewardsPage() {
  const { t } = useI18n();
  const [params, setParams] = useSearchParams<{ type?: string; status?: string }>();
  const type = (): Type => (params.type === "history" ? "history" : "products");
  const to = usePartnerPath();
  // ตัวกรองของแท็บสิทธิพิเศษ — อยู่ที่หน้า เพราะแถวชิปอยู่ในแถบ sticky ร่วมกับแท็บ
  const [cat, setCat] = createSignal("all");
  // เริ่มต้น "ใหม่ล่าสุด" เสมอ
  const [sort, setSort] = createSignal<PrivilegeSort>("new");

  return (
    <Show when={params.type !== "mine"} fallback={<Navigate href={to("wallet/coupons")} />}>
    <div class="img-background min-h-screen bg-white bg-cover bg-center">
      {/* หัวหน้าแนว C (tab-header · 2026-12-14): ชื่อหน้า · คูปองของฉัน · กระดิ่ง · การ์ดคะแนน | ระดับ */}
      <TabHeader title={t("rw.title")} actions={<MyCouponsButton />}>
        {/* การ์ดคะแนน | ระดับสมาชิก แบบหน้าแรกเป๊ะ รวม ">" (DSL 2026-12-04) — แถบทางลัดเดิมย้ายออก: คูปองของฉัน = ปุ่มมุมขวาบน · แลกคะแนนเป็นคูปอง = แบนเนอร์เหนือแท็บ */}
        <BalanceSplit size="lg" tone="white" only="points" tierInline={tierSystem() && showTierCard()} />
      </TabHeader>

      {/* แบนเนอร์รูปแลกคะแนนเป็นคูปอง เหนือแท็บ (รูปจากเจ้าของ 2026-12-09 แทนการ์ด) — แสดงทุกแท็บ ไม่ sticky · ห่างก้อนชมพู 16 · ห่างแท็บ 16 (pb-2 + py-2 ของแถบแท็บ) */}
      <Show when={exchangeSettings.is_enable_point_to_coupon}>
        <div class="px-4 pb-2 pt-4">
          <ExchangePointsBanner />
        </div>
      </Show>

      {/* แท็บแคปซูลม่วง (แบบเดียวทั้งแอป · ตรง CI) + ชิป/ตัวเรียง ติดขอบบนเมื่อเลื่อน (sticky · 2026-12-02) */}
      <StickyTabBar>
        <PillTabs
          value={type()}
          onChange={(v) => setParams({ type: v === "products" ? undefined : v, status: undefined }, { replace: true })}
          // สิทธิพิเศษ | ประวัติการแลก (ตาม production · 2026-12-02)
          items={[
            { value: "products" as Type, label: t("rw.tab_products") },
            { value: "history" as Type, label: t("rw.tab_history") },
          ]}
        />
        <Show when={type() === "products"}>
          <CatalogFilters cat={cat()} onCat={setCat} sort={sort()} onSort={setSort} />
        </Show>
      </StickyTabBar>

      <Switch>
        <Match when={type() === "products"}>
          <ProductCatalog cat={cat()} sort={sort()} />
        </Match>
        <Match when={type() === "history"}>
          <RedemptionList />
        </Match>
      </Switch>

      <BottomNavSpacer />
      <BottomNav />
    </div>
    </Show>
  );
}

type Item = { id: string; title: string; points: number; cover: [string, string]; image?: string; start: string; popular: number; overlay?: string; soldOut?: boolean; cats: string[]; tag?: string; tierLocked?: boolean };

/** ชิปหมวดหมู่ (หลังบ้านกำหนดหมวดเอง): ทั้งหมด · หมวดสินค้า · คูปอง — "ยอดนิยม/ใหม่" ใช้ตัวเรียงแทน (ไม่ซ้ำกัน · sitemap 2026-12-02) */
const CATEGORY_CHIPS: { value: string; label?: string; key?: string }[] = [
  { value: "all", label: "ทั้งหมด" },
  ...rewardCategories.filter((c) => c.value !== "all").map((c) => ({ value: c.value, label: c.label })),
  { value: "coupon", key: "rw.cat_coupon" },
];

/** ป้ายทับรูปของสิทธิพิเศษ (หมดเขต / หมด / ยังไม่เริ่ม) */
function usePrivilegeOverlay() {
  const { t } = useI18n();
  return (p: Privilege) => {
    const st = privilegeState(p);
    return st === "expired_redeem"
      ? t("common.expired_redeem")
      : st === "out_of_stock"
        ? t("common.stock_out_overlay")
        : st === "not_started"
          ? t("priv.starts_on", { date: formatDate(p.redeem_start) })
          : undefined;
  };
}

/**
 * ตัวกรองแท็บสิทธิพิเศษ = ชิป dropdown 2 อัน (แบบ B · เจ้าของเลือก 2026-12-02): [หมวด: ทั้งหมด ▾] [เรียง: ใหม่ล่าสุด ▾]
 * กดแล้วเปิด sheet ตัวเลือกเดียว (SortSheet) · ค่าเริ่มต้น = ขอบเทา ตัวเทา มีคำนำหน้า · เลือกค่าอื่น = ม่วงอ่อน ตัวม่วง แสดงแค่ค่าที่เลือก (รู้ว่ากำลังกรอง)
 */
function CatalogFilters(props: { cat: string; onCat: (v: string) => void; sort: PrivilegeSort; onSort: (v: PrivilegeSort) => void }) {
  const { t } = useI18n();
  const [sheet, setSheet] = createSignal<"cat" | "sort" | undefined>();
  const catOptions = () => CATEGORY_CHIPS.map((c) => ({ type: c.value, title: c.key ? t(c.key) : (c.label ?? c.value) }));
  const sortOptions: { type: PrivilegeSort; title: string }[] = [
    { type: "new", get title() { return t("common.new_arrival"); } },
    { type: "hot", get title() { return t("common.popular"); } },
    { type: "asc", get title() { return t("rw.sort_points_asc"); } },
    { type: "desc", get title() { return t("rw.sort_points_desc"); } },
  ];
  const catLabel = () => catOptions().find((o) => o.type === props.cat)?.title ?? "";
  const sortLabel = () => sortOptions.find((o) => o.type === props.sort)?.title ?? "";
  const chip = (active: boolean) =>
    // ตัวอักษร 12/Regular (เล็กและบางกว่าชิปปกติ 14/Medium · เจ้าของขอ 2026-12-02) · ลูกศร 16
    cn("min-w-0 gap-1 text-12 font-normal", active ? "border-secondary-surface bg-secondary-surface text-secondary" : "border-stroke text-gray");
  return (
    <div class="flex items-center gap-2">
      <Button size="chip" variant="outline" class={chip(props.cat !== "all")} onClick={() => setSheet("cat")} aria-haspopup="dialog">
        <span class="truncate">{props.cat === "all" ? `${t("rw.filter_category")}: ${catLabel()}` : catLabel()}</span>
        <IconChevronDown size={16} class="shrink-0" />
      </Button>
      <Button size="chip" variant="outline" class={chip(props.sort !== "new")} onClick={() => setSheet("sort")} aria-haspopup="dialog">
        <span class="truncate">{props.sort === "new" ? `${t("rw.filter_sort")}: ${sortLabel()}` : sortLabel()}</span>
        <IconChevronDown size={16} class="shrink-0" />
      </Button>
      <SortSheet
        open={sheet() === "cat"}
        onOpenChange={(o) => !o && setSheet(undefined)}
        value={props.cat}
        options={catOptions()}
        onChange={props.onCat}
        title={t("rw.category_title")}
      />
      <SortSheet open={sheet() === "sort"} onOpenChange={(o) => !o && setSheet(undefined)} value={props.sort} options={sortOptions} onChange={props.onSort} />
    </div>
  );
}

/** แท็บสิทธิพิเศษ: สินค้า + คูปองที่แลกด้วยคะแนน + ของรางวัล · grid 2 คอลัมน์ (ตัวกรองอยู่ในแถบ sticky) */
function ProductCatalog(props: { cat: string; sort: PrivilegeSort }) {
  const { t } = useI18n();
  const to = usePartnerPath();
  const overlayOf = usePrivilegeOverlay();
  const cat = () => props.cat;
  const sort = () => props.sort;
  const items = (): Item[] => {
    const list: Item[] = [
      // สินค้า + คูปองที่แลกด้วยคะแนน + สิทธิ์ตามระดับสมาชิก (ป้ายม่วง "เฉพาะ X" · ระดับยังไม่ถึง = ทับรูป)
      ...privilegeService.list().map((p) => {
        const tierName = p.tier ? t(`tier.name_${p.tier}`).replace(/^Charmiss\s+/i, "") : undefined;
        return {
          id: p.id,
          title: p.title,
          points: p.points,
          cover: p.cover,
          image: p.image,
          start: p.redeem_start,
          popular: p.total - p.remaining,
          overlay: overlayOf(p) ?? (tierAllows(p.tier) ? undefined : t("rw.tier_locked", { tier: tierName ?? "" })),
          // หมด หรือหมดเขตแลก → ท้ายสุด
          soldOut: privilegeState(p) === "out_of_stock" || privilegeState(p) === "expired_redeem",
          cats: p.reward_type === "coupon" ? ["coupon"] : p.category ? [p.category] : [],
          tag: tierName ? t("rw.tier_only", { tier: tierName }) : undefined,
          tierLocked: !tierAllows(p.tier),
        };
      }),
      ...rewardService.list().map((r) => ({
        id: r.id,
        title: r.name,
        points: r.points,
        cover: r.cover,
        image: r.image,
        start: r.redeem_start,
        popular: 0,
        overlay: r.stock <= 0 ? t("common.stock_out_overlay") : undefined,
        soldOut: r.stock <= 0,
        cats: [r.category],
      })),
    ].filter((i) => cat() === "all" || i.cats.includes(cat()));
    if (sort() === "asc") list.sort((a, b) => a.points - b.points);
    if (sort() === "desc") list.sort((a, b) => b.points - a.points);
    if (sort() === "new") list.sort((a, b) => b.start.localeCompare(a.start));
    if (sort() === "hot") list.sort((a, b) => b.popular - a.popular);
    // ของรางวัลที่หมดแล้วไปอยู่ท้ายสุดเสมอ (ทุกการเรียง — 2026-11-26)
    // ระดับยังไม่ถึง ไว้หลังของที่แลกได้ (ก่อนของหมด · 2026-12-02)
    return [...list.filter((i) => !i.soldOut && !i.tierLocked), ...list.filter((i) => !i.soldOut && i.tierLocked), ...list.filter((i) => i.soldOut)];
  };

  return (
    <div class="flex flex-col gap-4 px-4 pb-4 pt-2">
      <Show when={items().length} fallback={<div class="flex min-h-[40vh] items-center justify-center"><EmptyData icon={IconGift} title={t("loyalty.no_rewards")} /></div>}>
        {/* grid 2 คอลัมน์แบบ Okya · คะแนนไม่พอ = กุญแจ + "ขาดอีก X คะแนน" */}
        <div class={cardGridClass}>
          <For each={items()}>
            {(it) => (
              <RewardGridCard
                href={to(`rewards/${it.id}`)}
                image={{ colors: it.cover, src: it.image }}
                title={it.title}
                cost={it.points}
                unit="points"
                balance={session.customer.points}
                overlay={it.overlay}
                tag={it.tag}
              />
            )}
          </For>
        </div>
      </Show>
    </div>
  );
}

/** ปุ่มคูปองของฉัน มุมขวาบนก้อนชมพู — แคปซูลขาวแบบปุ่มเชื่อมต่อแพลตฟอร์มหน้าแรก (สูง 32 · ไอคอนตั๋ว 16 + "คูปองของฉัน" 12/Medium) + ตัวเลขคูปองพร้อมใช้ต่อท้ายข้อความในแคปซูล (มุมขวาบนทับตัวอักษร · เจ้าของ 2026-12-04) */
function MyCouponsButton() {
  const { t } = useI18n();
  const to = usePartnerPath();
  const ready = () => (session.myCoupons ?? []).filter((c) => c.status === "available").length;
  return (
    <A
      href={to("wallet/coupons")}
      // ป้ายตัวเลขคร่อมมุมขวาบนแบบเดียวกับกระดิ่งแจ้งเตือน (เจ้าของขอ 2026-12-14)
      class={cn("relative flex h-8 shrink-0 items-center gap-1 rounded-full bg-white pl-2 text-12 font-medium text-dark shadow-card", ready() > 0 ? "pr-4" : "pr-2")}
    >
      <IconTicket size={16} class="shrink-0" />
      <span>{t("rw.my_coupons_aria")}</span>
      <Show when={ready() > 0}>
        <CountBadge count={ready()} class="absolute -right-1 -top-1" />
      </Show>
    </A>
  );
}
