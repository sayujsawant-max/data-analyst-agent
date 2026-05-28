"use client";

import { motion } from "framer-motion";
import {
  FlaskConical,
  Lock,
  MessageSquare,
  Send,
  Sparkles,
  Trash2,
  Wand2,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { DropZone } from "@/components/upload/DropZone";
import { DataPreview } from "@/components/upload/DataPreview";
import { ColumnCard } from "@/components/upload/ColumnCard";
import { StatsSummary } from "@/components/upload/StatsSummary";
import { Button } from "@/components/ui/Button";
import { ErrorState } from "@/components/ui/ErrorState";
import { useDataset } from "@/hooks/useDataset";
import {
  EXAMPLE_QUESTIONS,
  createSampleCsvFile,
} from "@/lib/csv/sampleData";
import type { DatasetProfile } from "@/types/dataset";

export default function WorkspacePage() {
  const { dataset, isParsing, error, uploadFile, clearDataset, setError } =
    useDataset();

  const onLoadSample = () => uploadFile(createSampleCsvFile());

  return (
    <AppShell dataset={dataset}>
      <div className="flex flex-col gap-8">
        <PageHeader dataset={dataset} onClear={clearDataset} />

        {!dataset ? (
          <UploadSection
            isParsing={isParsing}
            error={error}
            uploadFile={uploadFile}
            setError={setError}
            onLoadSample={onLoadSample}
          />
        ) : (
          <LoadedSection dataset={dataset} />
        )}

        <AskSection disabled={!dataset} />
        <SandboxPreviewSection />
      </div>
    </AppShell>
  );
}

function PageHeader({
  dataset,
  onClear,
}: {
  dataset: DatasetProfile | null;
  onClear: () => void;
}) {
  return (
    <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
      <div>
        <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">
          <Sparkles className="h-3 w-3" /> Workspace
        </div>
        <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          {dataset ? "Explore your dataset" : "Upload a CSV to begin"}
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-muted">
          {dataset
            ? "Inspect the schema and preview the data. The AI analyst lands in Phase 3."
            : "Upload a CSV to let DataPilot inspect your dataset. We profile every column instantly, in your browser."}
        </p>
      </div>
      {dataset ? (
        <Button variant="secondary" size="sm" onClick={onClear}>
          <Trash2 className="h-3.5 w-3.5" />
          Clear dataset
        </Button>
      ) : null}
    </div>
  );
}

function UploadSection({
  isParsing,
  error,
  uploadFile,
  setError,
  onLoadSample,
}: {
  isParsing: boolean;
  error: string | null;
  uploadFile: (file: File) => Promise<void>;
  setError: (message: string | null) => void;
  onLoadSample: () => void;
}) {
  return (
    <div className="flex flex-col gap-4">
      <DropZone
        onFile={uploadFile}
        onReject={(message) => setError(message)}
        isParsing={isParsing}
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
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-cyan/12 text-cyan">
          <Wand2 className="h-4 w-4" />
        </div>
        <div className="flex-1">
          <h3 className="font-display text-sm font-semibold text-foreground">
            Don&apos;t have a CSV handy?
          </h3>
          <p className="mt-0.5 text-xs leading-relaxed text-muted">
            Load a small demo sales dataset (date, region, product, revenue, units sold,
            segment) to see the profiler in action.
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={onLoadSample} disabled={isParsing}>
          <Sparkles className="h-3.5 w-3.5" />
          Load sample dataset
        </Button>
      </div>

      <div className="flex flex-col items-start gap-3 rounded-2xl border border-border bg-surface/40 p-5 sm:flex-row sm:items-center">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald/12 text-emerald">
          <Lock className="h-4 w-4" />
        </div>
        <div className="flex-1">
          <h3 className="font-display text-sm font-semibold text-foreground">
            Local-first by design
          </h3>
          <p className="mt-0.5 text-xs leading-relaxed text-muted">
            Parsing happens here in your browser via PapaParse. The original CSV text is kept
            in state for the Phase 5 Pyodide sandbox. Nothing is uploaded to a server.
          </p>
        </div>
      </div>
    </div>
  );
}

function LoadedSection({ dataset }: { dataset: DatasetProfile }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="flex flex-col gap-6"
    >
      <StatsSummary dataset={dataset} />

      <section>
        <SectionHeader title="Dataset preview" hint="First 100 rows" />
        <DataPreview dataset={dataset} />
      </section>

      <section>
        <SectionHeader
          title="Column profile"
          hint={`${dataset.columnCount} columns · inferred types`}
        />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {dataset.columns.map((col) => (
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
      </div>
    </section>
  );
}

function SandboxPreviewSection() {
  return (
    <section>
      <SectionHeader title="Sandboxed Python execution" hint="Coming in Phase 5" />
      <div className="flex flex-col items-start gap-3 rounded-2xl border border-dashed border-border bg-surface/40 p-5 sm:flex-row sm:items-center">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet/12 text-violet">
          <FlaskConical className="h-4 w-4" />
        </div>
        <div className="flex-1">
          <h3 className="font-display text-sm font-semibold text-foreground">
            Python execution coming in Phase 5
          </h3>
          <p className="mt-0.5 text-xs leading-relaxed text-muted">
            A Pyodide WebWorker will load pandas, numpy, scipy, and plotly so the agent can run
            real Python on your data — without leaving the browser. Plotly charts will render
            right here.
          </p>
        </div>
      </div>
    </section>
  );
}
