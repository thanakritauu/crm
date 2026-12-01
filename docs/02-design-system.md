# Design System

ที่มา: Figma **CharmissCRM** (`g7WqHiqTtDuUjouKk5SRvW`), variables และ text styles ของหน้า Connect Platform, My Coupon, Point History, Earn Point, Profile และ Home
เว็บเดิมไม่มี design system (ใช้ค่าดิบ เช่น `text-[13px]`, `#637381`), prototype จึงยึด Figma เป็นหลักทั้งหมด

- ดูตัวอย่างจริง: **`/styleguide`** (ใช้ component จริงของโปรเจกต์)
- **Single source of truth:** ค่าทั้งหมดอยู่ใน `tailwind.config.cjs` ที่เดียว; สีธีม partner อยู่ใน `src/app.css` (ค่าเริ่มต้น) และ `src/lib/theme.tsx`
  - plugin ใน config สร้าง CSS variable `--color-<token>` จาก token สีคงที่ให้อัตโนมัติ (เช่น `--color-dark`, `--color-stroke`) สำหรับ CSS ที่ไม่ใช่ Tailwind / inline style
  - ใน `.css` ใช้ `theme("colors.dark")`, `theme("spacing.4")` ฯลฯ · ใน TSX ใช้ class · ห้ามเขียน hex/px ซ้ำ
  - ไม่มีชุดตัวแปร HSL ของ solid-ui (`--background`, `--foreground` …) แล้ว — สีข้อความพื้นฐานของ `body` = `dark`
- ตรวจโค้ด: `npm run lint:ds` (หรือ `npm run lint:ds -- <ไฟล์>`) ตรวจ `.tsx` `.ts` `.css` ใน `src` ถ้าไม่ผ่านจะบอกไฟล์ บรรทัด และ class ที่ผิด

> `docs/styleguide/index.html` เป็น style guide ของเว็บเดิมจากช่วงที่ 2 เก็บไว้อ้างอิงเท่านั้น

## 1. ตัวอักษร

ฟอนต์ IBM Plex Sans Thai, line-height 1.5 ทุกขนาด (อยู่ใน token แล้ว ไม่ต้องใส่ `leading-*`)

**กฎน้ำหนัก (กำหนดเพิ่มจาก Figma):**
- **Semibold (600) = หัวข้อ** ชื่อหน้า หัวข้อ section/การ์ด/modal ชื่อรายการ ข้อความปุ่ม ตัวเลขเน้น (`font-semibold`)
- **Medium (500) = แท็บ, badge, ป้ายกำกับฟอร์ม** รวมถึงชื่อเมนูและชื่อปุ่มแบบแผ่น (`font-medium`)
- **Regular (400) = ข้อความทั่วไป** วันที่ เงื่อนไข ข้อความในกล่องข้อมูล ค่าในช่องกรอก — เป็นน้ำหนักพื้นฐานที่ `body` ไม่ต้องใส่ class
- **ห้ามใช้ Bold** — Tailwind ไม่มี `font-bold` แล้ว, `<b>` `<strong>` เป็น 600, จุดที่ Figma ใช้ Bold ให้ใช้ Semibold

| ขนาด / น้ำหนัก | Class | ใช้กับ |
|---|---|---|
| 24 / Semibold | `text-24 font-semibold` | ตัวเลขคะแนนบนการ์ดสมาชิก, หัวข้อใหญ่ |
| 18 / Semibold | `text-18 font-semibold` | ชื่อหน้า, หัวข้อ modal, หัวข้อ section |
| 16 / Semibold | `text-16 font-semibold` | ข้อความปุ่ม lg, หัวข้อการ์ด, หัวข้อ sheet |
| 16 / Medium | `text-16 font-medium` | ป้ายกำกับฟอร์ม |
| 14 / Semibold | `text-14 font-semibold` | ชื่อรายการ, ชื่อสินค้า, ตัวเลขเน้น, ปุ่ม md/sm |
| 14 / Medium | `text-14 font-medium` | แท็บ, ชื่อเมนู, ชื่อปุ่มแบบแผ่น |
| 14 / Regular | `text-14` | ข้อความทั่วไป, กล่องข้อมูล, เงื่อนไข, ค่าในช่องกรอก |
| 12 / Medium | `text-12 font-medium` | badge, ป้ายสถานะ, ชื่อในแถบเมนูล่าง |
| 12 / Regular | `text-12` | วันที่, คำอธิบาย, ข้อความแจ้งข้อผิดพลาด |

