import { Navigate } from "@solidjs/router";
import { usePartnerPath } from "~/lib/theme";

/**
 * /:partner/wallet/redemptions — ลิงก์เดิมของ "ประวัติการแลกสิทธิพิเศษ"
 * ย้ายเป็นแท็บ "ประวัติการแลก" ในเมนูสิทธิพิเศษแล้ว (sitemap ใหม่ 2026-12-02) → ส่งต่อ
 */
export default function RedemptionsRedirect() {
  const to = usePartnerPath();
  return <Navigate href={to("rewards?type=history")} />;
}
