// Server-side routes for the demo. The Selvia AI API key never reaches the browser.
// Used by the Vite dev server (vite.config.js). In production, mount handleSelvia
// in your own Node backend (Express, Next.js API route, etc.).

async function selvia(method, route, body) {
  const api = process.env.SELVIA_API_BASE || "https://talk.selviaai.com/v1";
  const res = await fetch(api + route, {
    method,
    headers: {
      Authorization: `Bearer ${process.env.SELVIA_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data;
  try { data = text ? JSON.parse(text) : {}; } catch { data = { raw: text }; }
  return { status: res.status, data };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ours = new Set(); // sessions started here, so the page can only stop its own

async function readJson(req) {
  let raw = "";
  for await (const chunk of req) raw += chunk;
  try { return raw ? JSON.parse(raw) : {}; } catch { return {}; }
}

function send(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(body));
}

// Returns true when it handled the request.
export async function handleSelvia(req, res) {
  const url = req.url.split("?")[0];
  if (!url.startsWith("/api/")) return false;

  if (!process.env.SELVIA_API_KEY?.startsWith("sk_")) {
    send(res, 500, { error: "Set SELVIA_API_KEY in .env (see .env.example)." });
    return true;
  }

  if (req.method === "GET" && url === "/api/agents") {
    const { status, data } = await selvia("GET", "/agent/list");
    if (status !== 200) return send(res, status, data), true;
    const list = Array.isArray(data) ? data : data.agents || [];
    send(res, 200, {
      default_agent_id: Number(process.env.SELVIA_AGENT_ID) || null,
      agents: list.map((a) => ({ id: a.id, name: a.name })),
    });
    return true;
  }

  if (req.method === "POST" && url === "/api/session") {
    const { agent_id } = await readJson(req);
    for (let i = 0; i < 10; i++) {
      const { status, data } = await selvia("POST", "/sessions", { agent_id: Number(agent_id) });
      if (status === 202 && data.status === "starting") { // avatar warming up, nothing billed
        await sleep((data.retry_after || 15) * 1000);
        continue;
      }
      if (status >= 300) return send(res, status, data), true;
      ours.add(data.session_id);
      send(res, 200, { session_id: data.session_id, player_url: data.player_url });
      return true;
    }
    send(res, 504, { error: "avatar_not_ready" });
    return true;
  }

  const m = url.match(/^\/api\/session\/([0-9a-f-]{36})\/(stop|context)$/);
  if (req.method === "POST" && m) {
    const [, id, action] = m;
    if (!ours.has(id)) return send(res, 404, { error: "unknown session" }), true;
    if (action === "stop") {
      ours.delete(id);
      const { status, data } = await selvia("POST", `/sessions/${id}/stop`);
      send(res, status, data);
    } else {
      const { text, key } = await readJson(req);
      const msg = { text: String(text || "").slice(0, 2000) };
      // With a key: background the avatar keeps for the call; a newer message with the same key replaces it.
      // Without one: brought up at the next quiet moment.
      if (key) msg.key = String(key);
      else msg.when = "next_pause";
      const { status, data } = await selvia("POST", `/sessions/${id}/context`, { messages: [msg] });
      send(res, status, data);
    }
    return true;
  }

  send(res, 404, { error: "not found" });
  return true;
}
