"use client";

import React, { useState } from "react";
import {
  Sparkles,
  Send,
  Trash2,
  CheckCircle2,
  XCircle,
  ShieldAlert,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/context/AppContext";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  pendingAction?: {
    type: "ADD_PRODUCT" | "DELETE_PRODUCT";
    summary: string;
    payload: Record<string, unknown>;
    status?: "pending" | "confirmed" | "cancelled";
  } | null;
}

export default function AiAssistantPage() {
  const { t, language, refreshAll } = useApp();

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      text: t.ai.welcome,
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  async function sendMessage(textToSend?: string) {
    const query = (textToSend ?? input).trim();
    if (!query || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text: query,
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    if (!textToSend) setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: query,
          language,
          history: nextMessages
            .filter((m) => m.id !== "welcome")
            .map((m) => ({ role: m.role, text: m.text })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: "assistant",
            text: data.message || data.error || "AI error occurred",
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: "assistant",
            text: data.reply,
            pendingAction: data.pendingAction
              ? { ...data.pendingAction, status: "pending" }
              : null,
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          text: "Network error",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  async function handleConfirmAction(msgId: string, approve: boolean) {
    const target = messages.find((m) => m.id === msgId);
    if (!target?.pendingAction) return;

    if (!approve) {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === msgId && m.pendingAction
            ? {
                ...m,
                pendingAction: { ...m.pendingAction, status: "cancelled" },
              }
            : m
        )
      );
      return;
    }

    const res = await fetch("/api/ai/confirm", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: target.pendingAction.type,
        payload: target.pendingAction.payload,
      }),
    });

    if (res.ok) {
      await refreshAll();
      setMessages((prev) =>
        prev.map((m) =>
          m.id === msgId && m.pendingAction
            ? {
                ...m,
                pendingAction: { ...m.pendingAction, status: "confirmed" },
              }
            : m
        )
      );
    }
  }

  return (
    <AppShell>
      <div className="h-[calc(100vh-10rem)] flex flex-col space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="font-serif-luxury text-3xl sm:text-4xl font-bold tracking-wide text-zinc-900 dark:text-white flex items-center gap-2.5">
              <Sparkles className="w-7 h-7 text-[#D4AF37]" />
              <span>{t.ai.title}</span>
            </h1>
            <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
              {t.ai.subtitle}
            </p>
          </div>
          <button
            onClick={() =>
              setMessages([
                { id: "welcome", role: "assistant", text: t.ai.welcome },
              ])
            }
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#E5DFD2] dark:border-zinc-800 text-xs font-semibold text-zinc-500 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{t.ai.clearChat}</span>
          </button>
        </div>

        {/* Quick prompts */}
        <div className="flex flex-wrap gap-2">
          {t.ai.prompts.map((prompt, i) => (
            <button
              key={i}
              onClick={() => sendMessage(prompt)}
              className="px-3.5 py-1.5 rounded-full text-xs font-medium bg-white dark:bg-[#111115] border border-[#E5DFD2] dark:border-zinc-800 hover:border-[#D4AF37] text-zinc-600 dark:text-zinc-300 transition-colors cursor-pointer"
            >
              {prompt}
            </button>
          ))}
        </div>

        {/* Chat Container */}
        <div className="flex-1 rounded-2xl border border-[#E5DFD2] dark:border-zinc-800/80 bg-white dark:bg-[#111115] flex flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${
                  m.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    m.role === "user"
                      ? "bg-[#D4AF37] text-zinc-950 font-medium"
                      : "bg-[#FAF8F5] dark:bg-[#18181D] border border-[#E5DFD2] dark:border-zinc-800 text-zinc-800 dark:text-zinc-100"
                  }`}
                >
                  {m.text}

                  {m.pendingAction && (
                    <div className="mt-4 p-4 rounded-xl bg-white dark:bg-[#111115] border border-[#D4AF37]/50 space-y-3">
                      <div className="flex items-center gap-2 text-xs font-bold text-[#B59024] dark:text-[#D4AF37]">
                        <ShieldAlert className="w-4 h-4" />
                        <span>{t.ai.confirmActionTitle}</span>
                      </div>
                      <p className="text-xs font-medium text-zinc-600 dark:text-zinc-300">
                        {m.pendingAction.type}: {m.pendingAction.summary}
                      </p>

                      {m.pendingAction.status === "pending" ? (
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleConfirmAction(m.id, true)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg gold-btn text-xs cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>{t.ai.confirmBtn}</span>
                          </button>
                          <button
                            onClick={() => handleConfirmAction(m.id, false)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 text-xs font-semibold cursor-pointer"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>{t.ai.rejectBtn}</span>
                          </button>
                        </div>
                      ) : m.pendingAction.status === "confirmed" ? (
                        <p className="text-xs font-semibold text-emerald-500">
                          {t.ai.actionExecuted}
                        </p>
                      ) : (
                        <p className="text-xs font-semibold text-zinc-500">
                          {t.ai.actionCancelled}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <div className="px-4 py-3 rounded-2xl bg-[#FAF8F5] dark:bg-[#18181D] border border-[#E5DFD2] dark:border-zinc-800 text-xs text-zinc-500 animate-pulse">
                  {t.ai.thinking}
                </div>
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="p-4 border-t border-[#E5DFD2] dark:border-zinc-800/80 flex items-center gap-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t.ai.placeholder}
              className="flex-1 px-4 py-3 rounded-xl bg-[#FAF8F5] dark:bg-[#18181D] border border-[#E5DFD2] dark:border-zinc-800 text-sm focus:outline-none focus:border-[#D4AF37]"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl gold-btn text-sm cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">{t.ai.send}</span>
            </button>
          </form>
        </div>
      </div>
    </AppShell>
  );
}
