import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";

// <SelviaAvatar agentId={7} /> : a live, talking 3D Selvia AI avatar.
// It talks to your own server (/api/...), which holds the API key.
//
// Ref methods: start(), stop(), tell(text, key?)
const SelviaAvatar = forwardRef(function SelviaAvatar(
  { agentId, apiBase = "/api", onStatus = () => {}, style },
  ref
) {
  const [session, setSession] = useState(null); // { session_id, player_url }
  const [state, setState] = useState("idle"); // idle | starting | live | error
  const sessionRef = useRef(null);

  const update = useCallback((s, detail) => { setState(s); onStatus(s, detail); }, [onStatus]);

  const post = async (path, body) => {
    const res = await fetch(apiBase + path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body || {}),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.detail || data.error || `HTTP ${res.status}`);
    return data;
  };

  const start = useCallback(async () => {
    if (sessionRef.current || !agentId) return;
    update("starting");
    try {
      const s = await post("/session", { agent_id: agentId });
      sessionRef.current = s;
      setSession(s);
      update("live");
    } catch (e) {
      update("error", e.message);
    }
  }, [agentId, apiBase]);

  const stop = useCallback(async () => {
    const s = sessionRef.current;
    if (!s) return;
    sessionRef.current = null;
    setSession(null);
    update("idle");
    await post(`/session/${s.session_id}/stop`).catch(() => {});
  }, [apiBase]);

  // Tell the avatar something during the call. With a key, it keeps the newest one for the rest of the call.
  const tell = useCallback(async (text, key) => {
    const s = sessionRef.current;
    if (!s || !text) return;
    await post(`/session/${s.session_id}/context`, { text, key });
  }, [apiBase]);

  useImperativeHandle(ref, () => ({ start, stop, tell }), [start, stop, tell]);

  // A different avatar, unmounting or closing the tab ends the call, so it stops billing.
  useEffect(() => {
    const end = () => {
      const s = sessionRef.current;
      if (s) navigator.sendBeacon(`${apiBase}/session/${s.session_id}/stop`);
    };
    window.addEventListener("pagehide", end);
    return () => {
      window.removeEventListener("pagehide", end);
      end();
      sessionRef.current = null;
    };
  }, [agentId, apiBase]);

  return (
    <div className="selvia-stage" style={style}>
      {session ? (
        <iframe
          title="Selvia AI avatar"
          src={session.player_url}
          allow="microphone; camera; autoplay; fullscreen"
        />
      ) : (
        <button className="selvia-call" onClick={start} disabled={state === "starting" || !agentId}>
          {state === "starting" ? "Starting the avatar..." : "Talk to the avatar"}
        </button>
      )}
    </div>
  );
});

export default SelviaAvatar;
