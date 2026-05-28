"use client";

import { motion } from "framer-motion";
import { BarChart3, Brain, Code2, FileCode2, Lock, Shield } from "lucide-react";
import type { LucideIcon } from "lucide-react";

interface Feature {
  icon: LucideIcon;
  title: string;
  description: string;
  accent: string;
}

const features: Feature[] = [
  {
    icon: Brain,
    title: "Natural language analysis",
    description:
      "Ask in plain English. The agent plans the analysis, writes the code, and explains the result like a senior analyst.",
    accent: "from-indigo-500/30 to-indigo-500/0",
  },
  {
    icon: Code2,
    title: "Python-powered insights",
    description:
      "Real pandas, real numpy, real scipy — not just text generation. Every answer is reproducible with the exact code shown.",
    accent: "from-cyan-500/30 to-cyan-500/0",
  },
  {
    icon: Shield,
    title: "Browser sandbox execution",
    description:
      "Code runs inside a Pyodide WebWorker on your machine. Your CSV never touches a server, ever.",
    accent: "from-emerald-500/30 to-emerald-500/0",
  },
  {
    icon: BarChart3,
    title: "Plotly-ready visualizations",
    description:
      "Interactive, themed charts render the moment your analysis completes. Download as PNG with one click.",
    accent: "from-amber-500/30 to-amber-500/0",
  },
  {
    icon: FileCode2,
    title: "Transparent generated code",
    description:
      "Every answer ships with the exact Python that produced it. Expand the code panel, copy it, audit it, reproduce it anywhere.",
    accent: "from-violet-500/30 to-violet-500/0",
  },
  {
    icon: Lock,
    title: "Privacy-first CSV handling",
    description:
      "Your file is parsed locally and stays in your tab. No uploads, no server-side storage, no surprise telemetry.",
    accent: "from-rose-500/30 to-rose-500/0",
  },
];

export function FeatureGrid() {
  return (
    <section id="features" className="mx-auto w-full max-w-6xl px-4 py-20">
      <div className="mb-12 flex flex-col items-center text-center">
        <span className="font-display text-xs font-semibold uppercase tracking-[0.2em] text-accent">
          What you get
        </span>
        <h2 className="mt-3 max-w-2xl font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          An analyst, a Python runtime, and a charting engine — all in one chat.
        </h2>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {features.map((feature, idx) => (
          <motion.div
            key={feature.title}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.5, delay: idx * 0.08, ease: "easeOut" }}
            className="glass group relative overflow-hidden rounded-2xl p-6"
          >
            <div
              className={`absolute -right-12 -top-12 h-40 w-40 rounded-full bg-gradient-to-br ${feature.accent} opacity-70 blur-3xl transition-opacity group-hover:opacity-100`}
            />
            <div className="relative flex flex-col gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-border-strong bg-surface-strong text-accent">
                <feature.icon className="h-5 w-5" />
              </div>
              <h3 className="font-display text-lg font-semibold text-foreground">
                {feature.title}
              </h3>
              <p className="text-sm leading-relaxed text-muted">{feature.description}</p>
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
