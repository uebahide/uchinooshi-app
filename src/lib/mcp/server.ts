import { createMcpHandler } from "mcp-handler";
import { z } from "zod";
import { BRANDS, newCard, newGift } from "@/lib/gifts";
import type { Gift, Oshi } from "@/lib/types";
import { loadOshis, modifyOshi } from "./store";

const DATE = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "YYYY-MM-DD で指定してください");

const cardSchema = z.object({
  brand: z.string().describe(`カードの名前。よく使うもの: ${BRANDS.map((b) => b.name).join(" / ")}。手作りチケットなら自由な名前（例: 肩もみ券）`),
  amount: z.string().optional().describe("金額の表示（例: 500円, 3000 Ft）"),
  code: z.string().optional().describe("ギフトコード"),
  pin: z.string().optional().describe("PIN・セキュリティコード"),
  url: z.string().optional().describe("受け取りリンク（https://…）"),
});

const giftSchema = z.object({
  date: DATE.describe("ドアの日付（この日になると開けられる）"),
  emoji: z.string().optional().describe("ドアの中身の絵文字。省略時は今のまま、新規なら 🎁"),
  title: z.string().optional(),
  message: z.string().optional().describe("開けたときに出るメッセージ。改行可"),
  cards: z.array(cardSchema).optional().describe("埋め込むギフトカード。指定すると、その日のカードをこの内容で置き換える（画像はそのまま残る）"),
});

const ok = (data: unknown) => ({ content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }] });
const fail = (msg: string) => ({ content: [{ type: "text" as const, text: msg }], isError: true });

const mask = (s: string) => (s ? (s.length <= 4 ? "••••" : `••••${s.slice(-4)}`) : "");

function pickOshi(list: Oshi[], key?: string) {
  if (key) {
    const k = key.trim();
    const hit = list.find((o) => o.id === k) ?? list.filter((o) => o.name === k)[0] ?? list.filter((o) => o.name.includes(k))[0];
    if (!hit) throw new Error(`「${key}」という推しが見つかりません。list_oshis で確認してください`);
    return hit;
  }
  if (list.length === 1) return list[0];
  throw new Error("推しが複数いるので、oshi に名前か id を指定してください");
}

function view(g: Gift, showCodes: boolean) {
  return {
    date: g.date,
    emoji: g.emoji,
    title: g.title,
    message: g.message,
    opened: !!g.openedAt,
    openedAt: g.openedAt ? new Date(g.openedAt).toISOString() : null,
    cards: g.cards.map((c) => ({
      brand: c.brand,
      amount: c.amount,
      code: showCodes ? c.code : mask(c.code),
      pin: showCodes ? c.pin : mask(c.pin),
      url: c.url ? (showCodes ? c.url : "（設定済み）") : "",
      hasImage: !!c.image,
    })),
  };
}

export const mcpHandler = createMcpHandler(
  (server) => {
    server.registerTool(
      "list_oshis",
      {
        title: "推しの一覧",
        description: "推しノートに登録されている推しと、サプライズカレンダーのギフトの数を返す。",
        inputSchema: z.object({}),
      },
      async () => {
        try {
          const list = await loadOshis();
          return ok(list.map((o) => ({ id: o.id, name: o.name || "名前未設定", relation: o.relation, gifts: o.gifts.length, opened: o.gifts.filter((g) => g.openedAt).length })));
        } catch (e) {
          return fail((e as Error).message);
        }
      },
    );

    server.registerTool(
      "list_gifts",
      {
        title: "ギフトの一覧",
        description: "サプライズカレンダーに入っているギフトを日付順に返す。コード・PIN・リンクは、show_codes が true のときだけそのまま返す（ふだんは末尾4桁以外を隠す）。",
        inputSchema: z.object({
          oshi: z.string().optional().describe("推しの名前か id。1人しかいなければ省略可"),
          from: DATE.optional(),
          to: DATE.optional(),
          show_codes: z.boolean().optional(),
        }),
      },
      async ({ oshi, from, to, show_codes }) => {
        try {
          const o = pickOshi(await loadOshis(), oshi);
          const gifts = o.gifts
            .filter((g) => (!from || g.date >= from) && (!to || g.date <= to))
            .sort((a, b) => a.date.localeCompare(b.date))
            .map((g) => view(g, !!show_codes));
          return ok({ oshi: o.name, passwordSet: !!o.giftLock, gifts });
        } catch (e) {
          return fail((e as Error).message);
        }
      },
    );

    server.registerTool(
      "set_gifts",
      {
        title: "ギフトを入れる・書き換える",
        description:
          "日付ごとにギフトを入れる。その日にすでにギフトがあれば、指定した項目だけ書き換える。開封済みの日は変更できない（スキップして理由を返す）。画像はここからは入れられないので、アプリの準備画面で追加する。",
        inputSchema: z.object({
          oshi: z.string().optional().describe("推しの名前か id。1人しかいなければ省略可"),
          gifts: z.array(giftSchema).min(1).max(62),
        }),
      },
      async ({ oshi, gifts }) => {
        try {
          const target = pickOshi(await loadOshis(), oshi);
          const report = await modifyOshi(target.id, (o) => {
            const out: { date: string; result: string }[] = [];
            for (const input of gifts) {
              let g = o.gifts.find((x) => x.date === input.date);
              if (g?.openedAt) { out.push({ date: input.date, result: "開封済みなので変更しませんでした" }); continue; }
              const created = !g;
              if (!g) { g = newGift(input.date); o.gifts.push(g); }
              if (input.emoji !== undefined) g.emoji = input.emoji || "🎁";
              if (input.title !== undefined) g.title = input.title;
              if (input.message !== undefined) g.message = input.message;
              if (input.cards !== undefined) {
                const old = g.cards;
                g.cards = input.cards.map((c, i) => ({ ...newCard(c.brand), amount: c.amount ?? "", code: c.code ?? "", pin: c.pin ?? "", url: c.url ?? "", image: old[i]?.image ?? "" }));
              }
              g.updatedAt = Date.now();
              out.push({ date: input.date, result: created ? "入れました" : "書き換えました" });
            }
            return out;
          });
          return ok({ oshi: target.name, results: report, note: "アプリを開いている端末では、再読み込みすると反映されます" });
        } catch (e) {
          return fail((e as Error).message);
        }
      },
    );

    server.registerTool(
      "delete_gift",
      {
        title: "ギフトを外す",
        description: "指定した日のギフトを外す。開封済みのギフトは外せない。",
        inputSchema: z.object({ oshi: z.string().optional(), date: DATE }),
      },
      async ({ oshi, date }) => {
        try {
          const target = pickOshi(await loadOshis(), oshi);
          const msg = await modifyOshi(target.id, (o) => {
            const g = o.gifts.find((x) => x.date === date);
            if (!g) return "その日にはギフトがありません";
            if (g.openedAt) return "開封済みなので外せません";
            o.gifts = o.gifts.filter((x) => x.id !== g.id);
            o.giftTombstones = [...(o.giftTombstones ?? []), g.id];
            return "外しました";
          });
          return ok({ date, result: msg });
        } catch (e) {
          return fail((e as Error).message);
        }
      },
    );
  },
  { serverInfo: { name: "oshi-note-gifts", version: "1.0.0" } },
);
