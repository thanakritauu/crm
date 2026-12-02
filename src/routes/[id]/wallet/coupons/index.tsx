import { Navigate } from "@solidjs/router";
import { usePartnerPath } from "~/lib/theme";

/**
 * /:partner/wallet/coupons — URL เดิมของคูปองของฉัน → แท็บคูปองของฉันในหน้าสิทธิพิเศษ (/rewards?type=mine)
 * ไม่มีตัวกรองสถานะแล้ว (2026-12-02) — ?status= / ?tab= เดิมไม่มีผล
 */
export default function MyCouponsRedirect() {
  const to = usePartnerPath();
  return <Navigate href={to("rewards?type=mine")} />;
}
