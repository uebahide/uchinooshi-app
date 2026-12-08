import { newCard, newGift, ymd } from "./gifts";
import type { Gift } from "./types";

type Card = { brand: string; amount?: string };
type Day = { d: number; emoji: string; title: string; message: string; cards?: Card[] };

/**
 * 12月のおすすめプラン（下書き）。23日まではテスト応援、24日からはごほうび。
 * コードや画像は空なので、準備画面で中身を入れて仕上げる。
 */
const DECEMBER: Day[] = [
  { d: 9, emoji: "☕", title: "今日の勉強はカフェで", message: "テスト期間スタート！あったかいものを飲みながら、無理しすぎずにね。", cards: [{ brand: "スターバックス" }] },
  { d: 10, emoji: "💌", title: "応援してる", message: "毎日頑張ってるの、ちゃんと知ってるよ。" },
  { d: 11, emoji: "🎟️", title: "肩もみ15分券", message: "勉強で肩がこったら、いつでも使ってね。", cards: [{ brand: "肩もみ15分券" }] },
  { d: 12, emoji: "🍫", title: "勉強のおともに", message: "好きなおやつを買ってね。糖分は大事。", cards: [{ brand: "Amazonギフトカード" }] },
  { d: 13, emoji: "🌙", title: "予告その1", message: "テストが終わったら、一緒に行きたいところがあるんだ。続きはまた今度。" },
  { d: 14, emoji: "🎧", title: "集中できるプレイリスト", message: "勉強中に聴いてほしい曲を集めました。", cards: [{ brand: "プレイリスト" }] },
  { d: 15, emoji: "🍰", title: "週末の勉強カフェ代", message: "ケーキも頼んでいいからね。", cards: [{ brand: "コメダ珈琲" }] },
  { d: 16, emoji: "💌", title: "ここまで来たね", message: "折り返し地点。ここまで頑張ってえらい！" },
  { d: 17, emoji: "🌙", title: "予告その2", message: "テストが終わったら、お腹いっぱい食べさせたいものがある。" },
  { d: 18, emoji: "🎟️", title: "夜食デリバリー券", message: "夜遅くまで勉強する日に、好きなものを届けます。", cards: [{ brand: "夜食デリバリー券" }] },
  { d: 19, emoji: "☕", title: "週末の朝ラテ", message: "朝いちばんのラテで、今日もいいスタートを。", cards: [{ brand: "スターバックス" }] },
  { d: 20, emoji: "🌙", title: "予告その3", message: "テストが終わったら、大きいスクリーンで観たいものがある。" },
  { d: 21, emoji: "🎟️", title: "愚痴を全部聞く券", message: "どんな話でも、最後まで聞きます。", cards: [{ brand: "愚痴を全部聞く券" }] },
  { d: 22, emoji: "💌", title: "明日で最後", message: "あと1日。絶対いける。終わったらいっぱいお祝いしよう。" },
  { d: 23, emoji: "🎬", title: "テストお疲れさま！", message: "ごほうびはこれ。26日か27日に一緒に観に行こう。\n明日はお腹を空かせておいてね。", cards: [{ brand: "アベンジャーズ／ドゥームズデイ" }] },
  { d: 24, emoji: "🍣", title: "特製お寿司ご招待券", message: "今夜はお寿司、全部おごります。好きなだけ食べてね。", cards: [{ brand: "特製お寿司ご招待券" }] },
  { d: 25, emoji: "🧸", title: "メリークリスマス", message: "一緒にクリスマスを過ごせて嬉しい。" },
  { d: 26, emoji: "🍿", title: "映画の日のおやつ代", message: "ポップコーンもドリンクも、好きなサイズでどうぞ。", cards: [{ brand: "ポップコーンおごる券" }] },
  { d: 27, emoji: "📸", title: "今年の思い出", message: "今年いちばん好きな写真と、そのときの話。" },
  { d: 28, emoji: "☕", title: "のんびりモーニング", message: "テストも終わったし、ゆっくり朝ごはんしよう。", cards: [{ brand: "スターバックス" }] },
  { d: 29, emoji: "🎟️", title: "一日なんでも言うこと聞く券", message: "有効期限なし。好きな日に使ってね。", cards: [{ brand: "一日なんでも言うこと聞く券" }] },
  { d: 30, emoji: "📦", title: "来年使いたいもの", message: "新しい年に向けて、欲しいものを1つ。", cards: [{ brand: "Amazonギフトカード" }] },
  { d: 31, emoji: "🌸", title: "来年一緒にしたいこと", message: "今年もありがとう。来年も一緒にいろんなことをしよう。", cards: [{ brand: "初日の出に連れていく券" }] },
];

/** 今日以降で、まだギフトが入っていない日だけにプランの下書きを入れる */
export function decemberPlan(year: number, today: string, taken: Set<string>): Gift[] {
  return DECEMBER.map((x) => ({ ...x, date: ymd(year, 12, x.d) }))
    .filter((x) => x.date >= today && !taken.has(x.date))
    .map((x) => ({
      ...newGift(x.date),
      emoji: x.emoji,
      title: x.title,
      message: x.message,
      cards: (x.cards ?? []).map((c) => ({ ...newCard(c.brand), amount: c.amount ?? "" })),
    }));
}
