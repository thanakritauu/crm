import { For } from "solid-js";
import { ReceiptExample, type ReceiptChannel } from "~/components/figma/receipt-example";
import { PageHeader } from "~/components/layout/page-header";
import { useI18n } from "~/lib/i18n";

/** /:partner/point-collection/detail — ตัวอย่างเลขที่ใบเสร็จแต่ละช่องทางการสั่งซื้อ (Figma "Info Receipt" 677:14204) */
const CHANNELS: ReceiptChannel[] = ["eveandboy", "shopee", "lazada", "tiktok"];

export default function PointCollectionDetail() {
  const { t } = useI18n();
  return (
    <div class="min-h-screen bg-white">
      {/* ชื่อหน้าบรรทัดเดียวเสมอ (เจ้าของ 2026-12-14): "ตัวอย่างเลขที่ใบเสร็จ" — ชื่อเต็ม "…แต่ละช่องทางการสั่งซื้อ" ยาว 329px เกินที่ว่าง 263px บนจอ 375 จึงตัด · โลโก้ช่องทางอยู่ในรูปแล้ว */}
      <PageHeader class="mb-4" title={<span class="whitespace-nowrap">{t("core.receipt_examples_title")}</span>} backTo="earn" />
      {/* มือถือ 1 คอลัมน์ (กว้างสุด 375) · คอลัมน์ ≥ 560 = 2 คอลัมน์ ไม่ให้รูปยืดใหญ่/เหลือที่ว่างข้าง */}
      <div class="mx-auto grid max-w-mobile grid-cols-1 items-start gap-4 px-4 pb-8 frame-md:max-w-none frame-md:grid-cols-2">
        <For each={CHANNELS}>{(c) => <ReceiptExample channel={c} />}</For>
      </div>
    </div>
  );
}
