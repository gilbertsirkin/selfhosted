import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { trpc } from "@/lib/trpc";
import {
  Bot,
  ChevronDown,
  Loader2,
  Send,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { FormEvent, useEffect, useMemo, useRef, useState } from "react";

function getVisitorKey() {
  const key = "wolvcapital-ai-visitor";
  const existing = window.localStorage.getItem(key);
  if (existing) return existing;
  const created = crypto.randomUUID();
  window.localStorage.setItem(key, created);
  return created;
}

export function SupportWidget({
  onClose,
  standalone = false,
}: {
  onClose?: () => void;
  standalone?: boolean;
}) {
  const visitorKey = useMemo(getVisitorKey, []);
  const [conversationId, setConversationId] = useState<string | null>(() =>
    window.localStorage.getItem("wolvcapital-ai-conversation")
  );
  const [input, setInput] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [diagnosticConsent, setDiagnosticConsent] = useState(false);
  const [operatorTyping, setOperatorTyping] = useState(false);
  const typingTimer = useRef<number | undefined>(undefined);
  const settings = trpc.widget.settings.useQuery();
  const conversation = trpc.widget.conversation.useQuery(
    { publicId: conversationId ?? "pending", visitorKey },
    { enabled: Boolean(conversationId) }
  );
  const open = trpc.widget.open.useMutation({
    onSuccess: record => {
      setConversationId(record.publicId);
      window.localStorage.setItem(
        "wolvcapital-ai-conversation",
        record.publicId
      );
    },
  });
  const send = trpc.widget.send.useMutation({
    onSuccess: () => {
      setInput("");
      conversation.refetch();
    },
  });
  const identify = trpc.widget.identify.useMutation({
    onSuccess: () => conversation.refetch(),
  });
  const diagnostics = trpc.widget.diagnostics.useMutation();
  const navigation = trpc.widget.navigation.useMutation();
  const typing = trpc.widget.typing.useMutation();
  const markRead = trpc.widget.read.useMutation();
  const openConversation = open.mutate;
  const refreshConversation = conversation.refetch;
  const markWidgetRead = markRead.mutate;

  useEffect(() => {
    if (!conversationId) {
      const pageFromLoader = new URLSearchParams(window.location.search).get(
        "page"
      );
      openConversation({
        visitorKey,
        pageUrl: pageFromLoader ?? window.location.href,
        referrer: document.referrer,
        locale: navigator.language,
      });
    }
  }, [conversationId, openConversation, visitorKey]);

  useEffect(() => {
    const stream = new EventSource("/api/support/stream");
    stream.addEventListener("support", event => {
      try {
        const signal = JSON.parse(event.data);
        if (
          signal.publicId === conversationId &&
          signal.type === "typing" &&
          signal.actor === "operator"
        )
          setOperatorTyping(Boolean(signal.active));
      } catch {
        refreshConversation();
      }
      refreshConversation();
    });
    return () => stream.close();
  }, [conversationId, refreshConversation]);

  useEffect(() => {
    const onNavigation = (event: MessageEvent) => {
      const payload = event.data;
      if (!conversationId || !payload || payload.source !== "wolvcapital-ai" || payload.type !== "navigation") return;
      navigation.mutate({
        publicId: conversationId,
        visitorKey,
        pageUrl: payload.pageUrl,
        pageTitle: payload.pageTitle,
        navigationType: "navigate",
      });
    };
    window.addEventListener("message", onNavigation);
    return () => window.removeEventListener("message", onNavigation);
  }, [conversationId, navigation, visitorKey]);

  useEffect(() => {
    const hasSupportMessage = conversation.data?.messages.some(
      message => message.authorType === "agent" || message.authorType === "ai"
    );
    if (conversationId && hasSupportMessage)
      markWidgetRead({ publicId: conversationId, visitorKey });
  }, [
    conversation.data?.messages.length,
    conversationId,
    markWidgetRead,
    visitorKey,
  ]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!input.trim() || !conversationId || send.isPending) return;
    send.mutate({ publicId: conversationId, visitorKey, body: input.trim() });
  };

  const handleInput = (value: string) => {
    setInput(value);
    if (!conversationId) return;
    typing.mutate({
      publicId: conversationId,
      visitorKey,
      active: Boolean(value.trim()),
    });
    if (typingTimer.current) window.clearTimeout(typingTimer.current);
    typingTimer.current = window.setTimeout(
      () =>
        typing.mutate({ publicId: conversationId, visitorKey, active: false }),
      1200
    );
  };

  const currentSettings = settings.data;
  const messages = conversation.data?.messages ?? [];
  const waiting = conversation.data?.conversation.status === "waiting";

  return (
    <section
      className={`flex h-full min-h-0 flex-col overflow-hidden rounded-[24px] border border-white/10 bg-[#11182d] text-white shadow-[0_30px_100px_rgba(3,6,20,.45)] ${standalone ? "h-[100dvh] min-h-0 rounded-none" : ""}`}
    >
      <header className="relative flex items-center justify-between overflow-hidden border-b border-white/10 px-5 py-4">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_0%,rgba(45,225,195,.28),transparent_42%),linear-gradient(100deg,#4f197d,#192d62)]" />
        <div className="relative flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-2xl bg-white/12 ring-1 ring-white/20">
            <Bot className="h-5 w-5 text-teal-100" />
          </div>
          <div>
            <p className="text-sm font-semibold tracking-tight">
              {currentSettings?.businessName ?? "Wolvcapital"} AI
            </p>
            <p className="mt-0.5 flex items-center gap-1 text-[11px] text-teal-100/90">
              <span className="h-1.5 w-1.5 rounded-full bg-[#43f0bd]" />
              AI-first support
            </p>
          </div>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="relative grid h-9 w-9 place-items-center rounded-xl text-white/75 transition hover:bg-white/10"
            aria-label="Close support chat"
          >
            <ChevronDown className="h-5 w-5" />
          </button>
        )}
      </header>
      <div className="flex-1 space-y-5 overflow-y-auto bg-[linear-gradient(180deg,#11182d,#0e1427)] px-5 py-5">
        <div className="max-w-[88%] rounded-2xl rounded-tl-sm bg-white/8 px-4 py-3 text-sm leading-6 text-slate-100 ring-1 ring-white/8">
          <p className="font-medium text-white">
            {currentSettings?.welcomeTitle ?? "Welcome to Wolvcapital AI"}
          </p>
          <p className="mt-1 text-slate-300">
            {currentSettings?.welcomeBody ??
              "I’ll work to resolve your question and bring in a specialist if that is the right next step."}
          </p>
        </div>
        {messages.map(message => {
          const isVisitor = message.authorType === "visitor";
          const seenByOperator =
            isVisitor &&
            conversation.data?.conversation.operatorLastReadAt &&
            new Date(conversation.data.conversation.operatorLastReadAt) >=
              new Date(message.createdAt);
          return (
            <div
              key={message.id}
              className={`flex gap-2 ${isVisitor ? "justify-end" : "justify-start"}`}
            >
              {!isVisitor && (
                <div className="mt-1 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-teal-400/10">
                  <Bot className="h-3.5 w-3.5 text-teal-300" />
                </div>
              )}
              <div>
                <div
                  className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-sm leading-6 ${isVisitor ? "rounded-tr-sm bg-[#45dcc2] text-slate-950" : "rounded-tl-sm bg-white/8 text-slate-100"}`}
                >
                  {message.body}
                </div>
                {seenByOperator && (
                  <p className="mt-1 text-right text-[10px] text-teal-200/75">
                    Seen by specialist
                  </p>
                )}
              </div>
            </div>
          );
        })}
        {operatorTyping && (
          <div className="flex items-center gap-2 text-xs text-teal-100/80">
            <span className="flex gap-1">
              <i className="h-1.5 w-1.5 animate-bounce rounded-full bg-teal-200" />
              <i className="h-1.5 w-1.5 animate-bounce rounded-full bg-teal-200 [animation-delay:120ms]" />
              <i className="h-1.5 w-1.5 animate-bounce rounded-full bg-teal-200 [animation-delay:240ms]" />
            </span>
            A specialist is typing…
          </div>
        )}
        {send.isPending && (
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Wolvcapital AI is considering the details…
          </div>
        )}
        {!diagnosticConsent && (
          <label className="flex items-start gap-2 rounded-xl border border-white/10 bg-white/[.035] p-3 text-[10px] leading-4 text-slate-300">
            <input
              type="checkbox"
              checked={diagnosticConsent}
              onChange={event => {
                const enabled = event.target.checked;
                setDiagnosticConsent(enabled);
                if (enabled && conversationId)
                  diagnostics.mutate({ publicId: conversationId, visitorKey, consent: true });
              }}
              className="mt-0.5 accent-teal-300"
            />
            I agree that Wolvcapital may collect my IP address and IP-derived country/region to diagnose this support request. This diagnostic data is visible to authorized support staff.
          </label>
        )}
        {waiting && (
          <div className="rounded-2xl border border-teal-300/15 bg-teal-300/8 p-3 text-xs leading-5 text-teal-100">
            <span className="font-semibold">
              A specialist has the full context.
            </span>{" "}
            You can stay here; your transcript is preserved.
            <div className="mt-3 grid gap-2">
              <input
                value={name}
                onChange={event => setName(event.target.value)}
                placeholder="Your name (optional)"
                className="h-8 rounded-lg border border-white/10 bg-[#101b30] px-2 text-[11px] text-white placeholder:text-slate-500"
              />
              <input
                value={email}
                onChange={event => setEmail(event.target.value)}
                placeholder="Email for an offline reply (optional)"
                type="email"
                className="h-8 rounded-lg border border-white/10 bg-[#101b30] px-2 text-[11px] text-white placeholder:text-slate-500"
              />
              <button
                type="button"
                disabled={
                  !conversationId ||
                  identify.isPending ||
                  (!name.trim() && !email.trim())
                }
                onClick={() =>
                  conversationId &&
                  identify.mutate({
                    publicId: conversationId,
                    visitorKey,
                    name: name.trim() || undefined,
                    email: email.trim() || undefined,
                  })
                }
                className="h-8 rounded-lg bg-teal-300/15 px-2 text-[10px] font-semibold text-teal-50 disabled:opacity-40"
              >
                {identify.isPending ? "Saving…" : "Save reply details"}
              </button>
            </div>
          </div>
        )}
      </div>
      <form
        onSubmit={submit}
        className="border-t border-white/10 bg-[#0c1121] p-3"
      >
        <div className="flex items-end gap-2 rounded-2xl bg-white/7 p-1.5 ring-1 ring-white/10 focus-within:ring-teal-300/45">
          <Textarea
            value={input}
            onChange={event => handleInput(event.target.value)}
            placeholder={
              waiting
                ? "Add any detail for the specialist…"
                : "How can we help?"
            }
            className="min-h-10 max-h-28 resize-none border-0 bg-transparent px-2 py-2 text-sm text-white placeholder:text-slate-500 focus-visible:ring-0"
            rows={1}
          />
          <Button
            type="submit"
            size="icon"
            disabled={!input.trim() || send.isPending}
            className="h-9 w-9 rounded-xl bg-[#45dcc2] text-slate-950 hover:bg-[#6ff0d7]"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
        <p className="mt-2 flex items-center justify-center gap-1.5 text-[10px] tracking-wide text-slate-500">
          <ShieldCheck className="h-3 w-3" />
          Secure transcript continuity · Powered by Wolvcapital AI
        </p>
      </form>
    </section>
  );
}
