/**
 * ไอคอนหน่วย P (คะแนน) / C (คอยน์) — ไฟล์ของแบรนด์ public/images/icons/{point,coin}.png
 * DSL (2026-11-29 · เจ้าของกำหนด): popup ที่เกี่ยวกับการได้รับคะแนนหรือคอยน์ ใช้ไอคอน P / C แทนวงไอคอนสี
 */
export type Unit = "points" | "coins";
const SRC: Record<Unit, string> = { points: "/images/icons/point.png", coins: "/images/icons/coin.png" };

export function UnitIcon(props: { unit: Unit; size?: number; class?: string }) {
  const s = () => props.size ?? 16;
  return <img src={SRC[props.unit]} alt="" width={s()} height={s()} class={props.class} style={{ width: `${s()}px`, height: `${s()}px` }} aria-hidden="true" />;
}