ห้ามใช้: `text-[13px]`, `text-sm`, `font-bold`, `font-[800]`, `leading-snug` ฯลฯ (lint จะแจ้ง)

## 2. สี

ไม่มีพาเลตต์ Tailwind เริ่มต้น (`gray-200`, `red-500` จะไม่ทำงาน) ใช้ชื่อ token ด้านล่างกับ `text-` `bg-` `border-` ได้ทุกตัว

| Figma | Token | ค่า |
|---|---|---|
| Text/Black | `dark` | `#1E3146` |
| Text/Gray | `gray` | `#5A6A85` |
| Text/Disable | `gray-disable` | `#909BAD` |
| Text/Placeholder | `gray-placeholder` | `#B3BAC7` |
| Text/White · Background/White | `white` | `#FFFFFF` |
| Stroke/Gray | `stroke` | `#EFF0F3` |
| ขอบช่องกรอก | `stroke-strong` | `#D2D8E0` |
| Surface/Gray | `surface-gray` | `#EFF0F3` |
| Brand/Pink · Text/Pink | `primary` | `var(--primary-base)` = `#F1336E` |
| PinkCharmiss-400 / 300 | `primary-400` / `primary-300` | `#F45C8B` / `#F6769E` |
| Surface/Pink · PinkCharmiss-50 | `primary-surface` | `#FEEBF1` |
| Brand/Purple | `secondary` | `var(--secondary-base)` = `#7650FF` |
| ม่วงอ่อน (แท็บที่เลือก, InfoBox) | `secondary-surface` | `#F1EEFF` |
| คอยน์ · พื้น/แถบ/ไอคอน | `teriary` / `warning-bright` | `#FF9300` (ห้ามใช้เป็นตัวอักษร) |
| คอยน์ · ตัวอักษร / ส้มเตือน | `teriary-text` / `warning` | `#CC6E00` |
| Yellow-50 | `warning-surface` | `#FFF4E6` |
| เขียว · ตัวอักษร | `success` / `success-surface` | `#00833C` / `#DAF8E6` |
| เขียวสด · แถบเท่านั้น | `success-bright` | `#00C763` |
| แดง | `error` / `error-surface` | `#D12A2A` / `#FEEAEA` |
| Surface/Op20, Op30 White | `white/20`, `white/30` | |
| overlay | `black/50` | ใช้กับฉากหลัง modal เท่านั้น |
| สีแพลตฟอร์ม | `platform-line`, `platform-tiktok`, `platform-tiktok-dark`, `platform-shopee(-light)`, `platform-lazada` | ใช้กับปุ่ม/โลโก้ของแพลตฟอร์มนั้นเท่านั้น |
| เหรียญอันดับ | `medal-gold`, `medal-silver`, `medal-bronze` | ใช้ในหน้า leaderboard เท่านั้น |

**ธีมหลาย partner:** `primary*`, `secondary*`, `teriary*` เป็น CSS variable ที่ `ThemeProvider` เขียนทับตาม partner
เฉด `-surface`, `-300`, `-400` คำนวณจากสีหลักด้วย `color-mix` จึงเปลี่ยนตามธีมอัตโนมัติ

## 3. ระยะห่าง (ฐาน 8)

| px | Class | ใช้กับ |
|---|---|---|
| 4 | `…-1` | ช่องแคบภายในเท่านั้น: ไอคอน↔ข้อความ, ป้าย↔ช่องกรอก, หัวข้อ↔คำอธิบาย |
| 8 | `…-2` | ระยะในกลุ่ม, ปุ่มคู่ |
| 16 | `…-4` | padding หน้า (`px-4`), padding การ์ด, ระยะระหว่างรายการ |
| 24 | `…-6` | padding modal/sheet, ระยะระหว่าง section |
| 32, 40, 48 … | `…-8`, `…-10`, `…-12` | ระยะใหญ่ |

ไม่ใช้ 2, 6, 10, 12, 14, 20px (lint จะแจ้ง)

**ความสูงของ control:** ปุ่ม 48 / 40 / 32 · ช่องกรอก 48 · แท็บ 40 · ไอคอนวงกลมใน modal 48

## 4. มุมโค้งและเงา

| px | Class | ใช้กับ |
|---|---|---|
| 8 | `rounded-lg` | รูปตัวอย่างขนาดเล็ก |
| 12 | `rounded-xl` | ช่องกรอก |
| 16 | `rounded-2xl` | การ์ด, InfoBox |
| 24 | `rounded-3xl` | modal, sheet, ขอบล่าง header สีชมพู, การ์ดสมาชิก |
| แคปซูล | `rounded-full` | ปุ่ม, แท็บ, badge |

