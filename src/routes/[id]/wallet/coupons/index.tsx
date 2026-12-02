import { PageHeader } from "~/components/layout/page-header";
import { useI18n } from "~/lib/i18n";
import { MyCoupons } from "~/views/my-coupons";

/**
 * /:partner/wallet/coupons — คูปองของฉัน (หน้าเดี่ยวอีกครั้ง · 2026-12-02)
 * เข้าจาก: แถบม่วงทางลัดในหน้าสิทธิพิเศษ (คูปองของฉัน | แลกคะแนนเป็นคูปอง) · เมนูโปรไฟล์ · แจ้งเตือน · หลังแลกคูปองสำเร็จ
 * แท็บหน้าสิทธิพิเศษตาม production = สิทธิพิเศษ | ประวัติการแลก — ลิงก์เดิม /rewards?type=mine ส่งต่อมาที่นี่
 */
export default function MyCouponsPage() {
  const { t } = useI18n();
  return (
    <div class="img-background min-h-screen bg-white bg-cover bg-center">
      <PageHeader tone="primary" align="center" backTo="rewards" title={t("home.my_coupon")} />
      <MyCoupons />
      <div class="h-8" aria-hidden="true" />
    </div>
  );
}
