"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Shield, Sparkles, Terminal } from "lucide-react";

const container = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.08, delayChildren: 0.05 } },
};

const item = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" as const } },
};

export function LandingHero() {
  return (
    <section className="relative overflow-hidden">
      <div className="grid-pattern absolute inset-0 -z-10" />
      <div className="mx-auto flex w-full max-w-5xl flex-col items-center px-4 pb-20 pt-24 text-center sm:pt-32">
        <motion.div
          variants={container}
          initial="hidden"
          animate="visible"
          className="flex flex-col items-center gap-7"
        >
          <motion.div
            variants={item}
            className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-xs font-medium text-[#c7d2fe]"
          >
            <Sparkles className="h-3 w-3" />
            AI Data Analyst Agent · Built with Claude
          </motion.div>

          <motion.h1
            variants={item}
            className="font-display text-4xl font-bold leading-[1.1] tracking-tight text-foreground sm:text-6xl"
          >
            Upload CSV.{" "}
            <span className="text-gradient">Ask questions.</span>
            <br />
            Get insights.
          </motion.h1>

          <motion.p
            variants={item}
            className="max-w-2xl text-base leading-relaxed text-muted sm:text-lg"
          >
            DataPilot is an AI data analyst that writes Python, runs it safely in your browser
            sandbox, charts the answer with Plotly, and explains it like a real analyst — in
            seconds, no SQL or notebooks required.
          </motion.p>

          <motion.div variants={item} className="flex flex-col items-center gap-3 sm:flex-row">
            <Link
              href="/app"
              className="group inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-accent px-6 text-sm font-semibold text-white shadow-[0_12px_36px_-12px_rgba(99,102,241,0.85)] transition-all hover:bg-accent-hover hover:shadow-[0_18px_42px_-12px_rgba(99,102,241,0.95)]"
            >
              Open Analyst Workspace
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
            <a
              href="#features"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-border-strong bg-surface px-6 text-sm font-semibold text-foreground transition-colors hover:border-accent/60"
            >
              See how it works
            </a>
          </motion.div>

          <motion.div
            variants={item}
            className="mt-4 flex flex-wrap items-center justify-center gap-3 text-xs text-muted"
          >
            <span className="inline-flex items-center gap-1.5">
              <Shield className="h-3.5 w-3.5 text-emerald" />
              Browser-only execution
            </span>
            <span className="text-subtle">·</span>
            <span className="inline-flex items-center gap-1.5">
              <Terminal className="h-3.5 w-3.5 text-cyan" />
              Real Python, not just text
            </span>
            <span className="text-subtle">·</span>
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-amber" />
              Explainable every step
            </span>
          </motion.div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 32 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.5, ease: "easeOut" }}
          className="mt-16 w-full"
        >
          <HeroPreview />
        </motion.div>
      </div>
    </section>
  );
}

function HeroPreview() {
  return (
    <div className="glass-strong relative mx-auto w-full max-w-3xl rounded-2xl p-1.5 shadow-[0_60px_120px_-40px_rgba(99,102,241,0.45)]">
      <div className="rounded-xl border border-border-strong bg-background-elevated/90 p-5 text-left">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-2 text-xs text-muted">
            <span className="h-2 w-2 rounded-full bg-rose/70" />
            <span className="h-2 w-2 rounded-full bg-amber/70" />
            <span className="h-2 w-2 rounded-full bg-emerald/70" />
            <span className="ml-3 font-mono text-[11px] text-subtle">sales_q3.csv</span>
          </div>
          <span className="text-[11px] uppercase tracking-wider text-subtle">Live preview</span>
        </div>
        <div className="space-y-3 py-4">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 h-7 w-7 rounded-full border border-border bg-surface text-center font-mono text-[11px] leading-7 text-muted">
              U
            </div>
            <div className="rounded-xl rounded-tl-sm border border-border bg-surface px-4 py-2 text-sm text-foreground">
              Which region grew fastest last month?
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-7 w-7 items-center justify-center rounded-full bg-accent text-white">
              <Sparkles className="h-3.5 w-3.5" />
            </div>
            <div className="flex-1 space-y-2 rounded-xl rounded-tl-sm border border-border bg-background-elevated px-4 py-3">
              <div className="flex items-center gap-2 text-[11px] uppercase tracking-wider text-subtle">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald animate-pulse" />
                Planning → coding → running
              </div>
              <div className="flex h-32 items-end gap-2 rounded-lg bg-surface/60 p-3">
                {[40, 65, 30, 88, 55, 72].map((h, i) => (
                  <div
                    key={i}
                    style={{ height: `${h}%` }}
                    className="flex-1 rounded-md bg-gradient-to-t from-accent/30 to-accent"
                  />
                ))}
              </div>
              <p className="text-xs text-muted">
                <span className="font-semibold text-foreground">APAC grew 38% MoM</span>, more
                than 2× the next region. Driven by a 4× spike in mid-tier SKUs.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