- **กฎ (DSL): คอนทราสต์ตัวอักษร ≥ 4.5:1 (WCAG AA)** (28 พ.ย. 2569) — วัดแล้ว:
  - เขียว `success` = #00833C (4.87 บนขาว · 4.30 บนเขียวอ่อน) · เขียวสด `success-bright` #00C763 (2.25) ใช้เฉพาะแถบความคืบหน้า/ส่วนที่ไม่มีตัวอักษร
  - แดง `error` = #D12A2A (5.15 · 4.46 บนแดงอ่อน) · ส้มเตือน `warning` = #CC6E00 (3.62) — สดขึ้น 1 ระดับตามเจ้าของ (บนพื้นอ่อนต่ำกว่า 4.5 เล็กน้อย ยอมรับได้สำหรับป้าย)
  - สีคอยน์/เตือน: **ส้มเดียว #CC6E00** (`text-teriary-text` / `text-warning` · 3.62 บนขาว — เจ้าของเลือก ไม่อยากให้สีเยอะ: ผ่านตัวใหญ่ ≥ 3:1 แต่ตัวเล็กต่ำกว่า 4.5) · `teriary` #FF9300 (2.23) ใช้เป็นพื้น/แถบ/ไอคอนเท่านั้น
  - ชมพูแบรนด์ #F1336E = 3.86 บนขาว (ผ่านเฉพาะตัวใหญ่/หนา ≥ 3:1) · ม่วง #7650FF = 4.81 บนขาว, 4.22 บนม่วงอ่อน — **คงไว้ตามเดิม** (เจ้าของตัดสิน 28 พ.ย. 2569: สีแบรนด์ไม่ปรับเพื่อคอนทราสต์)
  - `lint:ds` แจ้ง error ถ้าใช้ text-teriary / text-success-bright / text-warning-bright เป็นตัวอักษร
- **กฎ (DSL): ความคืบหน้าแบบทีละขั้น = `StepProgress` เท่านั้น** (28 พ.ย. 2569) — ต้นแบบ: ตอบคำถามตอนเชื่อมต่อแพลตฟอร์ม · กรอบขาว ขอบเทา มุม 16 · "คำถามข้อที่ x / y" 12/Semibold · ขีดแต่ละข้อ (ผ่าน/ปัจจุบัน = ชมพู · ยังไม่ถึง = เทา) · ไม่แสดง % · ใช้กับทุกหน้าที่ทำทีละขั้น (เชื่อมต่อแพลตฟอร์ม, ภารกิจตอบคำถาม)
- **กฎ (DSL): popup / หน้าว่าง ระบบเดียวทั้งเว็บ** (28 พ.ย. 2569)
  - popup แจ้งผล/ยืนยัน = `ResultModal` / `AlertDialog` / `ConfirmModal` เท่านั้น: วงไอคอน 48 **ทุกอัน** (ไม่ส่ง icon = ไอคอนตาม tone: warning ⓘ · success ✓ · error ✕) · หัวข้อ 18/Semi · คำอธิบาย 14 เทา · ปุ่ม 48 (2 ปุ่ม = รองซ้าย หลักขวา ห่าง 8 · ทำลาย = ปุ่มแดง)
  - popup เนื้อหา (QR สมาชิก, รหัสคูปอง, เลือกวันเกิด, ข้อตกลง) = `Dialog` กรอบเดียวกัน (กว้าง 343 มุม 24 padding 24 หัวข้อ 18/Semi) · ตัวเลือก/รายการยาว = `Sheet` (หัวข้อ 16/Semi + X) · popup รูปโปรโมชันหน้าแรกเป็นข้อยกเว้น
  - หน้าว่าง = `EmptyData` / `ActivityEmpty` เท่านั้น: วงม่วงอ่อน 64 + ไอคอนม่วง 32 ตามเรื่องของหน้า (ไม่ส่ง = กล่อง) + หัวข้อ 14/Semi + คำอธิบาย 12 เทา (ถ้ามี) + ปุ่มขอบชมพูไปทำต่อ (ถ้ามี) · เลิกใช้รูปกล่อง "?"
