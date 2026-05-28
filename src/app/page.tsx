import Link from "next/link";
import { GithubIcon } from "@/components/ui/Icons";
import { LandingHero } from "@/components/landing/LandingHero";
import { FeatureGrid } from "@/components/landing/FeatureGrid";
import { TechStackSection } from "@/components/landing/TechStackSection";
import { CTASection } from "@/components/landing/CTASection";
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

function Footer() {
  const repo = process.env.NEXT_PUBLIC_GITHUB_URL;
  return (
    <footer className="border-t border-border/60 bg-background/60">
      <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-subtle sm:flex-row">
        <span>© {new Date().getFullYear()} DataPilot AI · Portfolio project</span>
        <div className="flex items-center gap-4">
          <Link href="/app" className="hover:text-foreground">
            Workspace
          </Link>
          {repo ? (
            <a
              href={repo}
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex items-center gap-1.5 hover:text-foreground"
            >
              <GithubIcon className="h-3.5 w-3.5" /> Source
            </a>
          ) : null}
        </div>
      </div>
    </footer>
  );
}
