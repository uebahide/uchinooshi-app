import { createClient } from "@supabase/supabase-js";
import { supabaseSchema, supabaseUrl } from "@/lib/supabase/env";
import { normalize } from "@/lib/oshi";
import type { Oshi } from "@/lib/types";

/**
 * MCP 用の DB アクセス。ログインのクッキーが無いので service role キーで読み書きし、
 * そのかわり必ず MCP_USER_ID の行だけに絞る。
 */
export function mcpEnv() {
  const secret = process.env.MCP_SECRET || "";
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  const userId = process.env.MCP_USER_ID || "";
  return { secret, serviceKey, userId, ready: secret.length >= 24 && !!serviceKey && !!userId && !!supabaseUrl };
}

function admin() {
  const { serviceKey } = mcpEnv();
  return createClient(supabaseUrl, serviceKey, { db: { schema: supabaseSchema }, auth: { persistSession: false, autoRefreshToken: false } });
}

export async function loadOshis(): Promise<Oshi[]> {
  const { userId } = mcpEnv();
  const { data, error } = await admin().from("oshis").select("id, data").eq("user_id", userId).order("created_at", { ascending: true });
  if (error) throw new Error(`推しを読み込めませんでした: ${error.message}`);
  return (data ?? []).map((r) => normalize({ ...(r.data as Partial<Oshi>), id: r.id as string }));
}

/** 1人の推しを読み直してから fn で変えて保存する（直前に読み直すので、アプリ側の変更を巻き戻さない） */
export async function modifyOshi<T>(id: string, fn: (o: Oshi) => T): Promise<T> {
  const { userId } = mcpEnv();
  const db = admin();
  const { data: row, error } = await db.from("oshis").select("id, data").eq("id", id).eq("user_id", userId).maybeSingle();
  if (error) throw new Error(`推しを読み込めませんでした: ${error.message}`);
  if (!row) throw new Error("その推しが見つかりません");
  const o = normalize({ ...(row.data as Partial<Oshi>), id: row.id as string });
  const result = fn(o);
  o.updatedAt = Date.now();
  const { id: _id, ...data } = o;
  const { error: e2 } = await db.from("oshis").update({ data }).eq("id", id).eq("user_id", userId);
  if (e2) throw new Error(`保存できませんでした: ${e2.message}`);
  return result;
}