- **กฎ (DSL): ปุ่มลอยล่าง = `BottomActionBar` แบบเดียวทั้งเว็บ** (28 พ.ย. 2569) — ต้นแบบ: หน้ากรอกหมายเลขคำสั่งซื้อ · พื้นขาว มุมบน 16 + เงา · ระยะ 16 (ล่าง 32 / safe area) · ปุ่ม `size="block"` 48 · 2 ปุ่ม = grid 2 คอลัมน์ ห่าง 16 (รองซ้าย หลักขวา) · หลายปุ่มซ้อน = flex-col ห่าง 8 · ต้องมี `BottomActionBarSpacer` · ห้ามปุ่มล่างแบบไม่ลอย (div mt-auto p-4)
- **กฎ (DSL): การ์ดใช้เฉพาะสิ่งที่กดได้** (28 พ.ย. 2569) — ส่วนที่เป็นข้อมูล (ความคืบหน้า, สรุปยอด, รายการสิทธิประโยชน์, อันดับ) = พื้นเรียบ + เส้นคั่น `border-stroke` · กล่องคำแนะนำไม่เกิน 1 กล่องต่อหน้า และไม่ใส่ถ้าชื่อหน้า/ช่องกรอก/ปุ่มบอกครบแล้ว
- **กฎ (DSL): หัวหน้า 3 แบบ ตามประเภทหน้า** (28 พ.ย. 2569)
  - **หัวชมพู ชื่อกึ่งกลาง** (`PageHeader tone="primary" align="center"`) = หน้าหลัก/หน้ารายการ (แท็บเมนูล่าง, ประวัติ, คูปองของฉัน, แจ้งเตือน, เชื่อมต่อแพลตฟอร์ม, ระดับสมาชิก) · มียอดคะแนน/คอยน์ใต้ชื่อได้
  - **หัวขาว ชื่อชิดซ้าย** = หน้าทำรายการ/ฟอร์ม/รายละเอียด/ข้อความยาว (กรอกเลขใบเสร็จ, ที่อยู่, สรุปก่อนแลก, ตอบคำถาม, นโยบาย) และหน้ารายละเอียดที่มีรูปปก
  - ~~หัวชมพูสูงแบบ hero~~ เลิกใช้ (28 พ.ย. 2569) — สมัครสมาชิก / ตรวจเบอร์ / OTP / เคยเป็นสมาชิกไหม ใช้หัวชมพู ชื่อกึ่งกลาง เหมือนหน้าด้านใน · คำอธิบายอยู่ใต้หัวเป็นตัวเทา 14 · หัวโลโก้ (BrandHeader) เหลือเฉพาะหน้าต้อนรับ
- **รายการ (ActivityRow)**: ชื่อรายการตัวปกติ ตัวเลขด้านขวาเด่น · แจ้งเตือนที่ยังไม่อ่าน = ตัวหนา
- **กฎ (DSL): บทบาทสี — แต่ละสีมีหน้าที่เดียว** (28 พ.ย. 2569)
  - **ชมพู (หลัก)** = สิ่งที่กดเพื่อทำรายการ + ยอดคะแนน: ปุ่ม, ลิงก์, เมนูล่างที่เลือก, ตัวเลขคะแนน, หัวหน้าชมพู
  - **ม่วง (รอง)** = นำทาง/ข้อมูล (ส่วนใหญ่เป็นพื้นอ่อน + ไอคอน/ตัวม่วง): กล่องคำแนะนำ, วงไอคอนทางลัด/ช่องทาง, แท็บด้านบนที่เลือก, วงเลขขั้นตอน, ไอคอนหน้าแถวรายการ
  - **เหลืองส้ม** = คอยน์ · **เขียว** = สำเร็จ/เชื่อมแล้ว · **แดง** = แจ้งเตือน/ป้ายเด่น · **เทา** = สถานะทั่วไป (ป้าย "ยังไม่เริ่ม", "ค่าเริ่มต้น")
  - ห้ามผสม: พื้นอ่อนสีหนึ่งกับตัว/ไอคอนอีกสี (`lint:ds` ตรวจ ม่วงอ่อน+ชมพู / ชมพูอ่อน+ม่วง)
