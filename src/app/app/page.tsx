"use client";

import { motion } from "framer-motion";
import { Lock, MessageSquare, Send, Sparkles, Trash2 } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { DropZone } from "@/components/upload/DropZone";
import { DataPreview } from "@/components/upload/DataPreview";
import { ColumnCard } from "@/components/upload/ColumnCard";
import { StatsSummary } from "@/components/upload/StatsSummary";
import { Button } from "@/components/ui/Button";
import { ErrorState } from "@/components/ui/ErrorState";
import { useDataset } from "@/hooks/useDataset";
import { EXAMPLE_QUESTIONS } from "@/lib/csv/sampleData";

export default function WorkspacePage() {
  const { profile, isLoading, error, loadFile, setError, reset } = useDataset();

  return (
    <AppShell profile={profile}>
      <div className="flex flex-col gap-8">
        <PageHeader profile={profile} onReset={reset} />

        {!profile ? (
          <UploadSection
            isLoading={isLoading}
            error={error}
            loadFile={loadFile}
            setError={setError}
          />
        ) : (
          <LoadedSection profile={profile} />
        )}

        <AskSection disabled={!profile} />
      </div>
    </AppShell>
  );
}

function PageHeader({
  profile,
  onReset,
}: {
  profile: ReturnType<typeof useDataset>["profile"];
  onReset: () => void;
}) {
  return (
    <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
      <div>
        <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">
          <Sparkles className="h-3 w-3" /> Workspace
        </div>
        <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          {profile ? "Explore your dataset" : "Upload a CSV to begin"}
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-muted">
          {profile
            ? "Preview the data, then ask anything about it. The AI analyst will land in Phase 3."
            : "Drag and drop a .csv file — we profile it instantly, in your browser, so you can verify everything before asking questions."}
        </p>
      </div>
      {profile ? (
        <Button variant="secondary" size="sm" onClick={onReset}>
          <Trash2 className="h-3.5 w-3.5" />
          Clear dataset
        </Button>
      ) : null}
    </div>
  );
}

function UploadSection({
  isLoading,
  error,
  loadFile,
  setError,
}: {
  isLoading: boolean;
  error: string | null;
  loadFile: (file: File) => Promise<void>;
  setError: (message: string | null) => void;
}) {
  return (
    <div className="flex flex-col gap-4">
      <DropZone
        onFile={loadFile}
        onReject={(message) => setError(message)}
        isParsing={isLoading}
      />
      {error ? (
        <ErrorState
          title="We couldn't load that file"
          message={error}
          onRetry={() => setError(null)}
          retryLabel="Dismiss"
        />
      ) : null}

      <div className="flex flex-col items-start gap-3 rounded-2xl border border-border bg-surface/40 p-5 sm:flex-row sm:items-center">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald/12 text-emerald">
          <Lock className="h-4 w-4" />
        </div>
        <div className="flex-1">
          <h3 className="font-display text-sm font-semibold text-foreground">
            Local-first by design
          </h3>
          <p className="mt-0.5 text-xs leading-relaxed text-muted">
            Parsing happens here in your browser via PapaParse. In Phase 5, Python will run in a
            Pyodide WebWorker. Nothing is uploaded to a server.
          </p>
        </div>
      </div>
    </div>
  );
}

function LoadedSection({
  profile,
}: {
  profile: NonNullable<ReturnType<typeof useDataset>["profile"]>;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="flex flex-col gap-6"
    >
      <StatsSummary profile={profile} />

      <section>
        <SectionHeader title="Dataset preview" hint="First 100 rows" />
        <DataPreview profile={profile} />
      </section>

      <section>
        <SectionHeader
          title="Column profile"
          hint={`${profile.columnCount} columns · inferred types`}
        />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {profile.schema.columns.map((col) => (
            <ColumnCard key={col.name} column={col} />
          ))}
        </div>
      </section>
    </motion.div>
  );
}

function SectionHeader({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3">
      <h2 className="font-display text-lg font-semibold text-foreground">{title}</h2>
      {hint ? <span className="text-xs text-muted">{hint}</span> : null}
    </div>
  );
}

function AskSection({ disabled }: { disabled: boolean }) {
  return (
    <section>
      <SectionHeader title="Ask a question" hint="AI analysis coming in Phase 3/4" />
      <div className="glass-strong flex flex-col gap-4 rounded-2xl p-4">
        <div className="flex items-center gap-3 rounded-xl border border-border bg-background-elevated/70 px-4 py-3">
          <MessageSquare className="h-4 w-4 text-subtle" />
          <input
            disabled
            placeholder={
              disabled
                ? "Upload a CSV to unlock the agent"
                : "Ask anything about your data… (enabled in Phase 3)"
            }
            className="flex-1 bg-transparent text-sm text-foreground placeholder:text-subtle focus:outline-none disabled:cursor-not-allowed"
          />
          <Button size="sm" variant="primary" disabled>
            <Send className="h-3.5 w-3.5" />
            Analyze
          </Button>
        </div>

        <div className="flex flex-col gap-2">
          <div className="text-[11px] uppercase tracking-wider text-subtle">
            Example prompts (Phase 3 preview)
          </div>
          <div className="flex flex-wrap gap-2">
            {EXAMPLE_QUESTIONS.map((q) => (
              <span
                key={q}
                className="cursor-not-allowed rounded-full border border-border bg-surface/60 px-3 py-1.5 text-xs text-muted"
              >
                {q}
              </span>
            ))}
          </div>
        </div>

        <div className="flex items-start gap-2 rounded-lg border border-border bg-background-elevated/40 p-3">
          <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
          <p className="text-[11px] leading-relaxed text-muted">
            <span className="font-semibold text-foreground">Roadmap:</span> Phase 3 wires up the
            LangGraph + Claude agent. Phase 4 adds streaming. Phase 5 ships the Pyodide sandbox
            execution and Plotly rendering.
          </p>
        </div>
      </div>
    </section>
  );
}
