import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { GithubIcon } from "@/components/ui/Icons";
import { LandingHero } from "@/components/landing/LandingHero";
import { FeatureGrid } from "@/components/landing/FeatureGrid";
import { TechStackSection } from "@/components/landing/TechStackSection";
import { TopBar } from "@/components/layout/TopBar";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <TopBar />
      <main className="flex-1">
        <LandingHero />
        <FeatureGrid />
        <TechStackSection />
        <CTASection />
      </main>
      <Footer />
    </div>
  );
}

function CTASection() {
  return (
    <section className="mx-auto w-full max-w-4xl px-4 pb-24">
      <div className="glass-strong relative overflow-hidden rounded-3xl px-8 py-14 text-center">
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
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t border-border/60 bg-background/60">
      <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-subtle sm:flex-row">
        <span>© {new Date().getFullYear()} DataPilot AI · Portfolio project</span>
        <div className="flex items-center gap-4">
          <Link href="/app" className="hover:text-foreground">
            Workspace
          </Link>
          <a
            href="https://github.com"
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex items-center gap-1.5 hover:text-foreground"
          >
            <GithubIcon className="h-3.5 w-3.5" /> Source
          </a>
        </div>
      </div>
    </footer>
  );
}
