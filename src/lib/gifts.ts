import { uid } from "./oshi";
import type { Gift, GiftCard } from "./types";

export const GIFT_EMOJIS = ["🎁", "💌", "☕", "🍰", "🍓", "🌸", "💐", "🧸", "🎀", "⭐", "🌙", "🍫", "🎟️", "🎧", "💎", "🐱"];

/** よく使うギフトカード。色はカード表示の地の色 */
export const BRANDS: { name: string; color: string; icon: string }[] = [
  { name: "スターバックス", color: "#00704a", icon: "☕" },
  { name: "Amazonギフトカード", color: "#232f3e", icon: "📦" },
  { name: "ドトール", color: "#e0a100", icon: "☕" },
  { name: "タリーズ", color: "#1d3c34", icon: "☕" },
  { name: "コメダ珈琲", color: "#8b3a1f", icon: "☕" },
  { name: "サーティワン", color: "#e4007f", icon: "🍨" },
  { name: "Apple Gift Card", color: "#1c1c1e", icon: "🍎" },
  { name: "LINEギフト", color: "#06c755", icon: "💬" },
];

export const brandOf = (name: string) => BRANDS.find((b) => b.name === name) ?? { name, color: "#5b4bd6", icon: "🎟️" };

export const newGift = (date: string): Gift => ({ id: uid(), date, emoji: "🎁", title: "", message: "", cards: [], openedAt: null });
export const newCard = (brand = BRANDS[0].name): GiftCard => ({ id: uid(), brand, amount: "", code: "", pin: "", url: "", image: "" });

/** http(s) のリンクだけを開けるようにする */
export function safeUrl(u: string) {
  try {
    const x = new URL(u.trim());
    return x.protocol === "https:" || x.protocol === "http:" ? x.href : null;
  } catch {
    return null;
  }
}

export const ymd = (y: number, m: number, d: number) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

/** 2つの YYYY-MM-DD の日数差（b - a） */
export function dayDiff(a: string, b: string) {
  const p = (s: string) => { const [y, m, d] = s.split("-").map(Number); return Date.UTC(y, m - 1, d); };
  return Math.round((p(b) - p(a)) / 86400000);
}

/** ドアを開けられるのは、その日が過ぎてから（今日より前の日だけ） */
export const canOpen = (date: string, today: string) => date < today;

/** そのドアが開けられるようになるまでの日数（明日なら1） */
export const daysToOpen = (date: string, today: string) => dayDiff(today, date) + 1;

export const openHint = (date: string, today: string) => {
  const n = daysToOpen(date, today);
  return n <= 1 ? "明日になったら開けられます" : `あと${n}日で開けられます`;
};
