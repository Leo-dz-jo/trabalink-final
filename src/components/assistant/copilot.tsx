import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUp,
  ArrowUpRight,
  CloudOff,
  RotateCcw,
  Sparkles,
  X,
} from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useNavigate } from "react-router";
import { useConvex } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useViewer } from "@/hooks/use-viewer";
import {
  ROLE_PROMPTS,
  isLocalIntent,
  localCopilotReply,
  type CopilotLink,
  type CopilotReply,
} from "@/lib/copilot-local";
import { cn } from "@/lib/utils";

type Message = {
  id: string;
  role: "user" | "assistant";
  text: string;
  highlights?: string[];
  links?: CopilotLink[];
  suggestions?: string[];
};

const OFFLINE_PROMPTS = [
  "How does scoring work?",
  "How do I apply?",
  "Who can see my data?",
];

const REPLY_TIMEOUT_MS = 12_000;

function subscribeToConnection(onChange: () => void) {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
}

function useOnline() {
  return useSyncExternalStore(
    subscribeToConnection,
    () => navigator.onLine,
    () => true,
  );
}

function greetingFor(role: string, firstName: string): Message {
  const intro =
    role === "employer"
      ? "I can brief your pipeline, rank candidates, flag follow-ups, and review your job posts."
      : role === "admin"
        ? "I can summarize accounts and job posts and point you to what needs review."
        : "I can rank open roles against your profile, check a specific role, name your gaps, and track applications.";
  return {
    id: `welcome-${role}`,
    role: "assistant",
    text: `Hi ${firstName}. ${intro}`,
    suggestions: ROLE_PROMPTS[role] ?? ROLE_PROMPTS.applicant,
  };
}

