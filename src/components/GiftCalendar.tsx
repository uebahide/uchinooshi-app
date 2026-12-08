"use client";

import { useEffect, useRef, useState } from "react";
import Avatar from "./Avatar";
import { todayStr } from "@/lib/dates";
import { BRANDS, GIFT_EMOJIS, brandOf, canOpen, daysToOpen, newCard, newGift, openHint, safeUrl, ymd } from "@/lib/gifts";
import { decemberPlan } from "@/lib/giftPlan";
import { checkLock, makeLock } from "@/lib/lock";
import { fitImage } from "@/lib/oshi";
import type { Gift, GiftCard, Oshi } from "@/lib/types";

type Props = {
  o: Oshi;
  setup: boolean;
  unlocked: boolean;
  onUnlock: () => void;
  update: (fn: (o: Oshi) => void) => void;
  onSetup: () => void;
  toast: (msg: string) => void;
};

const WEEK = ["日", "月", "火", "水", "木", "金", "土"];
const OPEN_MS = 700;

/** その日のギフトに「開封済み」が付いていたら変更できない */
const locked = (g: Gift | undefined) => !!g?.openedAt;

export default function GiftCalendar(props: Props) {
  const { o, setup, unlocked } = props;
  if (setup && !unlocked) return <LockGate {...props} />;
  return <Calendar {...props} />;
}

