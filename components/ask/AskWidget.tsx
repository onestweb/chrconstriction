"use client";

/* ==================================================================
   Ask + WhatsApp launcher, the same logic on all ten sites.
   Only the words (ask-config.tsx) and the look (ask-theme.css) change
   per company. Based on the Ask Onest behaviour:

   - One floating button that keeps switching between the AI and WhatsApp.
     Tapping it opens a small menu: Instant answers (AI chat) or WhatsApp.
   - The AI chat greets, offers three quick buttons (the last one opens the
     details card), answers typed questions from the company's notes via
     the chat Worker, and falls back to the quick answers if the AI is slow,
     down or over its limit. The visitor never sees an error screen.
   - The AI never asks for details itself. When it adds the [LEAD] signal
     (the Worker turns it into lead: true), a card asks for name and
     WhatsApp number only, then saves a lead in the CRM with the chat.
   - The chat is kept for this tab only (sessionStorage).
   - Phone keyboard: the chat sits above it, extras hide while typing,
     16px fields (no iPhone zoom), right keypad for the number.
   ================================================================== */
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

export type AskQuick = { q: string; a: string | null };
export type AskLang = "en" | "af";
export type AskConfig = {
  id: string;
  name: string;
  short: string;
  assistant: string;
  logo: string;
  greet: string;
  quick: AskQuick[];
  waNumber: string;
  waHello: string;
  privacyUrl?: string;
  /** Afrikaans words, for a bilingual site (Fouché). */
  af?: { assistant: string; greet: string; quick: AskQuick[]; waHello: string };
  launcher: (p: { face: "ai" | "wa"; lang: AskLang; round: number }) => ReactNode;
};

const CRM_URL = (process.env.NEXT_PUBLIC_CRM_URL ?? "https://crm.onestbuild.workers.dev").trim().replace(/\/$/, "");
const CHAT_URL = (process.env.NEXT_PUBLIC_CHAT_URL ?? "https://chat.onestbuild.workers.dev").trim().replace(/\/$/, "");
const DEMO_PHONE = (process.env.NEXT_PUBLIC_DEMO_PHONE ?? "").replace(/\D/g, "");

type Msg = { id: string; role: "user" | "assistant"; text: string; card?: boolean };
type View = null | "menu" | "chat";