export function Copilot({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { viewer } = useViewer();
  const convex = useConvex();
  const navigate = useNavigate();
  const online = useOnline();

  const role = viewer?.user.role ?? "applicant";
  const firstName =
    role === "employer"
      ? (viewer?.employer?.companyName ?? viewer?.user.name ?? "there")
      : (viewer?.applicant?.fullName?.split(" ")[0] ??
        viewer?.user.name?.split(" ")[0] ??
        "there");

  const [messages, setMessages] = useState<Message[]>(() => [
    greetingFor(role, firstName),
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const sequence = useRef(0);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => inputRef.current?.focus(), 220);
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onOpenChange(false);
    }
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onOpenChange]);

  function nextId(prefix: string) {
    sequence.current += 1;
    return `${prefix}-${sequence.current}`;
  }

  function scrollToEnd() {
    const element = scrollRef.current;
    if (element) element.scrollTo({ top: element.scrollHeight, behavior: "smooth" });
  }

  function pushReply(reply: CopilotReply) {
    setMessages((previous) => [
      ...previous,
      {
        id: nextId("assistant"),
        role: "assistant",
        text: reply.answer,
        highlights: reply.highlights,
        links: reply.links,
        suggestions: reply.suggestions,
      },
    ]);
    requestAnimationFrame(scrollToEnd);
  }

  async function ask(value: string) {
    const text = value.trim();
    if (!text || busy) return;

    setMessages((previous) => [
      ...previous,
      { id: nextId("user"), role: "user", text },
    ]);
    setInput("");
    requestAnimationFrame(scrollToEnd);

    if (isLocalIntent(text, role)) {
      pushReply(localCopilotReply({ prompt: text, role, firstName }));
      return;
    }

    if (!online) {
      pushReply(localCopilotReply({ prompt: text, role, firstName, mode: "offline" }));
      return;
    }

    setBusy(true);
    try {
      const timer = new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error("timeout")), REPLY_TIMEOUT_MS);
      });
      const reply = (await Promise.race([
        convex.query(api.assistant.ask, { prompt: text }),
        timer,
      ])) as CopilotReply;
      pushReply(reply);
    } catch {
      pushReply(localCopilotReply({ prompt: text, role, firstName, mode: "error" }));
    } finally {
      setBusy(false);
    }
  }

  function reset() {
    setMessages([greetingFor(role, firstName)]);
    setInput("");
    setBusy(false);
  }

  const lastAssistant = [...messages].reverse().find((m) => m.role === "assistant");
  const chips = online
    ? (lastAssistant?.suggestions ?? [])
    : OFFLINE_PROMPTS;

  return (
    <>
      <AnimatePresence>
        {!open && (
          <motion.button
            key="launcher"
            type="button"
            initial={{ opacity: 0, scale: 0.6, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.6, y: 16 }}
            whileHover={{ scale: 1.06 }}
            whileTap={{ scale: 0.94 }}
            transition={{ type: "spring", stiffness: 420, damping: 26 }}
            onClick={() => onOpenChange(true)}
            aria-label="Open assistant"
            aria-keyshortcuts="Alt+J"
            title="Assistant (Alt+J)"
            className="fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-50 flex size-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[0_12px_32px_-10px_rgba(10,33,54,0.65)] ring-1 ring-gold/40 sm:right-6 sm:bottom-6"
          >
            <span
              className="absolute inset-0 rounded-full ring-2 ring-gold/50 motion-safe:animate-ping [animation-duration:2.8s]"
              aria-hidden="true"
            />
            <Sparkles className="relative size-5" />
          </motion.button>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {open && (
          <motion.section
            key="panel"
            role="dialog"
            aria-label="Assistant"
            initial={{ opacity: 0, scale: 0.92, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 20 }}
            transition={{ type: "spring", stiffness: 380, damping: 32 }}
            style={{ transformOrigin: "bottom right" }}
            className="fixed inset-x-2 bottom-[max(0.5rem,env(safe-area-inset-bottom))] z-50 flex h-[min(34rem,calc(100dvh-5rem))] flex-col overflow-hidden rounded-2xl border border-border/80 bg-card/95 shadow-[0_28px_70px_-24px_rgba(6,19,30,0.55)] backdrop-blur-xl sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-[23.5rem]"
          >
            <header className="flex items-center gap-2.5 border-b border-border/60 px-3.5 py-2.5">
              <span className="relative flex size-8 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <Sparkles className="size-4" />
                <span
                  className={cn(
                    "absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full ring-2 ring-card",
                    online ? "bg-qualified" : "bg-conditional",
                  )}
                />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-display text-[13px] leading-tight font-semibold">
                  Assistant
                </p>
                <p className="flex items-center gap-1 text-[10.5px] text-muted-foreground">
                  {online ? (
                    "Reads your live workspace"
                  ) : (
                    <>
                      <CloudOff className="size-3" /> Offline, built-in answers
                    </>
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={reset}
                aria-label="New conversation"
                title="New conversation"
                className="flex size-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <RotateCcw className="size-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                aria-label="Close assistant"
                className="flex size-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            </header>

            <div
              ref={scrollRef}
              className="no-scrollbar flex-1 space-y-2.5 overflow-y-auto px-3.5 py-3.5"
              aria-live="polite"
            >
              {messages.map((message) => (
                <motion.div
                  key={message.id}
                  initial={{ opacity: 0, y: 8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  className={cn("flex", message.role === "user" ? "justify-end" : "justify-start")}
                >
                  {message.role === "user" ? (
                    <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-primary px-3 py-2 text-[13px] leading-relaxed break-words text-primary-foreground">
                      {message.text}
                    </div>
                  ) : (
                    <div className="max-w-[92%] rounded-2xl rounded-bl-sm bg-muted/70 px-3 py-2.5 text-[13px] leading-relaxed break-words text-foreground/90">
                      {message.text.split("\n\n").map((paragraph, index) => (
                        <p key={`${message.id}-p${index}`} className={index ? "mt-2" : ""}>
                          {paragraph}
                        </p>
                      ))}
                      {message.highlights && message.highlights.length > 0 && (
                        <ul className="mt-2 space-y-1 border-t border-border/60 pt-2">
                          {message.highlights.map((highlight) => (
                            <li
                              key={highlight}
                              className="flex items-start gap-2 text-[12px] leading-relaxed text-muted-foreground"
                            >
                              <span className="mt-[7px] size-1 shrink-0 rounded-full bg-gold" />
                              <span>{highlight}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                      {message.links && message.links.length > 0 && (
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {message.links.map((link) => (
                            <button
                              key={link.label}
                              type="button"
                              onClick={() => {
                                navigate(link.to);
                                if (window.innerWidth < 640) onOpenChange(false);
                              }}
                              className="inline-flex items-center gap-1 rounded-full border border-border/80 bg-card px-2.5 py-1 text-[11px] font-semibold transition-colors hover:border-gold/60 hover:text-gold-ink dark:hover:text-gold"
                            >
                              {link.label}
                              <ArrowUpRight className="size-3" />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </motion.div>
              ))}

              {busy && (
                <div className="flex w-fit items-center gap-1 rounded-2xl rounded-bl-sm bg-muted/70 px-3 py-3">
                  {[0, 1, 2].map((index) => (
                    <motion.span
                      key={index}
                      className="size-1.5 rounded-full bg-muted-foreground/70"
                      animate={{ y: [0, -3, 0], opacity: [0.4, 1, 0.4] }}
                      transition={{ duration: 0.9, repeat: Infinity, delay: index * 0.14 }}
                    />
                  ))}
                </div>
              )}
            </div>

            <div className="border-t border-border/60 px-3 pt-2.5 pb-3">
              {chips.length > 0 && !busy && (
                <div className="no-scrollbar mb-2 flex gap-1.5 overflow-x-auto">
                  {chips.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => void ask(chip)}
                      className="shrink-0 rounded-full border border-border/80 bg-background px-2.5 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:border-gold/60 hover:text-foreground"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              )}
              <div className="flex items-end gap-1.5 rounded-2xl border border-border/80 bg-background py-1 pr-1 pl-3 transition-shadow focus-within:border-gold/60 focus-within:ring-2 focus-within:ring-gold/20">
                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.shiftKey) {
                      event.preventDefault();
                      void ask(input);
                    }
                  }}
                  rows={1}
                  maxLength={600}
                  placeholder="Ask anything about your workspace"
                  disabled={busy}
                  aria-label="Message the assistant"
                  className="max-h-24 min-h-8 flex-1 resize-none bg-transparent py-1.5 text-[13px] outline-none placeholder:text-muted-foreground/70"
                />
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.9 }}
                  disabled={!input.trim() || busy}
                  onClick={() => void ask(input)}
                  aria-label="Send message"
                  className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-opacity disabled:opacity-30"
                >
                  <ArrowUp className="size-4" />
                </motion.button>
              </div>
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </>
  );
}
