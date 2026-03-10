import { useState, useRef, useEffect, useCallback } from "react";

// ─── Design System ─────────────────────────────────────────────────────────
const DS = {
  pink: "#D81B7A", pinkDark: "#B5156A",
  pinkBg: "linear-gradient(160deg, #D81B7A 0%, #9C1458 100%)",
  mint: "#F0FFF4", mintDark: "#E0F5E9",
  white: "#FFFFFF", textDark: "#1A1A1A", textGray: "#666666",
  orange: "#E07B2A", orangeBg: "linear-gradient(160deg, #E07B2A 0%, #B85E10 100%)",
  blue: "#1A3A8C", blueBg: "linear-gradient(160deg, #1A3A8C 0%, #102060 100%)",
  green: "#2D7A3A", greenBg: "linear-gradient(160deg, #2D7A3A 0%, #1A4D22 100%)",
  purple: "#7B2D8C", purpleBg: "linear-gradient(160deg, #7B2D8C 0%, #4D1A5A 100%)",
};

// ─── Storage Helpers ────────────────────────────────────────────────────────
const Storage = {
  async get(key) {
    try { const r = await window.storage.get(key); return r ? JSON.parse(r.value) : null; }
    catch { return null; }
  },
  async set(key, value) {
    try { await window.storage.set(key, JSON.stringify(value)); return true; }
    catch { return false; }
  },
};

// ─── AI Agent Core ──────────────────────────────────────────────────────────
const callAI = async (systemPrompt, userMessage, history = []) => {
  const res = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      system: systemPrompt,
      max_tokens: 1000,
      messages: [...history, { role: "user", content: userMessage }],
    }),
  });
  const data = await res.json();
  return data.content?.[0]?.text || "Unable to fetch response.";
};
const buildAgentContext = (userData, logs, detectionHistory) => {
  const recentLogs = (logs || []).slice(0, 7);
  const logSummary = recentLogs.length > 0
    ? recentLogs.map((l, i) => `Day ${i + 1} (${l.date}): Symptoms: ${l.symptoms?.join(", ") || "none"}, Mood: ${l.mood || "-"}, Flow: ${l.flow || "-"}, Pain: ${l.pain || "-"}/10${l.notes ? `, Notes: ${l.notes}` : ""}`).join("\n")
    : "No logs yet.";
  const lastDetection = detectionHistory?.[0];
  return `You are SAATH AI, a highly intelligent and caring health agent specializing in PCOD/PCOS.
You have full access to the user's health data and history. Use it to give personalized, proactive insights.

USER PROFILE:
- Name: ${userData?.name || "User"}
- Age: ${userData?.age || "unknown"}

RECENT SYMPTOM LOGS (last 7):
${logSummary}

LAST EARLY DETECTION:
${lastDetection ? `Risk: ${lastDetection.risk}, Symptoms: ${lastDetection.symptoms?.join(", ")}, Date: ${lastDetection.date}` : "Not taken yet"}

TOTAL LOGS: ${logs?.length || 0}

AGENT BEHAVIOR:
- Always address the user by name
- Reference their actual data when giving advice
- Be proactive — point out patterns they may not have noticed
- Give warm, actionable, personalized responses
- Never diagnose. Always recommend a doctor for medical decisions
- Keep responses concise (4-6 lines max)`;
};

// ─── Reusable Components ────────────────────────────────────────────────────
const Spinner = () => (
  <div style={{ textAlign: "center", padding: "20px" }}>
    <div style={{ display: "inline-block", width: "36px", height: "36px", border: `3px solid ${DS.mintDark}`, borderTop: `3px solid ${DS.pink}`, borderRadius: "50%", animation: "spin 1s linear infinite" }} />
    <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
  </div>
);

const PinkBtn = ({ children, onClick, disabled, small }) => (
  <button onClick={onClick} disabled={disabled} style={{ width: small ? "auto" : "100%", padding: small ? "10px 20px" : "15px", background: disabled ? "#ccc" : DS.pinkBg, border: "none", borderRadius: "50px", color: "white", fontSize: small ? "13px" : "15px", fontWeight: "bold", cursor: disabled ? "not-allowed" : "pointer", boxShadow: disabled ? "none" : "0 6px 20px rgba(216,27,122,0.35)" }}>
    {children}
  </button>
);

const Card = ({ children, style = {}, onClick }) => (
  <div onClick={onClick} style={{ background: DS.white, borderRadius: "18px", padding: "18px 20px", boxShadow: "0 4px 16px rgba(0,0,0,0.07)", cursor: onClick ? "pointer" : "default", ...style }}>
    {children}
  </div>
);

const Tag = ({ children, color = DS.pink, bg = DS.mintDark }) => (
  <span style={{ background: bg, color, fontSize: "11px", padding: "4px 10px", borderRadius: "20px", fontWeight: "600" }}>{children}</span>
);

// ─── Splash ─────────────────────────────────────────────────────────────────
function Splash({ onDone }) {
  useEffect(() => { const t = setTimeout(onDone, 2500); return () => clearTimeout(t); }, []);
  return (
    <div style={{ minHeight: "100vh", background: DS.pinkBg, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
      <div style={{ fontSize: "80px", marginBottom: "16px", animation: "pop 0.6s ease" }}>🌸</div>
      <h1 style={{ color: "white", fontSize: "42px", fontWeight: "bold", margin: "0 0 8px", letterSpacing: "3px" }}>SAATH</h1>
      <p style={{ color: "rgba(255,255,255,0.85)", fontSize: "15px", fontStyle: "italic" }}>for her wellness... for his awareness</p>
      <style>{`@keyframes pop{from{transform:scale(0.3);opacity:0}to{transform:scale(1);opacity:1}} @keyframes spin{to{transform:rotate(360deg)}} @keyframes bounce{0%,60%,100%{transform:translateY(0)}30%{transform:translateY(-6px)}}`}</style>
    </div>
  );
}

// ─── Login ──────────────────────────────────────────────────────────────────
function Login({ onLogin }) {
  const [name, setName] = useState(""); const [age, setAge] = useState(""); const [error, setError] = useState("");
  const handle = () => { if (!name.trim()) { setError("Please enter your name."); return; } onLogin({ name: name.trim(), age: age.trim() }); };
  return (
    <div style={{ minHeight: "100vh", background: DS.mint, fontFamily: "'Trebuchet MS', sans-serif", maxWidth: "420px", margin: "0 auto" }}>
      <div style={{ background: DS.pinkBg, padding: "52px 24px 56px", borderRadius: "0 0 48px 48px", textAlign: "center" }}>
        <div style={{ fontSize: "56px", marginBottom: "12px" }}>🌸</div>
        <h1 style={{ color: "white", fontSize: "32px", fontWeight: "bold", margin: "0 0 6px", letterSpacing: "2px" }}>SAATH</h1>
        <p style={{ color: "rgba(255,255,255,0.85)", fontSize: "13px", fontStyle: "italic", margin: 0 }}>for her wellness... for his awareness</p>
      </div>
      <div style={{ padding: "36px 24px" }}>
        <h2 style={{ fontSize: "22px", color: DS.textDark, fontWeight: "bold", margin: "0 0 6px" }}>Welcome! 👋</h2>
        <p style={{ color: DS.textGray, fontSize: "14px", margin: "0 0 28px", lineHeight: 1.6 }}>Let's get to know you before we begin.</p>
        <div style={{ marginBottom: "16px" }}>
          <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: DS.textDark, marginBottom: "8px" }}>Your Name *</label>
          <input type="text" placeholder="e.g. Sharayu" value={name} onChange={e => { setName(e.target.value); setError(""); }} style={{ width: "100%", padding: "14px 16px", background: DS.mintDark, border: `2px solid ${error ? "#C62828" : "transparent"}`, borderRadius: "14px", fontSize: "15px", color: DS.textDark, outline: "none", boxSizing: "border-box" }} onFocus={e => e.target.style.borderColor = DS.pink} onBlur={e => e.target.style.borderColor = error ? "#C62828" : "transparent"} />
          {error && <p style={{ color: "#C62828", fontSize: "12px", margin: "6px 0 0" }}>{error}</p>}
        </div>
        <div style={{ marginBottom: "28px" }}>
          <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: DS.textDark, marginBottom: "8px" }}>Your Age <span style={{ color: DS.textGray, fontWeight: "normal" }}>(optional)</span></label>
          <input type="number" placeholder="e.g. 22" value={age} onChange={e => setAge(e.target.value)} style={{ width: "100%", padding: "14px 16px", background: DS.mintDark, border: "2px solid transparent", borderRadius: "14px", fontSize: "15px", color: DS.textDark, outline: "none", boxSizing: "border-box" }} onFocus={e => e.target.style.borderColor = DS.pink} onBlur={e => e.target.style.borderColor = "transparent"} />
        </div>
        <PinkBtn onClick={handle}>Get Started 🌸</PinkBtn>
        <p style={{ color: DS.textGray, fontSize: "12px", textAlign: "center", marginTop: "16px" }}>Your data stays private and is never shared.</p>
      </div>
    </div>
  );
}

// ─── Dashboard constants ─────────────────────────────────────────────────────
const getLast7Days = () => Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (6 - i)); return { label: d.toLocaleDateString("en-IN", { weekday: "short" }).slice(0, 2), date: d.getDate(), isToday: i === 6 }; });
const TIPS = [{ tip: "Drink at least 2L of water today 💧", color: DS.blue }, { tip: "Try a 10 min walk after lunch 🚶‍♀️", color: DS.green }, { tip: "Avoid sugar & processed foods today 🚫", color: DS.orange }, { tip: "Get 7-8 hours of sleep tonight 🌙", color: DS.purple }];

// ─── AI Agent Screen ────────────────────────────────────────────────────────
const AGENT_QUICK = ["How am I doing based on my logs?", "What patterns do you see in my symptoms?", "What should I focus on this week?", "Am I at risk for PCOS?", "Give me diet tips based on my health"];