- **กฎ (DSL): สีไอคอนใน popup มี 3 ความหมาย** (29 พ.ย. 2569 · เจ้าของกำหนด) — วงกลมพื้นสีอ่อน + ไอคอนสีเข้มของสีเดียวกัน · ห้ามผสมสี
  | ความหมาย | tone | สี | ตัวอย่าง |
  |---|---|---|---|
  | สำเร็จ / เรียบร้อย | `success` | เขียว ✓ | สะสมคะแนนสำเร็จ, แลกรางวัลสำเร็จ, เชื่อมต่อสำเร็จ |
  | แจ้งเตือน / ให้ข้อมูล / ยืนยันที่ไม่ได้ลบหรือยกเลิก | `warning` (ค่าเริ่มต้น) | เหลือง ⓘ | คำแนะนำก่อนตอบคำถาม, ยืนยันแลกรางวัล, ยืนยันใช้คูปอง, ออกจากระบบ, เฉพาะสมาชิก, เริ่มภารกิจ, ยังแลกไม่ได้ (ภารกิจยังไม่สำเร็จ) |
  | ไม่สำเร็จ / ยืนยันการลบหรือยกเลิก | `error` | แดง ✕ | ตอบคำถามผิด, ไม่พบเลขใบเสร็จ, แลกไม่สำเร็จ, **คะแนนไม่พอ / คอยน์ไม่พอ**, ลบที่อยู่, ยกเลิกเชื่อมต่อ, ทิ้งการแก้ไข |
  | **ได้รับคะแนน / คอยน์** | prop `unit` | ไอคอน **P / C** 48 (แทนวงสี) | สะสมคะแนนสำเร็จ, ส่งใบเสร็จแล้ว, อัปเดตคะแนน/คอยน์, ได้คอยน์จากภารกิจ/เช็คอิน/ตอบคำถาม |
  - **ไม่มีชมพูในไอคอน popup แล้ว** (type `Tone` เหลือ success / warning / error)
  - **P / C**: `ResultModal` / `AlertDialog` รับ `unit="points" | "coins"` → แสดง `UnitIcon` (`components/ui/unit-icon.tsx`, รูป `/images/icons/point.png` · `coin.png`) ขนาด 48 แทนวงสี · ResultModal ใช้เฉพาะตอนสำเร็จ (error ยังเป็นวงแดง ✕) (29 พ.ย. 2569)
  - **บังคับใช้**: สีมาจาก `tone` ที่เดียว — `ResultModal` ตาม variant (สำเร็จเขียว / error แดง) · `AlertDialog` / `ConfirmModal` ไม่ส่ง tone = เหลือง, `destructive` = แดงอัตโนมัติ (ปุ่มยืนยันแดงด้วย) · ไอคอนที่ส่งผ่าน `icon={…}` **ห้ามใส่ class สีเอง** (`npm run lint:ds` แจ้ง error)
- **กฎ (DSL): ป้ายตัวเลขบนไอคอน = `CountBadge`** — วงกลม 20×20 ขอบขาว ตัวขาว 12/Medium (เกิน 9 = "9+") วางมุมขวาบน (`absolute -right-1 -top-1`) · แดง = แจ้งเตือนที่ยังไม่อ่าน (26 พ.ย. 2569)
  - ~~ป้าย "x/4" เชื่อมต่อแพลตฟอร์ม~~ เลิกใช้ (1 ธ.ค. 2569) — ดูกฎเชื่อมต่อแพลตฟอร์มด้านล่าง
- **กฎ (DSL): เชื่อมต่อแพลตฟอร์ม 1 แพลตฟอร์มก็ถือว่าเรียบร้อย** (1 ธ.ค. 2569 · เจ้าของกำหนด) — ไม่บังคับ/ไม่ชวนให้ครบ: ไม่มีป้าย "x/4" · ไม่มี "เชื่อมต่อแล้ว x จาก 4" · ป้าย "แนะนำ" บนการ์ดหน้าสะสมคะแนนแสดงเฉพาะตอนยังไม่เชื่อมเลย
  - **ปุ่มหน้าแรก (`HomeConnectChip`)** อยู่ใต้ชื่อ (แทนรหัสสมาชิก — รหัสย้ายไปใต้ชื่อหน้าโปรไฟล์) · ลองแบบ A (ปุ่มแถวบนสุด ทักทายแถวล่าง) แล้วเจ้าของขอกลับเป็นแบบนี้ (1 ธ.ค. 2569): แคปซูลขาว สูง 32 padding ซ้ายขวา 8 ไอคอน+ตัวสีดำ 12/Medium + เงา (ไม่มี ">" — ให้ข้อความเต็มพอดีจอ 375) · รูปโปรไฟล์ข้างชื่อ 64 (สูงเท่าชื่อ + ปุ่ม) · ปุ่มรีเฟรช/แจ้งเตือนหน้าแรก วง 32 ไอคอน 20 **อยู่แถวเดียวกับปุ่มเชื่อมต่อ** (ชิดขวา) ใต้ชื่อ · ยังไม่เชื่อมเลย = ไอคอนมือถือ (เด้งเบาๆ `animate-badge-nudge` · motion-safe) + "เชื่อมต่อแพลตฟอร์ม" (ไม่มี "ออนไลน์") · เชื่อมแล้ว = โลโก้แพลตฟอร์มที่เชื่อม 20px (มี ✓ เขียวมุมขวาล่าง) + "เชื่อมต่อแล้ว"
