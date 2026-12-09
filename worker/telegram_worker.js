// DRAFT Cloudflare Worker (free plan): Telegram webhook -> instant replies + GitHub workflow_dispatch.
// Secrets (wrangler secret put): TG_TOKEN, TG_WEBHOOK_SECRET, OWNER_IDS ("123,456"), GH_TOKEN (fine-grained PAT:
// Actions read/write + Contents read on ONE repo), GH_REPO ("owner/anshu-runner"), STATE_URL (raw URL of status.json).
export default {
  async fetch(req, env) {
    if (req.method !== "POST") return new Response("ok");
    if (req.headers.get("X-Telegram-Bot-Api-Secret-Token") !== env.TG_WEBHOOK_SECRET) return new Response("no", { status: 403 });
    const upd = await req.json();
    const msg = upd.message || (upd.callback_query && upd.callback_query.message);
    const from = (upd.message && upd.message.from) || (upd.callback_query && upd.callback_query.from) || {};
    const chat = msg && msg.chat;
    const owners = String(env.OWNER_IDS || "").split(",").map(s => s.trim());
    if (!chat || chat.type !== "private" || !owners.includes(String(from.id))) return new Response("ok");
    const text = ((upd.message && (upd.message.text || upd.message.caption)) || (upd.callback_query && upd.callback_query.data) || "").trim().toLowerCase();
    const reply = (t) => fetch("https://api.telegram.org/bot" + env.TG_TOKEN + "/sendMessage", {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ chat_id: chat.id, text: t }) });
    const dispatch = (workflow, inputs) => fetch("https://api.github.com/repos/" + env.GH_REPO + "/actions/workflows/" + workflow + "/dispatches", {
      method: "POST", headers: { Authorization: "Bearer " + env.GH_TOKEN, Accept: "application/vnd.github+json", "User-Agent": "anshu-worker" },
      body: JSON.stringify({ ref: "main", inputs }) });

    // Instant answers from the last state snapshot the daily run wrote (no runner needed).
    if (["status", "/status", "m:status"].includes(text)) {
      const s = await (await fetch(env.STATE_URL, { headers: { Authorization: "Bearer " + env.GH_TOKEN } })).text();
      await reply(s.slice(0, 3900));
      return new Response("ok");
    }
    // Everything else runs the real Python handler in a short Actions job (startup ~1-2 min).
    const heavy = /^(make|\/make|test|\/test|m:make|tts|\/tts|text to speech)/.test(text);
    const r = await dispatch("anshu-command.yml", { update: JSON.stringify(upd).slice(0, 60000), heavy: heavy ? "1" : "0" });
    await reply(r.ok ? (heavy ? "Theek hai, cloud pe shuru kar rahi hoon (1-2 min me update)." : "Ok, 1-2 min me jawab aayega.")
                     : "Cloud trigger fail hua: " + r.status);
    return new Response("ok");
  },
};