function AgentScreen({ navigate, user, logs, detectionHistory }) {
  const [msgs, setMsgs] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [initializing, setInitializing] = useState(true);
  const chatEnd = useRef(null);
  const systemPrompt = buildAgentContext(user, logs, detectionHistory);

  useEffect(() => {
    const init = async () => {
      setInitializing(true);
      const saved = await Storage.get("agent-chat-history");
      if (saved?.length > 0) {
        setMsgs(saved);
      } else {
        const welcome = { role: "assistant", text: `Hi ${user?.name || "there"}! 🌸 I'm your SAATH AI Agent. I have access to all your health data — ${logs?.length || 0} symptom logs${detectionHistory?.length > 0 ? ` and your latest detection result (${detectionHistory[0].risk})` : ""}. How can I help you today?` };
        setMsgs([welcome]);
      }
      setInitializing(false);
    };
    init();
  }, []);

  useEffect(() => { chatEnd.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs]);

  const sendMsg = async (text) => {
    const t = text || input.trim(); if (!t || loading) return;
    setInput("");
    const newMsgs = [...msgs, { role: "user", text: t }];
    setMsgs(newMsgs);
    setLoading(true);
    try {
      const history = newMsgs.slice(-10).filter((m, i) => i < newMsgs.length - 1).map(m => ({ role: m.role, content: m.text }));
      const reply = await callAI(systemPrompt, t, history);
      const updated = [...newMsgs, { role: "assistant", text: reply }];
      setMsgs(updated);
      await Storage.set("agent-chat-history", updated.slice(-20));
    } catch {
      setMsgs(p => [...p, { role: "assistant", text: "Something went wrong. Please try again." }]);
    }
    setLoading(false);
  };

  const clearHistory = async () => {
    await Storage.set("agent-chat-history", []);
    setMsgs([{ role: "assistant", text: `Chat cleared! Hi ${user?.name || "there"} 🌸 How can I help you today?` }]);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100vh", fontFamily: "'Trebuchet MS', sans-serif", maxWidth: "420px", margin: "0 auto" }}>
      {/* Header */}
      <div style={{ background: DS.pinkBg, padding: "24px 20px 28px", borderRadius: "0 0 28px 28px", flexShrink: 0 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
          <button onClick={() => navigate("home")} style={{ background: "rgba(255,255,255,0.2)", border: "none", borderRadius: "50%", width: "36px", height: "36px", color: "white", fontSize: "16px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>←</button>
          <div style={{ textAlign: "center" }}>
            <div style={{ color: "white", fontWeight: "bold", fontSize: "16px" }}>SAATH AI Agent</div>
            <div style={{ color: "rgba(255,255,255,0.75)", fontSize: "11px" }}>Knows your full health history</div>
          </div>
          <button onClick={clearHistory} style={{ background: "rgba(255,255,255,0.2)", border: "none", borderRadius: "50%", width: "36px", height: "36px", color: "white", fontSize: "14px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }} title="Clear chat">🗑️</button>
        </div>
        {/* Context pills */}
        <div style={{ display: "flex", gap: "8px", justifyContent: "center", flexWrap: "wrap" }}>
          <span style={{ background: "rgba(255,255,255,0.2)", color: "white", fontSize: "11px", padding: "3px 10px", borderRadius: "20px" }}>📝 {logs?.length || 0} logs</span>
          {detectionHistory?.length > 0 && <span style={{ background: "rgba(255,255,255,0.2)", color: "white", fontSize: "11px", padding: "3px 10px", borderRadius: "20px" }}>📊 {detectionHistory[0].risk}</span>}
          <span style={{ background: "rgba(255,255,255,0.2)", color: "white", fontSize: "11px", padding: "3px 10px", borderRadius: "20px" }}>🔄 Memory on</span>
        </div>
      </div>

      {/* Quick Questions */}
      <div style={{ padding: "12px 16px 0", flexShrink: 0 }}>
        <div style={{ display: "flex", gap: "8px", overflowX: "auto", paddingBottom: "8px" }}>
          {AGENT_QUICK.map((q, i) => <div key={i} onClick={() => sendMsg(q)} style={{ background: DS.white, border: `1px solid ${DS.mintDark}`, borderRadius: "50px", padding: "7px 14px", cursor: "pointer", fontSize: "12px", color: DS.pink, fontWeight: "600", whiteSpace: "nowrap", flexShrink: 0, boxShadow: "0 2px 6px rgba(0,0,0,0.05)" }}>{q}</div>)}
        </div>
      </div>

      {/* Messages */}
      <div style={{ flex: 1, overflowY: "auto", padding: "12px 16px", display: "flex", flexDirection: "column", gap: "12px" }}>
        {initializing ? <Spinner /> : msgs.map((m, i) => (
          <div key={i} style={{ display: "flex", justifyContent: m.role === "user" ? "flex-end" : "flex-start", alignItems: "flex-end", gap: "8px" }}>
            {m.role === "assistant" && <div style={{ width: "30px", height: "30px", borderRadius: "50%", background: DS.pinkBg, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "16px", flexShrink: 0 }}>🌸</div>}
            <div style={{ maxWidth: "78%", padding: "12px 14px", borderRadius: m.role === "user" ? "18px 18px 4px 18px" : "18px 18px 18px 4px", background: m.role === "user" ? DS.pinkBg : DS.white, color: m.role === "user" ? "white" : DS.textDark, fontSize: "13px", lineHeight: 1.7, boxShadow: "0 2px 8px rgba(0,0,0,0.08)", whiteSpace: "pre-wrap" }}>{m.text}</div>
          </div>
        ))}
        {loading && <div style={{ display: "flex", alignItems: "flex-end", gap: "8px" }}>
          <div style={{ width: "30px", height: "30px", borderRadius: "50%", background: DS.pinkBg, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "16px" }}>🌸</div>
          <div style={{ padding: "12px 14px", borderRadius: "18px 18px 18px 4px", background: DS.white, boxShadow: "0 2px 8px rgba(0,0,0,0.08)" }}>
            <div style={{ display: "flex", gap: "4px" }}>{[0,1,2].map(i => <div key={i} style={{ width: "7px", height: "7px", borderRadius: "50%", background: DS.pink, animation: `bounce 1s ${i*0.2}s infinite` }} />)}</div>
          </div>
        </div>}
        <div ref={chatEnd} />
      </div>

      {/* Input */}
      <div style={{ padding: "12px 16px 20px", flexShrink: 0, background: DS.mint, borderTop: `1px solid ${DS.mintDark}` }}>
        <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
          <input value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === "Enter" && sendMsg()} placeholder="Ask your SAATH agent..." style={{ flex: 1, padding: "13px 16px", background: DS.white, border: `2px solid ${DS.mintDark}`, borderRadius: "50px", fontSize: "14px", color: DS.textDark, outline: "none" }} onFocus={e => e.target.style.borderColor = DS.pink} onBlur={e => e.target.style.borderColor = DS.mintDark} />
          <button onClick={() => sendMsg()} style={{ width: "46px", height: "46px", borderRadius: "50%", background: DS.pinkBg, border: "none", cursor: "pointer", fontSize: "18px", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 4px 12px rgba(216,27,122,0.35)", flexShrink: 0 }}>→</button>
        </div>
      </div>
    </div>
  );
}

// ─── Early Detection ────────────────────────────────────────────────────────
const ED_SYMPTOMS = [
  { id: "irregular_periods", label: "Irregular Periods", icon: "🗓️" }, { id: "weight_gain", label: "Weight Gain", icon: "⚖️" },
  { id: "acne", label: "Acne / Oily Skin", icon: "🌿" }, { id: "hair_loss", label: "Hair Loss", icon: "💆" },
  { id: "facial_hair", label: "Excess Facial Hair", icon: "✨" }, { id: "fatigue", label: "Fatigue", icon: "😴" },
  { id: "mood_swings", label: "Mood Swings", icon: "🌊" }, { id: "pelvic_pain", label: "Pelvic Pain", icon: "💫" },
  { id: "bloating", label: "Bloating", icon: "🫧" }, { id: "dark_patches", label: "Dark Skin Patches", icon: "🍂" },
  { id: "sleep_issues", label: "Sleep Problems", icon: "🌙" }, { id: "headaches", label: "Headaches", icon: "⚡" },
];
const getEDRisk = n => n <= 2 ? { level: "Low Risk", color: DS.green, emoji: "💚", desc: "You show minimal signs. Keep monitoring your health regularly." } : n <= 5 ? { level: "Moderate Risk", color: DS.orange, emoji: "🧡", desc: "You show some signs. Consider consulting a doctor soon." } : { level: "High Risk", color: "#C62828", emoji: "❤️", desc: "You show several signs. We strongly recommend seeing a gynecologist." };

function EarlyDetection({ navigate, user, detectionHistory, onSaveDetection }) {
  const [step, setStep] = useState(1);
  const [name, setName] = useState(user?.name || ""); const [age, setAge] = useState(user?.age || ""); const [cycle, setCycle] = useState("");
  const [selected, setSelected] = useState([]); const [aiRes, setAiRes] = useState(""); const [loading, setLoading] = useState(false);
  const toggle = id => setSelected(p => p.includes(id) ? p.filter(s => s !== id) : [...p, id]);
  const risk = getEDRisk(selected.length);

  const analyse = async () => {
    setLoading(true); setStep(3);
    const labels = ED_SYMPTOMS.filter(s => selected.includes(s.id)).map(s => s.label);
    const entry = { date: new Date().toLocaleDateString("en-IN"), risk: risk.level, symptoms: labels, count: selected.length };
    await onSaveDetection(entry);
    const prompt = buildAgentContext(user, [], detectionHistory);
    try {
      const reply = await callAI(prompt, `User: ${name||"there"}, Age: ${age||"unknown"}, Cycle: ${cycle||"unknown"} days. Symptoms: ${labels.join(", ")}. Risk: ${risk.level}. Give warm personalized analysis with next steps.`);
      setAiRes(reply);
    } catch { setAiRes("Something went wrong. Please try again."); }
    setLoading(false);
  };

  const reset = () => { setStep(1); setSelected([]); setAge(user?.age || ""); setCycle(""); setAiRes(""); };

  return (
    <div style={{ minHeight: "100vh", background: DS.mint, fontFamily: "'Trebuchet MS', sans-serif", maxWidth: "420px", margin: "0 auto" }}>
      <div style={{ background: DS.pinkBg, padding: "28px 24px 36px", borderRadius: "0 0 36px 36px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
          {step > 1 ? <button onClick={() => setStep(step-1)} style={{ background: "rgba(255,255,255,0.2)", border: "none", borderRadius: "50%", width: "38px", height: "38px", color: "white", fontSize: "18px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>←</button>
            : <button onClick={() => navigate("home")} style={{ background: "rgba(255,255,255,0.2)", border: "none", borderRadius: "50%", width: "38px", height: "38px", color: "white", fontSize: "18px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>←</button>}
          <span style={{ color: "white", fontWeight: "bold", fontSize: "18px" }}>Early Detection Test</span>
          <div style={{ width: "38px" }} />
        </div>
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
            <span style={{ color: "rgba(255,255,255,0.85)", fontSize: "12px" }}>Progress</span>
            <span style={{ background: "#1A1A1A", color: "white", fontSize: "11px", padding: "3px 10px", borderRadius: "20px", fontWeight: "600" }}>{Math.round((step/3)*100)}%</span>
          </div>
          <div style={{ height: "8px", background: "rgba(255,255,255,0.25)", borderRadius: "10px", overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${(step/3)*100}%`, background: "white", borderRadius: "10px", transition: "width 0.5s ease" }} />
          </div>
        </div>
      </div>

      <div style={{ padding: "24px 20px" }}>
        {step === 1 && <div>
          <h2 style={{ fontSize: "22px", color: DS.textDark, margin: "0 0 6px", fontWeight: "bold" }}>Hi {user?.name || "there"}! 🌸</h2>
          <p style={{ color: DS.textGray, fontSize: "14px", margin: "0 0 24px" }}>Confirm your details below.</p>
          {[{ label: "Your Name", placeholder: "e.g. Sharayu", value: name, set: setName, type: "text" },
            { label: "Your Age", placeholder: "e.g. 22", value: age, set: setAge, type: "number" },
            { label: "Average Cycle Length (days)", placeholder: "e.g. 28", value: cycle, set: setCycle, type: "number" }].map(f => (
            <div key={f.label} style={{ marginBottom: "16px" }}>
              <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: DS.textDark, marginBottom: "8px" }}>{f.label}</label>
              <input type={f.type} placeholder={f.placeholder} value={f.value} onChange={e => f.set(e.target.value)} style={{ width: "100%", padding: "14px 16px", background: DS.mintDark, border: "2px solid transparent", borderRadius: "14px", fontSize: "15px", color: DS.textDark, outline: "none", boxSizing: "border-box" }} onFocus={e => e.target.style.borderColor = DS.pink} onBlur={e => e.target.style.borderColor = "transparent"} />
            </div>
          ))}
          <PinkBtn onClick={() => setStep(2)}>Next →</PinkBtn>
        </div>}

        {step === 2 && <div>
          <h2 style={{ fontSize: "20px", color: DS.textDark, margin: "0 0 4px", fontWeight: "bold" }}>Select Your Symptoms</h2>
          <p style={{ color: DS.textGray, fontSize: "13px", margin: "0 0 18px" }}>Choose all that apply — <strong style={{ color: DS.pink }}>{selected.length} selected</strong></p>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "22px" }}>
            {ED_SYMPTOMS.map(s => { const on = selected.includes(s.id); return <div key={s.id} onClick={() => toggle(s.id)} style={{ padding: "14px 10px", textAlign: "center", cursor: "pointer", background: on ? DS.pink : DS.white, borderRadius: "16px", border: `2px solid ${on ? DS.pinkDark : DS.mintDark}`, boxShadow: on ? "0 4px 14px rgba(216,27,122,0.25)" : "0 2px 6px rgba(0,0,0,0.04)", transition: "all 0.2s" }}>
              <div style={{ fontSize: "22px", marginBottom: "6px" }}>{s.icon}</div>
              <div style={{ fontSize: "11px", fontWeight: "600", color: on ? "white" : DS.textDark, lineHeight: 1.3 }}>{s.label}</div>
              {on && <div style={{ marginTop: "4px", fontSize: "12px", color: "white" }}>✓</div>}
            </div>; })}
          </div>
          <PinkBtn onClick={analyse} disabled={selected.length === 0}>Analyse Now ✨</PinkBtn>
        </div>}

        {step === 3 && <div>
          <h2 style={{ fontSize: "20px", color: DS.textDark, margin: "0 0 4px", fontWeight: "bold" }}>Your Results {risk.emoji}</h2>
          <p style={{ color: DS.textGray, fontSize: "13px", margin: "0 0 18px" }}>Based on {selected.length} out of 12 symptoms</p>
          <Card style={{ marginBottom: "14px", borderLeft: `5px solid ${risk.color}` }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
              <div><div style={{ fontSize: "12px", color: DS.textGray, marginBottom: "4px" }}>Risk Level</div><div style={{ fontSize: "22px", fontWeight: "bold", color: risk.color }}>{risk.level}</div></div>
              <div style={{ width: "60px", height: "60px", borderRadius: "50%", border: `4px solid ${risk.color}`, background: `${risk.color}12`, display: "flex", alignItems: "center", justifyContent: "center" }}><span style={{ fontSize: "20px", fontWeight: "bold", color: risk.color }}>{selected.length}</span></div>
            </div>
            <div style={{ height: "7px", background: DS.mintDark, borderRadius: "10px", overflow: "hidden", marginBottom: "12px" }}>
              <div style={{ height: "100%", width: `${Math.min((selected.length/12)*100,100)}%`, background: `linear-gradient(90deg, ${DS.pink}, ${risk.color})`, borderRadius: "10px" }} />
            </div>
            <p style={{ color: DS.textGray, fontSize: "13px", margin: 0, lineHeight: 1.6 }}>{risk.desc}</p>
          </Card>

          <Card style={{ marginBottom: "14px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "12px" }}>
              <div style={{ width: "38px", height: "38px", borderRadius: "50%", background: DS.pinkBg, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "18px" }}>🌸</div>
              <div><div style={{ fontWeight: "bold", color: DS.pink, fontSize: "14px" }}>SAATH AI Agent</div><div style={{ fontSize: "11px", color: DS.textGray }}>Personalised Analysis</div></div>
            </div>
            {loading ? <Spinner /> : <p style={{ color: DS.textDark, lineHeight: 1.8, fontSize: "13px", margin: 0, whiteSpace: "pre-wrap" }}>{aiRes}</p>}
          </Card>

          <div style={{ background: "#FFF8E1", borderRadius: "14px", padding: "12px 14px", marginBottom: "16px", border: "1px solid #FFE082" }}>
            <p style={{ color: "#795548", fontSize: "12px", margin: 0, lineHeight: 1.6 }}>⚠️ Not a medical diagnosis. Please consult a certified gynecologist.</p>
          </div>

          {detectionHistory?.length > 1 && <Card style={{ marginBottom: "16px" }}>
            <div style={{ fontSize: "13px", fontWeight: "bold", color: DS.textDark, marginBottom: "10px" }}>Previous Results</div>
            {detectionHistory.slice(1, 4).map((d, i) => <div key={i} style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", borderTop: i > 0 ? `1px solid ${DS.mintDark}` : "none" }}>
              <span style={{ fontSize: "12px", color: DS.textGray }}>{d.date}</span>
              <span style={{ fontSize: "12px", fontWeight: "600", color: d.risk.includes("Low") ? DS.green : d.risk.includes("Moderate") ? DS.orange : "#C62828" }}>{d.risk}</span>
            </div>)}
          </Card>}

          <PinkBtn onClick={reset}>Start Again 🔄</PinkBtn>
        </div>}
      </div>
    </div>
  );
}

// ─── Symptom Tracker ────────────────────────────────────────────────────────
const ST_SYMPTOMS = [
  { id: "cramps", label: "Cramps", icon: "💫" }, { id: "bloating", label: "Bloating", icon: "🫧" },
  { id: "mood_swings", label: "Mood Swings", icon: "🌊" }, { id: "fatigue", label: "Fatigue", icon: "😴" },
  { id: "headache", label: "Headache", icon: "⚡" }, { id: "acne", label: "Acne", icon: "🌿" },
  { id: "hair_loss", label: "Hair Loss", icon: "💆" }, { id: "weight_gain", label: "Weight Gain", icon: "⚖️" },
  { id: "sleep_issues", label: "Sleep Issues", icon: "🌙" }, { id: "anxiety", label: "Anxiety", icon: "🧠" },
  { id: "back_pain", label: "Back Pain", icon: "🔥" }, { id: "nausea", label: "Nausea", icon: "🤢" },
];
const MOODS = [{ id: "happy", label: "Happy", emoji: "😊" }, { id: "calm", label: "Calm", emoji: "😌" }, { id: "tired", label: "Tired", emoji: "😔" }, { id: "anxious", label: "Anxious", emoji: "😰" }, { id: "sad", label: "Sad", emoji: "😢" }, { id: "angry", label: "Angry", emoji: "😠" }];
const FLOW = [{ id: "none", label: "None" }, { id: "light", label: "Light" }, { id: "medium", label: "Medium" }, { id: "heavy", label: "Heavy" }];

function SymptomTracker({ navigate, user, logs, onSaveLog }) {
  const [subview, setSubview] = useState("home");
  const [sel, setSel] = useState([]); const [mood, setMood] = useState(null);
  const [flow, setFlow] = useState(null); const [pain, setPain] = useState(null);
  const [notes, setNotes] = useState(""); const [saved, setSaved] = useState(false);
  const [aiRes, setAiRes] = useState(""); const [loadingAI, setLoadingAI] = useState(false);
  const toggleS = id => setSel(p => p.includes(id) ? p.filter(s => s !== id) : [...p, id]);
  const resetForm = () => { setSel([]); setMood(null); setFlow(null); setPain(null); setNotes(""); };
  const days = getLast7Days();
  const today_fmt = new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });

  const saveLog = async () => {
    const entry = { date: today_fmt, symptoms: sel, mood, flow, pain, notes, timestamp: Date.now() };
    await onSaveLog(entry);
    setSaved(true); setTimeout(() => { setSaved(false); setSubview("home"); resetForm(); }, 1500);
  };

  const getAI = async () => {
    if (!logs?.length) return; setLoadingAI(true); setSubview("ai");
    const prompt = buildAgentContext(user, logs, []);
    const summary = logs.slice(0,7).map((l,i) => `Day ${i+1} (${l.date}): Symptoms: ${l.symptoms?.join(",")||"none"}, Mood: ${l.mood||"-"}, Flow: ${l.flow||"-"}, Pain: ${l.pain||"-"}/10`).join("\n");
    try {
      const reply = await callAI(prompt, `Analyse my recent symptom logs:\n${summary}\nGive pattern insights and 2-3 actionable tips.`);
      setAiRes(reply);
    } catch { setAiRes("Something went wrong."); }
    setLoadingAI(false);
  };

  return (
    <div style={{ minHeight: "100vh", background: DS.mint, fontFamily: "'Trebuchet MS', sans-serif", maxWidth: "420px", margin: "0 auto" }}>
      <div style={{ background: DS.pinkBg, padding: "28px 24px 36px", borderRadius: "0 0 36px 36px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: subview === "home" ? "18px" : 0 }}>
          {subview !== "home" ? <button onClick={() => { setSubview("home"); resetForm(); }} style={{ background: "rgba(255,255,255,0.2)", border: "none", borderRadius: "50%", width: "38px", height: "38px", color: "white", fontSize: "18px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>←</button>
            : <button onClick={() => navigate("home")} style={{ background: "rgba(255,255,255,0.2)", border: "none", borderRadius: "50%", width: "38px", height: "38px", color: "white", fontSize: "18px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>←</button>}
          <span style={{ color: "white", fontWeight: "bold", fontSize: "18px" }}>{subview === "home" ? "Symptom Tracker" : subview === "log" ? "Log Today" : subview === "history" ? "History" : "AI Insights"}</span>
          <div style={{ width: "38px" }} />
        </div>
        {subview === "home" && <div style={{ display: "flex", justifyContent: "space-between" }}>
          {days.map(d => <div key={d.date} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "6px" }}>
            <span style={{ color: "rgba(255,255,255,0.7)", fontSize: "11px" }}>{d.label}</span>
            <div style={{ width: "32px", height: "32px", borderRadius: "50%", background: d.isToday ? "white" : "rgba(255,255,255,0.15)", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: d.isToday ? "bold" : "normal", color: d.isToday ? DS.pink : "white", fontSize: "13px" }}>{d.date}</div>
          </div>)}
        </div>}
      </div>

      <div style={{ padding: "24px 20px" }}>
        {subview === "home" && <div>
          <p style={{ color: DS.textGray, fontSize: "13px", margin: "0 0 4px" }}>{today_fmt}</p>
          <h2 style={{ fontSize: "20px", color: DS.textDark, margin: "0 0 18px", fontWeight: "bold" }}>How are you feeling? 🌸</h2>
          <div style={{ fontSize: "12px", color: DS.textGray, marginBottom: "16px" }}>Total logs saved: <strong style={{ color: DS.pink }}>{logs?.length || 0}</strong></div>
          {[{ label: "Log Today's Symptoms", sub: "Track how you feel today", icon: "📝", action: () => setSubview("log"), pink: true },
            { label: "AI Insights", sub: logs?.length > 0 ? "See patterns in your logs" : "Log symptoms first", icon: "🌸", action: () => logs?.length > 0 && getAI(), pink: false, dim: !logs?.length },
            { label: "View History", sub: `${logs?.length || 0} entries saved`, icon: "📊", action: () => setSubview("history"), pink: false }].map((c,i) => (
            <div key={i} onClick={c.action} style={{ background: c.pink ? DS.pinkBg : DS.white, borderRadius: "18px", padding: "18px 22px", cursor: c.dim ? "not-allowed" : "pointer", marginBottom: "12px", display: "flex", justifyContent: "space-between", alignItems: "center", boxShadow: c.pink ? "0 8px 24px rgba(216,27,122,0.3)" : "0 4px 14px rgba(0,0,0,0.07)", opacity: c.dim ? 0.5 : 1 }}>
              <div><div style={{ color: c.pink ? "white" : DS.pink, fontWeight: "bold", fontSize: "15px", marginBottom: "3px" }}>{c.label}</div><div style={{ color: c.pink ? "rgba(255,255,255,0.8)" : DS.textGray, fontSize: "12px" }}>{c.sub}</div></div>
              <span style={{ fontSize: "26px" }}>{c.icon}</span>
            </div>
          ))}
          {logs?.[0] && <div>
            <h3 style={{ fontSize: "14px", color: DS.textDark, fontWeight: "bold", marginBottom: "10px" }}>Last Entry</h3>
            <Card style={{ borderLeft: `4px solid ${DS.pink}` }}>
              <div style={{ fontSize: "12px", color: DS.textGray, marginBottom: "8px" }}>{logs[0].date}</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                {logs[0].symptoms?.length > 0 ? logs[0].symptoms.map(s => <Tag key={s}>{s}</Tag>) : <span style={{ color: DS.textGray, fontSize: "12px" }}>No symptoms</span>}
              </div>
            </Card>
          </div>}
        </div>}

        {subview === "log" && <div>
          {saved ? <div style={{ textAlign: "center", padding: "60px 20px" }}><div style={{ fontSize: "60px", marginBottom: "14px" }}>✅</div><h2 style={{ color: DS.pink }}>Saved! 🌸</h2></div> : <div>
            <div style={{ marginBottom: "22px" }}>
              <h3 style={{ fontSize: "14px", color: DS.textDark, fontWeight: "bold", marginBottom: "12px" }}>Mood</h3>
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                {MOODS.map(m => <div key={m.id} onClick={() => setMood(m.id)} style={{ padding: "8px 12px", borderRadius: "50px", cursor: "pointer", background: mood === m.id ? DS.pink : DS.white, border: `2px solid ${mood === m.id ? DS.pinkDark : DS.mintDark}`, color: mood === m.id ? "white" : DS.textDark, fontSize: "12px", fontWeight: "600", transition: "all 0.2s" }}>{m.emoji} {m.label}</div>)}
              </div>
            </div>
            <div style={{ marginBottom: "22px" }}>
              <h3 style={{ fontSize: "14px", color: DS.textDark, fontWeight: "bold", marginBottom: "12px" }}>Flow Level</h3>
              <div style={{ display: "flex", gap: "8px" }}>
                {FLOW.map(f => <div key={f.id} onClick={() => setFlow(f.id)} style={{ flex: 1, padding: "11px", borderRadius: "14px", cursor: "pointer", textAlign: "center", fontSize: "12px", fontWeight: "600", background: flow === f.id ? DS.pink : DS.white, border: `2px solid ${flow === f.id ? DS.pinkDark : DS.mintDark}`, color: flow === f.id ? "white" : DS.textDark, transition: "all 0.2s" }}>{f.label}</div>)}
              </div>
            </div>
            <div style={{ marginBottom: "22px" }}>
              <h3 style={{ fontSize: "14px", color: DS.textDark, fontWeight: "bold", marginBottom: "6px" }}>Pain Level</h3>
              <p style={{ color: DS.textGray, fontSize: "12px", marginBottom: "10px" }}>{pain ? `${pain}/10 — ${pain <= 3 ? "Mild" : pain <= 6 ? "Moderate" : "Severe"}` : "Tap to select"}</p>
              <div style={{ display: "flex", gap: "4px" }}>
                {[1,2,3,4,5,6,7,8,9,10].map(p => <div key={p} onClick={() => setPain(p)} style={{ flex: 1, height: "34px", borderRadius: "8px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "11px", fontWeight: "bold", background: pain === p ? DS.pink : pain && p <= pain ? `${DS.pink}40` : DS.mintDark, color: pain === p ? "white" : DS.textDark, transition: "all 0.15s" }}>{p}</div>)}
              </div>
            </div>
            <div style={{ marginBottom: "22px" }}>
              <h3 style={{ fontSize: "14px", color: DS.textDark, fontWeight: "bold", marginBottom: "12px" }}>Symptoms — <span style={{ color: DS.pink }}>{sel.length}</span></h3>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "8px" }}>
                {ST_SYMPTOMS.map(s => { const on = sel.includes(s.id); return <div key={s.id} onClick={() => toggleS(s.id)} style={{ padding: "12px 6px", textAlign: "center", cursor: "pointer", background: on ? DS.pink : DS.white, borderRadius: "12px", border: `2px solid ${on ? DS.pinkDark : DS.mintDark}`, transition: "all 0.2s" }}><div style={{ fontSize: "18px", marginBottom: "4px" }}>{s.icon}</div><div style={{ fontSize: "10px", fontWeight: "600", color: on ? "white" : DS.textDark, lineHeight: 1.3 }}>{s.label}</div></div>; })}
              </div>
            </div>
            <div style={{ marginBottom: "22px" }}>
              <h3 style={{ fontSize: "14px", color: DS.textDark, fontWeight: "bold", marginBottom: "8px" }}>Notes</h3>
              <textarea placeholder="Anything else..." value={notes} onChange={e => setNotes(e.target.value)} rows={3} style={{ width: "100%", padding: "12px 14px", background: DS.mintDark, border: "2px solid transparent", borderRadius: "14px", fontSize: "13px", color: DS.textDark, outline: "none", resize: "none", boxSizing: "border-box", fontFamily: "'Trebuchet MS', sans-serif" }} onFocus={e => e.target.style.borderColor = DS.pink} onBlur={e => e.target.style.borderColor = "transparent"} />
            </div>
            <PinkBtn onClick={saveLog}>Save Log 💾</PinkBtn>
          </div>}
        </div>}

        {subview === "history" && <div>
          <h2 style={{ fontSize: "18px", color: DS.textDark, margin: "0 0 16px", fontWeight: "bold" }}>Log History ({logs?.length || 0} entries)</h2>
          {!logs?.length ? <div style={{ textAlign: "center", padding: "50px 20px" }}><div style={{ fontSize: "48px", marginBottom: "12px" }}>📭</div><p style={{ color: DS.textGray }}>No logs yet. Start tracking today!</p></div>
            : <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {logs.map((log, i) => <Card key={i} style={{ borderLeft: `4px solid ${DS.pink}` }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                  <span style={{ fontSize: "12px", fontWeight: "600", color: DS.textDark }}>{log.date}</span>
                  {log.mood && <span style={{ fontSize: "16px" }}>{MOODS.find(m => m.id === log.mood)?.emoji}</span>}
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "5px", marginBottom: "6px" }}>
                  {log.symptoms?.length > 0 ? log.symptoms.map(s => <Tag key={s}>{s}</Tag>) : <span style={{ color: DS.textGray, fontSize: "11px" }}>No symptoms</span>}
                </div>
                <div style={{ display: "flex", gap: "12px" }}>
                  {log.flow && <span style={{ fontSize: "11px", color: DS.textGray }}>Flow: <strong>{log.flow}</strong></span>}
                  {log.pain && <span style={{ fontSize: "11px", color: DS.textGray }}>Pain: <strong>{log.pain}/10</strong></span>}
                </div>
                {log.notes && <p style={{ margin: "6px 0 0", fontSize: "11px", color: DS.textGray, fontStyle: "italic" }}>"{log.notes}"</p>}
              </Card>)}
            </div>}
        </div>}

        {subview === "ai" && <div>
          <h2 style={{ fontSize: "18px", color: DS.textDark, margin: "0 0 16px", fontWeight: "bold" }}>AI Insights 🌸</h2>
          <Card>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "12px" }}>
              <div style={{ width: "38px", height: "38px", borderRadius: "50%", background: DS.pinkBg, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "18px" }}>🌸</div>
              <div><div style={{ fontWeight: "bold", color: DS.pink, fontSize: "14px" }}>SAATH AI Agent</div><div style={{ fontSize: "11px", color: DS.textGray }}>Pattern Analysis from {logs?.length} logs</div></div>
            </div>
            {loadingAI ? <Spinner /> : <p style={{ color: DS.textDark, lineHeight: 1.8, fontSize: "13px", margin: 0, whiteSpace: "pre-wrap" }}>{aiRes}</p>}
          </Card>
          <div style={{ background: "#FFF8E1", borderRadius: "14px", padding: "12px 14px", marginTop: "12px", border: "1px solid #FFE082" }}>
            <p style={{ color: "#795548", fontSize: "12px", margin: 0, lineHeight: 1.6 }}>⚠️ For awareness only. Consult a gynecologist for medical advice.</p>
          </div>
        </div>}
      </div>
    </div>
  );
}

// ─── Diet & Lifestyle ───────────────────────────────────────────────────────
const DL_CATS = [{ id: "diet", label: "Diet & Nutrition", icon: "🥗", bg: DS.greenBg }, { id: "fitness", label: "Fitness & Workout", icon: "🏃‍♀️", bg: DS.orangeBg }, { id: "mental", label: "Mental Wellness", icon: "🧠", bg: DS.purpleBg }, { id: "lifestyle", label: "Daily Lifestyle", icon: "🌿", bg: DS.blueBg }];
const DL_GOALS = [{ id: "weight", label: "Manage Weight", icon: "⚖️" }, { id: "hormones", label: "Balance Hormones", icon: "💊" }, { id: "energy", label: "Boost Energy", icon: "⚡" }, { id: "skin", label: "Clear Skin", icon: "✨" }, { id: "cycle", label: "Regulate Cycle", icon: "🗓️" }, { id: "mood", label: "Improve Mood", icon: "😊" }];
const DL_TIPS = {
  diet: [{ title: "Anti-Inflammatory Foods", icon: "🫐", color: DS.green, items: ["Berries, leafy greens, turmeric", "Omega-3 rich fish & flaxseeds", "Avoid processed & sugary foods"] }, { title: "Low Glycemic Diet", icon: "🌾", color: DS.orange, items: ["Choose whole grains over refined", "Eat lentils, beans & legumes", "Pair carbs with protein always"] }, { title: "Hormone Balancing Foods", icon: "🥑", color: DS.purple, items: ["Avocado, nuts & seeds daily", "Cruciferous veggies (broccoli, kale)", "Zinc-rich pumpkin seeds"] }],
  fitness: [{ title: "Recommended Workouts", icon: "🏋️", color: DS.orange, items: ["30 min walking daily", "Strength training 3x/week", "Avoid over-exercising"] }, { title: "Yoga for Hormones", icon: "🧘", color: DS.blue, items: ["Butterfly pose for ovaries", "Child's pose for stress relief", "Cobra pose for adrenals"] }, { title: "Smart Workout Tips", icon: "💡", color: DS.green, items: ["Exercise during follicular phase", "Rest during heavy flow days", "Track energy with your cycle"] }],
  mental: [{ title: "Daily Mood Check-In", icon: "💛", color: DS.orange, items: ["Journal 5 mins each morning", "Rate your mood 1–10 daily", "Identify emotional triggers"] }, { title: "Relaxation Activities", icon: "🌊", color: DS.blue, items: ["4-7-8 breathing technique", "Progressive muscle relaxation", "10 min guided meditation"] }, { title: "Self-Care & Mindfulness", icon: "💗", color: DS.purple, items: ["Set boundaries with energy drains", "Gratitude journaling daily", "Limit screen time before bed"] }],
  lifestyle: [{ title: "Sleep & Recovery", icon: "🌙", color: DS.blue, items: ["Aim for 7–9 hours nightly", "Keep consistent sleep schedule", "Avoid caffeine after 2pm"] }, { title: "Stress Management", icon: "🍃", color: DS.green, items: ["Identify top stress triggers", "Take breaks every 90 minutes", "Spend time in nature weekly"] }, { title: "Daily Habits", icon: "☀️", color: DS.orange, items: ["Drink 2–3L water daily", "Eat meals at consistent times", "Reduce chemical exposure"] }],
};

function DietLifestyle({ navigate, user, logs }) {
  const [subview, setSubview] = useState("home"); const [activeCat, setActiveCat] = useState(null);
  const [selGoals, setSelGoals] = useState([]); const [aiRes, setAiRes] = useState(""); const [loading, setLoading] = useState(false); const [expanded, setExpanded] = useState(null);
  const toggleG = id => setSelGoals(p => p.includes(id) ? p.filter(g => g !== id) : [...p, id]);

  const getAI = async () => {
    if (!selGoals.length) return; setLoading(true); setSubview("ai");
    const labels = DL_GOALS.filter(g => selGoals.includes(g.id)).map(g => g.label);
    const prompt = buildAgentContext(user, logs, []);
    try {
      const reply = await callAI(prompt, `My PCOD/PCOS wellness goals: ${labels.join(", ")}. Based on my health history, give me personalised diet and lifestyle tips.`);
      setAiRes(reply);
    } catch { setAiRes("Something went wrong."); }
    setLoading(false);
  };

  return (
    <div style={{ minHeight: "100vh", background: DS.mint, fontFamily: "'Trebuchet MS', sans-serif", maxWidth: "420px", margin: "0 auto" }}>
      <div style={{ background: DS.pinkBg, padding: "28px 24px 32px", borderRadius: "0 0 36px 36px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          {subview !== "home" ? <button onClick={() => { setSubview("home"); setActiveCat(null); setAiRes(""); }} style={{ background: "rgba(255,255,255,0.2)", border: "none", borderRadius: "50%", width: "38px", height: "38px", color: "white", fontSize: "18px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>←</button>
            : <button onClick={() => navigate("home")} style={{ background: "rgba(255,255,255,0.2)", border: "none", borderRadius: "50%", width: "38px", height: "38px", color: "white", fontSize: "18px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>←</button>}
          <span style={{ color: "white", fontWeight: "bold", fontSize: "18px" }}>{subview === "home" ? "Diet & Lifestyle" : subview === "category" ? activeCat?.label : "AI Personalised Tips"}</span>
          <div style={{ width: "38px" }} />
        </div>
        {subview === "home" && <p style={{ color: "rgba(255,255,255,0.8)", fontSize: "13px", margin: "10px 0 0", textAlign: "center" }}>Nourish your body, balance your hormones 🌸</p>}
      </div>
      <div style={{ padding: "24px 20px" }}>
        {subview === "home" && <div>
          <div style={{ background: DS.pinkBg, borderRadius: "20px", padding: "20px 22px", marginBottom: "22px", boxShadow: "0 8px 24px rgba(216,27,122,0.3)" }}>
            <div style={{ color: "white", fontWeight: "bold", fontSize: "16px", marginBottom: "6px" }}>AI Personalised Tips ✨</div>
            <div style={{ color: "rgba(255,255,255,0.8)", fontSize: "12px", marginBottom: "14px" }}>Based on your health logs + selected goals</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "7px", marginBottom: "14px" }}>
              {DL_GOALS.map(g => { const on = selGoals.includes(g.id); return <div key={g.id} onClick={() => toggleG(g.id)} style={{ padding: "5px 11px", borderRadius: "50px", cursor: "pointer", background: on ? "white" : "rgba(255,255,255,0.2)", color: on ? DS.pink : "white", fontSize: "12px", fontWeight: "600", transition: "all 0.2s" }}>{g.icon} {g.label}</div>; })}
            </div>
            <PinkBtn onClick={getAI} disabled={!selGoals.length} small>Get My Tips →</PinkBtn>
          </div>
          <h3 style={{ fontSize: "15px", color: DS.textDark, fontWeight: "bold", margin: "0 0 12px" }}>Explore by Category</h3>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
            {DL_CATS.map(c => <div key={c.id} onClick={() => { setActiveCat(c); setSubview("category"); }} style={{ background: c.bg, borderRadius: "18px", padding: "20px 14px", cursor: "pointer", boxShadow: "0 6px 18px rgba(0,0,0,0.15)" }}>
              <div style={{ fontSize: "28px", marginBottom: "8px" }}>{c.icon}</div>
              <div style={{ color: "white", fontWeight: "bold", fontSize: "13px" }}>{c.label}</div>
            </div>)}
          </div>
        </div>}

        {subview === "category" && activeCat && <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          {DL_TIPS[activeCat.id]?.map((tip, i) => <div key={i} style={{ background: DS.white, borderRadius: "16px", overflow: "hidden", boxShadow: "0 4px 14px rgba(0,0,0,0.07)", borderLeft: `4px solid ${tip.color}` }}>
            <div onClick={() => setExpanded(expanded === i ? null : i)} style={{ padding: "16px 18px", cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <div style={{ width: "38px", height: "38px", borderRadius: "10px", background: `${tip.color}18`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "18px" }}>{tip.icon}</div>
                <span style={{ fontWeight: "bold", fontSize: "14px", color: DS.textDark }}>{tip.title}</span>
              </div>
              <span style={{ color: DS.textGray }}>{expanded === i ? "↑" : "↓"}</span>
            </div>
            {expanded === i && <div style={{ padding: "0 18px 14px" }}>
              {tip.items.map((item, j) => <div key={j} style={{ display: "flex", gap: "8px", padding: "7px 0", borderTop: j === 0 ? `1px solid ${DS.mintDark}` : "none" }}>
                <div style={{ width: "7px", height: "7px", borderRadius: "50%", background: tip.color, marginTop: "5px", flexShrink: 0 }} />
                <span style={{ color: DS.textDark, fontSize: "13px", lineHeight: 1.6 }}>{item}</span>
              </div>)}
            </div>}
          </div>)}
        </div>}

        {subview === "ai" && <div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "7px", marginBottom: "16px" }}>
            {DL_GOALS.filter(g => selGoals.includes(g.id)).map(g => <Tag key={g.id} color="white" bg={DS.pink}>{g.icon} {g.label}</Tag>)}
          </div>
          <Card style={{ marginBottom: "14px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "12px" }}>
              <div style={{ width: "38px", height: "38px", borderRadius: "50%", background: DS.pinkBg, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "18px" }}>🌸</div>
              <div><div style={{ fontWeight: "bold", color: DS.pink, fontSize: "14px" }}>SAATH AI Agent</div><div style={{ fontSize: "11px", color: DS.textGray }}>Personalised Wellness Tips</div></div>
            </div>
            {loading ? <Spinner /> : <p style={{ color: DS.textDark, lineHeight: 1.8, fontSize: "13px", margin: 0, whiteSpace: "pre-wrap" }}>{aiRes}</p>}
          </Card>
          <div style={{ background: "#FFF8E1", borderRadius: "14px", padding: "12px 14px", border: "1px solid #FFE082" }}><p style={{ color: "#795548", fontSize: "12px", margin: 0, lineHeight: 1.6 }}>⚠️ General wellness tips only. Consult a doctor/nutritionist for a medical plan.</p></div>
        </div>}
      </div>
    </div>
  );
}

// ─── Doctor Consultation ─────────────────────────────────────────────────────
const DOCTORS = [
  { id: 1, name: "Dr. Priya Sharma", spec: "Gynaecologist & PCOS Specialist", exp: "12 years", rating: 4.9, reviews: 312, hospital: "Apollo Women's Clinic", area: "Bandra, Mumbai", fee: "₹800", available: "Today, 4:00 PM", avatar: "👩‍⚕️" },
  { id: 2, name: "Dr. Sneha Kulkarni", spec: "Reproductive Endocrinologist", exp: "9 years", rating: 4.7, reviews: 218, hospital: "Fortis Hiranandani", area: "Powai, Mumbai", fee: "₹1000", available: "Tomorrow, 11:00 AM", avatar: "👩‍⚕️" },
  { id: 3, name: "Dr. Meera Iyer", spec: "Gynaecologist & Infertility Expert", exp: "15 years", rating: 4.8, reviews: 445, hospital: "Kokilaben Hospital", area: "Andheri, Mumbai", fee: "₹1200", available: "Today, 6:30 PM", avatar: "👩‍⚕️" },
  { id: 4, name: "Dr. Ritu Desai", spec: "PCOD & Hormonal Specialist", exp: "7 years", rating: 4.6, reviews: 176, hospital: "Lilavati Hospital", area: "Bandra, Mumbai", fee: "₹700", available: "Wed, 10:00 AM", avatar: "👩‍⚕️" },
];
const SLOTS = ["9:00 AM", "10:30 AM", "12:00 PM", "2:00 PM", "4:00 PM", "6:00 PM"];
const QQ = ["What are the first signs of PCOS?", "Can PCOD be cured completely?", "What diet helps with PCOS?", "How does PCOS affect fertility?"];

function DoctorConsult({ navigate, user, logs }) {
  const [subview, setSubview] = useState("home");
  const [msgs, setMsgs] = useState([{ role: "assistant", text: `Hi ${user?.name || "there"}! 🌸 I'm SAATH AI. Ask me anything about PCOD/PCOS.` }]);
  const [input, setInput] = useState(""); const [loadingChat, setLoadingChat] = useState(false);
  const [selDoc, setSelDoc] = useState(null); const [locInput, setLocInput] = useState(""); const [locUsed, setLocUsed] = useState("");
  const [docList, setDocList] = useState([]); const [loadingLoc, setLoadingLoc] = useState(false);
  const [selSlot, setSelSlot] = useState(null); const [booked, setBooked] = useState(false);
  const chatEnd = useRef(null);
  useEffect(() => { chatEnd.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs]);

  const sendMsg = async (text) => {
    const t = text || input.trim(); if (!t || loadingChat) return;
    setInput(""); setMsgs(p => [...p, { role: "user", text: t }]); setLoadingChat(true);
    const prompt = buildAgentContext(user, logs, []);
    try {
      const history = msgs.slice(-8).map(m => ({ role: m.role, content: m.text }));
      const reply = await callAI(prompt, t, history);
      setMsgs(p => [...p, { role: "assistant", text: reply }]);
    } catch { setMsgs(p => [...p, { role: "assistant", text: "Something went wrong." }]); }
    setLoadingChat(false);
  };

  const useGPS = () => { setLoadingLoc(true); navigator.geolocation?.getCurrentPosition(() => { setLocUsed("Your Location"); setDocList(DOCTORS); setLoadingLoc(false); }, () => { setLocUsed("Mumbai (Default)"); setDocList(DOCTORS); setLoadingLoc(false); }); if (!navigator.geolocation) { setLocUsed("Mumbai (Default)"); setDocList(DOCTORS); setLoadingLoc(false); } };
  const searchCity = () => { if (!locInput.trim()) return; setLocUsed(locInput.trim()); setDocList(DOCTORS); setLocInput(""); };
  const goBack = () => { if (["book","profile"].includes(subview)) { setSubview("finder"); setBooked(false); setSelSlot(null); } else setSubview("home"); };

  return (
    <div style={{ minHeight: "100vh", background: DS.mint, fontFamily: "'Trebuchet MS', sans-serif", maxWidth: "420px", margin: "0 auto" }}>
      <div style={{ background: DS.pinkBg, padding: "28px 24px 32px", borderRadius: "0 0 36px 36px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          {subview !== "home" ? <button onClick={goBack} style={{ background: "rgba(255,255,255,0.2)", border: "none", borderRadius: "50%", width: "38px", height: "38px", color: "white", fontSize: "18px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>←</button>
            : <button onClick={() => navigate("home")} style={{ background: "rgba(255,255,255,0.2)", border: "none", borderRadius: "50%", width: "38px", height: "38px", color: "white", fontSize: "18px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>←</button>}
          <span style={{ color: "white", fontWeight: "bold", fontSize: "18px" }}>{subview === "home" ? "Doctor Consultation" : subview === "chat" ? "AI Health Assistant" : subview === "finder" ? "Find Gynaecologist" : subview === "profile" ? "Doctor Profile" : "Book Appointment"}</span>
          <div style={{ width: "38px" }} />
        </div>
        {subview === "home" && <p style={{ color: "rgba(255,255,255,0.8)", fontSize: "13px", margin: "10px 0 0", textAlign: "center" }}>Your health, our priority 🌸</p>}
      </div>

      <div style={{ padding: "24px 20px" }}>
        {subview === "home" && <div>
          {[{ label: "AI Health Assistant 🌸", sub: "Ask anything about PCOD/PCOS", icon: "💬", action: () => setSubview("chat"), pink: true },
            { label: "Find Nearby Gynaecologist 📍", sub: "Locate specialists near you", icon: "🏥", action: () => setSubview("finder"), pink: false }].map((c,i) => (
            <div key={i} onClick={c.action} style={{ background: c.pink ? DS.pinkBg : DS.white, borderRadius: "18px", padding: "20px 22px", cursor: "pointer", marginBottom: "12px", display: "flex", justifyContent: "space-between", alignItems: "center", boxShadow: c.pink ? "0 8px 24px rgba(216,27,122,0.3)" : "0 4px 14px rgba(0,0,0,0.07)" }}>
              <div><div style={{ color: c.pink ? "white" : DS.pink, fontWeight: "bold", fontSize: "15px", marginBottom: "3px" }}>{c.label}</div><div style={{ color: c.pink ? "rgba(255,255,255,0.8)" : DS.textGray, fontSize: "12px" }}>{c.sub}</div></div>
              <span style={{ fontSize: "28px" }}>{c.icon}</span>
            </div>
          ))}
          <h3 style={{ fontSize: "14px", color: DS.textDark, fontWeight: "bold", margin: "18px 0 10px" }}>When to see a doctor?</h3>
          {[{ tip: "Irregular or missed periods for 3+ months", icon: "🗓️" }, { tip: "Sudden weight gain or difficulty losing weight", icon: "⚖️" }, { tip: "Excessive hair growth or hair thinning", icon: "💆" }, { tip: "Difficulty getting pregnant", icon: "👶" }].map((item, i) => (
            <Card key={i} style={{ marginBottom: "10px", display: "flex", alignItems: "center", gap: "12px" }}>
              <span style={{ fontSize: "20px" }}>{item.icon}</span>
              <span style={{ color: DS.textDark, fontSize: "13px", lineHeight: 1.5 }}>{item.tip}</span>
            </Card>
          ))}
        </div>}

        {subview === "chat" && <div style={{ display: "flex", flexDirection: "column", height: "calc(100vh - 200px)" }}>
          <div style={{ display: "flex", gap: "8px", overflowX: "auto", paddingBottom: "10px", marginBottom: "10px" }}>
            {QQ.map((q,i) => <div key={i} onClick={() => sendMsg(q)} style={{ background: DS.white, border: `1px solid ${DS.mintDark}`, borderRadius: "50px", padding: "7px 12px", cursor: "pointer", fontSize: "11px", color: DS.pink, fontWeight: "600", whiteSpace: "nowrap", flexShrink: 0 }}>{q}</div>)}
          </div>
          <div style={{ flex: 1, overflowY: "auto", marginBottom: "12px", display: "flex", flexDirection: "column", gap: "10px" }}>
            {msgs.map((m,i) => <div key={i} style={{ display: "flex", justifyContent: m.role === "user" ? "flex-end" : "flex-start", alignItems: "flex-end", gap: "7px" }}>
              {m.role === "assistant" && <div style={{ width: "28px", height: "28px", borderRadius: "50%", background: DS.pinkBg, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "14px", flexShrink: 0 }}>🌸</div>}
              <div style={{ maxWidth: "78%", padding: "11px 14px", borderRadius: m.role === "user" ? "18px 18px 4px 18px" : "18px 18px 18px 4px", background: m.role === "user" ? DS.pinkBg : DS.white, color: m.role === "user" ? "white" : DS.textDark, fontSize: "13px", lineHeight: 1.7, boxShadow: "0 2px 6px rgba(0,0,0,0.07)" }}>{m.text}</div>
            </div>)}
            {loadingChat && <div style={{ display: "flex", alignItems: "flex-end", gap: "7px" }}>
              <div style={{ width: "28px", height: "28px", borderRadius: "50%", background: DS.pinkBg, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "14px" }}>🌸</div>
              <div style={{ padding: "11px 14px", borderRadius: "18px 18px 18px 4px", background: DS.white, boxShadow: "0 2px 6px rgba(0,0,0,0.07)" }}>
                <div style={{ display: "flex", gap: "4px" }}>{[0,1,2].map(i => <div key={i} style={{ width: "7px", height: "7px", borderRadius: "50%", background: DS.pink, animation: `bounce 1s ${i*0.2}s infinite` }} />)}</div>
              </div>
            </div>}
            <div ref={chatEnd} />
          </div>
          <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
            <input value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === "Enter" && sendMsg()} placeholder="Ask about PCOD/PCOS..." style={{ flex: 1, padding: "12px 16px", background: DS.white, border: `2px solid ${DS.mintDark}`, borderRadius: "50px", fontSize: "13px", color: DS.textDark, outline: "none" }} onFocus={e => e.target.style.borderColor = DS.pink} onBlur={e => e.target.style.borderColor = DS.mintDark} />
            <button onClick={() => sendMsg()} style={{ width: "44px", height: "44px", borderRadius: "50%", background: DS.pinkBg, border: "none", cursor: "pointer", fontSize: "16px", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 4px 12px rgba(216,27,122,0.35)", flexShrink: 0 }}>→</button>
          </div>
        </div>}

        {subview === "finder" && <div>
          <Card style={{ marginBottom: "16px" }}>
            <h3 style={{ fontSize: "14px", color: DS.textDark, fontWeight: "bold", margin: "0 0 12px" }}>Find doctors near you 📍</h3>
            <button onClick={useGPS} disabled={loadingLoc} style={{ width: "100%", padding: "12px", marginBottom: "10px", background: DS.pinkBg, border: "none", borderRadius: "50px", color: "white", fontWeight: "bold", fontSize: "13px", cursor: "pointer", boxShadow: "0 4px 14px rgba(216,27,122,0.3)" }}>{loadingLoc ? "Detecting..." : "📍 Use My Current Location"}</button>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "10px" }}><div style={{ flex: 1, height: "1px", background: DS.mintDark }} /><span style={{ color: DS.textGray, fontSize: "11px" }}>OR</span><div style={{ flex: 1, height: "1px", background: DS.mintDark }} /></div>
            <div style={{ display: "flex", gap: "8px" }}>
              <input value={locInput} onChange={e => setLocInput(e.target.value)} onKeyDown={e => e.key === "Enter" && searchCity()} placeholder="Enter city or area..." style={{ flex: 1, padding: "11px 14px", background: DS.mintDark, border: "2px solid transparent", borderRadius: "50px", fontSize: "13px", color: DS.textDark, outline: "none" }} onFocus={e => e.target.style.borderColor = DS.pink} onBlur={e => e.target.style.borderColor = "transparent"} />
              <button onClick={searchCity} style={{ padding: "11px 16px", background: DS.pinkBg, border: "none", borderRadius: "50px", color: "white", fontWeight: "bold", fontSize: "13px", cursor: "pointer" }}>Search</button>
            </div>
          </Card>
          {locUsed && <div>
            <p style={{ color: DS.textGray, fontSize: "12px", margin: "0 0 12px" }}>Results near <strong style={{ color: DS.pink }}>{locUsed}</strong></p>
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {docList.map(doc => <Card key={doc.id}>
                <div style={{ display: "flex", gap: "12px", marginBottom: "10px" }}>
                  <div style={{ width: "48px", height: "48px", borderRadius: "50%", background: DS.mintDark, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "24px", flexShrink: 0 }}>{doc.avatar}</div>
                  <div><div style={{ fontWeight: "bold", fontSize: "14px", color: DS.textDark, marginBottom: "2px" }}>{doc.name}</div><div style={{ fontSize: "11px", color: DS.textGray, marginBottom: "2px" }}>{doc.spec}</div><div style={{ fontSize: "11px", color: DS.textGray }}>{doc.exp} • {doc.hospital}</div></div>
                </div>
                <div style={{ display: "flex", gap: "6px", marginBottom: "10px", flexWrap: "wrap" }}>
                  <Tag color="#E07B2A" bg="#FFF8E1">⭐ {doc.rating} ({doc.reviews})</Tag>
                  <Tag color={DS.green} bg={DS.mintDark}>📍 {doc.area}</Tag>
                  <Tag color={DS.purple} bg="#F3E5F5">{doc.fee}</Tag>
                </div>
                <div style={{ display: "flex", gap: "8px" }}>
                  <button onClick={() => { setSelDoc(doc); setSubview("profile"); }} style={{ flex: 1, padding: "10px", background: DS.mintDark, border: "none", borderRadius: "50px", color: DS.pink, fontWeight: "bold", fontSize: "12px", cursor: "pointer" }}>View Profile</button>
                  <button onClick={() => { setSelDoc(doc); setSubview("book"); }} style={{ flex: 1, padding: "10px", background: DS.pinkBg, border: "none", borderRadius: "50px", color: "white", fontWeight: "bold", fontSize: "12px", cursor: "pointer", boxShadow: "0 4px 10px rgba(216,27,122,0.3)" }}>Book Now</button>
                </div>
              </Card>)}
            </div>
          </div>}
        </div>}

        {subview === "profile" && selDoc && <div>
          <Card style={{ textAlign: "center", marginBottom: "12px" }}>
            <div style={{ width: "68px", height: "68px", borderRadius: "50%", background: DS.mintDark, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "34px", margin: "0 auto 12px" }}>{selDoc.avatar}</div>
            <h2 style={{ fontSize: "19px", color: DS.textDark, margin: "0 0 4px" }}>{selDoc.name}</h2>
            <p style={{ color: DS.textGray, fontSize: "12px", margin: "0 0 12px" }}>{selDoc.spec}</p>
            <div style={{ display: "flex", justifyContent: "center", gap: "8px" }}>
              <Tag color="#E07B2A" bg="#FFF8E1">⭐ {selDoc.rating} ({selDoc.reviews})</Tag>
              <Tag color={DS.green} bg={DS.mintDark}>{selDoc.exp}</Tag>
            </div>
          </Card>
          {[{ label: "Hospital", value: selDoc.hospital, icon: "🏥" }, { label: "Location", value: selDoc.area, icon: "📍" }, { label: "Fee", value: selDoc.fee, icon: "💰" }, { label: "Next Available", value: selDoc.available, icon: "🕐" }].map(item => (
            <Card key={item.label} style={{ marginBottom: "10px", display: "flex", alignItems: "center", gap: "12px" }}>
              <span style={{ fontSize: "20px" }}>{item.icon}</span>
              <div><div style={{ fontSize: "11px", color: DS.textGray, marginBottom: "2px" }}>{item.label}</div><div style={{ fontSize: "14px", fontWeight: "600", color: DS.textDark }}>{item.value}</div></div>
            </Card>
          ))}
          <PinkBtn onClick={() => setSubview("book")}>Book Appointment 📅</PinkBtn>
        </div>}

        {subview === "book" && selDoc && <div>
          {booked ? <div style={{ textAlign: "center", padding: "60px 20px" }}>
            <div style={{ fontSize: "64px", marginBottom: "16px" }}>✅</div>
            <h2 style={{ color: DS.pink, fontWeight: "bold", fontSize: "22px", marginBottom: "8px" }}>Appointment Booked!</h2>
            <p style={{ color: DS.textGray, fontSize: "14px" }}><strong>{selDoc.name}</strong></p>
            <p style={{ color: DS.textGray, fontSize: "13px" }}>{selDoc.hospital}</p>
            {selSlot && <div style={{ background: DS.mintDark, borderRadius: "14px", padding: "12px 20px", margin: "16px auto", display: "inline-block" }}><span style={{ color: DS.pink, fontWeight: "bold", fontSize: "15px" }}>🕐 {selSlot}</span></div>}
          </div> : <div>
            <Card style={{ marginBottom: "18px", display: "flex", gap: "12px", alignItems: "center" }}>
              <div style={{ width: "46px", height: "46px", borderRadius: "50%", background: DS.mintDark, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "24px" }}>{selDoc.avatar}</div>
              <div><div style={{ fontWeight: "bold", fontSize: "14px", color: DS.textDark }}>{selDoc.name}</div><div style={{ fontSize: "12px", color: DS.textGray }}>{selDoc.hospital} • {selDoc.fee}</div></div>
            </Card>
            <h3 style={{ fontSize: "14px", color: DS.textDark, fontWeight: "bold", margin: "0 0 12px" }}>Select a Time Slot</h3>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "8px", marginBottom: "22px" }}>
              {SLOTS.map(slot => <div key={slot} onClick={() => setSelSlot(slot)} style={{ padding: "11px 6px", textAlign: "center", background: selSlot === slot ? DS.pink : DS.white, border: `2px solid ${selSlot === slot ? DS.pinkDark : DS.mintDark}`, borderRadius: "12px", cursor: "pointer", color: selSlot === slot ? "white" : DS.textDark, fontSize: "12px", fontWeight: "600", transition: "all 0.2s" }}>{slot}</div>)}
            </div>
            <PinkBtn onClick={() => selSlot && setBooked(true)} disabled={!selSlot}>Confirm Appointment 📅</PinkBtn>
          </div>}
        </div>}
      </div>
    </div>
  );
}

// ─── Cycle Tracker ───────────────────────────────────────────────────────────
const CYCLE_PHASES = [
  { id: "menstrual", label: "Menstrual", days: "Day 1–5", color: "#C62828", bg: "#FFEBEE", icon: "🔴", desc: "Rest, stay warm, iron-rich foods" },
  { id: "follicular", label: "Follicular", days: "Day 6–13", color: DS.orange, bg: "#FFF8E1", icon: "🌱", desc: "Energy rising, great time to exercise" },
  { id: "ovulation", label: "Ovulation", days: "Day 14", color: DS.green, bg: "#E8F5E9", icon: "✨", desc: "Peak energy & mood, stay active" },
  { id: "luteal", label: "Luteal", days: "Day 15–28", color: DS.purple, bg: "#F3E5F5", icon: "🌙", desc: "Wind down, self-care focus" },
];

function CycleTracker({ navigate, user, cycleLogs, onSaveCycle }) {
  const [subview, setSubview] = useState("home");
  const [lastPeriod, setLastPeriod] = useState("");
  const [cycleLen, setCycleLen] = useState("28");
  const [periodLen, setPeriodLen] = useState("5");
  const [saved, setSaved] = useState(false);
  const [aiRes, setAiRes] = useState(""); const [loadingAI, setLoadingAI] = useState(false);

  const latestCycle = cycleLogs?.[0];

  const getDayOfCycle = () => {
    if (!latestCycle?.lastPeriod) return null;
    const start = new Date(latestCycle.lastPeriod);
    const today = new Date();
    const diff = Math.floor((today - start) / (1000 * 60 * 60 * 24)) + 1;
    return diff > 0 && diff <= parseInt(latestCycle.cycleLen || 28) ? diff : null;
  };

  const getCurrentPhase = (day) => {
    if (!day) return null;
    const pLen = parseInt(latestCycle?.periodLen || 5);
    if (day <= pLen) return CYCLE_PHASES[0];
    if (day <= 13) return CYCLE_PHASES[1];
    if (day <= 15) return CYCLE_PHASES[2];
    return CYCLE_PHASES[3];
  };

  const getNextPeriod = () => {
    if (!latestCycle?.lastPeriod) return null;
    const start = new Date(latestCycle.lastPeriod);
    start.setDate(start.getDate() + parseInt(latestCycle.cycleLen || 28));
    return start.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
  };

  const dayOfCycle = getDayOfCycle();
  const currentPhase = getCurrentPhase(dayOfCycle);
  const cycleLength = parseInt(latestCycle?.cycleLen || 28);
  const progressPct = dayOfCycle ? Math.round((dayOfCycle / cycleLength) * 100) : 0;

  const saveCycle = async () => {
    if (!lastPeriod) return;
    const entry = { lastPeriod, cycleLen, periodLen, date: new Date().toLocaleDateString("en-IN"), timestamp: Date.now() };
    await onSaveCycle(entry);
    setSaved(true); setTimeout(() => { setSaved(false); setSubview("home"); }, 1500);
  };

  const getAI = async () => {
    setLoadingAI(true); setSubview("ai");
    const phase = currentPhase?.label || "unknown";
    const day = dayOfCycle || "unknown";
    try {
      const reply = await callAI(`You are SAATH AI, a caring PCOD/PCOS cycle expert for ${user?.name || "the user"}.`, `I'm on day ${day} of my cycle (${phase} phase). Cycle length: ${latestCycle?.cycleLen || 28} days. Give me personalised tips for today and what to expect this week.`);
      setAiRes(reply);
    } catch { setAiRes("Something went wrong."); }
    setLoadingAI(false);
  };

  // Build calendar days for current cycle
  const buildCalendar = () => {
    if (!latestCycle?.lastPeriod) return [];
    const start = new Date(latestCycle.lastPeriod);
    const cLen = parseInt(latestCycle.cycleLen || 28);
    const pLen = parseInt(latestCycle.periodLen || 5);
    return Array.from({ length: cLen }, (_, i) => {
      const d = new Date(start); d.setDate(d.getDate() + i);
      const day = i + 1;
      const phase = day <= pLen ? 0 : day <= 13 ? 1 : day <= 15 ? 2 : 3;
      const isToday = dayOfCycle === day;
      return { day, date: d.getDate(), month: d.toLocaleDateString("en-IN", { month: "short" }), phase, isToday };
    });
  };
  const calDays = buildCalendar();

  return (
    <div style={{ minHeight: "100vh", background: DS.mint, fontFamily: "'Trebuchet MS', sans-serif", maxWidth: "420px", margin: "0 auto" }}>
      <div style={{ background: DS.pinkBg, padding: "28px 24px 32px", borderRadius: "0 0 36px 36px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
          {subview !== "home"
            ? <button onClick={() => { setSubview("home"); setAiRes(""); }} style={{ background: "rgba(255,255,255,0.2)", border: "none", borderRadius: "50%", width: "38px", height: "38px", color: "white", fontSize: "18px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>←</button>
            : <button onClick={() => navigate("home")} style={{ background: "rgba(255,255,255,0.2)", border: "none", borderRadius: "50%", width: "38px", height: "38px", color: "white", fontSize: "18px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>←</button>}
          <span style={{ color: "white", fontWeight: "bold", fontSize: "18px" }}>Cycle Tracker</span>
          <div style={{ width: "38px" }} />
        </div>
        <p style={{ color: "rgba(255,255,255,0.8)", fontSize: "13px", textAlign: "center", margin: "4px 0 0" }}>Know your cycle, know yourself 🌸</p>
      </div>

      <div style={{ padding: "24px 20px" }}>
        {subview === "home" && <div>
          {/* Current Phase Card */}
          {latestCycle && dayOfCycle ? <div>
            <div style={{ background: currentPhase?.bg || DS.mintDark, borderRadius: "20px", padding: "22px", marginBottom: "16px", border: `2px solid ${currentPhase?.color}30` }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "14px" }}>
                <div>
                  <div style={{ fontSize: "12px", color: DS.textGray, marginBottom: "4px" }}>Today — Day {dayOfCycle}</div>
                  <div style={{ fontSize: "22px", fontWeight: "bold", color: currentPhase?.color }}>{currentPhase?.icon} {currentPhase?.label} Phase</div>
                  <div style={{ fontSize: "13px", color: DS.textGray, marginTop: "4px" }}>{currentPhase?.desc}</div>
                </div>
                <div style={{ textAlign: "center" }}>
                  <div style={{ width: "56px", height: "56px", borderRadius: "50%", border: `4px solid ${currentPhase?.color}`, background: "white", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: "bold", color: currentPhase?.color, fontSize: "15px" }}>{progressPct}%</div>
                </div>
              </div>
              {/* Cycle Progress Bar */}
              <div style={{ height: "8px", background: "rgba(0,0,0,0.08)", borderRadius: "10px", overflow: "hidden", marginBottom: "10px" }}>
                <div style={{ height: "100%", width: `${progressPct}%`, background: `linear-gradient(90deg, ${DS.pink}, ${currentPhase?.color})`, borderRadius: "10px", transition: "width 0.5s" }} />
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ fontSize: "11px", color: DS.textGray }}>Day 1</span>
                <span style={{ fontSize: "11px", color: DS.textGray }}>Day {cycleLength}</span>
              </div>
            </div>
            {/* Next Period */}
            <Card style={{ marginBottom: "14px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div><div style={{ fontSize: "12px", color: DS.textGray, marginBottom: "3px" }}>Next Period Expected</div><div style={{ fontSize: "15px", fontWeight: "bold", color: DS.pink }}>{getNextPeriod()}</div></div>
              <span style={{ fontSize: "28px" }}>🗓️</span>
            </Card>
          </div>
          : <div style={{ background: DS.mintDark, borderRadius: "20px", padding: "22px", textAlign: "center", marginBottom: "16px" }}>
            <div style={{ fontSize: "40px", marginBottom: "10px" }}>🗓️</div>
            <div style={{ fontSize: "15px", fontWeight: "bold", color: DS.textDark, marginBottom: "6px" }}>Start Tracking</div>
            <div style={{ fontSize: "13px", color: DS.textGray, marginBottom: "14px" }}>Log your last period to see cycle insights</div>
            <PinkBtn onClick={() => setSubview("log")} small>Log Now →</PinkBtn>
          </div>}

          {/* Phase Guide */}
          <h3 style={{ fontSize: "15px", color: DS.textDark, fontWeight: "bold", margin: "0 0 12px" }}>Cycle Phases</h3>
          <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginBottom: "16px" }}>
            {CYCLE_PHASES.map(p => <div key={p.id} style={{ background: p.bg, borderRadius: "14px", padding: "14px 16px", display: "flex", gap: "12px", alignItems: "center", border: currentPhase?.id === p.id ? `2px solid ${p.color}` : "2px solid transparent" }}>
              <span style={{ fontSize: "22px" }}>{p.icon}</span>
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ fontWeight: "bold", fontSize: "14px", color: p.color }}>{p.label}</span>
                  <span style={{ fontSize: "11px", color: DS.textGray }}>{p.days}</span>
                </div>
                <div style={{ fontSize: "12px", color: DS.textGray, marginTop: "2px" }}>{p.desc}</div>
              </div>
              {currentPhase?.id === p.id && <span style={{ fontSize: "12px", fontWeight: "bold", color: p.color }}>NOW</span>}
            </div>)}
          </div>

          {/* Calendar strip */}
          {calDays.length > 0 && <div>
            <h3 style={{ fontSize: "15px", color: DS.textDark, fontWeight: "bold", margin: "0 0 12px" }}>This Cycle Calendar</h3>
            <div style={{ overflowX: "auto", paddingBottom: "8px" }}>
              <div style={{ display: "flex", gap: "6px", width: "max-content" }}>
                {calDays.map(d => <div key={d.day} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "4px" }}>
                  <div style={{ fontSize: "10px", color: DS.textGray }}>{d.month}</div>
                  <div style={{ width: "30px", height: "30px", borderRadius: "50%", background: d.isToday ? DS.pink : CYCLE_PHASES[d.phase].color + "30", border: d.isToday ? `2px solid ${DS.pinkDark}` : "none", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "11px", fontWeight: d.isToday ? "bold" : "normal", color: d.isToday ? "white" : CYCLE_PHASES[d.phase].color }}>{d.date}</div>
                  <div style={{ width: "6px", height: "6px", borderRadius: "50%", background: CYCLE_PHASES[d.phase].color }} />
                </div>)}
              </div>
            </div>
          </div>}

          {/* Action buttons */}
          <div style={{ display: "flex", gap: "10px", marginTop: "16px" }}>
            <button onClick={() => setSubview("log")} style={{ flex: 1, padding: "13px", background: DS.pinkBg, border: "none", borderRadius: "50px", color: "white", fontWeight: "bold", fontSize: "13px", cursor: "pointer", boxShadow: "0 4px 14px rgba(216,27,122,0.3)" }}>Update Cycle</button>
            {latestCycle && <button onClick={getAI} style={{ flex: 1, padding: "13px", background: DS.white, border: `2px solid ${DS.mintDark}`, borderRadius: "50px", color: DS.pink, fontWeight: "bold", fontSize: "13px", cursor: "pointer" }}>AI Tips 🌸</button>}
          </div>
        </div>}

        {subview === "log" && <div>
          <h2 style={{ fontSize: "20px", color: DS.textDark, fontWeight: "bold", margin: "0 0 6px" }}>Log Your Cycle</h2>
          <p style={{ color: DS.textGray, fontSize: "13px", margin: "0 0 22px" }}>This helps predict your next period & phases.</p>
          {saved ? <div style={{ textAlign: "center", padding: "60px 20px" }}><div style={{ fontSize: "56px" }}>✅</div><h2 style={{ color: DS.pink }}>Saved! 🌸</h2></div>
          : <div>
            {[{ label: "First Day of Last Period", placeholder: "", value: lastPeriod, set: setLastPeriod, type: "date" },
              { label: "Average Cycle Length (days)", placeholder: "e.g. 28", value: cycleLen, set: setCycleLen, type: "number" },
              { label: "Period Duration (days)", placeholder: "e.g. 5", value: periodLen, set: setPeriodLen, type: "number" }].map(f => (
              <div key={f.label} style={{ marginBottom: "18px" }}>
                <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: DS.textDark, marginBottom: "8px" }}>{f.label}</label>
                <input type={f.type} placeholder={f.placeholder} value={f.value} onChange={e => f.set(e.target.value)} style={{ width: "100%", padding: "14px 16px", background: DS.mintDark, border: "2px solid transparent", borderRadius: "14px", fontSize: "15px", color: DS.textDark, outline: "none", boxSizing: "border-box" }} onFocus={e => e.target.style.borderColor = DS.pink} onBlur={e => e.target.style.borderColor = "transparent"} />
              </div>
            ))}
            <PinkBtn onClick={saveCycle} disabled={!lastPeriod}>Save Cycle Info 💾</PinkBtn>
          </div>}
        </div>}

        {subview === "ai" && <div>
          <h2 style={{ fontSize: "18px", color: DS.textDark, fontWeight: "bold", margin: "0 0 16px" }}>AI Cycle Tips 🌸</h2>
          <Card>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "12px" }}>
              <div style={{ width: "38px", height: "38px", borderRadius: "50%", background: DS.pinkBg, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "18px" }}>🌸</div>
              <div><div style={{ fontWeight: "bold", color: DS.pink, fontSize: "14px" }}>SAATH AI Agent</div><div style={{ fontSize: "11px", color: DS.textGray }}>Day {dayOfCycle} — {currentPhase?.label} Phase</div></div>
            </div>
            {loadingAI ? <Spinner /> : <p style={{ color: DS.textDark, lineHeight: 1.8, fontSize: "13px", margin: 0, whiteSpace: "pre-wrap" }}>{aiRes}</p>}
          </Card>
        </div>}
      </div>
    </div>
  );
}

// ─── Reports & Charts ─────────────────────────────────────────────────────────
function ReportsCharts({ navigate, user, logs, detectionHistory, cycleLogs }) {
  const [aiRes, setAiRes] = useState(""); const [loadingAI, setLoadingAI] = useState(false);

  const getAI = async () => {
    setLoadingAI(true);
    const prompt = buildAgentContext(user, logs, detectionHistory);
    try {
      const reply = await callAI(prompt, `Give me a comprehensive health summary report based on all my data. Include trends, improvements, and top 3 recommendations.`);
      setAiRes(reply);
    } catch { setAiRes("Something went wrong."); }
    setLoadingAI(false);
  };

  useEffect(() => { if (!aiRes) getAI(); }, []);

  // Compute stats
  const totalLogs = logs?.length || 0;
  const moodCounts = {};
  const symptomCounts = {};
  let totalPain = 0; let painEntries = 0;
  logs?.forEach(l => {
    if (l.mood) moodCounts[l.mood] = (moodCounts[l.mood] || 0) + 1;
    l.symptoms?.forEach(s => { symptomCounts[s] = (symptomCounts[s] || 0) + 1; });
    if (l.pain) { totalPain += parseInt(l.pain); painEntries++; }
  });
  const topMood = Object.entries(moodCounts).sort((a,b) => b[1]-a[1])[0];
  const topSymptoms = Object.entries(symptomCounts).sort((a,b) => b[1]-a[1]).slice(0, 5);
  const avgPain = painEntries > 0 ? (totalPain / painEntries).toFixed(1) : "N/A";
  const lastRisk = detectionHistory?.[0]?.risk || "N/A";

  const MOOD_EMOJIS = { happy: "😊", calm: "😌", tired: "😔", anxious: "😰", sad: "😢", angry: "😠" };

  return (
    <div style={{ minHeight: "100vh", background: DS.mint, fontFamily: "'Trebuchet MS', sans-serif", maxWidth: "420px", margin: "0 auto" }}>
      <div style={{ background: DS.pinkBg, padding: "28px 24px 32px", borderRadius: "0 0 36px 36px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <button onClick={() => navigate("home")} style={{ background: "rgba(255,255,255,0.2)", border: "none", borderRadius: "50%", width: "38px", height: "38px", color: "white", fontSize: "18px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>←</button>
          <span style={{ color: "white", fontWeight: "bold", fontSize: "18px" }}>Reports & Charts</span>
          <div style={{ width: "38px" }} />
        </div>
        <p style={{ color: "rgba(255,255,255,0.8)", fontSize: "13px", textAlign: "center", margin: "10px 0 0" }}>Your health at a glance 📊</p>
      </div>

      <div style={{ padding: "24px 20px" }}>
        {totalLogs === 0 ? <div style={{ textAlign: "center", padding: "60px 20px" }}>
          <div style={{ fontSize: "52px", marginBottom: "14px" }}>📭</div>
          <h2 style={{ color: DS.pink }}>No Data Yet</h2>
          <p style={{ color: DS.textGray }}>Start logging symptoms to see your reports!</p>
          <PinkBtn onClick={() => navigate("tracker")} small>Go to Tracker →</PinkBtn>
        </div> : <div>
          {/* Summary Cards */}
          <h3 style={{ fontSize: "15px", color: DS.textDark, fontWeight: "bold", margin: "0 0 12px" }}>Overall Summary</h3>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "20px" }}>
            {[{ label: "Total Logs", value: totalLogs, icon: "📝", color: DS.pink },
              { label: "Avg Pain Level", value: avgPain + (avgPain !== "N/A" ? "/10" : ""), icon: "💫", color: DS.orange },
              { label: "Last Detection", value: lastRisk.split(" ")[0], icon: "📊", color: lastRisk.includes("Low") ? DS.green : lastRisk.includes("Moderate") ? DS.orange : "#C62828" },
              { label: "Detections Done", value: detectionHistory?.length || 0, icon: "🔍", color: DS.blue }].map(s => (
              <Card key={s.label} style={{ textAlign: "center" }}>
                <div style={{ fontSize: "22px", marginBottom: "6px" }}>{s.icon}</div>
                <div style={{ fontSize: "18px", fontWeight: "bold", color: s.color, marginBottom: "3px" }}>{s.value}</div>
                <div style={{ fontSize: "11px", color: DS.textGray }}>{s.label}</div>
              </Card>
            ))}
          </div>

          {/* Top Mood */}
          {topMood && <div style={{ marginBottom: "20px" }}>
            <h3 style={{ fontSize: "15px", color: DS.textDark, fontWeight: "bold", margin: "0 0 12px" }}>Mood Distribution</h3>
            <Card>
              {Object.entries(moodCounts).map(([mood, count]) => <div key={mood} style={{ marginBottom: "10px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                  <span style={{ fontSize: "13px", color: DS.textDark }}>{MOOD_EMOJIS[mood]} {mood.charAt(0).toUpperCase() + mood.slice(1)}</span>
                  <span style={{ fontSize: "12px", color: DS.textGray }}>{count} days</span>
                </div>
                <div style={{ height: "8px", background: DS.mintDark, borderRadius: "10px", overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${Math.round((count / totalLogs) * 100)}%`, background: DS.pinkBg, borderRadius: "10px", transition: "width 0.5s" }} />
                </div>
              </div>)}
            </Card>
          </div>}

          {/* Top Symptoms */}
          {topSymptoms.length > 0 && <div style={{ marginBottom: "20px" }}>
            <h3 style={{ fontSize: "15px", color: DS.textDark, fontWeight: "bold", margin: "0 0 12px" }}>Most Frequent Symptoms</h3>
            <Card>
              {topSymptoms.map(([sym, count], i) => <div key={sym} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "9px 0", borderTop: i > 0 ? `1px solid ${DS.mintDark}` : "none" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <div style={{ width: "26px", height: "26px", borderRadius: "50%", background: DS.pinkBg, display: "flex", alignItems: "center", justifyContent: "center", color: "white", fontSize: "11px", fontWeight: "bold" }}>{i+1}</div>
                  <span style={{ fontSize: "13px", color: DS.textDark }}>{sym}</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <div style={{ height: "6px", width: `${Math.round((count/totalLogs)*60)}px`, background: DS.pink, borderRadius: "10px" }} />
                  <span style={{ fontSize: "12px", color: DS.textGray }}>{count}x</span>
                </div>
              </div>)}
            </Card>
          </div>}

          {/* Detection History */}
          {detectionHistory?.length > 0 && <div style={{ marginBottom: "20px" }}>
            <h3 style={{ fontSize: "15px", color: DS.textDark, fontWeight: "bold", margin: "0 0 12px" }}>Detection History</h3>
            <Card>
              {detectionHistory.slice(0, 6).map((d, i) => <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0", borderTop: i > 0 ? `1px solid ${DS.mintDark}` : "none" }}>
                <span style={{ fontSize: "12px", color: DS.textGray }}>{d.date}</span>
                <span style={{ fontSize: "12px", fontWeight: "bold", color: d.risk?.includes("Low") ? DS.green : d.risk?.includes("Moderate") ? DS.orange : "#C62828" }}>{d.risk}</span>
              </div>)}
            </Card>
          </div>}

          {/* AI Summary */}
          <h3 style={{ fontSize: "15px", color: DS.textDark, fontWeight: "bold", margin: "0 0 12px" }}>AI Health Report 🌸</h3>
          <Card style={{ marginBottom: "14px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "12px" }}>
              <div style={{ width: "38px", height: "38px", borderRadius: "50%", background: DS.pinkBg, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "18px" }}>🌸</div>
              <div><div style={{ fontWeight: "bold", color: DS.pink, fontSize: "14px" }}>SAATH AI Agent</div><div style={{ fontSize: "11px", color: DS.textGray }}>Full Health Analysis</div></div>
            </div>
            {loadingAI ? <Spinner /> : <p style={{ color: DS.textDark, lineHeight: 1.8, fontSize: "13px", margin: 0, whiteSpace: "pre-wrap" }}>{aiRes}</p>}
          </Card>
          <button onClick={getAI} style={{ width: "100%", padding: "13px", background: DS.mintDark, border: "none", borderRadius: "50px", color: DS.pink, fontWeight: "bold", fontSize: "13px", cursor: "pointer" }}>Refresh Report 🔄</button>
        </div>}
      </div>
    </div>
  );
}

// ─── Awareness Section ────────────────────────────────────────────────────────
const AWARENESS_ARTICLES = [
  { id: 1, title: "What is PCOD?", icon: "🔬", color: DS.pink, bg: "#FFF0F7", tag: "Basics", content: `PCOD (Polycystic Ovarian Disease) is a hormonal condition where the ovaries produce multiple immature eggs that turn into cysts.\n\nKey facts:\n• Affects 1 in 5 women of reproductive age\n• The ovaries become enlarged and contain many fluid-filled sacs\n• It is manageable with lifestyle changes\n• Different from PCOS — PCOD is less severe\n\nCommon triggers include stress, unhealthy diet, sedentary lifestyle, and hormonal imbalances.` },
  { id: 2, title: "PCOS vs PCOD — The Difference", icon: "⚖️", color: DS.orange, bg: "#FFF8E1", tag: "Must Know", content: `Many people confuse PCOD and PCOS. Here's the key difference:\n\nPCOD:\n• Ovaries release immature eggs\n• Milder condition\n• Can still get pregnant naturally\n• Manageable with diet & lifestyle\n\nPCOS:\n• Metabolic disorder — more serious\n• Hormonal imbalance is severe\n• Affects fertility more significantly\n• Requires medical treatment\n\nBoth conditions benefit greatly from early detection and healthy lifestyle choices.` },
  { id: 3, title: "Hormones & Your Cycle", icon: "🧬", color: DS.purple, bg: "#F3E5F5", tag: "Science", content: `Understanding your hormones helps you understand PCOD/PCOS:\n\nEstrogen: Builds uterine lining, regulates cycle\nProgesterone: Maintains pregnancy, balances estrogen\nTestosterone: Present in small amounts — elevated in PCOS\nInsulin: Regulates blood sugar — insulin resistance is common in PCOS\nLH & FSH: Trigger ovulation\n\nIn PCOS, LH is elevated and FSH is low, which disrupts ovulation and causes hormonal chaos.` },
  { id: 4, title: "Diet Tips for PCOS", icon: "🥗", color: DS.green, bg: "#E8F5E9", tag: "Nutrition", content: `Your diet has a direct impact on PCOS symptoms:\n\n✅ EAT MORE:\n• Leafy greens (spinach, kale)\n• Berries and citrus fruits\n• Whole grains (oats, quinoa)\n• Lean protein (eggs, fish, legumes)\n• Healthy fats (avocado, nuts, olive oil)\n\n❌ AVOID:\n• Refined sugars & white bread\n• Dairy (can spike insulin)\n• Processed & fast food\n• Excessive caffeine\n• Alcohol\n\nAim for a low-GI diet to keep insulin levels stable.` },
  { id: 5, title: "Exercise & PCOS", icon: "🏃‍♀️", color: DS.blue, bg: "#E3F2FD", tag: "Fitness", content: `Exercise is one of the most powerful tools against PCOS:\n\nBest exercises:\n• Strength training (3x/week) — improves insulin sensitivity\n• Brisk walking (30 min/day) — reduces cortisol\n• Yoga — balances hormones & reduces stress\n• Swimming — gentle on joints\n\n⚠️ Avoid:\n• Over-exercising — increases cortisol\n• HIIT every day — too intense for PCOS\n\nAim for 150 min of moderate activity per week. Consistency matters more than intensity.` },
  { id: 6, title: "Mental Health & PCOS", icon: "🧠", color: DS.purple, bg: "#F3E5F5", tag: "Wellness", content: `PCOS doesn't just affect your body — it affects your mind too:\n\nCommon mental health effects:\n• Anxiety and depression are 3x more common\n• Body image issues from weight gain or hair changes\n• Mood swings due to hormonal imbalance\n• Fertility stress and relationship strain\n\nHow to cope:\n• Therapy or counselling\n• Journaling your emotions daily\n• Mindfulness & meditation\n• Building a support community\n• Regular sleep schedule\n\nRemember: PCOS is not your fault. You are not alone.` },
];

function AwarenessSection({ navigate }) {
  const [selected, setSelected] = useState(null);
  const [filter, setFilter] = useState("All");
  const tags = ["All", ...Array.from(new Set(AWARENESS_ARTICLES.map(a => a.tag)))];
  const filtered = filter === "All" ? AWARENESS_ARTICLES : AWARENESS_ARTICLES.filter(a => a.tag === filter);

  return (
    <div style={{ minHeight: "100vh", background: DS.mint, fontFamily: "'Trebuchet MS', sans-serif", maxWidth: "420px", margin: "0 auto" }}>
      <div style={{ background: DS.pinkBg, padding: "28px 24px 32px", borderRadius: "0 0 36px 36px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          {selected ? <button onClick={() => setSelected(null)} style={{ background: "rgba(255,255,255,0.2)", border: "none", borderRadius: "50%", width: "38px", height: "38px", color: "white", fontSize: "18px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>←</button>
            : <button onClick={() => navigate("home")} style={{ background: "rgba(255,255,255,0.2)", border: "none", borderRadius: "50%", width: "38px", height: "38px", color: "white", fontSize: "18px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>←</button>}
          <span style={{ color: "white", fontWeight: "bold", fontSize: "18px" }}>{selected ? selected.title : "Awareness"}</span>
          <div style={{ width: "38px" }} />
        </div>
        {!selected && <p style={{ color: "rgba(255,255,255,0.8)", fontSize: "13px", textAlign: "center", margin: "10px 0 0" }}>Know more. Fear less. 💪</p>}
      </div>

      <div style={{ padding: "24px 20px" }}>
        {!selected ? <div>
          {/* Filter Tags */}
          <div style={{ display: "flex", gap: "8px", overflowX: "auto", paddingBottom: "12px", marginBottom: "4px" }}>
            {tags.map(t => <div key={t} onClick={() => setFilter(t)} style={{ padding: "7px 14px", borderRadius: "50px", cursor: "pointer", background: filter === t ? DS.pink : DS.white, color: filter === t ? "white" : DS.textGray, fontSize: "12px", fontWeight: "600", whiteSpace: "nowrap", border: `2px solid ${filter === t ? DS.pinkDark : DS.mintDark}`, transition: "all 0.2s" }}>{t}</div>)}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {filtered.map(a => <div key={a.id} onClick={() => setSelected(a)} style={{ background: a.bg, borderRadius: "18px", padding: "18px 20px", cursor: "pointer", border: `2px solid ${a.color}20`, boxShadow: "0 4px 14px rgba(0,0,0,0.06)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div style={{ display: "flex", gap: "12px", alignItems: "center", flex: 1 }}>
                  <div style={{ width: "44px", height: "44px", borderRadius: "12px", background: `${a.color}20`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "22px", flexShrink: 0 }}>{a.icon}</div>
                  <div>
                    <div style={{ fontWeight: "bold", fontSize: "14px", color: DS.textDark, marginBottom: "4px" }}>{a.title}</div>
                    <Tag color={a.color} bg={`${a.color}18`}>{a.tag}</Tag>
                  </div>
                </div>
                <span style={{ color: DS.textGray, fontSize: "18px", marginLeft: "8px" }}>→</span>
              </div>
            </div>)}
          </div>
        </div>
        : <div>
          <div style={{ background: selected.bg, borderRadius: "20px", padding: "22px", marginBottom: "16px", border: `2px solid ${selected.color}20` }}>
            <div style={{ display: "flex", gap: "12px", alignItems: "center", marginBottom: "16px" }}>
              <div style={{ width: "50px", height: "50px", borderRadius: "14px", background: `${selected.color}20`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "26px" }}>{selected.icon}</div>
              <div><Tag color={selected.color} bg={`${selected.color}18`}>{selected.tag}</Tag><div style={{ fontSize: "17px", fontWeight: "bold", color: DS.textDark, marginTop: "4px" }}>{selected.title}</div></div>
            </div>
            <p style={{ color: DS.textDark, fontSize: "14px", lineHeight: 1.9, margin: 0, whiteSpace: "pre-wrap" }}>{selected.content}</p>
          </div>
          <div style={{ background: "#FFF8E1", borderRadius: "14px", padding: "12px 16px", border: "1px solid #FFE082" }}>
            <p style={{ color: "#795548", fontSize: "12px", margin: 0, lineHeight: 1.6 }}>ℹ️ For educational purposes only. Always consult a certified gynecologist or endocrinologist for medical advice.</p>
          </div>
        </div>}
      </div>
    </div>
  );
}

// ─── Community Support ────────────────────────────────────────────────────────
const COMMUNITY_POSTS = [
  { id: 1, name: "Ananya S.", avatar: "🌸", time: "2 hours ago", tag: "Story", color: DS.pink, text: "After 2 years of irregular cycles I finally got diagnosed with PCOD. Starting treatment now. This app helped me track my symptoms consistently and show my doctor. Feeling hopeful! 💕", likes: 34, comments: 12 },
  { id: 2, name: "Priya M.", avatar: "🌷", time: "5 hours ago", tag: "Tip", color: DS.green, text: "Cutting out dairy for 3 weeks has made such a difference for my acne and bloating. I know it's hard but try it for 2 weeks — you might be surprised! Also drink spearmint tea daily 🍵", likes: 56, comments: 8 },
  { id: 3, name: "Ritika K.", avatar: "💫", time: "Yesterday", tag: "Question", color: DS.orange, text: "Does anyone else feel extremely tired during the luteal phase? My fatigue is so bad I can barely work. Would love to know what helps you all get through it 🙏", likes: 29, comments: 22 },
  { id: 4, name: "Sneha P.", avatar: "🌼", time: "2 days ago", tag: "Win", color: DS.purple, text: "6 months of consistent exercise and diet changes — my periods are now regular for the first time in 4 years!! Don't give up. It takes time but it works 🎉", likes: 102, comments: 31 },
  { id: 5, name: "Meera T.", avatar: "🦋", time: "3 days ago", tag: "Tip", color: DS.blue, text: "Yoga has been a game changer for my PCOS. Specifically butterfly pose, child's pose and legs up the wall. 20 minutes every morning and my cramps are 70% better. Try it! 🧘‍♀️", likes: 78, comments: 15 },
];

function CommunitySupport({ navigate, user }) {
  const [liked, setLiked] = useState({});
  const [showPost, setShowPost] = useState(false);
  const [newPost, setNewPost] = useState(""); const [newTag, setNewTag] = useState("Story");
  const [posts, setPosts] = useState(COMMUNITY_POSTS);
  const [posted, setPosted] = useState(false);

  const toggleLike = (id) => setLiked(p => ({ ...p, [id]: !p[id] }));
  const submitPost = () => {
    if (!newPost.trim()) return;
    const entry = { id: Date.now(), name: user?.name || "You", avatar: "🌸", time: "Just now", tag: newTag, color: DS.pink, text: newPost.trim(), likes: 0, comments: 0 };
    setPosts(p => [entry, ...p]);
    setNewPost(""); setShowPost(false); setPosted(true);
    setTimeout(() => setPosted(false), 3000);
  };

  const TAG_COLORS = { Story: DS.pink, Tip: DS.green, Question: DS.orange, Win: DS.purple };

  return (
    <div style={{ minHeight: "100vh", background: DS.mint, fontFamily: "'Trebuchet MS', sans-serif", maxWidth: "420px", margin: "0 auto" }}>
      <div style={{ background: DS.pinkBg, padding: "28px 24px 32px", borderRadius: "0 0 36px 36px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <button onClick={() => navigate("home")} style={{ background: "rgba(255,255,255,0.2)", border: "none", borderRadius: "50%", width: "38px", height: "38px", color: "white", fontSize: "18px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>←</button>
          <span style={{ color: "white", fontWeight: "bold", fontSize: "18px" }}>Community</span>
          <button onClick={() => setShowPost(p => !p)} style={{ background: "rgba(255,255,255,0.2)", border: "none", borderRadius: "50%", width: "38px", height: "38px", color: "white", fontSize: "20px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>+</button>
        </div>
        <p style={{ color: "rgba(255,255,255,0.8)", fontSize: "13px", textAlign: "center", margin: "10px 0 0" }}>You are not alone 💕</p>
      </div>

      <div style={{ padding: "24px 20px" }}>
        {/* Post composer */}
        {showPost && <Card style={{ marginBottom: "16px", border: `2px solid ${DS.mintDark}` }}>
          <h3 style={{ fontSize: "14px", color: DS.textDark, fontWeight: "bold", margin: "0 0 12px" }}>Share with Community ✍️</h3>
          <div style={{ display: "flex", gap: "8px", marginBottom: "10px", flexWrap: "wrap" }}>
            {Object.keys(TAG_COLORS).map(t => <div key={t} onClick={() => setNewTag(t)} style={{ padding: "5px 12px", borderRadius: "50px", cursor: "pointer", background: newTag === t ? TAG_COLORS[t] : DS.mintDark, color: newTag === t ? "white" : DS.textGray, fontSize: "12px", fontWeight: "600", transition: "all 0.2s" }}>{t}</div>)}
          </div>
          <textarea placeholder={`Share your ${newTag.toLowerCase()}...`} value={newPost} onChange={e => setNewPost(e.target.value)} rows={3} style={{ width: "100%", padding: "12px 14px", background: DS.mintDark, border: "2px solid transparent", borderRadius: "14px", fontSize: "13px", color: DS.textDark, outline: "none", resize: "none", boxSizing: "border-box", fontFamily: "'Trebuchet MS', sans-serif", marginBottom: "12px" }} onFocus={e => e.target.style.borderColor = DS.pink} onBlur={e => e.target.style.borderColor = "transparent"} />
          <div style={{ display: "flex", gap: "8px" }}>
            <PinkBtn onClick={submitPost} small>Post 🌸</PinkBtn>
            <button onClick={() => setShowPost(false)} style={{ padding: "10px 18px", background: DS.mintDark, border: "none", borderRadius: "50px", color: DS.textGray, fontWeight: "600", fontSize: "13px", cursor: "pointer" }}>Cancel</button>
          </div>
        </Card>}

        {posted && <div style={{ background: "#E8F5E9", borderRadius: "14px", padding: "12px 16px", marginBottom: "14px", textAlign: "center", border: `1px solid ${DS.green}40` }}><span style={{ color: DS.green, fontWeight: "bold", fontSize: "13px" }}>✅ Posted to community!</span></div>}

        {/* Support Banner */}
        <div style={{ background: "linear-gradient(135deg, #FCE4EC, #F8BBD9)", borderRadius: "18px", padding: "18px 20px", marginBottom: "18px", textAlign: "center" }}>
          <div style={{ fontSize: "28px", marginBottom: "6px" }}>💕</div>
          <div style={{ fontWeight: "bold", color: DS.pink, fontSize: "15px", marginBottom: "4px" }}>Safe Space for PCOS Sisters</div>
          <div style={{ color: DS.textGray, fontSize: "12px", lineHeight: 1.6 }}>Share your journey, tips & support others fighting the same battle.</div>
        </div>

        {/* Posts */}
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          {posts.map(post => <Card key={post.id} style={{ border: `1px solid ${DS.mintDark}` }}>
            <div style={{ display: "flex", gap: "10px", marginBottom: "10px", alignItems: "flex-start" }}>
              <div style={{ width: "38px", height: "38px", borderRadius: "50%", background: DS.mintDark, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "18px", flexShrink: 0 }}>{post.avatar}</div>
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontWeight: "bold", fontSize: "13px", color: DS.textDark }}>{post.name}</span>
                  <span style={{ fontSize: "11px", color: DS.textGray }}>{post.time}</span>
                </div>
                <Tag color={post.color || TAG_COLORS[post.tag] || DS.pink} bg={`${post.color || DS.pink}18`}>{post.tag}</Tag>
              </div>
            </div>
            <p style={{ color: DS.textDark, fontSize: "13px", lineHeight: 1.7, margin: "0 0 12px" }}>{post.text}</p>
            <div style={{ display: "flex", gap: "16px", borderTop: `1px solid ${DS.mintDark}`, paddingTop: "10px" }}>
              <button onClick={() => toggleLike(post.id)} style={{ background: "none", border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: "5px", color: liked[post.id] ? DS.pink : DS.textGray, fontSize: "12px", fontWeight: "600", padding: 0 }}>
                {liked[post.id] ? "❤️" : "🤍"} {post.likes + (liked[post.id] ? 1 : 0)}
              </button>
              <button style={{ background: "none", border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: "5px", color: DS.textGray, fontSize: "12px", fontWeight: "600", padding: 0 }}>💬 {post.comments}</button>
              <button style={{ background: "none", border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: "5px", color: DS.textGray, fontSize: "12px", fontWeight: "600", padding: 0, marginLeft: "auto" }}>↗ Share</button>
            </div>
          </Card>)}
        </div>

        <div style={{ background: "#FFF8E1", borderRadius: "14px", padding: "12px 16px", marginTop: "16px", border: "1px solid #FFE082" }}>
          <p style={{ color: "#795548", fontSize: "12px", margin: 0, lineHeight: 1.6 }}>⚠️ Community posts are for peer support only. Not medical advice.</p>
        </div>
      </div>
    </div>
  );
}

// ─── Profile & Settings ───────────────────────────────────────────────────────
function ProfileSettings({ navigate, user, logs, detectionHistory, cycleLogs, onUpdateUser, onClearData }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user?.name || "");
  const [age, setAge] = useState(user?.age || "");
  const [saved, setSaved] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const saveProfile = async () => {
    await onUpdateUser({ name: name.trim(), age: age.trim() });
    setSaved(true); setEditing(false); setTimeout(() => setSaved(false), 2000);
  };

  const clearAllData = async () => {
    await onClearData();
    setConfirmClear(false);
  };

  const stats = [
    { label: "Symptom Logs", value: logs?.length || 0, icon: "📝", color: DS.pink },
    { label: "Detections Done", value: detectionHistory?.length || 0, icon: "🔍", color: DS.orange },
    { label: "Cycle Entries", value: cycleLogs?.length || 0, icon: "🗓️", color: DS.purple },
  ];

  const menuItems = [
    { label: "Edit Profile", icon: "✏️", action: () => setEditing(true) },
    { label: "Notification Preferences", icon: "🔔", action: () => {} },
    { label: "Privacy & Data", icon: "🔒", action: () => {} },
    { label: "About SAATH", icon: "ℹ️", action: () => {} },
    { label: "Help & Support", icon: "💬", action: () => {} },
  ];

  return (
    <div style={{ minHeight: "100vh", background: DS.mint, fontFamily: "'Trebuchet MS', sans-serif", maxWidth: "420px", margin: "0 auto" }}>
      <div style={{ background: DS.pinkBg, padding: "28px 24px 44px", borderRadius: "0 0 36px 36px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
          <button onClick={() => navigate("home")} style={{ background: "rgba(255,255,255,0.2)", border: "none", borderRadius: "50%", width: "38px", height: "38px", color: "white", fontSize: "18px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>←</button>
          <span style={{ color: "white", fontWeight: "bold", fontSize: "18px" }}>Profile & Settings</span>
          <div style={{ width: "38px" }} />
        </div>
        {/* Avatar & Name */}
        <div style={{ textAlign: "center" }}>
          <div style={{ width: "72px", height: "72px", borderRadius: "50%", background: "rgba(255,255,255,0.25)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "36px", margin: "0 auto 12px" }}>👤</div>
          <h2 style={{ color: "white", fontSize: "20px", fontWeight: "bold", margin: "0 0 4px" }}>{user?.name || "User"}</h2>
          {user?.age && <p style={{ color: "rgba(255,255,255,0.8)", fontSize: "13px", margin: 0 }}>Age {user.age}</p>}
        </div>
      </div>

      <div style={{ padding: "24px 20px" }}>
        {saved && <div style={{ background: "#E8F5E9", borderRadius: "14px", padding: "12px 16px", marginBottom: "14px", textAlign: "center", border: `1px solid ${DS.green}40` }}><span style={{ color: DS.green, fontWeight: "bold", fontSize: "13px" }}>✅ Profile updated!</span></div>}

        {/* Edit Form */}
        {editing ? <Card style={{ marginBottom: "16px" }}>
          <h3 style={{ fontSize: "15px", fontWeight: "bold", color: DS.textDark, margin: "0 0 16px" }}>Edit Profile ✏️</h3>
          {[{ label: "Name", value: name, set: setName, type: "text" }, { label: "Age", value: age, set: setAge, type: "number" }].map(f => (
            <div key={f.label} style={{ marginBottom: "14px" }}>
              <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: DS.textDark, marginBottom: "6px" }}>{f.label}</label>
              <input type={f.type} value={f.value} onChange={e => f.set(e.target.value)} style={{ width: "100%", padding: "12px 14px", background: DS.mintDark, border: "2px solid transparent", borderRadius: "12px", fontSize: "14px", color: DS.textDark, outline: "none", boxSizing: "border-box" }} onFocus={e => e.target.style.borderColor = DS.pink} onBlur={e => e.target.style.borderColor = "transparent"} />
            </div>
          ))}
          <div style={{ display: "flex", gap: "8px" }}>
            <PinkBtn onClick={saveProfile} small>Save Changes</PinkBtn>
            <button onClick={() => setEditing(false)} style={{ padding: "10px 18px", background: DS.mintDark, border: "none", borderRadius: "50px", color: DS.textGray, fontWeight: "600", fontSize: "13px", cursor: "pointer" }}>Cancel</button>
          </div>
        </Card> : null}

        {/* Stats */}
        <h3 style={{ fontSize: "15px", color: DS.textDark, fontWeight: "bold", margin: "0 0 12px" }}>Your Data</h3>
        <div style={{ display: "flex", gap: "10px", marginBottom: "20px" }}>
          {stats.map(s => <div key={s.label} style={{ flex: 1, background: DS.white, borderRadius: "14px", padding: "14px 8px", textAlign: "center", boxShadow: "0 3px 10px rgba(0,0,0,0.06)" }}>
            <div style={{ fontSize: "20px", marginBottom: "4px" }}>{s.icon}</div>
            <div style={{ fontSize: "18px", fontWeight: "bold", color: s.color, marginBottom: "2px" }}>{s.value}</div>
            <div style={{ fontSize: "10px", color: DS.textGray, lineHeight: 1.3 }}>{s.label}</div>
          </div>)}
        </div>

        {/* Menu */}
        <h3 style={{ fontSize: "15px", color: DS.textDark, fontWeight: "bold", margin: "0 0 12px" }}>Settings</h3>
        <Card style={{ marginBottom: "16px", padding: "0" }}>
          {menuItems.map((item, i) => <div key={item.label} onClick={item.action} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "15px 18px", cursor: "pointer", borderTop: i > 0 ? `1px solid ${DS.mintDark}` : "none" }}>
            <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
              <span style={{ fontSize: "18px" }}>{item.icon}</span>
              <span style={{ fontSize: "14px", color: DS.textDark }}>{item.label}</span>
            </div>
            <span style={{ color: DS.textGray }}>→</span>
          </div>)}
        </Card>

        {/* Danger Zone */}
        <h3 style={{ fontSize: "15px", color: "#C62828", fontWeight: "bold", margin: "0 0 12px" }}>Danger Zone ⚠️</h3>
        {confirmClear ? <Card style={{ border: `2px solid #FFCDD2`, marginBottom: "14px" }}>
          <p style={{ color: DS.textDark, fontSize: "13px", lineHeight: 1.6, margin: "0 0 14px" }}>Are you sure? This will permanently delete all your logs, detection history and cycle data. This cannot be undone.</p>
          <div style={{ display: "flex", gap: "8px" }}>
            <button onClick={clearAllData} style={{ flex: 1, padding: "11px", background: "#C62828", border: "none", borderRadius: "50px", color: "white", fontWeight: "bold", fontSize: "13px", cursor: "pointer" }}>Yes, Delete All</button>
            <button onClick={() => setConfirmClear(false)} style={{ flex: 1, padding: "11px", background: DS.mintDark, border: "none", borderRadius: "50px", color: DS.textGray, fontWeight: "600", fontSize: "13px", cursor: "pointer" }}>Cancel</button>
          </div>
        </Card> : <button onClick={() => setConfirmClear(true)} style={{ width: "100%", padding: "14px", background: "#FFEBEE", border: "2px solid #FFCDD2", borderRadius: "14px", color: "#C62828", fontWeight: "bold", fontSize: "13px", cursor: "pointer" }}>🗑️ Clear All My Health Data</button>}
      </div>
    </div>
  );
}

// ─── Updated Dashboard ────────────────────────────────────────────────────────
function Dashboard({ navigate, user, logs, detectionHistory, cycleLogs }) {
  const days = getLast7Days();
  const today = new Date();
  const greeting = today.getHours() < 12 ? "Good Morning" : today.getHours() < 17 ? "Good Afternoon" : "Good Evening";
  const tip = TIPS[today.getDate() % TIPS.length];
  const lastLog = logs?.[0];
  const lastDetection = detectionHistory?.[0];

  return (
    <div>
      <div style={{ background: DS.pinkBg, padding: "28px 24px 36px", borderRadius: "0 0 36px 36px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "18px" }}>
          <div>
            <p style={{ color: "rgba(255,255,255,0.8)", fontSize: "13px", margin: "0 0 2px" }}>{greeting}</p>
            <h1 style={{ color: "white", fontSize: "24px", fontWeight: "bold", margin: 0 }}>{user?.name || "Welcome"} 👋</h1>
          </div>
          <div onClick={() => navigate("profile")} style={{ width: "42px", height: "42px", borderRadius: "50%", background: "rgba(255,255,255,0.2)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "20px", cursor: "pointer" }}>👤</div>
        </div>
        <div style={{ marginBottom: "18px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
            <span style={{ color: "rgba(255,255,255,0.85)", fontSize: "12px" }}>Monthly Progress</span>
            <span style={{ background: "#1A1A1A", color: "white", fontSize: "11px", padding: "3px 10px", borderRadius: "20px", fontWeight: "600" }}>{Math.min((logs?.length || 0) * 5, 100)}%</span>
          </div>
          <div style={{ height: "8px", background: "rgba(255,255,255,0.25)", borderRadius: "10px", overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${Math.min((logs?.length || 0) * 5, 100)}%`, background: "white", borderRadius: "10px", transition: "width 0.5s ease" }} />
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          {days.map(d => <div key={d.date} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "6px" }}>
            <span style={{ color: "rgba(255,255,255,0.7)", fontSize: "11px" }}>{d.label}</span>
            <div style={{ width: "32px", height: "32px", borderRadius: "50%", background: d.isToday ? "white" : "rgba(255,255,255,0.15)", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: d.isToday ? "bold" : "normal", color: d.isToday ? DS.pink : "white", fontSize: "13px" }}>{d.date}</div>
          </div>)}
        </div>
      </div>

      <div style={{ padding: "22px 20px" }}>
        {/* AI Agent Card */}
        <div onClick={() => navigate("agent")} style={{ background: DS.pinkBg, borderRadius: "20px", padding: "20px 22px", marginBottom: "16px", cursor: "pointer", boxShadow: "0 8px 24px rgba(216,27,122,0.35)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ color: "white", fontWeight: "bold", fontSize: "17px", marginBottom: "4px" }}>SAATH AI Agent 🤖</div>
            <div style={{ color: "rgba(255,255,255,0.8)", fontSize: "13px" }}>Your personal health intelligence</div>
          </div>
          <div style={{ fontSize: "36px" }}>🌸</div>
        </div>

        {/* Tip */}
        <Card style={{ marginBottom: "20px", borderLeft: `4px solid ${tip.color}` }}>
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <span style={{ fontSize: "20px" }}>💡</span>
            <div><div style={{ fontSize: "11px", color: DS.textGray, marginBottom: "2px" }}>TIP OF THE DAY</div><div style={{ fontSize: "13px", color: DS.textDark, fontWeight: "600", lineHeight: 1.5 }}>{tip.tip}</div></div>
          </div>
        </Card>

        {/* Quick Actions */}
        <h3 style={{ fontSize: "15px", color: DS.textDark, fontWeight: "bold", margin: "0 0 12px" }}>Quick Actions</h3>
        <div style={{ display: "flex", gap: "10px", marginBottom: "20px" }}>
          {[{ id: "detection", label: "Detection", icon: "🔍", pink: true },
            { id: "tracker", label: "Log Today", icon: "📝", pink: false },
            { id: "cycle", label: "Cycle", icon: "🗓️", pink: false },
            { id: "doctor", label: "Doctor", icon: "🏥", pink: false }].map(a => (
            <div key={a.id} onClick={() => navigate(a.id)} style={{ flex: 1, background: a.pink ? DS.pinkBg : DS.white, borderRadius: "16px", padding: "14px 6px", cursor: "pointer", textAlign: "center", boxShadow: a.pink ? "0 6px 18px rgba(216,27,122,0.3)" : "0 3px 10px rgba(0,0,0,0.06)", border: a.pink ? "none" : `2px solid ${DS.mintDark}` }}>
              <div style={{ fontSize: "22px", marginBottom: "5px" }}>{a.icon}</div>
              <div style={{ color: a.pink ? "white" : DS.pink, fontWeight: "bold", fontSize: "11px" }}>{a.label}</div>
            </div>
          ))}
        </div>

        {/* All Features Grid */}
        <h3 style={{ fontSize: "15px", color: DS.textDark, fontWeight: "bold", margin: "0 0 12px" }}>All Features</h3>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "10px", marginBottom: "20px" }}>
          {[{ id: "detection", label: "Early Detection", icon: "🔍", bg: DS.pinkBg },
            { id: "tracker", label: "Symptom Tracker", icon: "📝", bg: DS.orangeBg },
            { id: "diet", label: "Diet & Lifestyle", icon: "🥗", bg: DS.greenBg },
            { id: "doctor", label: "Doctor Consult", icon: "🏥", bg: DS.blueBg },
            { id: "cycle", label: "Cycle Tracker", icon: "🗓️", bg: DS.purpleBg },
            { id: "reports", label: "Reports", icon: "📊", bg: "linear-gradient(160deg, #00796B 0%, #004D40 100%)" },
            { id: "awareness", label: "Awareness", icon: "💡", bg: "linear-gradient(160deg, #F57C00 0%, #BF360C 100%)" },
            { id: "community", label: "Community", icon: "💕", bg: "linear-gradient(160deg, #AD1457 0%, #880E4F 100%)" },
            { id: "profile", label: "Profile", icon: "👤", bg: "linear-gradient(160deg, #5E35B1 0%, #311B92 100%)" }].map(f => (
            <div key={f.id} onClick={() => navigate(f.id)} style={{ background: f.bg, borderRadius: "16px", padding: "16px 10px", cursor: "pointer", textAlign: "center", boxShadow: "0 4px 14px rgba(0,0,0,0.15)" }}>
              <div style={{ fontSize: "22px", marginBottom: "6px" }}>{f.icon}</div>
              <div style={{ color: "white", fontWeight: "bold", fontSize: "11px", lineHeight: 1.3 }}>{f.label}</div>
            </div>
          ))}
        </div>

        {/* Health Summary */}
        <h3 style={{ fontSize: "15px", color: DS.textDark, fontWeight: "bold", margin: "0 0 12px" }}>Health Summary</h3>
        <div style={{ display: "flex", gap: "10px", marginBottom: "20px" }}>
          {[{ label: "Days Tracked", value: logs?.length || 0, icon: "📅", color: DS.pink },
            { label: "Last Risk", value: lastDetection?.risk?.split(" ")[0] || "N/A", icon: "📊", color: DS.orange },
            { label: "Last Mood", value: lastLog?.mood || "N/A", icon: "😊", color: DS.green }].map(s => (
            <div key={s.label} style={{ flex: 1, background: DS.white, borderRadius: "14px", padding: "14px 8px", textAlign: "center", boxShadow: "0 3px 10px rgba(0,0,0,0.06)" }}>
              <div style={{ fontSize: "20px", marginBottom: "4px" }}>{s.icon}</div>
              <div style={{ fontSize: "14px", fontWeight: "bold", color: s.color, marginBottom: "2px" }}>{s.value}</div>
              <div style={{ fontSize: "10px", color: DS.textGray, lineHeight: 1.3 }}>{s.label}</div>
            </div>
          ))}
        </div>

        {lastLog && <div>
          <h3 style={{ fontSize: "15px", color: DS.textDark, fontWeight: "bold", margin: "0 0 10px" }}>Last Entry</h3>
          <Card style={{ borderLeft: `4px solid ${DS.pink}` }}>
            <div style={{ fontSize: "12px", color: DS.textGray, marginBottom: "8px" }}>{lastLog.date}</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
              {lastLog.symptoms?.length > 0 ? lastLog.symptoms.map(s => <Tag key={s}>{s}</Tag>) : <span style={{ color: DS.textGray, fontSize: "12px" }}>No symptoms logged</span>}
            </div>
          </Card>
        </div>}
      </div>
    </div>
  );
}







// ─── Main App ────────────────────────────────────────────────────────────────
export default function SaathApp() {
  const [showSplash, setShowSplash] = useState(true);
  const [user, setUser] = useState(null);
  const [screen, setScreen] = useState("home");
  const [logs, setLogs] = useState([]);
  const [detectionHistory, setDetectionHistory] = useState([]);
  const [cycleLogs, setCycleLogs] = useState([]);
  const [appReady, setAppReady] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      const savedUser = await Storage.get("saath-user");
      const savedLogs = await Storage.get("saath-logs");
      const savedDetections = await Storage.get("saath-detections");
      const savedCycles = await Storage.get("saath-cycles");
      if (savedUser) setUser(savedUser);
      if (savedLogs) setLogs(savedLogs);
      if (savedDetections) setDetectionHistory(savedDetections);
      if (savedCycles) setCycleLogs(savedCycles);
      setAppReady(true);
    };
    loadData();
  }, []);

  const handleLogin = async (userData) => { setUser(userData); await Storage.set("saath-user", userData); };
  const handleSaveLog = async (entry) => { const u = [entry, ...logs]; setLogs(u); await Storage.set("saath-logs", u); };
  const handleSaveDetection = async (entry) => { const u = [entry, ...detectionHistory]; setDetectionHistory(u); await Storage.set("saath-detections", u); };
  const handleSaveCycle = async (entry) => { const u = [entry, ...cycleLogs]; setCycleLogs(u); await Storage.set("saath-cycles", u); };
  const handleUpdateUser = async (userData) => { setUser(userData); await Storage.set("saath-user", userData); };
  const handleClearData = async () => {
    setLogs([]); setDetectionHistory([]); setCycleLogs([]);
    await Storage.set("saath-logs", []); await Storage.set("saath-detections", []); await Storage.set("saath-cycles", []);
  };

  if (showSplash) return <Splash onDone={() => setShowSplash(false)} />;
  if (!appReady) return <div style={{ minHeight: "100vh", background: DS.pinkBg, display: "flex", alignItems: "center", justifyContent: "center" }}><Spinner /></div>;
  if (!user) return <Login onLogin={handleLogin} />;

  const props = { navigate: setScreen, user, logs, detectionHistory, cycleLogs };

  return (
    <div style={{ minHeight: "100vh", background: DS.mint, fontFamily: "'Trebuchet MS', sans-serif", maxWidth: "420px", margin: "0 auto" }}>
      <style>{`@keyframes pop{from{transform:scale(0.3);opacity:0}to{transform:scale(1);opacity:1}} @keyframes spin{to{transform:rotate(360deg)}} @keyframes bounce{0%,60%,100%{transform:translateY(0)}30%{transform:translateY(-6px)}}`}</style>
      {screen === "home"      && <Dashboard {...props} />}
      {screen === "agent"     && <AgentScreen {...props} />}
      {screen === "detection" && <EarlyDetection {...props} onSaveDetection={handleSaveDetection} />}
      {screen === "tracker"   && <SymptomTracker {...props} onSaveLog={handleSaveLog} />}
      {screen === "diet"      && <DietLifestyle {...props} />}
      {screen === "doctor"    && <DoctorConsult {...props} />}
      {screen === "cycle"     && <CycleTracker {...props} onSaveCycle={handleSaveCycle} />}
      {screen === "reports"   && <ReportsCharts {...props} />}
      {screen === "awareness" && <AwarenessSection {...props} />}
      {screen === "community" && <CommunitySupport {...props} />}
      {screen === "profile"   && <ProfileSettings {...props} onUpdateUser={handleUpdateUser} onClearData={handleClearData} />}
    </div>
  );
}