- **ชื่อเมนู: "สิทธิพิเศษ"** (เดิม "แลกรางวัล" · 1 ธ.ค. 2569) — เปลี่ยนเฉพาะชื่อเมนูและสิ่งที่พาไปเมนูนี้ (แถบล่าง, หัวหน้า, หัวข้อหน้าแรก "ใช้คะแนนแลกสิทธิพิเศษ", ปุ่ม "ไปหน้าสิทธิพิเศษ", แท็บแจ้งเตือน) · คำกริยา "แลก…" คงเดิม · แท็บ: แลกสินค้า | แลกคูปอง | **คูปองของฉัน**
- **กฎ (DSL): ป้ายเด่น/โปรโมชัน ใช้สีแดง ไม่ใช้ชมพูแบรนด์** (ชมพู = ปุ่ม/การกระทำ) · 12/Medium (28 พ.ย. 2569)
  - ป้ายมุมการ์ด (เช่น "แนะนำ") = **แดงทึบ `bg-error` ตัวขาว**
  - ป้ายในบรรทัด/ต่อท้ายชื่อ (เช่น "รับคะแนน x10") = **พื้นแดงอ่อน `bg-error-surface` ตัวแดงเข้ม `text-error`**
- **กฎ (DSL): ตัวเลขความคืบหน้า (เช่น "0/3", "2/5 ครั้ง") และตัวเลขในแถบสถานะภารกิจ (เช่น "+20 คอยน์") เป็นสีดำ `text-dark` ทั้งหมด** — สีส้ม/ชมพูใช้กับแถบความคืบหน้าและไอคอนเท่านั้น (26 พ.ย. 2569)
- **กฎ (DSL): พื้นหลังสีชมพูเต็มความกว้างด้านบนหน้า ต้องโค้งมุมล่างซ้าย-ขวา `rounded-b-3xl` (24px) เสมอ** — `PageHeader tone="primary"`, หัวหน้าโปรไฟล์, พื้นชมพูเข้มหน้าแรก, BrandHeader · ห้ามเป็นมุมเหลี่ยม (26 พ.ย. 2569)
- `shadow-card` = Figma effect "Card" (`0 2px 12px rgba(90,106,133,.1)`) ใช้กับการ์ดและแถบแท็บ
- `drop-shadow-card` ใช้กับรูปทรงที่มีรอยบาก (คูปอง)
- `bg-brand-fade` = ไล่สีชมพู 15% ด้านบนหน้าแรก
- `shadow-scan-mask` = พื้นดำ 30% รอบกรอบสแกน QR (Figma "scan overlay")

## 4.1 ชั้น (z-index) และขนาดคงที่

ไม่มีสเกล `z-10 … z-50` ของ Tailwind แล้ว — ใช้ชื่อชั้นตามหน้าที่ (lint จะแจ้ง `z-[…]` / `z-50`)

| Class | ค่า | ใช้กับ |
|---|---|---|
| `z-raised` | 10 | เนื้อหาที่ซ้อนทับรูป/แถบสีในหน้า |
| `z-card` | 20 | การ์ดในรายการที่อยู่เหนือพื้นตกแต่ง |
| `z-header` | 30 | `NavigationTopbar` (โปร่งใสและ sticky), header หน้าเอกสาร |
| `z-fab` | 48 | ปุ่มลอย (เมนู prototype) |
| `z-bar` | 49 | `BottomNav`, `BottomActionBar` |
| `z-modal` | 50 | modal / dialog / sheet (ผ่าน `components/ui/overlay.ts`) |
| `z-toast` | 60 | toast แจ้งผล |
| `z-devtools` | 70 | เมนู prototype |
| `z-fullscreen` | 999 | กล้องสแกน QR |
| `z-loading` | 9999 | `PageLoading` |

