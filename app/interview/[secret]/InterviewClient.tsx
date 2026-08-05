"use client";

import { useEffect, useRef, useState } from "react";

type Message = { role: "ai" | "dad"; text: string };
type Status = "starting" | "idle" | "recording" | "processing" | "completing" | "done" | "error";

export function InterviewClient({ secret, mockMode }: { secret: string; mockMode: boolean }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>("starting");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    async function startSession() {
      try {
        const res = await fetch("/api/sessions", {
          method: "POST",
          headers: { "x-interview-secret": secret },
        });
        if (!res.ok) throw new Error("failed to start session");
        const data = (await res.json()) as { sessionId: string; question: string };
        setSessionId(data.sessionId);
        setMessages([{ role: "ai", text: data.question }]);
        setStatus("idle");
      } catch {
        setErrorMessage("无法开始对话，请稍后重试。");
        setStatus("error");
      }
    }
    startSession();
  }, [secret]);

  async function handleStartRecording() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => chunksRef.current.push(e.data);
      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        void handleSubmitAudio(blob);
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setStatus("recording");
    } catch {
      setErrorMessage("无法使用麦克风，请检查权限设置。");
      setStatus("error");
    }
  }

  function handleStopRecording() {
    mediaRecorderRef.current?.stop();
  }

  async function handleSubmitAudio(blob: Blob) {
    if (!sessionId) return;
    setStatus("processing");
    try {
      const form = new FormData();
      form.set("audio", blob, "answer.webm");
      const res = await fetch(`/api/sessions/${sessionId}/turn`, {
        method: "POST",
        headers: { "x-interview-secret": secret },
        body: form,
      });
      if (!res.ok) throw new Error("failed to submit turn");
      const data = (await res.json()) as { transcribedText: string; question: string };
      setMessages((prev) => [
        ...prev,
        { role: "dad", text: data.transcribedText },
        { role: "ai", text: data.question },
      ]);
      setStatus("idle");
    } catch {
      setErrorMessage("处理录音时出错，请再试一次。");
      setStatus("error");
    }
  }

  async function handleComplete() {
    if (!sessionId) return;
    setStatus("completing");
    try {
      const res = await fetch(`/api/sessions/${sessionId}/complete`, {
        method: "POST",
        headers: { "x-interview-secret": secret },
      });
      if (!res.ok) throw new Error("failed to complete session");
      setStatus("done");
    } catch {
      setErrorMessage("保存时出错，请再试一次。");
      setStatus("error");
    }
  }

  if (status === "done") {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
        <p className="text-2xl">谢谢您！这次的对话已经保存了。</p>
        <p className="text-lg text-neutral-500">下周再聊。</p>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col gap-4 p-4">
      {mockMode && (
        <div className="rounded-lg bg-amber-100 px-3 py-2 text-center text-sm text-amber-800 dark:bg-amber-950 dark:text-amber-200">
          演示模式 — 使用模拟回答，不会调用付费 API
        </div>
      )}
      <div className="flex-1 space-y-4 overflow-y-auto py-4">
        {messages.map((message, i) => (
          <div
            key={i}
            className={`rounded-2xl px-4 py-3 text-lg leading-relaxed ${
              message.role === "ai"
                ? "bg-neutral-100 dark:bg-neutral-800"
                : "ml-8 bg-blue-100 dark:bg-blue-900"
            }`}
          >
            {message.text}
          </div>
        ))}
        {status === "starting" && <p className="text-center text-neutral-500">正在准备问题…</p>}
        {status === "processing" && (
          <p className="text-center text-neutral-500">正在处理您的回答…</p>
        )}
      </div>

      {errorMessage && <p className="text-center text-red-600">{errorMessage}</p>}

      <div className="sticky bottom-0 flex flex-col items-center gap-3 border-t border-neutral-200 bg-white/90 py-4 backdrop-blur dark:border-neutral-800 dark:bg-black/90">
        <button
          type="button"
          disabled={status !== "idle" && status !== "recording"}
          onClick={status === "recording" ? handleStopRecording : handleStartRecording}
          className={`h-20 w-20 rounded-full text-white shadow-lg transition disabled:opacity-40 ${
            status === "recording" ? "bg-red-600" : "bg-blue-600"
          }`}
        >
          {status === "recording" ? "停止" : "说话"}
        </button>
        <button
          type="button"
          disabled={status !== "idle" || messages.length < 2}
          onClick={handleComplete}
          className="text-neutral-500 underline disabled:opacity-40"
        >
          今天先聊到这里
        </button>
      </div>
    </main>
  );
}
