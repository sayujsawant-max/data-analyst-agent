"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { Lock, MessageSquare, Sparkles, Trash2, Wand2 } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { DropZone } from "@/components/upload/DropZone";
import { DataPreview } from "@/components/upload/DataPreview";
import { ColumnCard } from "@/components/upload/ColumnCard";
import { StatsSummary } from "@/components/upload/StatsSummary";
import { Button } from "@/components/ui/Button";
import { ErrorState } from "@/components/ui/ErrorState";
import { ChatContainer } from "@/components/chat/ChatContainer";
import { QuestionInput } from "@/components/chat/QuestionInput";
import { ExamplePrompts } from "@/components/chat/ExamplePrompts";
import { SandboxStatus } from "@/components/results/SandboxStatus";
import { useDataset } from "@/hooks/useDataset";
import { useChat } from "@/hooks/useChat";
import { usePyodide } from "@/hooks/usePyodide";
import { createSampleCsvFile, SAMPLE_DATASETS } from "@/lib/csv/sampleData";
import type { DatasetProfile } from "@/types/dataset";

export default function WorkspacePage() {
  const { dataset, isParsing, error, uploadFile, clearDataset, setError } =
    useDataset();
  const pyodide = usePyodide();
  const {
    messages,
    draftsById,
    currentQuestion,
    setCurrentQuestion,
    isSubmitting,
    submitQuestion,
    regenerateLast,
    editQuestion,
    clearChat,
    cancelSubmission,
  } = useChat({ executeCode: pyodide.executeCode, isSandboxReady: pyodide.isReady });

  // When a dataset is loaded, initialise Pyodide and ship the CSV text into
  // the worker. The worker keeps the CSV in worker memory — the original
  // file never touches the server.
  const csvText = dataset?.csvText ?? null;
  React.useEffect(() => {
    if (!csvText) return;
    let cancelled = false;
    (async () => {
      await pyodide.initSandbox();
      if (cancelled) return;
      await pyodide.loadDataset(csvText);
    })();
    return () => {
      cancelled = true;
    };
    // We deliberately depend only on csvText so swapping datasets re-runs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [csvText]);

  const onLoadSample = (id?: string) => uploadFile(createSampleCsvFile(id));

  const handleClearDataset = () => {
    clearDataset();
    clearChat();
    pyodide.resetWorker();
  };

  const handleSubmit = () => {
    if (!dataset) return;
    void submitQuestion(currentQuestion, dataset);
  };

  const handlePickExample = (question: string, options?: { submit?: boolean }) => {
    if (!dataset) {
      setCurrentQuestion(question);
      return;
    }
    if (options?.submit) {
      void submitQuestion(question, dataset);
    } else {
      setCurrentQuestion(question);
    }
  };

  return (
    <AppShell dataset={dataset}>
      <div className="flex flex-col gap-8">
        <PageHeader
          dataset={dataset}
          onClear={handleClearDataset}
          hasChat={messages.length > 0}
          onResetChat={clearChat}
        />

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

        {dataset ? (
          <SandboxStatus
            status={pyodide.status}
            progressMessage={pyodide.progressMessage}
            error={pyodide.error}
            hasDataset={pyodide.hasDataset}
          />
        ) : null}

        <AnalystSection
          dataset={dataset}
          messages={messages}
          draftsById={draftsById}
          currentQuestion={currentQuestion}
          setCurrentQuestion={setCurrentQuestion}
          isSubmitting={isSubmitting}
          onSubmit={handleSubmit}
          onCancel={cancelSubmission}
          onRegenerate={() => void regenerateLast(dataset)}
          onEdit={editQuestion}
          onPickExample={handlePickExample}
        />
      </div>
    </AppShell>
  );
}

function PageHeader({
  dataset,
  onClear,
  hasChat,
  onResetChat,
}: {
  dataset: DatasetProfile | null;
  onClear: () => void;
  hasChat: boolean;
  onResetChat: () => void;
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
            ? "Inspect the schema, preview the data, and ask the analyst. Claude writes Python and the Pyodide sandbox runs it locally — your CSV never leaves the browser."
            : "Upload a CSV to let DataPilot inspect your dataset. We profile every column instantly, in your browser."}
        </p>
      </div>
      <div className="flex items-center gap-2">
        {hasChat ? (
          <Button variant="ghost" size="sm" onClick={onResetChat}>
            <MessageSquare className="h-3.5 w-3.5" />
            Clear chat
          </Button>
        ) : null}
        {dataset ? (
          <Button variant="secondary" size="sm" onClick={onClear}>
            <Trash2 className="h-3.5 w-3.5" />
            Clear dataset
          </Button>
        ) : null}
      </div>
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
  onLoadSample: (id?: string) => void;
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

      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-surface/40 p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-cyan/12 text-cyan">
            <Wand2 className="h-4 w-4" />
          </div>
          <div className="flex-1">
            <h3 className="font-display text-sm font-semibold text-foreground">
              Don&apos;t have a CSV handy?
            </h3>
            <p className="mt-0.5 text-xs leading-relaxed text-muted">
              Pick a built-in demo dataset to try the analyst. Each one is small, browser-only,
              and exercises a different chart type.
            </p>
          </div>
        </div>
        <div className="grid gap-2 sm:grid-cols-3">
          {SAMPLE_DATASETS.map((sample) => (
            <button
              key={sample.id}
              type="button"
              onClick={() => onLoadSample(sample.id)}
              disabled={isParsing}
              className="flex flex-col items-start gap-1 rounded-xl border border-border bg-background-elevated/60 px-3 py-2.5 text-left transition-colors hover:border-accent/50 hover:bg-accent/[0.06] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span className="inline-flex items-center gap-1.5 font-display text-xs font-semibold text-foreground">
                <Sparkles className="h-3 w-3 text-accent" />
                {sample.label}
              </span>
              <span className="text-[11px] leading-relaxed text-muted">
                {sample.description}
              </span>
            </button>
          ))}
        </div>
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
            Parsing happens here in your browser via PapaParse, and the original CSV text is
            handed straight to the Pyodide Python sandbox. Nothing is uploaded to a server.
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

interface AnalystSectionProps {
  dataset: DatasetProfile | null;
  messages: ReturnType<typeof useChat>["messages"];
  draftsById: ReturnType<typeof useChat>["draftsById"];
  currentQuestion: string;
  setCurrentQuestion: (value: string) => void;
  isSubmitting: boolean;
  onSubmit: () => void;
  onCancel: () => void;
  onRegenerate: () => void;
  onEdit: (messageId: string) => void;
  onPickExample: (question: string, options?: { submit?: boolean }) => void;
}

function AnalystSection({
  dataset,
  messages,
  draftsById,
  currentQuestion,
  setCurrentQuestion,
  isSubmitting,
  onSubmit,
  onCancel,
  onRegenerate,
  onEdit,
  onPickExample,
}: AnalystSectionProps) {
  return (
    <section>
      <div className="mb-3 flex items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-foreground">
            Ask the analyst
          </h2>
          <p className="mt-0.5 text-xs text-muted">
            Claude plans the analysis and writes pandas + Plotly code. The Pyodide sandbox runs
            it locally and renders a real chart.
          </p>
        </div>
        <span className="hidden text-xs text-subtle sm:inline">
          Powered by Claude · schema-only
        </span>
      </div>

      <div className="flex flex-col gap-4">
        <ChatContainer
          messages={messages}
          draftsById={draftsById}
          datasetReady={!!dataset}
          isSubmitting={isSubmitting}
          onRegenerate={onRegenerate}
          onEdit={onEdit}
        />

        <ExamplePrompts
          profile={dataset}
          disabled={isSubmitting || !dataset}
          onPick={onPickExample}
        />

        <QuestionInput
          value={currentQuestion}
          onChange={setCurrentQuestion}
          onSubmit={onSubmit}
          onCancel={onCancel}
          isSubmitting={isSubmitting}
          datasetReady={!!dataset}
        />
      </div>
    </section>
  );
}

