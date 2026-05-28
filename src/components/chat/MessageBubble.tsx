"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { Sparkles, User } from "lucide-react";
import { cn } from "@/lib/utils";
import type { MessageRole } from "@/types/messages";

interface MessageBubbleProps {
  role: MessageRole;
  content?: string;
  timestamp?: string;
  children?: React.ReactNode;
}

function formatTime(timestamp?: string) {
  if (!timestamp) return null;
  try {
    return new Date(timestamp).toLocaleTimeString([], {
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return null;
  }
}

export function MessageBubble({ role, content, timestamp, children }: MessageBubbleProps) {
  const isUser = role === "user";
  const time = formatTime(timestamp);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      className={cn(
        "flex w-full gap-3",
        isUser ? "flex-row-reverse" : "flex-row",
      )}
    >
      <div
        className={cn(
          "flex h-7 w-7 shrink-0 items-center justify-center rounded-full border",
          isUser
            ? "border-accent/40 bg-accent/15 text-accent"
            : "border-cyan/40 bg-cyan/15 text-cyan",
        )}
        aria-hidden
      >
        {isUser ? <User className="h-3.5 w-3.5" /> : <Sparkles className="h-3.5 w-3.5" />}
      </div>

      <div
        className={cn(
          "flex min-w-0 flex-col gap-1",
          isUser ? "items-end" : "items-start",
          // limit user bubble width but let assistant rich card span more
          isUser ? "max-w-[78%]" : "w-full max-w-[95%]",
        )}
      >
        {content ? (
          <div
            className={cn(
              "whitespace-pre-wrap break-words rounded-2xl border px-4 py-2.5 text-sm leading-relaxed",
              isUser
                ? "border-accent/30 bg-accent/15 text-foreground"
                : "border-border bg-surface/80 text-foreground",
            )}
          >
            {content}
          </div>
        ) : null}
        {children}
        {time ? (
          <span className="px-1 text-[10px] uppercase tracking-wider text-subtle">{time}</span>
        ) : null}
      </div>
    </motion.div>
  );
}