const T = {
  en: {
    menuTitle: (s: string) => `Chat with ${s}`, menuSub: "How would you like to chat?",
    aiTitle: "Instant answers", aiSub: "Ask our AI assistant, any time", waTitle: "WhatsApp", waSub: (s: string) => `Chat to a person at ${s}`,
    aiLabel: "AI assistant", strip: "Rather talk to a person? WhatsApp us", placeholder: "Type your question…",
    disclaimer: (s: string) => `AI answers can be wrong. Prices and dates are always confirmed by the ${s} team.`,
    down: (s: string) => `Here are some quick answers. If your question isn't covered, tap the last button and the ${s} team will reply personally.`,
    leadAsk: "Great! Leave your name and number and we'll WhatsApp you as soon as we can, during work hours.",
    cardTitle: "Where should we reply?", name: "Your name", number: "WhatsApp number", namePh: "e.g. Thabo",
    send: "Send my details", sending: "Sending…", later: "Not now, keep chatting",
    errName: "Please enter your name.", errNum: "Please enter a WhatsApp number like 061 419 0434 (or with +country code).",
    privacy: (s: string) => `Sending shares your name, number and this chat with the ${s} team.`, privacyLink: "Privacy policy",
    saved: (f: string, s: string, n: string) => `Thanks, ${f}! Your details are with the ${s} team, and we'll WhatsApp you on ${n} shortly. Want to carry on now?`,
    notSaved: "Sorry, I couldn't pass that on just now. Try again, or tap below to send it on WhatsApp: your chat goes with it.",
    already: "We already have your details, and the team will WhatsApp you. Tap below to carry on there now.",
    contWa: "Continue on WhatsApp", sendWa: "Send it on WhatsApp", back: "Back", close: "Close",
    open: (s: string) => `Chat with ${s}: AI assistant or WhatsApp`, you: "Visitor",
  },
  af: {
    menuTitle: (s: string) => `Gesels met ${s}`, menuSub: "Hoe wil jy gesels?",
    aiTitle: "Kitsantwoorde", aiSub: "Vra ons AI-assistent, enige tyd", waTitle: "WhatsApp", waSub: (s: string) => `Praat met iemand by ${s}`,
    aiLabel: "AI-assistent", strip: "Eerder met iemand praat? WhatsApp ons", placeholder: "Tik jou vraag…",
    disclaimer: (s: string) => `AI-antwoorde kan verkeerd wees. Pryse en datums word altyd deur die ${s}-span bevestig.`,
    down: (s: string) => `Hier is 'n paar vinnige antwoorde. As jou vraag nie hier is nie, tik die laaste knoppie en die ${s}-span antwoord jou persoonlik.`,
    leadAsk: "Lekker! Los jou naam en nommer en ons WhatsApp jou so gou as moontlik, binne werksure.",
    cardTitle: "Waarheen moet ons antwoord?", name: "Jou naam", number: "WhatsApp-nommer", namePh: "bv. Johan",
    send: "Stuur my besonderhede", sending: "Stuur…", later: "Nie nou nie, gesels verder",
    errName: "Tik asseblief jou naam.", errNum: "Tik asseblief 'n WhatsApp-nommer soos 061 419 0434 (of met +landkode).",
    privacy: (s: string) => `Deur te stuur deel jy jou naam, nommer en hierdie gesprek met die ${s}-span.`, privacyLink: "Privaatheidsbeleid",
    saved: (f: string, s: string, n: string) => `Dankie, ${f}! Jou besonderhede is by die ${s}-span, en ons WhatsApp jou binnekort op ${n}. Wil jy nou verder gesels?`,
    notSaved: "Jammer, ek kon dit nie nou deurstuur nie. Probeer weer, of tik hieronder om dit op WhatsApp te stuur: jou gesprek gaan saam.",
    already: "Ons het reeds jou besonderhede, en die span sal jou WhatsApp. Tik hieronder om nou daar verder te gesels.",
    contWa: "Gaan voort op WhatsApp", sendWa: "Stuur dit op WhatsApp", back: "Terug", close: "Maak toe",
    open: (s: string) => `Gesels met ${s}: AI-assistent of WhatsApp`, you: "Besoeker",
  },
};

const uid = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);

