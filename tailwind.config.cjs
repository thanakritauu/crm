/**
 * Tailwind config — Design System จาก Figma "CharmissCRM" (ไฟล์ g7WqHiqTtDuUjouKk5SRvW)
 *
 * กติกา (ดู docs/02-design-system.md):
 * - ตัวอักษร: IBM Plex Sans Thai, line-height 1.5 ทุกขนาด ใช้ได้ 5 ขนาด 24 / 18 / 16 / 14 / 12
 *   น้ำหนัก: Regular = ข้อความทั่วไป (พื้นฐาน), Medium = แท็บ/badge/ป้ายกำกับ, Semibold = หัวข้อ · ห้าม Bold
 * - สี: ใช้ชื่อ token ด้านล่างเท่านั้น (ไม่มีพาเลตต์ Tailwind เริ่มต้น เช่น gray-200, red-500)
 * - ระยะห่าง: ฐาน 8 (p-2, p-4, p-6, p-8 …) ยอม 4px (…-1) เฉพาะช่องแคบภายใน เช่น ไอคอนกับข้อความ
 * - มุมโค้ง: 8 (rounded-lg) · 12 (rounded-xl) · 16 (rounded-2xl) · 24 (rounded-3xl) · แคปซูล (rounded-full)
 * - เงา: shadow-card (Figma effect "Card") · drop-shadow-card สำหรับรูปทรงที่มีรอยบาก (คูปอง)
 * - ชั้น (z-index): z-raised / card / header / fab / bar / modal / toast / devtools / fullscreen / prototype / loading
 * - ขนาดคงที่: w-modal (343) · max-w-mobile (375) · max-w-tool (960) · max-w-docs (1100) · h-hero (200) · aspect-cover (16:9) · aspect-banner (3:1)
 *
 * Single source of truth: ไฟล์นี้เป็นที่เดียวที่กำหนดค่าสี plugin ด้านล่างจะสร้าง CSS variable `--color-<token>`
 * (เช่น --color-dark, --color-stroke) ให้ CSS ที่ไม่ใช่ Tailwind (app.css, innerHTML, SVG) ใช้ค่าชุดเดียวกัน
 * สีแบรนด์ (primary/secondary/teriary) เป็นธีม partner — ใน CSS ให้ใช้ var(--primary-base) ฯลฯ โดยตรง
 * ตรวจด้วย `npm run lint:ds`
 * @type {import('tailwindcss').Config}
 */
const plugin = require("tailwindcss/plugin");
const flattenColorPalette = require("tailwindcss/lib/util/flattenColorPalette").default;

/** สร้าง --color-* จาก token สีคงที่ (ข้ามสีธีม partner ที่เป็น var() อยู่แล้ว) */
/**
 * Container query ตามความกว้าง "คอลัมน์แอป" (.mobile-frame = container ชื่อ frame) — ไม่ใช่ความกว้างจอ
 * เพราะคอลัมน์บนจอใหญ่แคบกว่าจอ (720 / 840) และโหมดกรอบมือถือของ prototype กว้างแค่ 480
 *   frame-md: คอลัมน์ ≥ 560px (Tablet ขึ้นไป) → grid การ์ด 3 คอลัมน์ ฯลฯ
 *   frame-lg: คอลัมน์ ≥ 840px (Desktop / Tablet แนวนอน) → grid การ์ด 4 คอลัมน์
 */
const frameVariants = plugin(({ addVariant }) => {
  addVariant("frame-md", "@container frame (min-width: 560px)");
  addVariant("frame-lg", "@container frame (min-width: 840px)");
});

const colorVariables = plugin(({ addBase, theme }) => {
  const vars = {};
  for (const [name, value] of Object.entries(flattenColorPalette(theme("colors")))) {
    if (typeof value !== "string" || !value.startsWith("#")) continue;
    vars[`--color-${name}`] = value;
  }
  addBase({ ":root": vars });
});

