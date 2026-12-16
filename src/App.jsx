import { useEffect, useRef, useState } from "react";
import SelviaAvatar from "./SelviaAvatar.jsx";

const PAGES = ["Home", "Pricing", "Docs", "Contact"];

export default function App() {
  const avatar = useRef(null);
  const [agents, setAgents] = useState([]);
  const [agentId, setAgentId] = useState(null);
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");
  const [page, setPage] = useState("Home");

  useEffect(() => {
    fetch("/api/agents")
      .then((r) => r.json())
      .then((d) => {
        if (d.error) throw new Error(d.error);
        setAgents(d.agents);
        setAgentId(d.default_agent_id || d.agents[0]?.id || null);
      })
      .catch((e) => setError(e.message));
  }, []);

  // Keep the avatar aware of the page the visitor is looking at.
  const goTo = (p) => {
    setPage(p);
    if (status === "live") avatar.current.tell(`The visitor is now looking at the ${p} page.`, "current_page");
  };

  return (
    <main>
      <h1>Selvia AI + React</h1>

      <div className="row">
        <select value={agentId ?? ""} onChange={(e) => setAgentId(Number(e.target.value))} disabled={status === "live"}>
          {agents.map((a) => (
            <option key={a.id} value={a.id}>{a.name} (#{a.id})</option>
          ))}
        </select>
        {status === "live" && <button onClick={() => avatar.current.stop()}>End call</button>}
        <span className="muted">{error || status}</span>
      </div>

      <SelviaAvatar
        ref={avatar}
        agentId={agentId}
        onStatus={(s, detail) => { setStatus(s); setError(detail || ""); }}
      />

      <p className="muted">A pretend site menu. While the call is live, each click tells the avatar where the visitor is:</p>
      <nav className="row">
        {PAGES.map((p) => (
          <button key={p} className={p === page ? "active" : ""} onClick={() => goTo(p)}>{p}</button>
        ))}
      </nav>
    </main>
  );
}
