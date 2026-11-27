import { useMutation, useQuery } from "convex/react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowUp,
  ExternalLink,
  Loader2,
  MessageSquare,
  ShieldCheck,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router";
import { toast } from "sonner";
import { EmptyState, PageTransition } from "@/components/shared/page";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Button } from "@/components/ui/button";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { formatMessageDay, formatMessageTime } from "@/lib/format";
import { cn } from "@/lib/utils";

export default function Conversation() {
  const { conversationId } = useParams<{ conversationId: string }>();
  const conversation = useQuery(
    api.conversations.get,
    conversationId ? { conversationId: conversationId as Id<"conversations"> } : "skip",
  );
  const sendMessage = useMutation(api.conversations.send);
  const markRead = useMutation(api.conversations.markRead);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const messageCount = conversation?.messages.length ?? 0;

  useEffect(() => {
    if (!conversationId || !conversation) return;
    void markRead({ conversationId: conversationId as Id<"conversations"> }).catch((error) => {
      console.warn("[Trabalink] Could not mark messages read", error);
    });
  }, [conversationId, conversation?._id, messageCount, markRead]);

  useEffect(() => {
    const element = scrollRef.current;
    if (element) element.scrollTo({ top: element.scrollHeight, behavior: "smooth" });
  }, [messageCount]);

  async function submit() {
    if (!conversationId || draft.trim().length === 0) return;
    setSending(true);
    try {
      await sendMessage({
        conversationId: conversationId as Id<"conversations">,
        body: draft,
      });
      setDraft("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not send your message.");
    } finally {
      setSending(false);
    }
  }

  if (!conversationId) {
    return <EmptyState icon={MessageSquare} title="Conversation not found" />;
  }

  if (conversation === undefined) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-40 animate-pulse rounded bg-muted" />
        <div className="h-[60vh] animate-pulse rounded-2xl border border-border/70 bg-card" />
      </div>
    );
  }

  if (conversation === null) {
    return (
      <EmptyState
        icon={MessageSquare}
        title="This conversation is unavailable"
        description="It may have been removed, or you are not a participant in this thread."
      >
        <Button asChild variant="outline" className="h-10 rounded-xl">
          <Link to="/app/messages">Back to messages</Link>
        </Button>
      </EmptyState>
    );
  }

  return (
    <PageTransition className="mx-auto max-w-3xl">
      <div className="flex h-[calc(100dvh-9rem)] min-h-[26rem] flex-col overflow-hidden rounded-2xl border border-border/70 bg-card/90 shadow-[0_24px_60px_-34px_rgba(6,19,30,0.5)] backdrop-blur-xl">
        <header className="flex items-center gap-2.5 border-b border-border/60 px-3 py-2.5 sm:px-4">
          <Button asChild variant="ghost" size="icon" className="size-8 shrink-0 rounded-full text-muted-foreground">
            <Link to="/app/messages" aria-label="Back to messages">
              <ArrowLeft className="size-4" />
            </Link>
          </Button>
          <UserAvatar
            name={conversation.counterpart.name}
            src={conversation.counterpart.photoUrl}
            className="size-9"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-[13px] font-semibold">
              {conversation.counterpart.name}
            </p>
            <p className="truncate text-[11px] text-muted-foreground">
              {conversation.counterpart.headline ??
                (conversation.role === "employer" ? "Applicant" : "Hiring team")}
            </p>
          </div>
          <Button asChild variant="outline" size="sm" className="h-8 max-w-[45%] shrink-0 rounded-full text-xs">
            <Link to={`/app/jobs/${conversation.jobId}`}>
              <span className="truncate">{conversation.jobTitle}</span>
              <ExternalLink className="size-3.5" />
            </Link>
          </Button>
        </header>

        <div ref={scrollRef} className="no-scrollbar flex-1 overflow-y-auto px-3 py-4 sm:px-5">
          {conversation.messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <span className="float-slow flex size-11 items-center justify-center rounded-full bg-gold-soft text-gold-ink dark:bg-gold/15 dark:text-gold">
                <MessageSquare className="size-5" />
              </span>
              <p className="mt-3 text-sm font-semibold">No messages yet</p>
              <p className="mt-1 max-w-xs text-xs text-muted-foreground">
                Send the first message about {conversation.jobTitle}.
              </p>
            </div>
          ) : (
            <ul className="space-y-2">
              {conversation.messages.map((message, index) => {
                const day = formatMessageDay(message.createdAt);
                const previous = conversation.messages[index - 1];
                const showDay = !previous || formatMessageDay(previous.createdAt) !== day;
                return (
                  <li key={message._id}>
                    {showDay && (
                      <p className="my-3 text-center text-[10px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                        {day}
                      </p>
                    )}
                    <motion.div
                      initial={{ opacity: 0, y: 10, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ type: "spring", stiffness: 400, damping: 30, delay: Math.min(index * 0.015, 0.2) }}
                      className={cn("flex flex-col", message.mine ? "items-end" : "items-start")}
                    >
                      <div
                        className={cn(
                          "max-w-[85%] rounded-2xl px-3 py-2 text-[13px] leading-relaxed sm:max-w-[70%]",
                          message.mine
                            ? "rounded-br-sm bg-primary text-primary-foreground"
                            : "rounded-bl-sm bg-muted/70 text-foreground",
                        )}
                      >
                        <p className="whitespace-pre-line">{message.body}</p>
                      </div>
                      <p className="mt-0.5 px-1 text-[10px] text-muted-foreground">
                        {formatMessageTime(message.createdAt)}
                        {message.mine ? " · sent" : message.read ? " · read" : ""}
                      </p>
                    </motion.div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="border-t border-border/60 px-3 pt-2.5 pb-3 sm:px-4">
          <div className="flex items-end gap-1.5 rounded-2xl border border-border/80 bg-background py-1 pr-1 pl-3 transition-shadow focus-within:border-gold/60 focus-within:ring-2 focus-within:ring-gold/20">
            <textarea
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  void submit();
                }
              }}
              rows={1}
              maxLength={2000}
              placeholder="Write a message"
              className="max-h-28 min-h-8 flex-1 resize-none bg-transparent py-1.5 text-[13px] outline-none placeholder:text-muted-foreground/70"
              aria-label="Message"
              disabled={sending}
            />
            <motion.button
              type="button"
              whileTap={{ scale: 0.9 }}
              className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-opacity disabled:opacity-30"
              onClick={() => void submit()}
              disabled={sending || draft.trim().length === 0}
              aria-label="Send message"
            >
              {sending ? <Loader2 className="size-4 animate-spin" /> : <ArrowUp className="size-4" />}
            </motion.button>
          </div>
          <p className="mt-1.5 flex items-center gap-1.5 text-[10px] text-muted-foreground">
            <ShieldCheck className="size-3" /> Private between you and {conversation.counterpart.name}.
          </p>
        </div>
      </div>
    </PageTransition>
  );
}
