"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { MessageSquare, Sparkles } from "lucide-react";
import { MessageBubble } from "@/components/chat/MessageBubble";
import { AgentMessage } from "@/components/chat/AgentMessage";
import { ErrorBoundary } from "@/components/ui/ErrorBoundary";
import type { AnalysisDraft } from "@/types/analysis";
import type { ChatMessage } from "@/types/messages";

interface ChatContainerProps {
  messages: ChatMessage[];
  draftsById: Record<string, AnalysisDraft>;
  datasetReady: boolean;
  isSubmitting: boolean;
  onRegenerate: () => void;
  onEdit: (messageId: string) => void;
  emptyAction?: React.ReactNode;
}

export function ChatContainer({
  messages,
  draftsById,
  datasetReady,
  isSubmitting,
  onRegenerate,
  onEdit,
  emptyAction,
}: ChatContainerProps) {
  const scrollerRef = React.useRef<HTMLDivElement>(null);
  const bottomRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, isSubmitting]);

  if (messages.length === 0) {
    return (
      <div className="glass flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border bg-surface/30 px-6 py-14 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-accent/10 text-accent">
          {datasetReady ? (
            <Sparkles className="h-5 w-5" />
          ) : (
            <MessageSquare className="h-5 w-5" />
          )}
        </div>
        <h3 className="font-display text-base font-semibold text-foreground">
          {datasetReady
            ? "Ask your first question about this dataset."
            : "Upload a CSV to start asking questions."}
        </h3>
        <p className="max-w-md text-sm text-muted">
          {datasetReady
            ? "Try one of the suggested prompts below, or type your own question. Claude will plan, write Python, and the in-browser sandbox will run it."
            : "DataPilot profiles your data in the browser. Once a CSV is loaded the analyst unlocks."}
        </p>
        {emptyAction ? <div className="mt-2">{emptyAction}</div> : null}
      </div>
    );
  }

  return (
    <div
      ref={scrollerRef}
      className="flex max-h-[640px] min-h-[320px] flex-col gap-5 overflow-y-auto rounded-2xl border border-border bg-background-elevated/30 px-4 py-5"
    >
      <AnimatePresence initial={false}>
        {messages.map((msg) => {
          if (msg.role === "user") {
            return (
              <motion.div
                key={msg.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                <MessageBubble role="user" content={msg.content} timestamp={msg.createdAt} />
              </motion.div>
            );
          }

          const draft = msg.analysisDraftId ? draftsById[msg.analysisDraftId] : undefined;
          const linkedUser = draft
            ? messages.find((m) => m.role === "user" && m.analysisDraftId === draft.id)
            : undefined;
          return (
            <motion.div
              key={msg.id}
              layout
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
            >
              <MessageBubble role="assistant" timestamp={msg.createdAt}>
                {draft ? (
                  <ErrorBoundary>
                    <AgentMessage
                      draft={draft}
                      onRegenerate={onRegenerate}
                      onEdit={() => linkedUser && onEdit(linkedUser.id)}
                      isSubmitting={isSubmitting}
                    />
                  </ErrorBoundary>
                ) : (
                  <div className="rounded-2xl border border-border bg-surface/70 px-4 py-3 text-sm text-foreground">
                    {msg.content}
                  </div>
                )}
              </MessageBubble>
            </motion.div>
          );
        })}

        {/* Pending assistant draft (user submitted, no assistant message yet) */}
        {isSubmitting ? <PendingDraft draftsById={draftsById} messages={messages} /> : null}
      </AnimatePresence>

      <div ref={bottomRef} />
    </div>
  );
}

function PendingDraft({
  draftsById,
  messages,
}: {
  draftsById: Record<string, AnalysisDraft>;
  messages: ChatMessage[];
}) {
  const lastUser = [...messages].reverse().find((m) => m.role === "user");
  const draft = lastUser?.analysisDraftId ? draftsById[lastUser.analysisDraftId] : undefined;
  if (!draft || draft.status === "complete") return null;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
    >
      <MessageBubble role="assistant">
        <ErrorBoundary>
          <AgentMessage
            draft={draft}
            onRegenerate={() => undefined}
            onEdit={() => undefined}
            isSubmitting
          />
        </ErrorBoundary>
      </MessageBubble>
    </motion.div>
  );
}
