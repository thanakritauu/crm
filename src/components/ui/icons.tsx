/**
 * ไอคอนทั้งเว็บ — Solar Icons (https://solar-icons.dev) สไตล์ Linear
 * รวมไว้ที่เดียวด้วยชื่อตามความหมาย เพื่อให้เปลี่ยน/เทียบกับไอคอนเดิมได้ง่าย
 * - สีใช้ currentColor → กำหนดด้วย class text-* (เช่น text-gray, text-primary)
 * - ขนาดใช้ prop size (px) · เส้นหนา strokeWidth ค่าเริ่มต้น 1.5
 * ไอคอนเดิม (ไฟล์ /images/figma/*.svg / inline svg / solid-icons) → ไอคอน Solar ที่ใกล้ที่สุด:
 *   chevron-left / back-on-image → AltArrowLeft · chevron-right / FaSolidAngleRight → AltArrowRight
 *   icon-info / icon-info-gray / addr-info-circle-orange → InfoCircle · icon-alert-circle → DangerCircle
 *   icon-check-green → CheckCircle · icon-cross-red → CloseCircle · icon-x → Close · perk-check → Check
 *   icon-user / icon-profile-white / nav-profile → User · icon-map-pin / addr-map-pin → MapPoint
 *   icon-smartphone → Smartphone · icon-coupon / perk-coupon → Ticket · icon-copy → Copy
 *   icon-calendar → Calendar · icon-camera → Camera · icon-scanner → Scanner · icon-receipt → BillList
 *   icon-edit → PenNewSquare · icon-refresh / icon-rotate-cw → Refresh · icon-image → Gallery
 *   icon-flash → Flashlight · nav-home / addr-home → Home · nav-reward / perk-gift / noti-gift → Gift
 *   nav-noti / noti-bell → Bell · noti-star / perk-star → Star · noti-megaphone → VolumeLoud
 *   addr-coffee (ที่ทำงาน) → CupHot · perk-rocket → Rocket · perk-settings → Settings · perk-sale → Sale
 *   perk-heart → Heart · perk-lightning → Bolt · ไอคอนโปรไฟล์ link/globe/shield/logout → Link / Global / ShieldCheck / Logout
 *   ไอคอนเรียงลำดับ → Tuning2 · นาฬิกา → ClockCircle
 * ไม่เปลี่ยน (ไม่ใช่ไอคอนทั่วไป): โลโก้แพลตฟอร์ม/LINE, เหรียญคะแนน P/คอยน์ C, ปุ่มสะสมคะแนนกลางแถบล่าง,
 *   รูปประกอบ (image-error, avatar), ช่องเลือก radio/checkbox, QR จำลอง
 */
