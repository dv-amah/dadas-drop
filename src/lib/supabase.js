// Connexion à Supabase : appels REST (sb) et temps réel (sbRealtime)
import { createClient } from "@supabase/supabase-js";

/* ════════════════════════════════════════════
   🌐 SUPABASE
════════════════════════════════════════════ */
const SB_URL = "https://oypjgjhlqmsibunvzmwu.supabase.co";
const SB_KEY = "sb_publishable_p-h-HJ7_MK4fHiRh5OxC0w_h-SxK3lN";
const sbHeaders = {
  apikey: SB_KEY,
  Authorization: `Bearer ${SB_KEY}`,
  "Content-Type": "application/json",
};
const sb = {
  get:    async (t, q="")  => { const r = await fetch(`${SB_URL}/rest/v1/${t}${q}`, { headers:sbHeaders }); if(!r.ok) throw new Error(r.status); return r.json(); },
  post:   async (t, b)     => { const r = await fetch(`${SB_URL}/rest/v1/${t}`, { method:"POST",   headers:{...sbHeaders,Prefer:"return=representation"}, body:JSON.stringify(b) }); if(!r.ok) throw new Error(r.status); return r.json(); },
  patch:  async (t, id, b) => { const r = await fetch(`${SB_URL}/rest/v1/${t}?id=eq.${id}`, { method:"PATCH",  headers:{...sbHeaders,Prefer:"return=representation"}, body:JSON.stringify(b) }); if(!r.ok) throw new Error(r.status); return r.json(); },
  upsert: async (t, b)     => { const r = await fetch(`${SB_URL}/rest/v1/${t}`, { method:"POST",   headers:{...sbHeaders,Prefer:"resolution=merge-duplicates,return=representation"}, body:JSON.stringify(b) }); if(!r.ok) throw new Error(r.status); return r.json(); },
  del:    async (t, id)    => { const r = await fetch(`${SB_URL}/rest/v1/${t}?id=eq.${id}`, { method:"DELETE", headers:sbHeaders }); if(!r.ok) throw new Error(r.status); return true; },
  // Fonction serveur Supabase : tout ce qui touche à l'équipe passe par là (login, mots de passe, membres)
  rpc:    async (fn, args={}) => { const r = await fetch(`${SB_URL}/rest/v1/rpc/${fn}`, { method:"POST", headers:sbHeaders, body:JSON.stringify(args) }); if(!r.ok) throw new Error(r.status+" "+(await r.text())); const txt = await r.text(); return txt ? JSON.parse(txt) : null; },
};

/* Client Realtime — écoute les changements en direct (sync admin → client) */
const sbRealtime = createClient(SB_URL, SB_KEY, { auth: { persistSession: false } });

export { SB_URL, SB_KEY, sbHeaders, sb, sbRealtime };
