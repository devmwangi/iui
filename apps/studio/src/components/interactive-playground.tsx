"use client";

import { useState } from "react";
import { ArrowUp, CheckCircle2, ShieldCheck, Sparkles } from "lucide-react";
import { IuiSurfaceRenderer, type UiSurfaceRecord } from "@iui/sdk-react";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  toolCall?: { name: string; status: "authorized" | "completed" };
  surface?: UiSurfaceRecord;
}

const SUGGESTIONS = ["Check order ord_1001", "Compare recent orders", "Show order ord_1002 status"];

function buildResponse(prompt: string): Omit<ChatMessage, "id" | "role"> {
  const lower = prompt.toLowerCase();

  if (lower.includes("compare") || lower.includes("table") || lower.includes("recent")) {
    return {
      text: "Here are the latest authorized order records returned by lookup_order_status:",
      toolCall: { name: "lookup_order_status", status: "completed" },
      surface: {
        surfaceId: `surf_${Date.now()}`,
        catalogVersion: "1.0.0",
        componentType: "DataTable",
        props: {
          title: "Recent Orders",
          columns: [
            { key: "orderId", label: "Order ID" },
            { key: "status", label: "Status" },
            { key: "eta", label: "Expected" },
            { key: "total", label: "Total" },
          ],
          rows: [
            { orderId: "ord_1001", status: "shipped", eta: "Tomorrow", total: "$148.00" },
            { orderId: "ord_1002", status: "processing", eta: "2–3 days", total: "$89.50" },
            { orderId: "ord_1003", status: "delivered", eta: "Delivered", total: "$214.20" },
          ],
        },
      },
    };
  }

  const match = prompt.match(/ord_[A-Za-z0-9_-]+/);
  const orderId = match ? match[0] : "ord_1001";
  const isProcessing = orderId === "ord_1002";

  return {
    text: isProcessing
      ? `Order ${orderId} is currently being packed at the warehouse.`
      : `Order ${orderId} has shipped and is in transit.`,
    toolCall: { name: "lookup_order_status", status: "completed" },
    surface: {
      surfaceId: `surf_${Date.now()}`,
      catalogVersion: "1.0.0",
      componentType: "ConfirmationCard",
      props: {
        title: `Order ${orderId}`,
        description: isProcessing
          ? "Packed at warehouse — awaiting carrier pickup."
          : "In transit — expected arrival tomorrow.",
        statusLabel: isProcessing ? "processing" : "shipped",
        actions: [
          { actionName: "confirm", label: "Acknowledge", variant: "primary" },
          { actionName: "cancel", label: "Request update", variant: "secondary" },
        ],
      },
    },
  };
}

export function InteractivePlayground() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "msg_welcome",
      role: "assistant",
      text: "Ask about an order or compare recent shipments. Every response streams through IUI's catalog-validated UI renderer.",
      toolCall: { name: "lookup_order_status", status: "authorized" },
      surface: {
        surfaceId: "surf_initial_1",
        catalogVersion: "1.0.0",
        componentType: "ConfirmationCard",
        props: {
          title: "Order ord_1001",
          description: "In transit — expected arrival tomorrow.",
          statusLabel: "shipped",
          actions: [
            { actionName: "confirm", label: "Acknowledge", variant: "primary" },
            { actionName: "cancel", label: "Request update", variant: "secondary" },
          ],
        },
      },
    },
  ]);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);

  function sendPrompt(rawPrompt: string) {
    const prompt = rawPrompt.trim();
    if (!prompt || thinking) {
      return;
    }

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: "user",
      text: prompt,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setThinking(true);

    setTimeout(() => {
      const response = buildResponse(prompt);
      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: "assistant",
          ...response,
        },
      ]);
      setThinking(false);
    }, 320);
  }

  function handleAction(actionName: string, surfaceId: string) {
    setMessages((prev) => [
      ...prev,
      {
        id: `act_${Date.now()}`,
        role: "assistant",
        text: `Action "${actionName}" received for surface ${surfaceId} — validated and authorized by runtime.`,
      },
    ]);
  }

  return (
    <div className="flex h-[580px] flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white">
      <div className="flex items-center justify-between border-b border-zinc-200 bg-zinc-50 px-5 py-3">
        <div className="flex items-center gap-2 text-xs font-medium text-zinc-800">
          <Sparkles className="h-3.5 w-3.5 text-zinc-700" aria-hidden="true" />
          Interactive Playground
        </div>
        <span className="inline-flex items-center gap-1.5 text-[11px] text-zinc-500">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
          Zod-validated · zero arbitrary JS
        </span>
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}
          >
            {msg.toolCall ? (
              <div className="mb-1.5 inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-0.5 font-mono text-[11px] text-zinc-600">
                <CheckCircle2 className="h-3 w-3 text-emerald-600" aria-hidden="true" />
                {msg.toolCall.name} · {msg.toolCall.status}
              </div>
            ) : null}

            <div
              className={`max-w-xl rounded-xl px-4 py-2.5 text-sm leading-relaxed ${
                msg.role === "user"
                  ? "bg-zinc-900 text-white"
                  : "border border-zinc-200 bg-zinc-50 text-zinc-900"
              }`}
            >
              {msg.text}
            </div>

            {msg.surface ? (
              <div className="mt-3 w-full max-w-xl">
                <IuiSurfaceRenderer
                  surface={msg.surface}
                  onAction={(actionName) => handleAction(actionName, msg.surface!.surfaceId)}
                />
              </div>
            ) : null}
          </div>
        ))}

        {thinking ? (
          <div className="text-xs text-zinc-500" role="status">
            Executing authorized tool & validating UI surface...
          </div>
        ) : null}
      </div>

      <div className="border-t border-zinc-200 bg-zinc-50/70 px-5 py-3">
        <div className="mb-2.5 flex flex-wrap gap-1.5">
          {SUGGESTIONS.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => sendPrompt(chip)}
              className="rounded-full border border-zinc-200 bg-white px-3 py-1 text-xs text-zinc-700 transition-colors hover:border-zinc-300 hover:bg-zinc-100"
            >
              {chip}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendPrompt(input);
          }}
          className="flex items-center gap-2 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 focus-within:border-zinc-900"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about an order or compare recent shipments..."
            className="flex-1 bg-transparent py-1 text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none"
          />
          <button
            type="submit"
            disabled={thinking || !input.trim()}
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
