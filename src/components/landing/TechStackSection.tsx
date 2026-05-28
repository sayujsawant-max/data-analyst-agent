"use client";

import { motion } from "framer-motion";

const stack = [
  { name: "Next.js", role: "App framework" },
  { name: "TypeScript", role: "Type safety" },
  { name: "Tailwind CSS", role: "Design system" },
  { name: "Framer Motion", role: "Animations" },
  { name: "Claude API", role: "Reasoning engine" },
  { name: "LangGraph", role: "Agent orchestration" },
  { name: "Pyodide", role: "Python in browser" },
  { name: "Plotly", role: "Charts" },
  { name: "PapaParse", role: "CSV parsing" },
  { name: "Vercel", role: "Edge deployment" },
];

export function TechStackSection() {
  return (
    <section id="architecture" className="mx-auto w-full max-w-6xl px-4 pb-28 scroll-mt-20">
      <div className="glass rounded-3xl px-6 py-12 sm:px-12">
        <div className="flex flex-col items-center text-center">
          <span className="font-display text-xs font-semibold uppercase tracking-[0.2em] text-accent">
            Stack
          </span>
          <h2 className="mt-3 max-w-2xl font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Production-grade pieces, wired together.
          </h2>
          <p className="mt-4 max-w-xl text-sm text-muted">
            Everything is open-source and deploys to a single Vercel project. No databases or
            background workers required for the MVP.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {stack.map((tech, idx) => (
            <motion.div
              key={tech.name}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.35, delay: idx * 0.04, ease: "easeOut" }}
              className="flex flex-col items-start gap-1 rounded-xl border border-border bg-background-elevated/60 px-4 py-3 transition-colors hover:border-accent/40"
            >
              <span className="font-display text-sm font-semibold text-foreground">
                {tech.name}
              </span>
              <span className="text-[11px] uppercase tracking-wider text-subtle">
                {tech.role}
              </span>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