export { AltArrowLeftIcon as IconBack } from "@solar-icons/solid/linear/alt-arrow-left";
export { AltArrowRightIcon as IconChevronRight } from "@solar-icons/solid/linear/alt-arrow-right";
export { AltArrowDownIcon as IconChevronDown } from "@solar-icons/solid/linear/alt-arrow-down";
export { InfoCircleIcon as IconInfo } from "@solar-icons/solid/linear/info-circle";
export { DangerCircleIcon as IconAlert } from "@solar-icons/solid/linear/danger-circle";
export { CheckCircleIcon as IconCheckCircle } from "@solar-icons/solid/linear/check-circle";
export { CloseCircleIcon as IconCloseCircle } from "@solar-icons/solid/linear/close-circle";
export { CheckIcon as IconCheck } from "@solar-icons/solid/linear/check";
export { CloseIcon as IconClose } from "@solar-icons/solid/linear/close";
export { UserIcon as IconUser } from "@solar-icons/solid/linear/user";
export { MapPointIcon as IconMapPin } from "@solar-icons/solid/linear/map-point";
export { SmartphoneIcon as IconSmartphone } from "@solar-icons/solid/linear/smartphone";
export { TicketIcon as IconTicket } from "@solar-icons/solid/linear/ticket";
export { CopyIcon as IconCopy } from "@solar-icons/solid/linear/copy";
export { CalendarIcon as IconCalendar } from "@solar-icons/solid/linear/calendar";
export { ClockCircleIcon as IconClock } from "@solar-icons/solid/linear/clock-circle";
export { CameraIcon as IconCamera } from "@solar-icons/solid/linear/camera";
export { ScannerIcon as IconScanner } from "@solar-icons/solid/linear/scanner";
export { BillListIcon as IconReceipt } from "@solar-icons/solid/linear/bill-list";
export { PenNewSquareIcon as IconEdit } from "@solar-icons/solid/linear/pen-new-square";
export { RefreshIcon as IconRefresh } from "@solar-icons/solid/linear/refresh";
export { GalleryIcon as IconImage } from "@solar-icons/solid/linear/gallery";
export { FlashlightIcon as IconFlash } from "@solar-icons/solid/linear/flashlight";
export { HomeIcon as IconHome } from "@solar-icons/solid/linear/home";
export { GiftIcon as IconGift } from "@solar-icons/solid/linear/gift";
export { BellIcon as IconBell } from "@solar-icons/solid/linear/bell";
export { StarIcon as IconStar } from "@solar-icons/solid/linear/star";
export { VolumeLoudIcon as IconMegaphone } from "@solar-icons/solid/linear/volume-loud";
export { CupHotIcon as IconWork } from "@solar-icons/solid/linear/cup-hot";
export { RocketIcon as IconRocket } from "@solar-icons/solid/linear/rocket";
export { SettingsIcon as IconSettings } from "@solar-icons/solid/linear/settings";
export { SaleIcon as IconSale } from "@solar-icons/solid/linear/sale";
export { HeartIcon as IconHeart } from "@solar-icons/solid/linear/heart";
export { BoltIcon as IconBolt } from "@solar-icons/solid/linear/bolt";
// IconLink (โซ่) = เชื่อมต่อแพลตฟอร์มออนไลน์ ทุกจุด (2026-12-01 · เดิมไอคอนมือถือ) · มือถือ (IconSmartphone) ใช้กับ "เข้าด้วยเบอร์โทร" เท่านั้น
export { LinkIcon as IconLink } from "@solar-icons/solid/linear/link";
export { GlobalIcon as IconGlobe } from "@solar-icons/solid/linear/global";
export { ShieldCheckIcon as IconShield } from "@solar-icons/solid/linear/shield-check";
export { LogoutIcon as IconLogout } from "@solar-icons/solid/linear/logout";
export { Tuning2Icon as IconSort } from "@solar-icons/solid/linear/tuning-2";
export { DocumentTextIcon as IconDocument } from "@solar-icons/solid/linear/document-text";
export { ShopIcon as IconShop } from "@solar-icons/solid/linear/shop";
export { DeliveryIcon as IconDelivery } from "@solar-icons/solid/linear/delivery";
export { PenIcon as IconPen } from "@solar-icons/solid/linear/pen";
export { TrashBinMinimalisticIcon as IconTrash } from "@solar-icons/solid/linear/trash-bin-minimalistic";
export { RankingIcon as IconRanking } from "@solar-icons/solid/linear/ranking";
export { HistoryIcon as IconHistory } from "@solar-icons/solid/linear/history";
export { CoinsIcon as IconCoins } from "@solar-icons/solid/linear/coins";
export { BoxIcon as IconBox } from "@solar-icons/solid/linear/box";
export { QrCodeIcon as IconQr } from "@solar-icons/solid/linear/qr-code";
export { CrownStarIcon as IconCrown } from "@solar-icons/solid/linear/crown-star";
export { LockKeyholeMinimalisticIcon as IconLock } from "@solar-icons/solid/linear/lock-keyhole-minimalistic";
export { CupStarIcon as IconMission } from "@solar-icons/solid/linear/cup-star";
// เมนูล่างตอน active = ไอคอนแบบทึบ (Solar Bold · 2026-11-27)
export { HomeIcon as IconHomeBold } from "@solar-icons/solid/bold/home";
export { GiftIcon as IconGiftBold } from "@solar-icons/solid/bold/gift";
export { CupStarIcon as IconMissionBold } from "@solar-icons/solid/bold/cup-star";
export { UserIcon as IconUserBold } from "@solar-icons/solid/bold/user";
