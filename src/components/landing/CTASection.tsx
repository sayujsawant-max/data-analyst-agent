"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";

export function CTASection() {
  return (
    <section className="mx-auto w-full max-w-4xl px-4 pb-24">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="glass-strong relative overflow-hidden rounded-3xl px-8 py-14 text-center"
      >
        <div className="grid-pattern absolute inset-0 -z-10 opacity-60" />
        <h2 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Your next dataset is one drop away.
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-sm text-muted">
          The workspace is free, runs in your browser, and is ready right now.
        </p>
        <Link
          href="/app"
          className="mt-7 inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-accent px-6 text-sm font-semibold text-white shadow-[0_12px_36px_-12px_rgba(99,102,241,0.85)] transition-all hover:bg-accent-hover"
        >
          Launch DataPilot
          <ArrowRight className="h-4 w-4" />
        </Link>
      </motion.div>
    </section>
  );
}