module.exports = {
  darkMode: ["class", '[data-kb-theme="dark"]'],
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    // Breakpoints กลางทั้งเว็บ (Responsive Strategy · docs/02-design-system.md "Responsive")
    //   Mobile 320–767 = ค่าเริ่มต้น (ไม่มี prefix) · md = Tablet 768–1023 · lg = Laptop 1024–1439 · xl = Desktop 1440+
    //   ใช้กับ "เปลือกแอป" (ความกว้างคอลัมน์, sheet) · ภายในหน้าให้ใช้ frame-md / frame-lg (container query ตามความกว้างคอลัมน์จริง)
    screens: {
      md: "768px",
      lg: "1024px",
      xl: "1440px",
    },
    container: {
      center: true,
      padding: "1rem",
      screens: { xl: "1400px" },
    },
    fontFamily: {
      sans: ["IBMPlexSansThai", "sans-serif"],
    },
    // Figma text styles (ขนาด + line-height 1.5) — น้ำหนักใส่แยกด้วย font-semibold / font-medium / font-normal
    fontSize: {
      24: ["24px", { lineHeight: "1.5" }], // Title 24/Bold
      18: ["18px", { lineHeight: "1.5" }], // Header 18/Bold
      16: ["16px", { lineHeight: "1.5" }], // Header 16/Bold, 16/Semi
      14: ["14px", { lineHeight: "1.5" }], // Header 14/Bold, Semi, Med · Body 14/Reg
      12: ["12px", { lineHeight: "1.5" }], // Body 12/Semi, 12/Reg
      10: ["10px", { lineHeight: "1.5" }], // เฉพาะตัวเลขนับถอยหลังในปุ่มไอคอนวงกลม (รีเฟรช) — ห้ามใช้กับข้อความทั่วไป (2026-12-01)
    },
    // ใช้ได้ 3 น้ำหนัก: Regular = ข้อความทั่วไป (พื้นฐานที่ body), Medium = แท็บ/badge/ป้ายกำกับ, Semibold = หัวข้อ · ไม่มี Bold
    fontWeight: {
      normal: "400",
      medium: "500",
      semibold: "600",
    },
    colors: {
      transparent: "transparent",
      current: "currentColor",
      inherit: "inherit",
      white: "#FFFFFF", // White/White · Text/White · Background/White
      black: "#000000", // ใช้กับ overlay เท่านั้น (bg-black/50)

      // ---- Text ----
      dark: "#1E3146", // Text/Black
      gray: {
        DEFAULT: "#5A6A85", // Text/Gray
        disable: "#909BAD", // Text/Disable
        placeholder: "#B3BAC7", // Text/Placeholder
      },

      // ---- Stroke / Surface ----
      stroke: {
        DEFAULT: "#EFF0F3", // Stroke/Gray
        strong: "#D2D8E0", // ขอบช่องกรอก
      },
      surface: {
        gray: "#EFF0F3", // Surface/Gray
      },

      // ---- Brand (ธีม partner — ThemeProvider เขียนทับตัวแปรได้) ----
      primary: {
        DEFAULT: "var(--primary-base)", // Brand/Pink · Text/Pink · Stroke/Pink · PinkCharmiss-500
        400: "var(--primary-400)", // PinkCharmiss-400
        300: "var(--primary-300)", // PinkCharmiss-300
        surface: "var(--primary-surface)", // Surface/Pink · PinkCharmiss-50
        light: "var(--primary-light)",
        dark: "var(--primary-dark)",
      },
      secondary: {
        DEFAULT: "var(--secondary-base)", // Brand/Purple
        surface: "var(--secondary-surface)", // แท็บที่เลือก / กล่องข้อมูล
        light: "var(--secondary-light)",
        dark: "var(--secondary-dark)",
      },
      teriary: {
        DEFAULT: "var(--teriary-base)", // Yellow-500 — พื้น/แถบ/ไอคอนใหญ่ (คอนทราสต์บนขาว 2.23:1 ห้ามใช้เป็นตัวอักษร)
        text: "var(--teriary-text)", // ตัวอักษรสีคอยน์ — ส้มเดียว #CC6E00 (3.62:1 · เจ้าของเลือก 2026-11-28)
        light: "var(--teriary-light)",
        dark: "var(--teriary-dark)",
      },

      // ---- System ----
      // คอนทราสต์ (WCAG AA ตัวอักษร ≥ 4.5:1 บนขาว · 2026-11-28): DEFAULT = ใช้กับตัวอักษร/ไอคอน และพื้นทึบที่มีตัวขาว
      //   ปรับให้สดขึ้น 1 ระดับตามเจ้าของ (2026-11-28) โดยยังผ่าน 4.5:1 บนขาว
      //   success #00833C (4.87:1) · bright #00C763 = แถบความคืบหน้า/ส่วนที่ไม่มีตัวอักษรเท่านั้น
      //   error #D12A2A (5.15:1) · warning #CC6E00 (3.62:1 — ส้มเดียวตามเจ้าของ ไม่อยากให้สีเยอะ)
      success: { DEFAULT: "#00833C", bright: "#00C763", surface: "#DAF8E6" }, // System/Green
      error: { DEFAULT: "#D12A2A", surface: "#FEEAEA" }, // System/Red
      warning: { DEFAULT: "#CC6E00", bright: "#FF9300", surface: "#FFF4E6" }, // Yellow-500 / Yellow-50

      // ---- สีของแพลตฟอร์มภายนอก (ใช้กับโลโก้/ปุ่มของแพลตฟอร์มนั้นเท่านั้น) ----
      platform: {
        line: "#06C755",
        tiktok: "#FE2C55",
        shopee: { DEFAULT: "#EE4D2D", light: "#FF6533" },
        lazada: "#0F146D",
        "tiktok-dark": "#0F172A",
      },

      // ---- เหรียญอันดับ (leaderboard เท่านั้น) ----
      medal: {
        gold: "#F5B700",
        silver: "#A7B1C2",
        bronze: "#D68A4C",
      },
    },
    // ชั้นของ element ที่ลอยอยู่ (เรียงจากล่างขึ้นบน) — ห้ามใช้ z-[…]
    zIndex: {
      auto: "auto",
      0: "0",
      raised: "10", // ซ้อนเหนือเนื้อหาในหน้า (เนื้อหาที่วางทับรูป/แถบสี)
      card: "20", // การ์ดในรายการที่ต้องอยู่เหนือพื้นหลังตกแต่ง
      header: "30", // แถบหัวหน้า (NavigationTopbar ทั้งแบบโปร่งและ sticky)
      fab: "48", // ปุ่มลอย (เมนู prototype)
      bar: "49", // แถบเมนูล่าง / แถบปุ่มล่าง
      modal: "50", // modal, dialog, sheet
      toast: "60",
      devtools: "70", // เมนู prototype (อยู่เหนือ modal ของแอป)
      fullscreen: "999", // หน้าจอเต็ม เช่น กล้องสแกน QR
      prototype: "1000", // ปุ่ม + เมนู prototype — อยู่เหนือทุกอย่างของแอป (แถบล่าง, modal, หน้าจอเต็ม) ไม่โดนซ่อน/ทับ (เจ้าของ 2026-12-14) · ต่ำกว่า loading ที่ขึ้นชั่วคราว
      loading: "9999",
    },
    extend: {
      width: {
        modal: "359px", // ความกว้าง modal / dialog — เว้นขอบจอ 8 (เดิม 343 · กว้างขึ้นให้ข้อความไม่ตกบรรทัดเกินไป · 2026-12-01)
      },
      maxWidth: {
        mobile: "375px", // คอลัมน์เนื้อหาขนาดจอมือถือ Figma
        sheet: "560px", // เนื้อหาแถบปุ่มล่างบน Tablet ขึ้นไป (sheet-width) — bottom sheet ไม่ใช้แล้ว กว้างเท่าคอลัมน์ (2026-12-14) · ปุ่มไม่จำกัด — เต็มความกว้างเสมอ
        tool: "960px", // หน้าเครื่องมือ prototype (/prototype, /qr, /styleguide)
        docs: "1100px", // หน้าเอกสาร /docs (มีแถบเมนูซ้าย)
      },
      height: {
        hero: "200px", // พื้นที่หัวของหน้า (hero): แถบสีชมพูขอบล่างโค้ง หรือรูปหัวหน้า detail
      },
      // สัดส่วนรูปมาตรฐาน (รูปที่สัดส่วนไม่ตรงจะถูกตัดแบบ object-cover ตรงกลาง)
      //   square (aspect-square ของ Tailwind) 1:1 = การ์ด / thumbnail · cover 16:9 = ปกหน้ารายละเอียด · banner 3:1 = แบนเนอร์หน้าแรก
      aspectRatio: {
        cover: "16 / 9",
        banner: "3 / 1", // 3:1 (เจ้าของ 2026-12-14 · เดิม 2:1)
      },
      backgroundImage: {
        // Figma หน้าแรก: ไล่สีชมพู 15% ลงขาว (ใช้ color-mix ให้ตามสีธีม partner)
        "brand-fade": "linear-gradient(180deg, color-mix(in srgb, var(--primary-base) 15%, transparent) 0%, rgba(255, 255, 255, 0.15) 100%)",
      },
      boxShadow: {
        card: "0px 2px 12px 0px rgba(90, 106, 133, 0.1)", // Figma effect "Card"
        "scan-mask": "0 0 0 100vmax rgba(0, 0, 0, 0.3)", // Figma "scan overlay": พื้นดำ 30% รอบกรอบสแกน
      },
      dropShadow: {
        card: "0px 2px 6px rgba(90, 106, 133, 0.1)", // เทียบเท่า "Card" สำหรับรูปทรงที่ไม่ใช่สี่เหลี่ยม
      },
      keyframes: {
        "content-show": { from: { opacity: 0, transform: "scale(0.96)" }, to: { opacity: 1, transform: "scale(1)" } },
        "content-hide": { from: { opacity: 1, transform: "scale(1)" }, to: { opacity: 0, transform: "scale(0.96)" } },
        // bottom sheet: เลื่อนขึ้นตรงๆ จากล่าง — ต้องคง translateX(-50%) ของ .fixed-frame ไว้ ไม่งั้นจะเลื่อนเฉียง
        "sheet-in": { from: { transform: "translate(-50%, 100%)" }, to: { transform: "translate(-50%, 0)" } },
        "sheet-out": { from: { transform: "translate(-50%, 0)" }, to: { transform: "translate(-50%, 100%)" } },
        // คัดลอกโค้ดสำเร็จ: ไอคอน ✓ เด้งเข้า · ข้อความ "คัดลอกโค้ดแล้ว" ลอยขึ้น (หน้ารายละเอียดคูปอง · 2026-12-14)
        "pop-in": { "0%": { opacity: 0, transform: "scale(0.4)" }, "60%": { opacity: 1, transform: "scale(1.2)" }, "100%": { opacity: 1, transform: "scale(1)" } },
        "fade-up": { from: { opacity: 0, transform: "translateY(4px)" }, to: { opacity: 1, transform: "translateY(0)" } },
        // เส้นสแกนในกรอบสแกน QR จำลอง เลื่อนบน↔ล่าง (2026-12-14)
        "scan-line": { "0%, 100%": { top: "8%" }, "50%": { top: "90%" } },
        // ป้ายตัวเลขเด้งเบาๆ เป็นจังหวะ ชวนกด (ป้าย "0/4" เชื่อมต่อแพลตฟอร์ม · 2026-11-27)
        "badge-nudge": {
          "0%, 60%, 100%": { transform: "scale(1)" },
          "70%": { transform: "scale(1.25)" },
          "80%": { transform: "scale(0.95)" },
          "90%": { transform: "scale(1.1)" },
        },
      },
      animation: {
        "content-show": "content-show 0.2s ease-out",
        "content-hide": "content-hide 0.2s ease-out",
        "sheet-in": "sheet-in 0.28s cubic-bezier(0.32, 0.72, 0, 1)",
        "sheet-out": "sheet-out 0.2s ease-in",
        "badge-nudge": "badge-nudge 2s ease-in-out infinite",
        "pop-in": "pop-in 0.35s ease-out",
        "fade-up": "fade-up 0.25s ease-out",
        "scan-line": "scan-line 2.4s ease-in-out infinite",
      },
    },
  },
  plugins: [require("tailwindcss-animate"), colorVariables, frameVariants],
};
