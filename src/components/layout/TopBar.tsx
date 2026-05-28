"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Shield, Sparkles } from "lucide-react";
import { GithubIcon } from "@/components/ui/Icons";

export function TopBar() {
  return (
    <header className="sticky top-0 z-30 border-b border-border/70 bg-background/70 backdrop-blur-md">
      <div className="mx-auto flex h-14 w-full max-w-[1600px] items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="group flex items-center gap-2">
          <motion.div
            initial={{ rotate: -10, opacity: 0 }}
            animate={{ rotate: 0, opacity: 1 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-white shadow-[0_0_20px_-4px_rgba(99,102,241,0.7)]"
          >
            <Sparkles className="h-4 w-4" />
          </motion.div>
          <span className="font-display text-base font-semibold tracking-tight">
            DataPilot <span className="text-accent">AI</span>
          </span>
        </Link>

        <div className="flex items-center gap-2 sm:gap-3">
          <div className="hidden items-center gap-2 rounded-full border border-emerald/30 bg-emerald/10 px-3 py-1 text-[11px] font-medium uppercase tracking-wider text-[#34d399] sm:flex">
            <Shield className="h-3 w-3" />
            Your data never leaves the browser
          </div>
          {process.env.NEXT_PUBLIC_GITHUB_URL ? (
            <a
              href={process.env.NEXT_PUBLIC_GITHUB_URL}
              target="_blank"
              rel="noreferrer noopener"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-muted transition-colors hover:border-accent/60 hover:text-foreground"
              aria-label="GitHub repository"
            >
              <GithubIcon className="h-4 w-4" />
            </a>
          ) : null}
        </div>
      </div>
    </header>
  );
}
