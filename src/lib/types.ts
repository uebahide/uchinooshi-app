export type Look = {
  skin: string;
  hair: string;
  back: string;
  bangs: string;
  eyes: string;
  eyeColor: string;
  mouth: string;
  acc: string;
  blush: string; // "1" | ""
  outfit: string; // "" = 推し色と同じ
};

export type AvatarMode = "face" | "photo" | "glyph";

export type Birthday = { y: number | null; m: number | null; d: number | null };
export type SpecialDate = { id: string; label: string; date: string };
export type CustomSection = { id: string; title: string; items: string[] };
export type Note = { id: string; date: string; text: string };

/** ギフトに埋め込むギフトカード（カフェのチケット、Amazon ギフトカードなど） */
export type GiftCard = {
  id: string;
  brand: string; // 例: "スターバックス", "Amazonギフトカード"
  amount: string; // 例: "500円"（自由入力）
  code: string;
  pin: string;
  url: string; // 受け取り・使うためのリンク
  image: string; // バーコードや eギフトのスクショ (data URL)
};

/** サプライズカレンダーの1日分。openedAt が入ったら（ドアを開けたら）もう変更できない */
export type Gift = {
  id: string;
  date: string; // YYYY-MM-DD
  emoji: string;
  title: string;
  message: string;
  cards: GiftCard[];
  openedAt: number | null;
  updatedAt?: number; // 最後に中身を変えた時刻（アプリと MCP の両方で編集したときに新しい方を残す）
};

/** ギフト準備画面のパスワード（ハッシュのみ） */
export type GiftLock = { salt: string; hash: string };

export type Oshi = {
  id: string;
  name: string;
  relation: string;
  color: string;
  avMode: AvatarMode;
  look: Look | null;
  avatar: string; // 写真 (data URL)
  glyph: string;
  birthday: Birthday;
  dates: SpecialDate[];
  likes: string[];
  dislikes: string[];
  personality: string;
  custom: CustomSection[];
  notes: Note[];
  gifts: Gift[];
  giftLock: GiftLock | null;
  giftTombstones?: string[]; // MCP やほかの端末で外したギフトの id（古い画面から復活しないように）
  sample?: boolean;
  createdAt: number;
  updatedAt: number;
};
