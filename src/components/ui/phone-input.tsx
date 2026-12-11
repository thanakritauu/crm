import { splitProps, type ComponentProps } from "solid-js";
import { Input } from "~/components/ui/input";
import { formatPhone, normalizePhone } from "~/lib/phone";

/**
 * ช่องเบอร์มือถือ — แสดง 081 234 5678 · ค่าที่ส่งออก = ตัวเลขล้วน 10 หลัก (lib/phone)
 * วาง +66 / ขีด / ช่องว่าง ได้ แปลงให้เอง · ตรวจความถูกต้องด้วย isThaiMobile
 */
export function PhoneInput(
  props: Omit<ComponentProps<typeof Input>, "value" | "onInput" | "onChange"> & { value: string; onChange: (digits: string) => void },
) {
  const [local, others] = splitProps(props, ["value", "onChange"]);
  return (
    <Input
      inputmode="numeric"
      type="tel"
      autocomplete="tel"
      // 12 = "081 234 5678" · เผื่อวาง "+66 81 234 5678" (แปลงแล้วเหลือ 10 หลัก)
      maxLength={20}
      {...others}
      value={formatPhone(local.value)}
      onInput={(e) => {
        const digits = normalizePhone(e.currentTarget.value);
        local.onChange(digits);
        e.currentTarget.value = formatPhone(digits);
      }}
    />
  );
}