function Calendar({ o, setup, update, onSetup, toast }: Props) {
  const today = todayStr();
  const [ty, tm] = today.split("-").map(Number);
  const [ym, setYm] = useState({ y: ty, m: tm });
  const [opening, setOpening] = useState<string | null>(null);
  const [shown, setShown] = useState<Gift | null>(null);
  const [preview, setPreview] = useState<Gift | null>(null);
  const [shake, setShake] = useState<string | null>(null);
  const [selected, setSelected] = useState<string>(today);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const byDate = new Map(o.gifts.map((g) => [g.date, g]));
  const first = new Date(ym.y, ym.m - 1, 1);
  const days = new Date(ym.y, ym.m, 0).getDate();
  const cells: (string | null)[] = [...Array(first.getDay()).fill(null), ...Array.from({ length: days }, (_, i) => ymd(ym.y, ym.m, i + 1))];

  const move = (k: number) => setYm(({ y, m }) => { const d = new Date(y, m - 1 + k, 1); return { y: d.getFullYear(), m: d.getMonth() + 1 }; });

  const next = o.gifts.filter((g) => !g.openedAt && !canOpen(g.date, today)).sort((a, b) => a.date.localeCompare(b.date))[0];
  const waiting = o.gifts.filter((g) => !g.openedAt && canOpen(g.date, today)).length;

  function tapDoor(date: string) {
    const g = byDate.get(date);
    if (setup) { setSelected(date); return; }
    if (!g) { toast("この日のギフトはまだ入っていません"); return; }
    if (!canOpen(date, today)) {
      setShake(date);
      setTimeout(() => setShake(null), 500);
      toast(openHint(date, today));
      return;
    }
    if (g.openedAt) { setShown(g); return; }
    setOpening(date);
    timer.current = setTimeout(() => {
      update((x) => { x.gifts = x.gifts.map((y) => (y.id === g.id && !y.openedAt ? { ...y, openedAt: Date.now() } : y)); });
      setOpening(null);
      setShown(g);
    }, OPEN_MS);
  }

  const style = { "--c": o.color } as React.CSSProperties;

  return (
    <article className="sheet gcal" style={style}>
      <div className="ghead">
        <Avatar o={o} size="sm" />
        <div className="gtitle">
          <span className="label">{setup ? "ギフトの準備" : "サプライズカレンダー"}</span>
          <h2>{o.name || "名前未設定"}{setup ? "へのギフトを入れる" : "へのドア"}</h2>
        </div>
        {!setup && <button className="btn sm" onClick={onSetup}>⚙ ギフトを準備</button>}
      </div>

      {setup ? (
        <p className="gnote">日付をタップして、その日のドアの向こうに入れるギフトを書きます。ドアはその日になったら開けられます。一度開けたドアのギフトは変更できません。</p>
      ) : (
        <p className="gnote">
          {waiting > 0 ? <>開けられるドアが <b>{waiting}</b> つあります 🎀</> : next ? <>次のドアが開くまで あと <b>{daysToOpen(next.date, today)}</b> 日</> : o.gifts.length ? "用意されたギフトはすべて開けました" : "まだギフトが入っていません。「ギフトを準備」から入れられます"}
        </p>
      )}

      <div className="gmonth">
        <button className="btn sm ghost" onClick={() => move(-1)} aria-label="前の月">‹</button>
        <h3>{ym.y}年 {ym.m}月</h3>
        <button className="btn sm ghost" onClick={() => move(1)} aria-label="次の月">›</button>
        {(ym.y !== ty || ym.m !== tm) && <button className="btn sm" onClick={() => setYm({ y: ty, m: tm })}>今月</button>}
      </div>

      <div className="gweek" aria-hidden>{WEEK.map((w) => <span key={w}>{w}</span>)}</div>
      <div className="doors">
        {cells.map((date, i) => {
          if (!date) return <span key={`b${i}`} />;
          const g = byDate.get(date);
          const d = +date.slice(8);
          const cls = [
            "door",
            g ? "has" : "empty",
            g && !canOpen(date, today) && !setup ? "locked" : "",
            g?.openedAt || opening === date ? "opened" : "",
            date === today ? "today" : "",
            shake === date ? "shake" : "",
            setup && selected === date ? "sel" : "",
            `t${d % 4}`,
          ].join(" ");
          const label = `${ym.m}月${d}日${g ? (g.openedAt ? "（開けた）" : !canOpen(date, today) ? "（まだ開けられない）" : "（ギフトあり）") : ""}`;
          return (
            <button key={date} className={cls} onClick={() => tapDoor(date)} aria-label={label} aria-pressed={setup ? selected === date : undefined}>
              <span className="behind">{g && (g.openedAt || setup) ? g.emoji : g ? "✨" : ""}</span>
              <span className="leaf">
                <span className="num">{d}</span>
                <span className="knob" />
                {g && !g.openedAt && <span className="bow">{!canOpen(date, today) && !setup ? "🔒" : "🎀"}</span>}
                {setup && g && <span className="peek">{g.emoji}</span>}
              </span>
            </button>
          );
        })}
      </div>

      {setup && <PlanButton o={o} today={today} update={update} toast={toast} onDone={(first) => { setSelected(first); setYm({ y: +first.slice(0, 4), m: 12 }); }} />}
      {setup && <Editor key={selected} date={selected} gift={byDate.get(selected)} update={update} toast={toast} onPreview={setPreview} />}

      {setup && <ChangePassword update={update} toast={toast} />}

      {setup && o.gifts.length > 0 && (
        <section className="gsec">
          <h3 className="gsub">入れたギフト（{o.gifts.length}）</h3>
          <ul className="glist">
            {[...o.gifts].sort((a, b) => a.date.localeCompare(b.date)).map((g) => (
              <li key={g.id}>
                <button onClick={() => { setSelected(g.date); const [y, m] = g.date.split("-").map(Number); setYm({ y, m }); }}>
                  <span className="ge">{g.emoji}</span>
                  <span className="gd">{g.date.replaceAll("-", ".")}</span>
                  <b>{g.title || "（タイトルなし）"}</b>
                  {g.cards.length > 0 && <small>🎟️×{g.cards.length}</small>}
                  {g.openedAt && <small className="opened-tag">開封済み</small>}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {shown && <Reveal g={shown} name={o.name} onClose={() => setShown(null)} toast={toast} />}
      {preview && <Reveal g={preview} name={o.name} preview onClose={() => setPreview(null)} toast={toast} />}
    </article>
  );
}

/* ───────── 12月のおすすめプランをまとめて入れる ───────── */

function PlanButton({ o, today, update, toast, onDone }: { o: Oshi; today: string; update: Props["update"]; toast: Props["toast"]; onDone: (first: string) => void }) {
  const [confirm, setConfirm] = useState(false);
  const year = +today.slice(0, 4);
  const plan = decemberPlan(year, today, new Set(o.gifts.map((g) => g.date)));
  if (!plan.length) return null;
  return (
    <div className="gplan">
      {confirm ? (
        <>
          <span>12月のまだ空いている {plan.length} 日に、おすすめプランの下書きを入れます。すでに入れたギフトはそのままです。</span>
          <div className="row">
            <button className="btn sm primary" onClick={() => {
              update((x) => { const taken = new Set(x.gifts.map((g) => g.date)); x.gifts = [...x.gifts, ...decemberPlan(year, today, taken)]; });
              setConfirm(false);
              onDone(plan[0].date);
              toast(`${plan.length}日分の下書きを入れました`);
            }}>入れる</button>
            <button className="btn sm ghost" onClick={() => setConfirm(false)}>やめる</button>
          </div>
        </>
      ) : (
        <button className="btn sm" onClick={() => setConfirm(true)}>✨ 12月のおすすめプランを下書きで入れる</button>
      )}
    </div>
  );
}

/* ───────── 準備画面のパスワード ───────── */

function LockGate({ o, update, onUnlock, toast }: Props) {
  const first = !o.giftLock;
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    if (first) {
      if (pw.length < 4) return setErr("4文字以上にしてください");
      if (pw !== pw2) return setErr("確認用のパスワードが違います");
      setBusy(true);
      const lock = await makeLock(pw);
      update((x) => { x.giftLock = lock; });
      toast("パスワードを設定しました");
      onUnlock();
      return;
    }
    setBusy(true);
    const ok = await checkLock(o.giftLock!, pw);
    setBusy(false);
    if (ok) onUnlock();
    else { setErr("パスワードが違います"); setPw(""); }
  }

  return (
    <article className="sheet gcal" style={{ "--c": o.color } as React.CSSProperties}>
      <form className="glockform" onSubmit={submit}>
        <div className="gbig" aria-hidden>🔐</div>
        <h2>{first ? "準備用のパスワードを決める" : "ギフトの準備はパスワードが必要です"}</h2>
        <p className="status">
          {first
            ? "ドアの中身を入れたり変えたりできるのは、このパスワードを知っている人だけになります。忘れると戻せないので、控えておいてください。"
            : "ドアを開けるだけならパスワードはいりません。"}
        </p>
        <input className="field" type="password" autoComplete={first ? "new-password" : "current-password"} placeholder="パスワード" aria-label="パスワード" autoFocus value={pw} onChange={(e) => setPw(e.target.value)} />
        {first && <input className="field" type="password" autoComplete="new-password" placeholder="もう一度" aria-label="パスワード（確認）" value={pw2} onChange={(e) => setPw2(e.target.value)} />}
        {err && <span className="err">{err}</span>}
        <button className="btn primary" disabled={busy}>{first ? "設定して準備をはじめる" : "ロックを外す"}</button>
      </form>
    </article>
  );
}

function ChangePassword({ update, toast }: { update: Props["update"]; toast: Props["toast"] }) {
  const [open, setOpen] = useState(false);
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  if (!open) return <div className="gpw"><button className="btn sm ghost" onClick={() => setOpen(true)}>🔐 準備用パスワードを変える</button></div>;
  return (
    <form className="gpw row" onSubmit={async (e) => {
      e.preventDefault();
      if (pw.length < 4) return toast("4文字以上にしてください");
      if (pw !== pw2) return toast("確認用のパスワードが違います");
      const lock = await makeLock(pw);
      update((x) => { x.giftLock = lock; });
      setPw(""); setPw2(""); setOpen(false);
      toast("パスワードを変えました");
    }}>
      <input className="field" type="password" autoComplete="new-password" placeholder="新しいパスワード" aria-label="新しいパスワード" value={pw} onChange={(e) => setPw(e.target.value)} />
      <input className="field" type="password" autoComplete="new-password" placeholder="もう一度" aria-label="新しいパスワード（確認）" value={pw2} onChange={(e) => setPw2(e.target.value)} />
      <button className="btn sm primary">変える</button>
      <button type="button" className="btn sm ghost" onClick={() => { setPw(""); setPw2(""); setOpen(false); }}>やめる</button>
    </form>
  );
}

/* ───────── 開けたときに出てくるギフト ───────── */

/** preview のときは準備画面からの見た目の確認。開封済みにはしない */
function Reveal({ g, name, onClose, toast, preview = false }: { g: Gift; name: string; onClose: () => void; toast: (m: string) => void; preview?: boolean }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  const [, m, d] = g.date.split("-").map(Number);
  return (
    <div className="gover" role="dialog" aria-modal="true" aria-label="今日のギフト" onClick={onClose}>
      <div className="confetti" aria-hidden>
        {Array.from({ length: 28 }, (_, i) => <i key={i} style={{ "--i": i, left: `${(i * 37) % 100}%` } as React.CSSProperties} />)}
      </div>
      <div className="gpop" onClick={(e) => e.stopPropagation()}>
        {preview && <span className="gprev">プレビュー（ドアはまだ開いていません）</span>}
        <span className="gdate">{m}月{d}日のサプライズ</span>
        <div className="gbig">{g.emoji}</div>
        <h2>{g.title || "サプライズギフト"}</h2>
        {g.message && <p className="gmsg">{g.message}</p>}
        {g.cards.map((c) => <CardView key={c.id} c={c} toast={toast} />)}
        <button className="btn primary" onClick={onClose} autoFocus>{preview ? "プレビューを閉じる" : name ? `ありがとう、${name}` : "閉じる"}</button>
      </div>
    </div>
  );
}

function CardView({ c, toast }: { c: GiftCard; toast: (m: string) => void }) {
  const b = brandOf(c.brand);
  const url = safeUrl(c.url);
  const copy = async (v: string, what: string) => {
    try { await navigator.clipboard.writeText(v); toast(`${what}をコピーしました`); } catch { toast("コピーできませんでした"); }
  };
  return (
    <div className="gcard" style={{ "--b": b.color } as React.CSSProperties}>
      <div className="gcard-top">
        <span className="gcard-ic">{b.icon}</span>
        <b>{c.brand || "ギフトカード"}</b>
        {c.amount && <span className="gcard-amt">{c.amount}</span>}
      </div>
      {c.code && (
        <div className="gcode">
          <span>コード</span>
          <code>{c.code}</code>
          <button className="btn sm" onClick={() => copy(c.code, "コード")}>コピー</button>
        </div>
      )}
      {c.pin && (
        <div className="gcode">
          <span>PIN</span>
          <code>{c.pin}</code>
          <button className="btn sm" onClick={() => copy(c.pin, "PIN")}>コピー</button>
        </div>
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {c.image && <img className="gimg" src={c.image} alt={`${c.brand}のギフト画像`} />}
      {url && <a className="btn gcard-go" href={url} target="_blank" rel="noopener noreferrer">ギフトを受け取る ↗</a>}
    </div>
  );
}

/* ───────── 準備画面：選んだ日のギフトを書く ───────── */

function Editor({ date, gift, update, toast, onPreview }: { date: string; gift: Gift | undefined; update: Props["update"]; toast: Props["toast"]; onPreview: (g: Gift) => void }) {
  const [, m, d] = date.split("-").map(Number);
  const head = `${m}月${d}日のドア`;
  const set = (fn: (g: Gift) => Gift) => update((x) => { x.gifts = x.gifts.map((g) => (g.id === gift?.id && !g.openedAt ? { ...fn(g), updatedAt: Date.now() } : g)); });
  const setCard = (id: string, patch: Partial<GiftCard>) => set((g) => ({ ...g, cards: g.cards.map((c) => (c.id === id ? { ...c, ...patch } : c)) }));

  if (!gift) {
    return (
      <section className="gsec geditor">
        <h3 className="gsub">{head}</h3>
        <p className="status">この日のドアはまだ空っぽです。</p>
        <button className="btn primary" onClick={() => update((x) => { x.gifts = [...x.gifts, newGift(date)]; })}>＋ この日にギフトを入れる</button>
      </section>
    );
  }

  if (locked(gift)) {
    return (
      <section className="gsec geditor">
        <h3 className="gsub">{head} <span className="opened-tag">開封済み</span></h3>
        <p className="status">
          {new Date(gift.openedAt!).toLocaleString("ja-JP", { dateStyle: "medium", timeStyle: "short" })} に開けられたので、このギフトはもう変更できません。
        </p>
        <div className="glock">
          <span className="ge">{gift.emoji}</span>
          <div><b>{gift.title || "（タイトルなし）"}</b>{gift.message && <p>{gift.message}</p>}{gift.cards.length > 0 && <small>ギフトカード {gift.cards.map((c) => c.brand).join("、")}</small>}</div>
        </div>
      </section>
    );
  }

  async function onImage(id: string, file: File) {
    try {
      setCard(id, { image: await fitImage(file) });
    } catch {
      toast("この画像は読み込めませんでした。JPEG か PNG を選んでください");
    }
  }

  return (
    <section className="gsec geditor">
      <h3 className="gsub">
        {head}
        <button className="btn sm danger" onClick={() => update((x) => { if (gift.openedAt) return; x.gifts = x.gifts.filter((g) => g.id !== gift.id); x.giftTombstones = [...(x.giftTombstones ?? []), gift.id]; })}>ギフトを外す</button>
      </h3>
      <div>
        <span className="label">ドアの中身</span>
        <div className="glyphs left" style={{ marginTop: 4 }}>
          {GIFT_EMOJIS.map((e) => <button key={e} aria-pressed={gift.emoji === e} onClick={() => set((g) => ({ ...g, emoji: e }))}>{e}</button>)}
        </div>
      </div>
      <input className="field" placeholder="タイトル（例：いつもありがとうのコーヒー）" aria-label="タイトル" value={gift.title} onChange={(e) => set((g) => ({ ...g, title: e.target.value }))} />
      <textarea className="field" placeholder="メッセージ" aria-label="メッセージ" value={gift.message} onChange={(e) => set((g) => ({ ...g, message: e.target.value }))} />

      <div className="gcards-ed">
        <span className="label">ギフトカード</span>
        {gift.cards.map((c) => (
          <div key={c.id} className="custom" style={{ "--b": brandOf(c.brand).color } as React.CSSProperties}>
            <div className="row" style={{ flexWrap: "nowrap" }}>
              <select className="field" aria-label="種類" style={{ flex: 1 }} value={BRANDS.some((b) => b.name === c.brand) ? c.brand : "__other"}
                onChange={(e) => setCard(c.id, { brand: e.target.value === "__other" ? "" : e.target.value })}>
                {BRANDS.map((b) => <option key={b.name} value={b.name}>{b.icon} {b.name}</option>)}
                <option value="__other">🎟️ その他</option>
              </select>
              <button className="xbtn" aria-label="ギフトカードを外す" onClick={() => set((g) => ({ ...g, cards: g.cards.filter((y) => y.id !== c.id) }))}>×</button>
            </div>
            {!BRANDS.some((b) => b.name === c.brand) && (
              <input className="field" placeholder="カードの名前（例：ミスド）" aria-label="カードの名前" value={c.brand} onChange={(e) => setCard(c.id, { brand: e.target.value })} />
            )}
            <div className="gfields">
              <input className="field" placeholder="金額（例：500円）" aria-label="金額" value={c.amount} onChange={(e) => setCard(c.id, { amount: e.target.value })} />
              <input className="field mono" placeholder="ギフトコード" aria-label="ギフトコード" autoComplete="off" spellCheck={false} value={c.code} onChange={(e) => setCard(c.id, { code: e.target.value })} />
              <input className="field mono" placeholder="PIN（あれば）" aria-label="PIN" autoComplete="off" spellCheck={false} value={c.pin} onChange={(e) => setCard(c.id, { pin: e.target.value })} />
              <input className="field" type="url" inputMode="url" placeholder="受け取りリンク https://…" aria-label="受け取りリンク" value={c.url} onChange={(e) => setCard(c.id, { url: e.target.value })} />
            </div>
            {c.url && !safeUrl(c.url) && <span className="status err">https:// から始まるリンクを入れてください</span>}
            <div className="row">
              <label className="btn sm" style={{ cursor: "pointer" }}>
                {c.image ? "画像を変える" : "🖼 バーコード・eギフトの画像"}
                <input type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) onImage(c.id, f); }} />
              </label>
              {c.image && <button className="btn sm ghost" onClick={() => setCard(c.id, { image: "" })}>画像を外す</button>}
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {c.image && <img className="gimg" src={c.image} alt="" />}
          </div>
        ))}
        <button className="btn sm" onClick={() => set((g) => ({ ...g, cards: [...g.cards, newCard()] }))}>＋ ギフトカードを埋め込む</button>
      </div>
      <button className="btn primary" style={{ alignSelf: "flex-start" }} onClick={() => onPreview(gift)}>👀 開けたときの見た目をプレビュー</button>
      <span className="status">入力はそのまま保存されます。ドアが開けられるまで中身は隠れています。</span>
    </section>
  );
}
