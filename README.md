# Selvia AI React demo

A drop-in `<SelviaAvatar />` component: a live, realistic 3D avatar that talks with your visitors by voice, and knows which page they're on.

## Run it in 30 seconds

You need Node 20.19+ and a free Selvia AI account. The free plan includes 60 minutes a month (up to 5 minutes per call).

1. Open [API keys in the Selvia AI console](https://console.selviaai.com/dashboard/developers) and create a key with the **read** and **sessions** permissions.
2. Run:

```bash
git clone https://github.com/selvia-ai/react-demo.git
cd react-demo
cp .env.example .env        # paste your key into .env
npm install
npm run dev
```

3. Open the address Vite prints, press **Talk to the avatar** and allow the microphone. Click the pretend menu while you talk: the avatar knows which page you're on.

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

## Next steps

- [Selvia AI API docs](https://selviaai.com/docs/api/quickstart): sessions, messages, tools, hooks and render mode.
- [`js-quickstart`](https://github.com/selvia-ai/js-quickstart): the same idea in plain JavaScript.
- [`python-quickstart`](https://github.com/selvia-ai/python-quickstart): start calls and add tools from Python.
- [`mcp-examples`](https://github.com/selvia-ai/mcp-examples): build avatars by chatting with Claude, ChatGPT or Cursor.

## License

MIT