| Class | ค่า | ใช้กับ |
|---|---|---|
| `w-modal` | 343px | กรอบ modal / dialog |
| `max-w-mobile` | 375px | คอลัมน์เนื้อหาขนาดจอ Figma |
| `max-w-tool` | 960px | `/prototype`, `/qr`, `/styleguide` |
| `max-w-docs` | 1100px | `/docs` |
| `h-hero` | 200px | รูปหัวหน้า detail (คูปองของฉัน) — หัวชมพูแบบ hero เลิกใช้แล้ว (28 พ.ย. 2569) · ห้ามใช้กับรูป/กล่องกลางหน้า |
| `aspect-cover` | 1923 / 1000 | ภาพปกหน้า detail |

## 5. Component ที่ใช้ร่วมกัน

| Component | ไฟล์ | กติกา |
|---|---|---|
| `Button` | `components/ui/button.tsx` | variant: primary, secondary, outline, white, ghost, link, line, muted, error · size: lg 48, md 40, sm 32, icon, block (lg เต็มความกว้าง), dialog (คู่ปุ่มใน modal) · disabled เป็นสีเทาเอง |
| `PageHeader` | `components/layout/page-header.tsx` | chevron 24 + ชื่อหน้า 18/Semibold, p-4 gap-2 · `tone="primary"` = พื้นชมพูขอบล่างโค้ง 24 · `align="center"` · children อยู่ใต้ชื่อหน้า ห่าง 16 |
| `NavigationTopbar` | `components/layout/navigation-topbar.tsx` | ใช้เฉพาะหน้าที่หัวหน้าเพจวางบนรูปปก (โปร่งใส แล้ว sticky เมื่อเลื่อน) |
| `PillTabs` | `components/ui/pill-tabs.tsx` | แท็บแบบเดียวของแอป: แคปซูลขาว + เงา, สูง 40 (14/Medium), ที่เลือก = ม่วงอ่อน + ตัวม่วง · ไม่เลือก = ตัวเทา |
| `InfoTabs` | `components/ui/info-tabs.tsx` | PillTabs + เนื้อหารายการลำดับเลข 12/Regular สำหรับหน้า detail |
| `ResultModal` / `ConfirmModal` / `AlertDialog` | `components/ui/modal.tsx` | กว้าง 343, มุม 24, padding 24, ช่องห่าง 24, วงไอคอน 48 ทุกอัน (สีตาม `tone`), หัวข้อ 18/Semibold, ปุ่ม 48 |
| `InfoBox` | `components/ui/modal.tsx` | พื้นม่วงอ่อน มุม 16 padding 16 + ไอคอน info |
| ไอคอน (`IconBack`, `IconInfo` …) | `components/ui/icons.tsx` | Solar Icons สไตล์ Linear เท่านั้น · สีผ่าน class `text-*` · ขนาด 12/14/16/20/24/40 ผ่าน prop `size` |
| `Dialog` | `components/ui/dialog.tsx` | modal เนื้อหาอิสระ (เปลือกเดียวกับ modal) |
| `CodeDialog` | `components/coupon/code-dialog.tsx` | modal แสดงรหัสตัวเดียวของแอป (คูปองของฉัน, สิทธิพิเศษรับที่ร้าน): แท็บ QR / บาร์โค้ด / โค้ด + นับถอยหลังถึง `expiresAt` + ปุ่มกลับ |
| `Sheet` | `components/ui/sheet.tsx` | bottom sheet เดียวของแอป มุมบน 24 · `title` = หัวข้อ 16/Semibold + ปุ่มปิด |
| `Input` / `Label` / `FieldError` / `Alert` | `components/ui/input.tsx` | ช่องกรอกสูง 48 มุม 12 · ป้าย 16/Medium · error 12/Regular สีแดง |
| `fieldBox` / `selectClass` | `components/ui/input.tsx` | กรอบช่องกรอกที่ใช้ร่วมกัน · `<select>` แบบ native ใช้ `selectClass(invalid)` ให้หน้าตาเหมือน `Input` |
| `.policy-html` / `.doc-body` | `src/app.css` | ข้อความ HTML (innerHTML) — ใช้ type scale และสีจาก `theme()` |
| `Card` / `cardClass` | `components/ui/card.tsx` | พื้นขาว มุม 16 + shadow-card · element อื่น (`<A>`, `<li>`, `<button>`) ใช้ `cn(cardClass, …)` ห้ามเขียน `rounded-2xl bg-white shadow-card` เอง |
| `overlayBackdrop` / `overlayCenter` / `modalPanel` / `sheetPanel` | `components/ui/overlay.ts` | เปลือกของทุก modal/sheet (ฉากหลังดำ 50%, z-modal, กว้าง 343 มุม 24, อนิเมชันเข้า/ออก) — modal เฉพาะทาง (คูปอง, Guest vs Member, Welcome) ใช้ชุดนี้ |
| `Badge` | `components/ui/badge.tsx` | แคปซูล 12/Medium · ค่าเริ่มต้น = `secondary` (ม่วง) · tone: secondary (กำลังทำ/ข้อมูล), success (สำเร็จ), gray (ยังไม่เริ่ม/ยกเลิก), teriary (คอยน์เท่านั้น), error (ป้ายเด่นในบรรทัด), new (แดงทึบ = ป้ายมุมการ์ด), primary |
| `Avatar` | `components/ui/avatar.tsx` | รูปโปรไฟล์ไม่มีเส้นขอบ · ไม่มีรูป = ไอคอนผู้ใช้แบบไม่เด่น: บนพื้นชมพู = พื้นขาวโปร่ง 20% + ไอคอนขาว (ค่าเริ่มต้น) · `onBrand={false}` = พื้นชมพูอ่อน + ไอคอนชมพู · ค่าเริ่มต้นผู้ใช้ไม่มีรูป |
| `MissionShortcutCard` / `MissionShortcutList` | `components/mission/mission-shortcut-card.tsx` | ทางลัดภารกิจที่กำลังทำ (หน้าแรก ใต้เมนูทางลัด · ตาม production): การ์ดขาว รูป 80 + ชื่อ/รายละเอียด 1 บรรทัด + ความคืบหน้าตัวดำ · หลายใบเลื่อนแนวนอน |
| `Toast` | `components/ui/toast.tsx` | แจ้งผลสั้นๆ 3 วินาที (เขียว/แดงอ่อน) · `position="nav"` ลอยเหนือแถบล่าง (ค่าเริ่มต้น) · `"page"` หน้าที่ไม่มีแถบล่าง ลอยเหนือขอบล่าง 32 · ใช้หลังบันทึก/เชื่อมต่อแล้วกลับหน้ารายการ |
| `CountBadge` | `components/ui/count-badge.tsx` | ป้ายตัวเลขบนไอคอน 20px · แดง = แจ้งเตือน/ยังไม่ครบ · เขียว = ครบ 4/4 |
| `UnitIcon` | `components/ui/unit-icon.tsx` | ไอคอน P (คะแนน) / C (คอยน์) ของแบรนด์ · popup ได้รับคะแนน/คอยน์ใช้ผ่าน prop `unit` |
| `StepProgress` | `components/ui/step-progress.tsx` | ความคืบหน้าแบบทีละขั้น (เชื่อมต่อแพลตฟอร์ม, ภารกิจตอบคำถาม) |
| `EmptyData` / `ActivityEmpty` | `components/ui/empty-data.tsx` · `components/history/activity-row.tsx` | วงม่วงอ่อน 64 + ไอคอนม่วง 32 (`icon`, ไม่ส่ง = กล่อง) + หัวข้อ 14/Semi + `description` 12 เทา + `action` ปุ่มขอบชมพู |
| `BottomActionBar` / `BottomActionBarSpacer` | `components/layout/bottom-action-bar.tsx` | แถบปุ่มลอยล่างแบบเดียวทั้งเว็บ (ดูกฎในข้อ 4) · spacer สูง 112 |

**รูปแบบที่ใช้ซ้ำ (ไม่มี component แยก):**
- แถวรายการ: `py-4 border-b border-stroke` · ชื่อ 14/Regular (ยังไม่อ่าน = Semibold) · วันที่ 12/Regular สีเทา
- หัวข้อ section ในหน้า: 16/Semibold (หรือ 18/Semibold ถ้าเป็นหัวข้อระดับหน้า) + ลิงก์ "ดูทั้งหมด" ด้านขวา
- ตัวเลขคะแนน: ได้รับ `text-success` (+), ใช้ `text-error` (−)
- ตัวเลขคอยน์: `text-teriary-text` (ห้าม `text-teriary`)

## 6. การเพิ่มของใหม่

1. หา component ในตารางข้อ 5 ก่อน ถ้ามีให้ใช้ ถ้าขาด variant ให้เพิ่มใน component นั้น อย่าเขียน class ซ้ำในหน้า
2. ใช้เฉพาะ token ในข้อ 1–4
3. รัน `npm run lint:ds` และ `npm run typecheck` ก่อนส่งงาน
4. ถ้า Figma มีค่าใหม่จริง ๆ ให้เพิ่มใน `tailwind.config.cjs` + ตารางนี้ + `/styleguide` พร้อมกัน
