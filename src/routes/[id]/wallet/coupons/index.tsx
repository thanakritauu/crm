import { Navigate, useSearchParams } from "@solidjs/router";
import { usePartnerPath } from "~/lib/theme";

/**
 * /:partner/wallet/coupons — URL เดิมของคูปองของฉัน
 * คูปองของฉันย้ายเป็นแท็บที่ 3 ในหน้าสิทธิพิเศษ (/rewards?type=mine · 2026-12-01) → ส่งต่อพร้อมตัวเรียง
 * ?status=ready|expiring|history คงไว้ · URL เก่า ?tab=history = status=history
 */
export default function MyCouponsRedirect() {
  const to = usePartnerPath();
  const [params] = useSearchParams<{ tab?: string; status?: string }>();
  const status = () => params.status ?? (params.tab === "history" ? "history" : undefined);
  return <Navigate href={to(`rewards?type=mine${status() ? `&status=${status()}` : ""}`)} />;
}
