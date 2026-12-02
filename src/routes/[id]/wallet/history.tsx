import { Navigate, useSearchParams } from "@solidjs/router";
import { usePartnerPath } from "~/lib/theme";

/**
 * /:partner/wallet/history — ลิงก์เดิมของหน้ารวม "ประวัติคะแนนและคอยน์"
 * แยกเป็น 2 หน้าแล้ว (เจ้าของขอ 2026-12-02): /wallet/points-history · /wallet/coins-history — ส่งต่อพร้อมตัวกรอง
 * ?type=coins → ประวัติคอยน์ · ?type=redemptions → การแลกรางวัลของฉัน · อื่นๆ → ประวัติคะแนน · &filter= คงไว้
 */
export default function HistoryRedirect() {
  const to = usePartnerPath();
  const [params] = useSearchParams<{ type?: string; filter?: string }>();
  const q = () => (params.filter ? `?filter=${params.filter}` : "");
  const target = () =>
    params.type === "redemptions" ? "rewards?type=history" : params.type === "coins" ? `wallet/coins-history${q()}` : `wallet/points-history${q()}`;
  return <Navigate href={to(target())} />;
}
