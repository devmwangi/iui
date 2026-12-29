"use client";

import { useCallback, useRef, useState } from "react";
import { ArrowUp, CheckCircle2, ShieldCheck, Sparkles } from "lucide-react";
import {
  GenerativeUiProvider,
  GenerativeUiSurface,
  type GenerativeUiAction,
} from "@/components/generative-ui-surface";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  program?: string;
  streaming?: boolean;
  errors?: string[];
  runtimeSource?: "iui-api" | "studio-local";
  runId?: string;
}

const SUGGESTIONS = [
  "Show web analytics dashboard",
  "Build a retirement savings calculator",
  "Split a dinner bill",
  "Explore GDP economy",
  "Check order ord_1001",
];

export function InteractivePlayground() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "msg_welcome",
      role: "assistant",
      text: "Ask for a dashboard, calculator, bill splitter, GDP explorer, or order lookup — responses stream live into the full @openuidev/intelligent-ui-library renderer.",
    },
  ]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const messagesRef = useRef(messages);
  messagesRef.current = messages;

  const sendPrompt = useCallback(
    async (rawPrompt: string) => {
      const prompt = rawPrompt.trim();
      if (!prompt || streaming) {
        return;
      }

      const history = messagesRef.current
        .filter((m) => m.id !== "msg_welcome")
        .slice(-6)
        .map((m) => ({
          role: m.role,
          content: m.program ? `${m.text}\n${m.program.slice(0, 1200)}` : m.text,
        }));

      const assistantId = `a_${Date.now()}`;
      setMessages((prev) => [
        ...prev,
        { id: `u_${Date.now()}`, role: "user", text: prompt },
        {
          id: assistantId,
          role: "assistant",
          text: "Streaming OpenUI Lang...",
          program: "",
          streaming: true,
        },
      ]);
      setInput("");
      setStreaming(true);

      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ prompt, history }),
        });

        if (!res.ok || !res.body) {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? { ...m, text: `Stream failed (HTTP ${res.status}).`, streaming: false }
                : m,
            ),
          );
          return;
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let summaryParsed = false;
        let program = "";

        while (true) {
          const { value, done } = await reader.read();
          if (done) {
            break;
          }
          buffer += decoder.decode(value, { stream: true });

          if (!summaryParsed) {
            const newlineIdx = buffer.indexOf("\n");
            if (newlineIdx !== -1) {
              const firstLine = buffer.slice(0, newlineIdx);
              buffer = buffer.slice(newlineIdx + 1);
              summaryParsed = true;
              try {
                const meta = JSON.parse(firstLine) as {
                  summary?: string;
                  runId?: string;
                  runtimeSource?: "iui-api" | "studio-local";
                };
                if (meta.summary) {
                  setMessages((prev) =>
                    prev.map((m) =>
                      m.id === assistantId
                        ? {
                            ...m,
                            text: meta.summary!,
                            runId: meta.runId,
                            runtimeSource: meta.runtimeSource,
                          }
                        : m,
                    ),
                  );
                }
              } catch {
                program += `${firstLine}\n`;
              }
            }
          }

          if (summaryParsed && buffer) {
            program += buffer;
            buffer = "";
            const snapshot = program;
            setMessages((prev) =>
              prev.map((m) => (m.id === assistantId ? { ...m, program: snapshot } : m)),
            );
          }
        }

        setMessages((prev) =>
          prev.map((m) => (m.id === assistantId ? { ...m, streaming: false } : m)),
        );
      } catch {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? { ...m, text: "Unable to connect to /api/chat stream.", streaming: false }
              : m,
          ),
        );
      } finally {
        setStreaming(false);
      }
    },
    [streaming],
  );

  const handleAction = useCallback(
    (action: GenerativeUiAction) => {
      if (action.type === "open_url" && action.url) {
        if (action.url.startsWith("https://") || action.url.startsWith("http://")) {
          window.open(action.url, "_blank", "noopener,noreferrer");
        }
        return;
      }

      if (action.type === "continue_conversation" && action.message) {
        void sendPrompt(action.message);
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `act_${Date.now()}`,
          role: "assistant",
          text: `Action "${action.type}"${action.message ? ` — ${action.message}` : ""}`,
        },
      ]);
    },
    [sendPrompt],
  );

  const handleRenderErrors = useCallback((id: string, list: string[]) => {
    setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, errors: list } : m)));
  }, []);

  return (
    <div
      className="flex h-[680px] flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white"
      data-theme="light"
    >
      <div className="flex items-center justify-between border-b border-zinc-200 bg-zinc-50 px-5 py-3">
        <div className="flex items-center gap-2 text-xs font-medium text-zinc-800">
          <Sparkles className="h-3.5 w-3.5 text-zinc-700" aria-hidden="true" />
          Live OpenUI Playground
        </div>
        <span className="inline-flex items-center gap-1.5 text-[11px] text-zinc-500">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
          Streaming OpenUI Lang · zero arbitrary JS
        </span>
      </div>

      <GenerativeUiProvider mode="light">
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}
            >
              {msg.role === "assistant" && msg.program ? (
                <div className="mb-1.5 inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-0.5 font-mono text-[11px] text-zinc-600">
                  <CheckCircle2 className="h-3 w-3 text-emerald-600" aria-hidden="true" />
                  {msg.streaming
                    ? "streaming UI..."
                    : msg.runId
                      ? `iui-api · ${msg.runId.slice(0, 8)}`
                      : "GenerativeUiSurface"}
                </div>
              ) : null}

              <div
                className={`max-w-2xl rounded-xl px-4 py-2.5 text-sm leading-relaxed ${
                  msg.role === "user"
                    ? "bg-zinc-900 text-white"
                    : "border border-zinc-200 bg-zinc-50 text-zinc-900"
                }`}
              >
                {msg.text}
              </div>

              {msg.program ? (
                <div className="mt-3 w-full space-y-2">
                  <div className="rounded-xl border border-zinc-200 bg-white p-4">
                    <GenerativeUiSurface
                      program={msg.program}
                      isStreaming={Boolean(msg.streaming)}
                      onAction={handleAction}
                      onError={(list) => handleRenderErrors(msg.id, list)}
                    />
                  </div>
                  {msg.errors && msg.errors.length > 0 && !msg.streaming ? (
                    <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 font-mono text-[11px] text-amber-900">
                      Render warning: {msg.errors.slice(0, 2).join(" · ")}
                    </div>
                  ) : null}
                  {!msg.streaming ? (
                    <details className="rounded-md border border-zinc-200 bg-white">
                      <summary className="cursor-pointer px-3 py-1.5 text-[11px] font-medium text-zinc-500 hover:text-zinc-900">
                        View OpenUI Lang
                      </summary>
                      <pre className="max-h-48 overflow-auto border-t border-zinc-100 bg-zinc-50 p-3 font-mono text-[11px] text-zinc-700">
                        <code>{msg.program}</code>
                      </pre>
                    </details>
                  ) : null}
                </div>
              ) : null}
            </div>
          ))}
        </div>
      </GenerativeUiProvider>

      <div className="border-t border-zinc-200 bg-zinc-50/70 px-5 py-3">
        <div className="mb-2.5 flex flex-wrap gap-1.5">
          {SUGGESTIONS.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => void sendPrompt(chip)}
              disabled={streaming}
              className="rounded-full border border-zinc-200 bg-white px-3 py-1 text-xs text-zinc-700 transition-colors hover:border-zinc-300 hover:bg-zinc-100 disabled:opacity-50"
            >
              {chip}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendPrompt(input);
          }}
          className="flex items-center gap-2 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 focus-within:border-zinc-900"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Try: Show web analytics dashboard, Split a dinner bill, or Check order ord_1001..."
            className="flex-1 bg-transparent py-1 text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none"
          />
          <button
            type="submit"
            disabled={streaming || !input.trim()}
            aria-label="Send message"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-zinc-900 text-white transition-colors hover:bg-zinc-800 disabled:opacity-40"
          >
            <ArrowUp className="h-4 w-4" aria-hidden="true" />
          </button>
        </form>
      </div>
    </div>
  );
}
