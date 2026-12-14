import { createEffect, createSignal, For, on, Show } from "solid-js";
import { Portal } from "solid-js/web";
import { Button } from "~/components/ui/button";
import { useI18n } from "~/lib/i18n";
import { cn } from "~/lib/utils";
import { earnService, QR_PREFIX } from "~/services/earn-service";
import { IconBack, IconFlash } from "~/components/ui/icons";

/**
 * หน้าสแกนคิวอาร์โค้ดเต็มจอ (Figma "ScanQR" 589:5654) — **จำลองการเปิดกล้องเท่านั้น** (เจ้าของ 2026-12-14)
 * - ไม่ขอสิทธิ์กล้องจริง (getUserMedia) และไม่เปิดหน้าเลือกไฟล์/คลังรูปของเบราว์เซอร์ — prototype ไม่มี backend อ่าน QR
 * - ภาพกล้อง = พื้นจำลอง (ไล่สีเข้ม) + กรอบสแกน 260×260 มุม 24 + พื้นรอบกรอบดำโปร่ง 30% + เส้นสแกนเลื่อนขึ้นลง
 * - ผลการสแกน = ปุ่มจำลอง: QR ใหม่ (ได้คะแนน/สะสมภารกิจ) · QR ที่ใช้แล้ว (ถ้ามี) · QR ที่ไม่อยู่ในระบบ → ตรวจจริงด้วย earnService
 * - แถบล่างขาว: ไฟฉาย (จำลอง — ภาพกล้องสว่างขึ้น) · เอาปุ่มคลังรูปออก (เปิดหน้าเลือกไฟล์ = browse)
 * ส่งผลกลับทาง onResult(ข้อความใน QR)
 */
export function QrScannerScreen(props: { open: boolean; onClose: () => void; onResult: (data: string | null) => void }) {
  const { t } = useI18n();
  const [flashOn, setFlashOn] = createSignal(false);
  createEffect(on(() => props.open, () => setFlashOn(false)));

  /** ผลการสแกนจำลอง */
  const demos = () => {
    const used = earnService.usedQrCodes();
    return [
      { label: t("core.qr_demo_new"), data: `${QR_PREFIX}${Math.random().toString(36).slice(2, 8).toUpperCase()}` },
      ...(used.length ? [{ label: t("core.qr_demo_used"), data: used[used.length - 1] }] : []),
      { label: t("core.qr_demo_unknown"), data: "https://example.com/menu" },
    ];
  };

  return (
    <Show when={props.open}>
      <Portal>
        <div class="fixed-frame top-0 z-fullscreen flex h-[100dvh] flex-col bg-black">
          {/* ภาพกล้องจำลอง + กรอบสแกน */}
          <div class="relative flex-1 overflow-hidden">
            <div class="absolute inset-0 bg-gradient-to-b from-dark via-gray to-dark" aria-hidden="true" />
            <div class={cn("absolute inset-0 bg-white transition-opacity", flashOn() ? "opacity-20" : "opacity-0")} aria-hidden="true" />

            <div class="absolute inset-0 flex flex-col items-center justify-center gap-4 p-4">
              <div class="relative size-[260px] max-w-full overflow-hidden rounded-3xl border-2 border-white shadow-scan-mask">
                <div class="absolute inset-x-4 h-1 animate-scan-line rounded-full bg-primary" aria-hidden="true" />
              </div>
              <p class="relative text-center text-14 font-medium text-white">{t("core.scan_hint")}</p>
            </div>

            <span class="absolute left-1/2 top-4 flex h-8 -translate-x-1/2 items-center rounded-full bg-black/40 px-4 text-12 font-medium text-white">
              {t("core.camera_simulated")}
            </span>

            <button
              type="button"
              aria-label={t("common.back")}
              onClick={props.onClose}
              class="absolute left-4 top-4 flex size-8 items-center justify-center rounded-full bg-black/30"
            >
              <IconBack size={24} class="text-white" />
            </button>

            <div class="absolute inset-x-4 bottom-4 flex flex-col gap-2">
              <For each={demos()}>
                {(d, i) => (
                  <Button size="block" variant={i() === 0 ? "primary" : "white"} onClick={() => props.onResult(d.data)}>
                    {d.label}
                  </Button>
                )}
              </For>
            </div>
          </div>

          {/* แถบล่าง (Figma "action") — ไฟฉายจำลอง ชิดขวา */}
          <div class="flex items-start justify-end bg-white px-4 pb-8 pt-6">
            <button
              type="button"
              aria-label={flashOn() ? t("core.flash_off") : t("core.flash_on")}
              aria-pressed={flashOn()}
              onClick={() => setFlashOn((v) => !v)}
              class={cn("rounded-full p-2 transition", flashOn() ? "bg-primary" : "bg-primary-surface")}
            >
              <IconFlash size={24} class={flashOn() ? "text-white" : "text-primary"} />
            </button>
          </div>
        </div>
      </Portal>
    </Show>
  );
}
