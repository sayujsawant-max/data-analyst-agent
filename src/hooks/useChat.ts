"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { AnalysisDraft, AnalysisStatus } from "@/types/analysis";
import type { ChatMessage } from "@/types/messages";
import type { DatasetProfile } from "@/types/dataset";
import type { AgentHistoryMessage } from "@/types/agent";
import { generateMockAnalysis } from "@/lib/mockAnalysis";
import { buildAgentRequest, callAgent } from "@/lib/agentClient";

const STORAGE_KEY = "datapilot:chat:v1";
const SESSION_KEY = "datapilot:sessionId:v1";

interface PersistedState {
  messages: ChatMessage[];
  drafts: AnalysisDraft[];
}

interface UseChatReturn {
  messages: ChatMessage[];
  drafts: AnalysisDraft[];
  draftsById: Record<string, AnalysisDraft>;
  currentQuestion: string;
  setCurrentQuestion: (value: string) => void;
  isSubmitting: boolean;
  activeStatus: AnalysisStatus | null;
  submitQuestion: (question: string, profile: DatasetProfile | null) => Promise<void>;
  regenerateLast: (profile: DatasetProfile | null) => Promise<void>;
  editQuestion: (messageId: string) => void;
  clearChat: () => void;
}

function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `id_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

function getOrCreateSessionId(): string {
  if (typeof window === "undefined") return "ssr";
  try {
    const existing = window.localStorage.getItem(SESSION_KEY);
    if (existing) return existing;
    const fresh = newId();
    window.localStorage.setItem(SESSION_KEY, fresh);
    return fresh;
  } catch {
    return newId();
  }
}

function readPersisted(): PersistedState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PersistedState;
    if (!parsed || !Array.isArray(parsed.messages) || !Array.isArray(parsed.drafts)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function writePersisted(state: PersistedState) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* ignore quota errors */
  }
}

function messagesToHistory(messages: ChatMessage[]): AgentHistoryMessage[] {
  return messages
    .filter((m) => m.role === "user" || m.role === "assistant")
    .map((m) => ({ role: m.role as "user" | "assistant", content: m.content }));
}

export function useChat(): UseChatReturn {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [drafts, setDrafts] = useState<AnalysisDraft[]>([]);
  const [currentQuestion, setCurrentQuestion] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeStatus, setActiveStatus] = useState<AnalysisStatus | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const sessionIdRef = useRef<string>("");
  const progressTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    // SSR-safe hydration from localStorage: must happen post-mount on the client.
    const persisted = readPersisted();
    if (persisted) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setMessages(persisted.messages);
      setDrafts(persisted.drafts);
    }
    sessionIdRef.current = getOrCreateSessionId();
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    writePersisted({ messages, drafts });
  }, [messages, drafts, hydrated]);

  useEffect(() => {
    return () => {
      progressTimersRef.current.forEach((t) => clearTimeout(t));
      progressTimersRef.current = [];
      abortRef.current?.abort();
    };
  }, []);

  const updateDraft = useCallback(
    (id: string, patch: Partial<AnalysisDraft>) => {
      setDrafts((prev) => prev.map((d) => (d.id === id ? { ...d, ...patch } : d)));
    },
    [],
  );

  const startProgressSimulation = useCallback(
    (draftId: string) => {
      progressTimersRef.current.forEach((t) => clearTimeout(t));
      progressTimersRef.current = [];

      const steps: { status: AnalysisStatus; delay: number }[] = [
        { status: "planning", delay: 0 },
        { status: "coding", delay: 1200 },
        { status: "waiting_for_execution", delay: 4500 },
      ];

      for (const step of steps) {
        const t = setTimeout(() => {
          setActiveStatus(step.status);
          updateDraft(draftId, { status: step.status });
        }, step.delay);
        progressTimersRef.current.push(t);
      }
    },
    [updateDraft],
  );

  const stopProgressSimulation = useCallback(() => {
    progressTimersRef.current.forEach((t) => clearTimeout(t));
    progressTimersRef.current = [];
  }, []);

  const runRealPipeline = useCallback(
    async (
      draftId: string,
      question: string,
      profile: DatasetProfile,
      historyMessages: ChatMessage[],
    ) => {
      setIsSubmitting(true);
      startProgressSimulation(draftId);

      const controller = new AbortController();
      abortRef.current?.abort();
      abortRef.current = controller;

      const request = buildAgentRequest(
        question,
        sessionIdRef.current || "anonymous",
        profile,
        messagesToHistory(historyMessages),
      );

      const result = await callAgent(request, controller.signal);
      stopProgressSimulation();

      if (!result.success) {
        // Fallback to local mock only when the server tells us the API key is missing.
        if (result.code === "missing_api_key") {
          const mock = generateMockAnalysis(question, profile);
          updateDraft(draftId, {
            status: "complete",
            plan: mock.plan,
            pythonCode: mock.pythonCode,
            explanation:
              "Mock preview (Claude API key not configured). Add ANTHROPIC_API_KEY to .env.local and restart the dev server for real analysis. " +
              (mock.explanation ?? ""),
            keyInsight: mock.keyInsight,
            isMock: true,
            error: undefined,
          });
          const assistantMessage: ChatMessage = {
            id: newId(),
            role: "assistant",
            content: mock.keyInsight ?? "Mock analysis preview ready.",
            createdAt: new Date().toISOString(),
            analysisDraftId: draftId,
          };
          setMessages((prev) => [...prev, assistantMessage]);
        } else {
          updateDraft(draftId, {
            status: "error",
            error: result.error,
            isMock: false,
          });
          const assistantMessage: ChatMessage = {
            id: newId(),
            role: "assistant",
            content: result.error,
            createdAt: new Date().toISOString(),
            analysisDraftId: draftId,
          };
          setMessages((prev) => [...prev, assistantMessage]);
        }
        setActiveStatus(null);
        setIsSubmitting(false);
        return;
      }

      updateDraft(draftId, {
        status: "complete",
        plan: {
          steps: result.analysisPlan.steps,
          chartType: result.analysisPlan.chartType,
          xColumn: result.analysisPlan.xColumn ?? null,
          yColumn: result.analysisPlan.yColumn ?? null,
          colorBy: result.analysisPlan.colorBy ?? null,
          aggregation: result.analysisPlan.aggregation ?? null,
          reasoning: result.analysisPlan.reasoning,
        },
        pythonCode: result.pythonCode,
        explanation: result.explanation,
        keyInsight: result.keyInsight,
        isMock: false,
        error: undefined,
      });
      const assistantMessage: ChatMessage = {
        id: newId(),
        role: "assistant",
        content: result.keyInsight,
        createdAt: new Date().toISOString(),
        analysisDraftId: draftId,
      };
      setMessages((prev) => [...prev, assistantMessage]);
      setActiveStatus(null);
      setIsSubmitting(false);
    },
    [startProgressSimulation, stopProgressSimulation, updateDraft],
  );

  const submitQuestion = useCallback(
    async (question: string, profile: DatasetProfile | null) => {
      const trimmed = question.trim();
      if (!trimmed || !profile || isSubmitting) return;

      const draftId = newId();
      const userMessage: ChatMessage = {
        id: newId(),
        role: "user",
        content: trimmed,
        createdAt: new Date().toISOString(),
        analysisDraftId: draftId,
      };
      const draft: AnalysisDraft = {
        id: draftId,
        question: trimmed,
        status: "planning",
        createdAt: new Date().toISOString(),
        isMock: false,
      };

      const historySnapshot = messages;
      setMessages((prev) => [...prev, userMessage]);
      setDrafts((prev) => [...prev, draft]);
      setCurrentQuestion("");

      await runRealPipeline(draftId, trimmed, profile, historySnapshot);
    },
    [isSubmitting, messages, runRealPipeline],
  );

  const regenerateLast = useCallback(
    async (profile: DatasetProfile | null) => {
      if (!profile || isSubmitting) return;
      const lastUserIdx = [...messages]
        .map((m, i) => ({ m, i }))
        .reverse()
        .find(({ m }) => m.role === "user")?.i;
      if (lastUserIdx === undefined) return;
      const lastUser = messages[lastUserIdx];

      const draft: AnalysisDraft = {
        id: newId(),
        question: lastUser.content,
        status: "planning",
        createdAt: new Date().toISOString(),
        isMock: false,
      };

      const trimmedMessages = messages.slice(0, lastUserIdx + 1).map((m, i) =>
        i === lastUserIdx ? { ...m, analysisDraftId: draft.id } : m,
      );
      const trimmedDrafts = lastUser.analysisDraftId
        ? drafts.filter((d) => d.id !== lastUser.analysisDraftId)
        : drafts;

      setMessages(trimmedMessages);
      setDrafts([...trimmedDrafts, draft]);

      await runRealPipeline(
        draft.id,
        lastUser.content,
        profile,
        messages.slice(0, lastUserIdx),
      );
    },
    [drafts, isSubmitting, messages, runRealPipeline],
  );

  const editQuestion = useCallback(
    (messageId: string) => {
      const msg = messages.find((m) => m.id === messageId);
      if (msg && msg.role === "user") {
        setCurrentQuestion(msg.content);
      }
    },
    [messages],
  );

  const clearChat = useCallback(() => {
    progressTimersRef.current.forEach((t) => clearTimeout(t));
    progressTimersRef.current = [];
    abortRef.current?.abort();
    abortRef.current = null;
    setMessages([]);
    setDrafts([]);
    setCurrentQuestion("");
    setIsSubmitting(false);
    setActiveStatus(null);
  }, []);

  const draftsById = drafts.reduce<Record<string, AnalysisDraft>>((acc, d) => {
    acc[d.id] = d;
    return acc;
  }, {});

  return {
    messages,
    drafts,
    draftsById,
    currentQuestion,
    setCurrentQuestion,
    isSubmitting,
    activeStatus,
    submitQuestion,
    regenerateLast,
    editQuestion,
    clearChat,
  };
}
