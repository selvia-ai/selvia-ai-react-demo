# Selvia AI React demo

A drop-in `<SelviaAvatar />` component: a live, realistic 3D avatar that talks with your visitors by voice, and knows which page they're on.

<!-- Short demo clip can go here: on GitHub, edit this README and drag in a 20-30 second MP4. -->
[![Watch a Selvia AI avatar guide a visitor around a website](https://img.youtube.com/vi/wt56vGtWegA/hqdefault.jpg)](https://www.youtube.com/watch?v=wt56vGtWegA)

*Watch the full demo on YouTube: a Selvia AI avatar guiding a visitor around a website.*

## Run it in 30 seconds

You need Node 20.19+ and a free Selvia AI account. The free plan includes 60 minutes a month (up to 5 minutes per call).

1. Open [API keys in the Selvia AI console](https://console.selviaai.com/dashboard/developers) and create a key with the **read** and **sessions** permissions.
2. Run:

```bash
git clone https://github.com/selvia-ai/selvia-ai-react-demo.git
cd selvia-ai-react-demo
cp .env.example .env        # paste your key into .env
npm install
npm run dev
```

3. Open the address Vite prints, press **Talk to the avatar** and allow the microphone. Click the pretend menu while you talk: the avatar knows which page you're on.

## Real use cases

- **Website receptionist:** add `<SelviaAvatar />` to your home page to greet visitors and answer questions about your business.
- **Order status and page context:** call `tell()` with the visitor's order status or the page they're on, so the avatar answers with what they're looking at.
- **Kiosk:** run the app full screen on a touch screen with a microphone in a shop, clinic or lobby.

## How it fits together

```mermaid
flowchart LR
    V["Your React app<br/>SelviaAvatar component"] -- "/api/session, /api/.../context" --> S["Your server routes<br/>(server/selvia.js, holds the API key)"]
    S -- "/v1/sessions, /context, /stop" --> A["Selvia AI API"]
    A -- "player_url" --> S
    S -- "player_url only" --> V
    A -. "live avatar video and voice, in an iframe" .-> V
```

## Use the component

```jsx
import { useRef } from "react";
import SelviaAvatar from "./SelviaAvatar.jsx";

export function Help() {
  const avatar = useRef(null);
  return (
    <>
      <SelviaAvatar ref={avatar} agentId={7} onStatus={(s) => console.log(s)} />
      <button onClick={() => avatar.current.tell("The visitor has 2 items in their cart.", "cart")}>
        Tell the avatar about the cart
      </button>
    </>
  );
}
```

| Prop / method | What it does |
|---|---|
| `agentId` | The avatar to talk to (`GET /v1/agent/list` shows your ids). |
| `apiBase` | Where your server routes live. Default `/api`. |
| `onStatus(state, detail)` | `idle`, `starting`, `live` or `error`. |
| `ref.start()` / `ref.stop()` | Start or end the call. Unmounting or closing the tab ends it too. |
| `ref.tell(text, key?)` | Tell the avatar something mid-call. With a `key`, the newest message for that key replaces the older one and the avatar keeps it for the rest of the call. Without one, it brings it up at the next pause. |

## Where the key lives

The browser never sees your API key. `server/selvia.js` holds the four routes the component calls, and `vite.config.js` mounts them on the dev server:

| Route | Selvia AI API call |
|---|---|
| `GET /api/agents` | `GET /v1/agent/list` |
| `POST /api/session` | `POST /v1/sessions` (waits and retries if the avatar is still starting) |
| `POST /api/session/:id/context` | `POST /v1/sessions/{id}/context` |
| `POST /api/session/:id/stop` | `POST /v1/sessions/{id}/stop` |

In production, mount `handleSelvia(req, res)` from `server/selvia.js` in your own Node backend, or port the four routes to your stack.

## Keep in mind

- Calls are billed per minute until they end, so the component always stops its session.
- One call per avatar at a time by default. A second start answers `409 concurrency_limit` until the first one stops.
- Anything you `tell` the avatar may be said aloud. Never send secrets or other customers' data.

## Troubleshooting

- **`npm install` or `npm run dev` fails:** check you have Node 20.19 or newer (`node -v`).
- **Errors when starting a call:** check `.env` has your key copied whole, with the **read** and **sessions** permissions, then restart `npm run dev`.
- **The avatar can't hear you:** allow the microphone when the browser asks. Browsers only give the microphone to `https://` pages and `localhost`, so serve your site over HTTPS.
- **`409 concurrency_limit`:** an earlier call with that avatar is still running. End it, or wait for it to end.
- **The call ends after 5 minutes:** that's the free plan's limit per call.

## Next steps

- [Selvia AI API docs](https://selviaai.com/docs/api/quickstart): sessions, messages, tools, hooks and render mode.
- [`selvia-ai-js-quickstart`](https://github.com/selvia-ai/selvia-ai-js-quickstart): the same idea in plain JavaScript.
- [`selvia-ai-python-quickstart`](https://github.com/selvia-ai/selvia-ai-python-quickstart): start calls and add tools from Python.
- [`selvia-ai-mcp-examples`](https://github.com/selvia-ai/selvia-ai-mcp-examples): build avatars by chatting with Claude, ChatGPT or Cursor.
- [Selvia AI MCP setup docs](https://selviaai.com/docs/api/mcp): connect Claude, ChatGPT or Cursor over MCP. The public read-only server, `https://talk.selviaai.com/mcp/public`, needs no key.

## License

MIT
