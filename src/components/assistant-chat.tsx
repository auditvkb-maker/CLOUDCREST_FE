import { type ReactNode, useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Loader2, Send, Sparkles, ShieldAlert } from "lucide-react";

const BACKEND = (import.meta.env.VITE_BACKEND_URL || "").replace(/\/$/, "");

type Msg = { role: "user" | "assistant"; content: string; sources?: { name: string; slug: string }[] };

// Same patterns the backend removes before the model sees a question. Applied before handing a
// question to the ticket form too, because a ticket is stored.
const MASKS: [RegExp, string][] = [
  [/\b[A-Z]{5}\d{4}[A-Z]\b/gi, "[PAN removed]"],
  [/\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, "[Aadhaar removed]"],
  [/(?:\+91[\s-]?)?\b[6-9]\d{9}\b/g, "[phone removed]"],
];
const maskIds = (s: string) => MASKS.reduce((t, [re, label]) => t.replace(re, label), s);

// Minimal Markdown for assistant answers — paragraphs, bullet/numbered lists and **bold**.
// Built from React elements (never dangerouslySetInnerHTML), so model output can't inject HTML.
const LIST_RE = /^\s*([-*•]|\d+[.)])\s+/;
function inline(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const re = /\*\*(.+?)\*\*/g;
  let last = 0;
  let key = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) nodes.push(text.slice(last, m.index));
    nodes.push(<strong key={key++}>{m[1]}</strong>);
    last = m.index + m[0].length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}
function Markdown({ text }: { text: string }) {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  let i = 0;
  let key = 0;
  while (i < lines.length) {
    if (!lines[i].trim()) {
      i++;
      continue;
    }
    if (LIST_RE.test(lines[i])) {
      const ordered = /^\s*\d+[.)]\s+/.test(lines[i]);
      const items: string[] = [];
      while (i < lines.length && LIST_RE.test(lines[i])) {
        items.push(lines[i].replace(LIST_RE, ""));
        i++;
      }
      blocks.push(
        ordered ? (
          <ol key={key++} className="list-decimal pl-4 space-y-1">
            {items.map((it, j) => (
              <li key={j}>{inline(it)}</li>
            ))}
          </ol>
        ) : (
          <ul key={key++} className="list-disc pl-4 space-y-1">
            {items.map((it, j) => (
              <li key={j}>{inline(it)}</li>
            ))}
          </ul>
        ),
      );
      continue;
    }
    const para: string[] = [];
    while (i < lines.length && lines[i].trim() && !LIST_RE.test(lines[i])) {
      para.push(lines[i]);
      i++;
    }
    blocks.push(<p key={key++}>{inline(para.join(" "))}</p>);
  }
  return <div className="space-y-2 leading-relaxed">{blocks}</div>;
}

const STARTERS = [
  "What documents do I need for GST registration?",
  "How much does DIN cost?",
  "Which trade mark classes fit a bakery?",
];

// Generic, honest waiting messages — they cycle until the answer arrives, so the chat always
// looks busy without claiming a specific step that may not have happened on a fast reply.
const THINKING = ["Thinking…", "Searching…", "Working on it…", "Almost there…"];

/**
 * FoundersKite Assistant chat, inside the support panel. The backend (/api/assistant/chat) looks up
 * fees, documents and rules in the catalog for each question and has the model answer from those,
 * so answers match the service pages. `onEscalate` hands the question to the ticket form.
 */
export function AssistantChat({ onEscalate }: { onEscalate: (question: string) => void }) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [masked, setMasked] = useState(false);
  const [thinking, setThinking] = useState(0);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages, busy]);

  // Cycle the waiting messages, looping, until the answer arrives.
  useEffect(() => {
    if (!busy) {
      setThinking(0);
      return;
    }
    const id = setInterval(() => setThinking((n) => (n + 1) % THINKING.length), 1800);
    return () => clearInterval(id);
  }, [busy]);

  const ask = async (text: string) => {
    const q = text.trim();
    if (!q || busy) return;
    setErr(null);
    const next: Msg[] = [...messages, { role: "user", content: q }];
    setMessages(next);
    setInput("");
    setBusy(true);
    try {
      const res = await fetch(`${BACKEND}/api/assistant/chat`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next.map(({ role, content }) => ({ role, content })) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "The assistant couldn't answer right now.");
      if (data.masked) setMasked(true);
      setMessages([...next, { role: "assistant", content: data.answer, sources: data.sources }]);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  };

  const lastQuestion = [...messages].reverse().find((m) => m.role === "user")?.content ?? "";

  return (
    <div className="flex flex-col h-[22rem]">
      <div className="flex-1 overflow-y-auto space-y-3 pr-1">
        {messages.length === 0 && (
          <div className="space-y-2">
            <p className="text-[12px] text-muted-foreground">
              Ask about any FoundersKite service: fees, documents, eligibility or trade mark classes.
            </p>
            {STARTERS.map((s) => (
              <button
                key={s}
                onClick={() => ask(s)}
                className="block w-full text-left text-[12px] px-3 py-2 rounded-lg border border-border hover:bg-muted/60"
              >
                {s}
              </button>
            ))}
          </div>
        )}

        {messages.map((m, i) => (
          <div key={i} className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
            <div
              className={
                m.role === "user"
                  ? "max-w-[85%] rounded-2xl rounded-br-sm bg-primary text-primary-foreground px-3 py-2 text-[13px] whitespace-pre-wrap"
                  : "max-w-[90%] rounded-2xl rounded-bl-sm bg-muted px-3 py-2 text-[13px] whitespace-pre-wrap"
              }
            >
              {m.role === "assistant" ? <Markdown text={m.content} /> : m.content}
              {m.sources && m.sources.length > 0 && (
                <div className="mt-2 pt-2 border-t border-border/60 flex flex-wrap gap-1.5">
                  {m.sources.map((s) => (
                    <Link
                      key={s.slug}
                      to="/m/$slug"
                      params={{ slug: s.slug }}
                      className="text-[11px] font-medium text-primary hover:underline"
                    >
                      {s.name} →
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

        {busy && (
          <div className="flex items-center gap-2 text-[12px] text-muted-foreground" role="status">
            <Loader2 className="size-3.5 animate-spin" />
            <span className="transition-opacity">{THINKING[thinking]}</span>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {masked && (
        <div className="mt-2 flex items-start gap-1.5 text-[11px] text-muted-foreground">
          <ShieldAlert className="size-3.5 shrink-0 mt-px" />
          ID numbers and contact details are removed before your question is processed. Upload documents in your application instead.
        </div>
      )}
      {err && <div className="mt-2 text-[12px] text-destructive">{err}</div>}

      <form
        className="mt-2 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          ask(input);
        }}
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          maxLength={2000}
          placeholder="Ask a question…"
          className="flex-1 bg-input border border-border rounded-lg px-3 py-2 text-sm ring-focus"
        />
        <button
          type="submit"
          disabled={busy || !input.trim()}
          aria-label="Send question"
          className="px-3 rounded-lg gradient-brand text-white shadow-brand disabled:opacity-60"
        >
          <Send className="size-4" />
        </button>
      </form>

      <div className="mt-2 flex items-center justify-between text-[11px] text-muted-foreground">
        <span className="flex items-center gap-1">
          <Sparkles className="size-3" /> AI answers; a CA confirms before filing.
        </span>
        {messages.length > 0 && (
          <button onClick={() => onEscalate(maskIds(lastQuestion))} className="font-semibold text-primary hover:underline">
            Ask a person
          </button>
        )}
      </div>
    </div>
  );
}