function store<T>(key: string, fallback: T): T {
  try {
    const v = sessionStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}
function save(key: string, v: unknown) {
  try { sessionStorage.setItem(key, JSON.stringify(v)); } catch {}
}

/** 061…, 27…, +27…, or any +international number → digits with country code, or "" if not valid. */
function normaliseMobile(v: string): string {
  const s = v.replace(/[\s()-]/g, "");
  if (/^0[6-8]\d{8}$/.test(s)) return "27" + s.slice(1);
  if (/^\+?27[6-8]\d{8}$/.test(s)) return s.replace("+", "");
  if (/^\+[1-9]\d{7,14}$/.test(s)) return s.slice(1);
  return "";
}

const WaGlyph = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className="ask-ic"><path fill="currentColor" d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.39-1.47-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.07c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.7.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2-1.41.25-.7.25-1.29.18-1.41-.08-.13-.27-.2-.57-.35M12.05 21.79h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88 2.64 0 5.12 1.03 6.99 2.9a9.82 9.82 0 0 1 2.89 6.99c0 5.45-4.44 9.88-9.88 9.88m8.41-18.3A11.82 11.82 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.69 1.45h.01c6.55 0 11.89-5.34 11.89-11.89a11.82 11.82 0 0 0-3.48-8.41" /></svg>
);
export const AskIcons = {
  wa: WaGlyph,
  ai: () => (<svg viewBox="0 0 24 24" aria-hidden="true" className="ask-ic"><path fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4A1.5 1.5 0 0 1 4 14.5z" /><path fill="currentColor" d="M12 6.3l.85 2.3 2.3.85-2.3.85L12 12.6l-.85-2.3-2.3-.85 2.3-.85z" /></svg>),
  spark: () => (<svg viewBox="0 0 24 24" aria-hidden="true" className="ask-ic"><path fill="currentColor" d="M12 2l2.1 5.9L20 10l-5.9 2.1L12 18l-2.1-5.9L4 10l5.9-2.1zM19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z" /></svg>),
  bolt: () => (<svg viewBox="0 0 24 24" aria-hidden="true" className="ask-ic"><path fill="currentColor" d="M13.5 2 4 14h6.5L9 22l11-13h-6.8z" /></svg>),
  drop: () => (<svg viewBox="0 0 24 24" aria-hidden="true" className="ask-ic"><path fill="currentColor" d="M12 2.5S5.5 10 5.5 14.5a6.5 6.5 0 0 0 13 0C18.5 10 12 2.5 12 2.5z" /></svg>),
};
const IcX = () => (<svg viewBox="0 0 24 24" aria-hidden="true" className="ask-ic"><path fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" d="M6 6l12 12M18 6 6 18" /></svg>);
const IcBack = () => (<svg viewBox="0 0 24 24" aria-hidden="true" className="ask-ic"><path fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" d="M15 5l-7 7 7 7" /></svg>);
const IcSend = () => (<svg viewBox="0 0 24 24" aria-hidden="true" className="ask-ic"><path fill="currentColor" d="M3.4 20.4 21 12 3.4 3.6 3.4 10l12.6 2-12.6 2z" /></svg>);
const IcArr = () => (<svg viewBox="0 0 24 24" aria-hidden="true" className="ask-ic ask-arr"><path fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>);

export default function AskWidget({ config: c }: { config: AskConfig }) {
  const bilingual = !!c.af;
  const [lang, setLang] = useState<AskLang>("en");
  const t = T[lang];
  const words = lang === "af" && c.af ? c.af : { assistant: c.assistant, greet: c.greet, quick: c.quick, waHello: c.waHello };
  const wa = DEMO_PHONE || c.waNumber.replace(/\D/g, "");

  const [view, setView] = useState<View>(null);
  const [face, setFace] = useState<"ai" | "wa">("ai");
  const [round, setRound] = useState(0);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [typing, setTyping] = useState(false);
  const [input, setInput] = useState("");
  const [cardOpen, setCardOpen] = useState(false);
  const [saved, setSaved] = useState(false);
  const [ready, setReady] = useState(false);
  const [kbOpen, setKbOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const key = `ask:${c.id}`;

  // restore this tab's chat and language
  useEffect(() => {
    const s = store<{ msgs: Msg[]; saved: boolean; cardOpen: boolean }>(key, { msgs: [], saved: false, cardOpen: false });
    setMsgs(s.msgs); setSaved(s.saved); setCardOpen(s.cardOpen && !s.saved);
    if (bilingual) {
      let l: AskLang = /^af\b/i.test(navigator.language || "") ? "af" : "en";
      try { const v = localStorage.getItem("ask:lang"); if (v === "af" || v === "en") l = v; } catch {}
      setLang(l);
    }
    const id = window.setTimeout(() => setReady(true), 900);
    return () => window.clearTimeout(id);
  }, [key, bilingual]);
  useEffect(() => { save(key, { msgs, saved, cardOpen }); }, [key, msgs, saved, cardOpen]);

  // the AI ↔ WhatsApp loop (pauses while open)
  useEffect(() => {
    if (view) return;
    const id = window.setTimeout(() => {
      setFace((f) => (f === "ai" ? "wa" : "ai"));
      if (face === "wa") setRound((r) => r + 1);
    }, face === "ai" ? 3600 : 2600);
    return () => window.clearTimeout(id);
  }, [face, view]);

  // newest message always in view
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [msgs, typing, cardOpen, view]);

  // phone keyboard: keep the chat above it
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const onResize = () => {
      const kb = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      rootRef.current?.style.setProperty("--ask-kb", `${kb}px`);
      rootRef.current?.style.setProperty("--ask-vh", `${vv.height}px`);
      setKbOpen(kb > 120);
    };
    onResize();
    vv.addEventListener("resize", onResize);
    vv.addEventListener("scroll", onResize);
    return () => { vv.removeEventListener("resize", onResize); vv.removeEventListener("scroll", onResize); };
  }, []);

  // Escape closes; tap outside closes the menu
  useEffect(() => {
    if (!view) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setView(null); launcherRef.current?.focus(); } };
    const onDown = (e: PointerEvent) => { if (view === "menu" && rootRef.current && !rootRef.current.contains(e.target as Node)) setView(null); };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("pointerdown", onDown); };
  }, [view]);

  const pickLang = (l: AskLang) => {
    setLang(l);
    try { localStorage.setItem("ask:lang", l); } catch {}
    if (view === "chat") setMsgs((m) => [...m, { id: uid(), role: "assistant", text: (l === "af" && c.af ? c.af.greet : c.greet) }]);
  };

  const waLink = (text: string) => `https://wa.me/${wa}?text=${encodeURIComponent(text)}`;
  const openWa = (text: string) => { window.open(waLink(text), "_blank", "noopener,noreferrer"); };

  const openChat = () => {
    setView("chat");
    if (!msgs.length) setMsgs([{ id: uid(), role: "assistant", text: words.greet }]);
  };

  const transcript = (list: Msg[], max = 2000) => {
    const lines = list.filter((m) => !m.card).map((m) => `${m.role === "user" ? t.you : words.assistant}: ${m.text}`);
    let out = lines.join("\n");
    while (out.length > max && lines.length > 1) { lines.shift(); out = lines.join("\n"); }
    return out.slice(-max);
  };

  const showCard = useCallback(() => {
    if (saved) return;
    setCardOpen(true);
  }, [saved]);

  const ask = async (text: string, history: Msg[]) => {
    setTyping(true);
    const ctl = new AbortController();
    const timer = window.setTimeout(() => ctl.abort(), 12000);
    try {
      const res = await fetch(`${CHAT_URL}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history.filter((m) => !m.card).slice(-10).map((m) => ({ role: m.role, content: m.text.slice(0, 600) })), lang, company: "" }),
        signal: ctl.signal, mode: "cors", credentials: "omit",
      });
      const j = (await res.json().catch(() => ({}))) as { ok?: boolean; reply?: string; lead?: boolean };
      if (!res.ok || !j.ok || !j.reply) throw new Error("fallback");
      setMsgs((m) => [...m, { id: uid(), role: "assistant", text: j.reply as string }]);
      if (j.lead) showCard();
    } catch {
      setMsgs((m) => [...m, { id: uid(), role: "assistant", text: t.down(c.short) }]);
    } finally {
      window.clearTimeout(timer);
      setTyping(false);
    }
  };

  const sendText = (e?: React.FormEvent) => {
    e?.preventDefault();
    const v = input.trim().slice(0, 600);
    if (!v || typing) return;
    const next = [...msgs, { id: uid(), role: "user" as const, text: v }];
    setMsgs(next); setInput("");
    void ask(v, next);
  };

  const quickTap = (q: AskQuick) => {
    const next: Msg[] = [...msgs, { id: uid(), role: "user", text: q.q }];
    if (q.a === null) {
      next.push({ id: uid(), role: "assistant", text: saved ? t.already : t.leadAsk });
      setMsgs(next); showCard();
    } else {
      setTyping(true);
      setMsgs(next);
      window.setTimeout(() => { setMsgs((m) => [...m, { id: uid(), role: "assistant", text: q.a as string }]); setTyping(false); }, 450);
    }
  };

  const continueText = (name?: string) => {
    const tail = msgs.filter((m) => !m.card).slice(-6).map((m) => `${m.role === "user" ? (lang === "af" ? "Ek" : "Me") : words.assistant}: ${m.text}`).join("\n");
    const hi = name
      ? (lang === "af" ? `Hallo ${c.short}, dis ${name}. Ek het met ${words.assistant} op julle webwerf gesels.` : `Hi ${c.short}, it's ${name}. I was chatting to ${words.assistant} on your website.`)
      : words.waHello;
    return tail ? `${hi}\n\n${tail}` : hi;
  };

  const rootClass = ["ask-root", `ask-${c.id}`, ready ? "is-ready" : "", view ? "is-open" : "", view === "chat" ? "chat-open" : "", kbOpen && view === "chat" ? "kb-open" : ""].filter(Boolean).join(" ");
  const quickVisible = !typing && !cardOpen;

  return (
    <div ref={rootRef} className={rootClass} data-face={face} data-lang={lang} data-round={round % 2 ? "odd" : "even"}>
      {view && <div className="ask-dim" aria-hidden="true" onClick={() => setView(null)} />}
      {view === "menu" && (
        <div className="ask-menu" role="dialog" aria-label={t.menuSub}>
          <div className="ask-menu-h">
            <span className="ask-av"><img src={c.logo} alt="" /></span>
            <div><b>{t.menuTitle(c.short)}</b><span>{t.menuSub}</span></div>
            {bilingual && <LangToggle lang={lang} onPick={pickLang} />}
          </div>
          <button type="button" className="ask-opt ai" onClick={openChat}>
            <span className="ask-oi"><AskIcons.spark /></span>
            <span className="ask-ot"><b>{t.aiTitle}</b><span>{t.aiSub}</span></span>
            <IcArr />
          </button>
          <button type="button" className="ask-opt wa" onClick={() => { setView(null); openWa(words.waHello); }}>
            <span className="ask-oi"><WaGlyph /></span>
            <span className="ask-ot"><b>{t.waTitle}</b><span>{t.waSub(c.short)}</span></span>
            <IcArr />
          </button>
        </div>
      )}

      {view === "chat" && (
        <div className="ask-chat" role="dialog" aria-label={words.assistant}>
          <div className="ask-ch">
            <button type="button" className="ask-ibtn" onClick={() => setView("menu")} aria-label={t.back}><IcBack /></button>
            <span className="ask-av"><img src={c.logo} alt="" /></span>
            <div className="ask-tt"><b>{words.assistant}</b><span>{t.aiLabel}</span></div>
            {bilingual && <LangToggle lang={lang} onPick={pickLang} />}
            <button type="button" className="ask-ibtn" onClick={() => { setView(null); launcherRef.current?.focus(); }} aria-label={t.close}><IcX /></button>
          </div>
          <button type="button" className="ask-strip" onClick={() => openWa(continueText())}><WaGlyph /><span>{t.strip}</span></button>
          <div className="ask-msgs" ref={listRef} aria-live="polite">
            {msgs.map((m) => m.role === "assistant" ? (
              <div className="ask-botrow" key={m.id}><span className="ask-mini"><img src={c.logo} alt="" /></span><div className="ask-b bot">{m.text}</div></div>
            ) : (
              <div className="ask-b me" key={m.id}>{m.text}</div>
            ))}
            {saved && <button type="button" className="ask-btn wa ask-cont" onClick={() => openWa(continueText(store<string>(`${key}:name`, "")))}><WaGlyph /> {t.contWa}</button>}
            {cardOpen && !saved && (
              <DetailsCard
                c={c} t={t} lang={lang}
                onLater={() => setCardOpen(false)}
                onSaved={(name, number) => {
                  const first = name.split(/\s+/)[0];
                  save(`${key}:name`, name);
                  setCardOpen(false); setSaved(true);
                  setMsgs((m) => [...m, { id: uid(), role: "assistant", text: t.saved(first, c.short, number) }]);
                }}
                transcript={() => transcript(msgs)}
                waFallback={(name, number) => openWa(`${continueText(name)}\n\n${lang === "af" ? "My nommer" : "My number"}: ${number}`)}
              />
            )}
            {typing && <div className="ask-botrow"><span className="ask-mini"><img src={c.logo} alt="" /></span><div className="ask-b bot ask-dots"><i /><i /><i /></div></div>}
          </div>
          {quickVisible && (
            <div className="ask-quick">
              {words.quick.map((q) => (
                <button type="button" key={q.q} className={`ask-q${q.a === null ? " lead" : ""}`} onClick={() => quickTap(q)}>{q.q}</button>
              ))}
            </div>
          )}
          <form className="ask-compose" onSubmit={sendText}>
            <input
              id={`ask-in-${c.id}`} type="text" value={input} maxLength={600} placeholder={t.placeholder} aria-label={t.placeholder}
              onChange={(e) => setInput(e.target.value)} enterKeyHint="send" autoComplete="off"
            />
            <button type="submit" className="ask-send" disabled={!input.trim() || typing} aria-label="Send"><IcSend /></button>
          </form>
          <div className="ask-disc">{t.disclaimer(c.short)}</div>
        </div>
      )}

      <button
        ref={launcherRef} type="button" className="ask-launcher" aria-haspopup="dialog" aria-expanded={!!view}
        aria-label={t.open(c.name)}
        onClick={() => setView((v) => (v ? null : "menu"))}
      >
        {c.launcher({ face, lang, round })}
      </button>
    </div>
  );
}

function LangToggle({ lang, onPick }: { lang: AskLang; onPick: (l: AskLang) => void }) {
  return (
    <div className="ask-lt" role="group" aria-label="Language / Taal">
      <button type="button" aria-pressed={lang === "af"} onClick={() => onPick("af")}>AF</button>
      <button type="button" aria-pressed={lang === "en"} onClick={() => onPick("en")}>EN</button>
    </div>
  );
}

function DetailsCard({ c, t, lang, onLater, onSaved, transcript, waFallback }: {
  c: AskConfig; t: (typeof T)["en"]; lang: AskLang;
  onLater: () => void; onSaved: (name: string, number: string) => void;
  transcript: () => string; waFallback: (name: string, number: string) => void;
}) {
  const [name, setName] = useState("");
  const [num, setNum] = useState("");
  const [hp, setHp] = useState("");
  const [err, setErr] = useState<{ name?: string; num?: string }>({});
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const ref = useRef<string>("");
  if (!ref.current) ref.current = uid();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const n = name.trim();
    const mobile = normaliseMobile(num);
    const errs: typeof err = {};
    if (n.replace(/[^\p{L}]/gu, "").length < 2) errs.name = t.errName;
    if (!mobile) errs.num = t.errNum;
    setErr(errs);
    if (errs.name || errs.num) return;
    setBusy(true); setFailed(false);
    const ctl = new AbortController();
    const timer = window.setTimeout(() => ctl.abort(), 10000);
    try {
      const res = await fetch(`${CRM_URL}/api/lead`, {
        method: "POST", headers: { "Content-Type": "application/json" }, mode: "cors", credentials: "omit", keepalive: true, signal: ctl.signal,
        body: JSON.stringify({
          name: n, phone: num.trim(), email: "",
          about: `Website · AI chat (${c.short})\n\n${transcript()}`.slice(0, 4800),
          services: [lang === "af" ? "Webwerf-klets" : "Website AI chat"],
          details: { source: "Website · AI chat", whatsapp: `+${mobile}`, language: lang, consent: true },
          via: "chat", company: hp, submissionId: ref.current, page: window.location.pathname,
        }),
      });
      if (!res.ok) throw new Error(String(res.status));
      onSaved(n, num.trim());
    } catch {
      setFailed(true);
    } finally {
      window.clearTimeout(timer);
      setBusy(false);
    }
  };

  return (
    <form className="ask-card" onSubmit={submit} noValidate>
      <b>{t.cardTitle}</b>
      <label>{t.name}
        <input id={`ask-nm-${c.id}`} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder={t.namePh} aria-invalid={!!err.name} />
      </label>
      {err.name && <span className="ask-err" role="alert">{err.name}</span>}
      <label>{t.number}
        <input id={`ask-ph-${c.id}`} value={num} onChange={(e) => setNum(e.target.value)} type="tel" inputMode="tel" autoComplete="tel" placeholder="061 419 0434" aria-invalid={!!err.num} />
      </label>
      {err.num && <span className="ask-err" role="alert">{err.num}</span>}
      <input className="ask-hp" tabIndex={-1} autoComplete="off" aria-hidden="true" name="company" value={hp} onChange={(e) => setHp(e.target.value)} />
      {failed && <span className="ask-err" role="alert">{t.notSaved}</span>}
      <div className="ask-row">
        <button type="submit" className="ask-btn" disabled={busy}>{busy ? t.sending : t.send}</button>
        <button type="button" className="ask-btn ghost" onClick={onLater}>{t.later}</button>
      </div>
      {failed && <button type="button" className="ask-btn wa" onClick={() => waFallback(name.trim(), num.trim())}><WaGlyph /> {t.sendWa}</button>}
      <small>{t.privacy(c.short)}{c.privacyUrl ? <> <a href={c.privacyUrl} target="_blank" rel="noopener">{t.privacyLink}</a></> : null}</small>
    </form>
  );
}
