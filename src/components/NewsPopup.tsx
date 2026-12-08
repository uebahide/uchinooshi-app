"use client";

import { useEffect, useState } from "react";
import type { Oshi } from "@/lib/types";

/** この端末でまだ見ていないお知らせを1回だけ出す。見たかどうかは端末ごと（localStorage）に覚える */
const KEY = "oshi-note:news:surprise-calendar";

export default function NewsPopup({ oshis, onOpen }: { oshis: Oshi[]; onOpen: (id: string) => void }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    try { if (!localStorage.getItem(KEY)) setShow(true); } catch { /* プライベートモードなどでは出さない */ }
  }, []);
  if (!show) return null;

  // ギフトが入っている推しがいればその人のカレンダーへ。いなければ最初の推しへ
  const target = oshis.find((o) => o.gifts.length > 0) ?? oshis[0];
  const close = () => { try { localStorage.setItem(KEY, String(Date.now())); } catch {} setShow(false); };

  return (
    <div className="gover" role="dialog" aria-modal="true" aria-label="お知らせ" onClick={close} style={{ "--c": target?.color ?? "#ff6fa8" } as React.CSSProperties}>
      <div className="confetti" aria-hidden>
        {Array.from({ length: 20 }, (_, i) => <i key={i} style={{ "--i": i, left: `${(i * 37) % 100}%` } as React.CSSProperties} />)}
      </div>
      <div className="gpop" onClick={(e) => e.stopPropagation()}>
        <span className="gdate">NEW</span>
        <div className="newsdoors" aria-hidden>
          {[0, 1, 2].map((i) => (
            <span key={i} className={`door has t${i}${i === 1 ? " opened" : ""}`}>
              <span className="behind">{i === 1 ? "🎁" : ""}</span>
              <span className="leaf"><span className="knob" />{i !== 1 && <span className="bow">🎀</span>}</span>
            </span>
          ))}
        </div>
        <h2>サプライズカレンダーが<br />追加されたよ！</h2>
        <p className="gmsg" style={{ textAlign: "center" }}>
          毎日ひとつ、小さなドアを開けると、その日のサプライズギフトが出てきます。
        </p>
        {target && (
          <button className="btn primary" autoFocus onClick={() => { close(); onOpen(target.id); }}>
            🚪 カレンダーを開く
          </button>
        )}
        <button className="btn ghost" onClick={close}>あとで</button>
      </div>
    </div>
  );
}
