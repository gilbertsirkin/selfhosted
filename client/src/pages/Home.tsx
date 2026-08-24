import { SupportWidget } from "@/components/SupportWidget";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { trpc } from "@/lib/trpc";
import {
  Activity,
  ArrowUpRight,
  BellRing,
  Bot,
  Check,
  ChevronDown,
  CircleDot,
  Clipboard,
  Copy,
  ExternalLink,
  FileText,
  Headphones,
  Inbox,
  Loader2,
  MessageSquare,
  PanelRight,
  Plus,
  Search,
  Send,
  Settings2,
  ShieldCheck,
  Sparkles,
  Tag,
  UserRound,
  UsersRound,
  WandSparkles,
  X,
} from "lucide-react";
import { FormEvent, useEffect, useMemo, useRef, useState } from "react";

type View =
  | "inbox"
  | "knowledge"
  | "canned"
  | "widget"
  | "install"
  | "settings";

const formatTime = (value: Date | string | null | undefined) => {
  if (!value) return "";
  return new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
};

const statusTone = (status: string) =>
  ({
    waiting: "bg-amber-300/15 text-amber-100 border-amber-200/20",
    assigned: "bg-cyan-300/15 text-cyan-100 border-cyan-200/20",
    resolved: "bg-emerald-300/15 text-emerald-100 border-emerald-200/20",
    closed: "bg-slate-300/10 text-slate-300 border-slate-200/10",
  })[status] ?? "bg-violet-300/15 text-violet-100 border-violet-200/20";

function Wordmark() {
  return (
    <div className="flex items-center gap-3">
      <div className="grid h-9 w-9 place-items-center rounded-xl bg-[linear-gradient(135deg,#5c1b84,#35dcc1)] shadow-[0_0_32px_rgba(58,224,196,.25)]">
        <span className="text-lg font-extrabold text-white">W</span>
      </div>
      <div>
        <p className="text-sm font-extrabold tracking-tight text-white">
          wolvcapital
        </p>
        <p className="-mt-0.5 text-[10px] font-semibold tracking-[.18em] text-teal-200">
          AI SUPPORT
        </p>
      </div>
    </div>
  );
}

function Landing({
  openWidget,
  onPortableAccess,
}: {
  openWidget: () => void;
  onPortableAccess: (token: string) => void;
}) {
  const [tokenDraft, setTokenDraft] = useState("");
  return (
    <main className="relative min-h-screen overflow-hidden bg-[#12152e] text-white">
      <div className="aurora-grid absolute inset-0 opacity-70" />
      <div className="absolute -left-32 top-8 h-[34rem] w-[34rem] rounded-full bg-[#64248f]/40 blur-[140px]" />
      <div className="absolute bottom-[-18rem] right-[-6rem] h-[40rem] w-[40rem] rounded-full bg-[#18d5b8]/25 blur-[160px]" />
      <header className="relative mx-auto flex max-w-7xl items-center justify-between px-5 py-6 lg:px-10">
        <Wordmark />
        <span className="rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-indigo-100">Self-hosted console</span>
      </header>
      <section className="relative mx-auto grid min-h-[calc(100vh-96px)] max-w-7xl items-end gap-8 px-5 pb-10 pt-16 lg:grid-cols-[1.25fr_.75fr] lg:px-10 lg:pb-16">
        <div className="pb-8 lg:pb-2">
          <p className="mono mb-6 text-[10px] font-medium tracking-[.22em] text-teal-200">
            PERSISTENT SUPPORT / WOLVCAPITAL.COM
          </p>
          <h1 className="max-w-4xl text-balance text-[clamp(3.7rem,8vw,7.8rem)] font-extrabold leading-[.86] tracking-[-.075em] text-white">
            Support that{" "}
            <span className="bg-[linear-gradient(110deg,#f0f2ff,#59f2d3)] bg-clip-text text-transparent">
              stays
            </span>{" "}
            with the question.
          </h1>
          <p className="mt-8 max-w-xl text-base leading-7 text-indigo-100/70">
            Wolvcapital AI resolves the routine, observes the nuance, and hands
            the difficult work to people with every important detail already in
            place.
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Button
              onClick={openWidget}
              className="h-11 rounded-xl bg-[#52e1c5] px-5 font-bold text-[#11162b] hover:bg-[#77f4dc]"
            >
              Try the live widget <MessageSquare className="ml-2 h-4 w-4" />
            </Button>
          </div>
          <div className="mt-5 max-w-md rounded-2xl border border-white/10 bg-white/[.045] p-2">
            <div className="flex gap-2">
              <Input
                type="password"
                value={tokenDraft}
                onChange={event => setTokenDraft(event.target.value)}
                placeholder="Self-hosted operator token"
                className="h-9 border-0 bg-transparent text-xs text-white placeholder:text-indigo-100/35 focus-visible:ring-0"
              />
              <Button
                onClick={() =>
                  tokenDraft.trim() && onPortableAccess(tokenDraft.trim())
                }
                disabled={!tokenDraft.trim()}
                className="h-9 rounded-xl bg-white/10 px-3 text-xs text-white hover:bg-white/16"
              >
                Access
              </Button>
            </div>
            <p className="px-2 pb-1 pt-1 text-[10px] text-indigo-100/40">
              For portable deployments without external SSO. Your browser stores
              the token locally.
            </p>
          </div>
        </div>
        <div className="mb-2 justify-self-end text-right lg:max-w-[22rem]">
          <p className="mono text-[10px] leading-5 tracking-[.14em] text-indigo-100/55">
            REAL-TIME CONVERSATION CONTINUITY
            <br />
            AI RESOLUTION · HUMAN OWNERSHIP
            <br />
            PORTABLE, SELF-HOSTABLE, YOUR DATA
          </p>
          <div className="mt-6 flex justify-end gap-2">
            <span className="h-2 w-2 rounded-full bg-[#55e5c7]" />
            <span className="h-2 w-2 rounded-full bg-white/25" />
            <span className="h-2 w-2 rounded-full bg-white/25" />
          </div>
        </div>
      </section>
    </main>
  );
}

function Sidebar({
  view,
  setView,
  logout,
  user,
}: {
  view: View;
  setView: (view: View) => void;
  logout: () => void;
  user: { name?: string | null; email?: string | null };
}) {
  const items: Array<{ id: View; label: string; icon: typeof Inbox }> = [
    { id: "inbox", label: "Live inbox", icon: Inbox },
    { id: "knowledge", label: "Knowledge", icon: FileText },
    { id: "canned", label: "Canned replies", icon: WandSparkles },
    { id: "widget", label: "Widget controls", icon: MessageSquare },
    { id: "install", label: "Install widget", icon: Clipboard },
    { id: "settings", label: "Settings", icon: Settings2 },
  ];
  return (
    <aside className="flex w-full shrink-0 flex-col border-b border-white/10 bg-[#151933]/70 px-4 py-4 backdrop-blur-xl md:w-[220px] md:border-b-0 md:border-r md:px-3 md:py-5">
      <Wordmark />
      <nav className="mt-8 flex gap-1 overflow-x-auto md:flex-col">
        {items.map(item => (
          <button
            key={item.id}
            onClick={() => setView(item.id)}
            className={`flex h-10 shrink-0 items-center gap-3 rounded-xl px-3 text-sm transition ${view === item.id ? "bg-white/11 text-white shadow-[inset_0_1px_0_rgba(255,255,255,.08)]" : "text-indigo-100/55 hover:bg-white/6 hover:text-white"}`}
          >
            <item.icon className="h-4 w-4" />
            {item.label}
          </button>
        ))}
      </nav>
      <div className="mt-5 border-t border-white/10 pt-4 md:mt-auto">
        <div className="flex items-center gap-2 px-2">
          <div className="grid h-7 w-7 place-items-center rounded-full bg-teal-300/15 text-xs font-bold text-teal-100">
            {user.name?.slice(0, 1).toUpperCase() ?? "W"}
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-white">
              {user.name ?? "Wolvcapital team"}
            </p>
            <p className="truncate text-[10px] text-indigo-100/45">Available</p>
          </div>
          <button
            onClick={logout}
            className="ml-auto text-[10px] text-indigo-100/45 hover:text-white"
          >
            Sign out
          </button>
        </div>
      </div>
    </aside>
  );
}

function EmptyConversation() {
  return (
    <div className="grid h-full place-items-center px-8 text-center">
      <div>
        <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-teal-300/10">
          <MessageSquare className="h-5 w-5 text-teal-200" />
        </div>
        <p className="mt-4 text-sm font-semibold text-white">
          Select a conversation
        </p>
        <p className="mt-1 max-w-xs text-xs leading-5 text-indigo-100/55">
          Visitor context, AI reasoning, internal notes, and handoff ownership
          will appear here.
        </p>
      </div>
    </div>
  );
}

function InboxView() {
  const utils = trpc.useUtils();
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [composer, setComposer] = useState("");
  const [internal, setInternal] = useState(false);
  const [tagDraft, setTagDraft] = useState("");
  const [visitorTyping, setVisitorTyping] = useState(false);
  const typingTimer = useRef<number | undefined>(undefined);
  const conversations = trpc.operator.list.useQuery(
    { search },
    { refetchOnWindowFocus: true }
  );
  const team = trpc.team.list.useQuery();
  const detail = trpc.operator.conversation.useQuery(
    { publicId: selected ?? "pending" },
    { enabled: Boolean(selected) }
  );
  const canned = trpc.cannedReplies.list.useQuery();
  const send = trpc.operator.send.useMutation({
    onSuccess: () => {
      setComposer("");
      utils.operator.conversation.invalidate();
      utils.operator.list.invalidate();
    },
  });
  const update = trpc.operator.update.useMutation({
    onSuccess: () => {
      utils.operator.conversation.invalidate();
      utils.operator.list.invalidate();
    },
  });
  const addTag = trpc.operator.addTag.useMutation({
    onSuccess: () => {
      setTagDraft("");
      utils.operator.conversation.invalidate();
    },
  });
  const removeTag = trpc.operator.removeTag.useMutation({
    onSuccess: () => utils.operator.conversation.invalidate(),
  });
  const typing = trpc.operator.typing.useMutation();
  const markRead = trpc.operator.read.useMutation();
  const markOperatorRead = markRead.mutate;

  useEffect(() => {
    const stream = new EventSource("/api/support/stream");
    stream.addEventListener("support", event => {
      try {
        const signal = JSON.parse(event.data);
        if (signal.publicId === selected && signal.type === "typing" && signal.actor === "visitor") setVisitorTyping(Boolean(signal.active));
      } catch {
        // Ordinary support update; cache invalidation below keeps all state fresh.
      }
      utils.operator.list.invalidate();
      if (selected)
        utils.operator.conversation.invalidate({ publicId: selected });
    });
    return () => stream.close();
  }, [selected, utils]);

  useEffect(() => {
    if (!selected && conversations.data?.[0])
      setSelected(conversations.data[0].conversation.publicId);
  }, [conversations.data, selected]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!selected || !composer.trim()) return;
    send.mutate({ publicId: selected, body: composer.trim(), internal });
  };
  const conversation = detail.data;

  useEffect(() => {
    const hasVisitorMessage = conversation?.messages.some(message => message.authorType === "visitor");
    if (selected && hasVisitorMessage) markOperatorRead({ publicId: selected });
  }, [conversation?.messages.length, markOperatorRead, selected]);

  const handleComposer = (value: string) => {
    setComposer(value);
    if (!selected) return;
    typing.mutate({ publicId: selected, active: Boolean(value.trim()) });
    if (typingTimer.current) window.clearTimeout(typingTimer.current);
    typingTimer.current = window.setTimeout(() => typing.mutate({ publicId: selected, active: false }), 1200);
  };

  return (
    <div className="flex min-h-[100dvh] flex-col overflow-x-hidden lg:grid lg:h-screen lg:min-h-0 lg:grid-cols-[300px_minmax(420px,1fr)_270px] lg:overflow-hidden">
      <section className="flex min-h-[14rem] max-h-[34dvh] flex-col border-b border-white/10 bg-[#13172d]/35 lg:max-h-none lg:border-b-0 lg:border-r">
        <div className="border-b border-white/10 px-4 py-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-bold text-white">Live inbox</p>
              <p className="mt-1 text-[11px] text-indigo-100/50">
                AI and human-owned conversations
              </p>
            </div>
            <Badge className="border-teal-200/15 bg-teal-300/10 text-[10px] text-teal-100">
              {conversations.data?.length ?? 0} active
            </Badge>
          </div>
          <div className="relative mt-4">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-indigo-100/40" />
            <Input
              value={search}
              onChange={event => setSearch(event.target.value)}
              placeholder="Search history"
              className="h-9 border-white/10 bg-white/5 pl-9 text-xs text-white placeholder:text-indigo-100/35"
            />
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-2">
          {conversations.isLoading ? (
            <div className="grid h-full place-items-center">
              <Loader2 className="h-5 w-5 animate-spin text-teal-200" />
            </div>
          ) : conversations.data?.length ? (
            conversations.data.map(
              ({ conversation: item, visitor, assignedName }) => (
                <button
                  key={item.publicId}
                  onClick={() => setSelected(item.publicId)}
                  className={`w-full rounded-2xl px-3 py-3 text-left transition ${selected === item.publicId ? "bg-white/10" : "hover:bg-white/5"}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="truncate text-xs font-bold text-white">
                      {visitor.name || visitor.email || "Website visitor"}
                    </p>
                    <span className="text-[10px] text-indigo-100/40">
                      {formatTime(item.lastMessageAt)}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-[11px] text-indigo-100/55">
                    {item.lastMessagePreview || item.subject}
                  </p>
                  <div className="mt-2 flex items-center gap-2">
                    <span
                      className={`rounded-full border px-1.5 py-0.5 text-[9px] font-semibold capitalize ${statusTone(item.status)}`}
                    >
                      {item.status}
                    </span>
                    {item.ownership === "ai" && (
                      <span className="flex items-center gap-1 text-[9px] text-teal-100/70">
                        <Bot className="h-3 w-3" />
                        AI
                      </span>
                    )}
                    {assignedName && (
                      <span className="truncate text-[9px] text-indigo-100/45">
                        {assignedName}
                      </span>
                    )}
                  </div>
                </button>
              )
            )
          ) : (
            <div className="grid h-full place-items-center px-6 text-center">
              <p className="text-xs text-indigo-100/45">
                No conversations yet. The installer and widget preview are ready
                when visitors arrive.
              </p>
            </div>
          )}
        </div>
      </section>
      <section className="flex min-h-[28rem] flex-1 flex-col bg-[radial-gradient(circle_at_78%_0%,rgba(45,222,190,.09),transparent_30%),#11152a] lg:min-h-0">
        {conversation ? (
          <>
            <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-5 sm:py-4">
              <div className="flex items-center gap-3">
                <div className="grid h-9 w-9 place-items-center rounded-full bg-violet-300/10">
                  <UserRound className="h-4 w-4 text-violet-100" />
                </div>
                <div>
                  <p className="text-sm font-bold text-white">
                    {conversation.visitor.name ||
                      conversation.visitor.email ||
                      "Website visitor"}
                  </p>
                  <p className="text-[10px] text-indigo-100/45">
                    {conversation.visitor.currentPage || "wolvcapital.com"}
                  </p>
                </div>
              </div>
              <div className="flex w-full items-center justify-end gap-2 sm:w-auto">
                <select
                  value={
                    conversation.conversation.assignedUserId?.toString() ??
                    "unassigned"
                  }
                  onChange={event =>
                    update.mutate({
                      publicId: conversation.conversation.publicId,
                      assignedUserId:
                        event.target.value === "unassigned"
                          ? null
                          : Number(event.target.value),
                    })
                  }
                  className="h-8 min-w-0 flex-1 rounded-lg border border-white/10 bg-white/5 px-2 text-[10px] text-white outline-none sm:max-w-28 sm:flex-none"
                >
                  <option className="bg-[#19203c]" value="unassigned">
                    Route agent
                  </option>
                  {team.data?.map(agent => (
                    <option
                      key={agent.userId}
                      className="bg-[#19203c]"
                      value={agent.userId.toString()}
                    >
                      {agent.name || agent.email || "Operator"}
                    </option>
                  ))}
                </select>
                <select
                  value={conversation.conversation.status}
                  onChange={event =>
                    update.mutate({
                      publicId: conversation.conversation.publicId,
                      status: event.target.value as
                        | "open"
                        | "waiting"
                        | "assigned"
                        | "resolved"
                        | "closed",
                    })
                  }
                  className="h-8 min-w-0 flex-1 rounded-lg border border-white/10 bg-white/5 px-2 text-[10px] text-white outline-none sm:flex-none"
                >
                  <option className="bg-[#19203c]" value="open">
                    Open
                  </option>
                  <option className="bg-[#19203c]" value="waiting">
                    Waiting
                  </option>
                  <option className="bg-[#19203c]" value="assigned">
                    Assigned
                  </option>
                  <option className="bg-[#19203c]" value="resolved">
                    Resolved
                  </option>
                  <option className="bg-[#19203c]" value="closed">
                    Closed
                  </option>
                </select>
                <button
                  onClick={() =>
                    update.mutate({
                      publicId: conversation.conversation.publicId,
                      priority:
                        conversation.conversation.priority === "urgent"
                          ? "normal"
                          : "urgent",
                    })
                  }
                  className={`grid h-8 w-8 place-items-center rounded-lg border ${conversation.conversation.priority === "urgent" ? "border-amber-200/30 bg-amber-300/15 text-amber-100" : "border-white/10 bg-white/5 text-indigo-100/60"}`}
                  title="Toggle urgent priority"
                >
                  <BellRing className="h-3.5 w-3.5" />
                </button>
              </div>
            </header>
            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-6">
              {conversation.messages.map(message => (
                <div
                  key={message.id}
                  className={`flex gap-3 ${message.isInternal ? "justify-center" : message.authorType === "agent" ? "justify-end" : "justify-start"}`}
                >
                  {message.isInternal ? (
                    <div className="max-w-md rounded-xl border border-amber-200/10 bg-amber-200/5 px-3 py-2 text-[11px] text-amber-100/85">
                      <span className="mr-2 font-semibold">Internal note</span>
                      {message.body}
                    </div>
                  ) : (
                    <>
                      <div
                        className={`${message.authorType === "agent" ? "order-2 bg-teal-300/15" : "bg-white/8"} mt-1 grid h-7 w-7 shrink-0 place-items-center rounded-full`}
                      >
                        {message.authorType === "ai" ? (
                          <Bot className="h-3.5 w-3.5 text-teal-200" />
                        ) : message.authorType === "agent" ? (
                          <Headphones className="h-3.5 w-3.5 text-teal-100" />
                        ) : (
                          <UserRound className="h-3.5 w-3.5 text-indigo-100" />
                        )}
                      </div>
                      <div><div className={`${message.authorType === "agent" ? "rounded-tr-sm bg-[#43dcc1] text-[#10162a]" : "rounded-tl-sm bg-white/7 text-indigo-50"} max-w-[78%] rounded-2xl px-3.5 py-2.5 text-sm leading-6`}>
                        {message.body}<p className={`mt-1 text-[9px] ${message.authorType === "agent" ? "text-[#17283b]/65" : "text-indigo-100/35"}`}>{formatTime(message.createdAt)}</p>
                      </div>{message.authorType === "agent" && conversation.conversation.visitorLastReadAt && new Date(conversation.conversation.visitorLastReadAt) >= new Date(message.createdAt) && <p className="mt-1 text-right text-[10px] text-teal-200/75">Seen by visitor</p>}</div>
                    </>
                  )}
                </div>
              ))}
              {visitorTyping && <div className="flex items-center gap-2 text-xs text-teal-100/80"><span className="flex gap-1"><i className="h-1.5 w-1.5 animate-bounce rounded-full bg-teal-200" /><i className="h-1.5 w-1.5 animate-bounce rounded-full bg-teal-200 [animation-delay:120ms]" /><i className="h-1.5 w-1.5 animate-bounce rounded-full bg-teal-200 [animation-delay:240ms]" /></span>Visitor is typing…</div>}
            </div>
            <form onSubmit={submit} className="border-t border-white/10 p-4">
              <div className="mb-2 flex items-center justify-between">
                <div className="flex gap-1.5">
                  {canned.data?.slice(0, 3).map(reply => (
                    <button
                      key={reply.id}
                      type="button"
                      onClick={() => setComposer(reply.body)}
                      className="rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-[10px] text-indigo-100/65 hover:text-white"
                    >
                      /{reply.shortcut}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setInternal(!internal)}
                  className={`text-[10px] ${internal ? "text-amber-100" : "text-indigo-100/45"}`}
                >
                  {internal ? "Internal note" : "Reply to visitor"}
                </button>
              </div>
              <div className="flex gap-2">
                <Textarea
                  value={composer}
                  onChange={event => handleComposer(event.target.value)}
                  placeholder={
                    internal
                      ? "Leave a private note for the team…"
                      : "Write a response…"
                  }
                  className="min-h-10 resize-none border-white/10 bg-white/5 text-sm text-white placeholder:text-indigo-100/30"
                  rows={1}
                />
                <Button
                  type="submit"
                  disabled={!composer.trim() || send.isPending}
                  className="h-10 self-end rounded-xl bg-[#4adfc3] text-[#10162b] hover:bg-[#6ff1d8]"
                >
                  {send.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </form>
          </>
        ) : (
          <EmptyConversation />
        )}
      </section>
      <aside className="order-3 block overflow-y-auto border-t border-white/10 bg-[#151933]/50 p-4 lg:order-none lg:min-h-0 lg:border-l lg:border-t-0">
        {conversation ? (
          <>
            <p className="mono text-[10px] tracking-[.16em] text-indigo-100/40">
              CONVERSATION CONTEXT
            </p>
            <div className="mt-4 rounded-2xl border border-white/10 bg-white/[.035] p-3">
              <p className="text-xs font-semibold text-white">Visitor</p>
              <dl className="mt-3 space-y-2 text-[11px]">
                <div className="flex justify-between gap-3">
                  <dt className="text-indigo-100/45">Current page</dt>
                  <dd className="max-w-[125px] truncate text-right text-indigo-50">
                    {conversation.visitor.currentPage || "—"}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-indigo-100/45">Locale</dt>
                  <dd className="text-indigo-50">
                    {conversation.visitor.locale || "—"}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-indigo-100/45">Ownership</dt>
                  <dd className="capitalize text-teal-100">
                    {conversation.conversation.ownership}
                  </dd>
                </div>
              </dl>
            </div>
            <div className="mt-4 rounded-2xl border border-violet-200/10 bg-violet-300/[.045] p-3">
              <p className="flex items-center gap-2 text-xs font-semibold text-violet-100"><ShieldCheck className="h-3.5 w-3.5" />Diagnostic context</p>
              {conversation.visitor.diagnosticConsentAt ? <dl className="mt-3 space-y-2 text-[11px]"><div className="flex justify-between gap-3"><dt className="text-indigo-100/45">IP address</dt><dd className="max-w-[130px] truncate text-right font-mono text-indigo-50">{conversation.visitor.ipAddress || "Unavailable"}</dd></div><div className="flex justify-between gap-3"><dt className="text-indigo-100/45">Country / region</dt><dd className="max-w-[130px] truncate text-right text-indigo-50">{[conversation.visitor.countryName || conversation.visitor.countryCode, conversation.visitor.regionName].filter(Boolean).join(" · ") || "Unavailable from host"}</dd></div><p className="pt-1 text-[9px] leading-4 text-indigo-100/40">First-party server log data only. Retain only for the period stated in your privacy policy.</p></dl> : <p className="mt-2 text-[11px] leading-5 text-indigo-100/50">No diagnostic data recorded yet for this visitor.</p>}
            </div>
            <div className="mt-4 rounded-2xl border border-white/10 bg-white/[.035] p-3">
              <p className="flex items-center gap-2 text-xs font-semibold text-white"><Activity className="h-3.5 w-3.5 text-teal-200" />Live page trail</p>
              <div className="mt-3 space-y-2">{conversation.pageViews.length ? conversation.pageViews.map(view => <div key={view.id} className="flex gap-2 text-[10px]"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-300" /><div className="min-w-0"><p className="truncate text-indigo-50">{view.pageTitle || view.pageUrl}</p><p className="mt-0.5 truncate font-mono text-[9px] text-indigo-100/40">{view.pageUrl}</p></div></div>) : <p className="text-[11px] text-indigo-100/45">Waiting for the visitor’s page trail.</p>}</div>
            </div>
            <div className="mt-4 rounded-2xl border border-teal-200/10 bg-teal-300/[.045] p-3">
              <p className="flex items-center gap-2 text-xs font-semibold text-teal-100">
                <Sparkles className="h-3.5 w-3.5" />
                AI handoff brief
              </p>
              <p className="mt-2 text-[11px] leading-5 text-indigo-100/65">
                {conversation.conversation.handoffSummary ||
                  "AI is continuing its resolution attempt. If escalation becomes necessary, a concise summary will be recorded here."}
              </p>
            </div>
            <div className="mt-4">
              <p className="text-xs font-semibold text-white">Tags</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {conversation.tags.map(tag => (
                  <button
                    key={tag.id}
                    onClick={() =>
                      removeTag.mutate({
                        publicId: conversation.conversation.publicId,
                        tagId: tag.id,
                      })
                    }
                    className="group flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2 py-1 text-[10px] text-indigo-100/70 hover:text-white"
                  >
                    {tag.name}
                    <X className="h-2.5 w-2.5 opacity-45 group-hover:opacity-100" />
                  </button>
                ))}
              </div>
              <div className="mt-2 flex gap-1">
                <Input
                  value={tagDraft}
                  onChange={event => setTagDraft(event.target.value)}
                  onKeyDown={event => {
                    if (event.key === "Enter" && tagDraft.trim()) {
                      event.preventDefault();
                      addTag.mutate({
                        publicId: conversation.conversation.publicId,
                        name: tagDraft.trim(),
                      });
                    }
                  }}
                  placeholder="Add tag"
                  className="h-7 border-white/10 bg-white/5 px-2 text-[10px] text-white placeholder:text-indigo-100/35"
                />
                <button
                  onClick={() =>
                    tagDraft.trim() &&
                    addTag.mutate({
                      publicId: conversation.conversation.publicId,
                      name: tagDraft.trim(),
                    })
                  }
                  className="grid h-7 w-7 place-items-center rounded-lg bg-white/8 text-teal-100 hover:bg-white/14"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="pt-10 text-center text-xs text-indigo-100/45">
            Conversation context will appear here.
          </div>
        )}
      </aside>
    </div>
  );
}

function KnowledgeView() {
  const utils = trpc.useUtils();
  const [seedUrl, setSeedUrl] = useState("https://wolvcapital.com");
  const [maxPages, setMaxPages] = useState("8");
  const sources = trpc.knowledge.list.useQuery();
  const crawl = trpc.knowledge.crawl.useMutation({
    onSuccess: () => {
      utils.knowledge.list.invalidate();
    },
  });
  const index = trpc.knowledge.index.useMutation({
    onSuccess: () => utils.knowledge.list.invalidate(),
  });
  return (
    <div className="mx-auto max-w-5xl px-5 py-8 lg:px-10">
      <p className="mono text-[10px] tracking-[.18em] text-teal-200">
        KNOWLEDGE LAYER
      </p>
      <h2 className="mt-3 text-3xl font-extrabold tracking-[-.045em] text-white">
        Guidance that makes the AI specific.
      </h2>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-indigo-100/60">
        Start from a public website URL. Wolvcapital AI safely follows a bounded
        same-origin page trail, extracts readable content, splits it into chunks,
        and creates Gemini embeddings for retrieval.
      </p>
      <div className="mt-8 grid gap-5 lg:grid-cols-[.92fr_1.08fr]">
        <section className="glass-panel rounded-[22px] p-5">
          <p className="text-sm font-bold text-white">Crawl and embed a website</p>
          <div className="mt-4 space-y-3">
            <Input
              value={seedUrl}
              onChange={event => setSeedUrl(event.target.value)}
              placeholder="https://your-site.example"
              className="border-white/10 bg-white/5 text-white placeholder:text-indigo-100/30"
            />
            <label className="block text-[11px] font-semibold text-indigo-100/55">MAXIMUM PAGES</label>
            <select value={maxPages} onChange={event => setMaxPages(event.target.value)} className="h-10 w-full rounded-xl border border-white/10 bg-white/5 px-3 text-sm text-white outline-none">
              <option className="bg-[#19203c]" value="5">5 pages</option>
              <option className="bg-[#19203c]" value="8">8 pages</option>
              <option className="bg-[#19203c]" value="15">15 pages</option>
              <option className="bg-[#19203c]" value="25">25 pages</option>
            </select>
            <p className="rounded-xl border border-teal-200/10 bg-teal-300/[.05] p-3 text-[11px] leading-5 text-teal-100/80">Only public HTTP(S) pages on the same website are crawled. Local-network targets, non-HTML assets, and cross-site links are rejected.</p>
            <Button
              onClick={() => crawl.mutate({ url: seedUrl, maxPages: Number(maxPages) })}
              disabled={
                !/^https?:\/\//i.test(seedUrl.trim()) ||
                crawl.isPending
              }
              className="w-full bg-[#4adfc3] font-bold text-[#11162a] hover:bg-[#70f0d9]"
            >
              {crawl.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <WandSparkles className="mr-2 h-4 w-4" />
                  Crawl and create embeddings
                </>
              )}
            </Button>
          </div>
        </section>
        <section className="rounded-[22px] border border-white/10 bg-white/[.035] p-2">
          {sources.isLoading ? (
            <div className="grid h-52 place-items-center">
              <Loader2 className="h-5 w-5 animate-spin text-teal-200" />
            </div>
          ) : sources.data?.length ? (
            sources.data.map(source => (
              <article
                key={source.id}
                className="rounded-2xl px-4 py-4 transition hover:bg-white/[.045]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-white">
                      {source.title}
                    </p>
                    <p className="mt-1 line-clamp-2 text-xs leading-5 text-indigo-100/50">
                      {source.content}
                    </p>
                    {source.sourceUrl && <p className="mt-2 truncate font-mono text-[9px] text-teal-100/60">{source.sourceUrl}</p>}
                  </div>
                  <Badge
                    className={`shrink-0 border ${source.status === "ready" ? "border-teal-200/15 bg-teal-300/10 text-teal-100" : "border-white/10 bg-white/5 text-indigo-100/60"}`}
                  >
                    {source.crawlStatus === "failed" ? "crawl failed" : source.status}
                  </Badge>
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <span className="mono text-[9px] text-indigo-100/35">
                    {source.embeddingModel || "not indexed"}
                  </span>
                  <Button
                    size="sm"
                    onClick={() => index.mutate({ sourceId: source.id })}
                    disabled={index.isPending}
                    className="h-7 rounded-lg bg-white/8 px-2.5 text-[10px] text-white hover:bg-white/14"
                  >
                    {source.status === "ready" ? "Reindex" : "Index now"}
                  </Button>
                </div>
              </article>
            ))
          ) : (
            <div className="grid h-full min-h-52 place-items-center px-6 text-center text-xs leading-5 text-indigo-100/45">
              No knowledge sources yet. Add approved guidance to give the
              assistant a grounded starting point.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function CannedRepliesView() {
  const utils = trpc.useUtils();
  const [title, setTitle] = useState("");
  const [shortcut, setShortcut] = useState("");
  const [body, setBody] = useState("");
  const replies = trpc.cannedReplies.list.useQuery();
  const upsert = trpc.cannedReplies.upsert.useMutation({
    onSuccess: () => {
      setTitle("");
      setShortcut("");
      setBody("");
      utils.cannedReplies.list.invalidate();
    },
  });
  return (
    <div className="mx-auto max-w-5xl px-5 py-8 lg:px-10">
      <p className="mono text-[10px] tracking-[.18em] text-teal-200">
        OPERATOR SPEED
      </p>
      <h2 className="mt-3 text-3xl font-extrabold tracking-[-.045em] text-white">
        Reusable replies, without repetitive work.
      </h2>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-indigo-100/60">
        Create team-approved response snippets. They appear as quick inserts in
        the live conversation composer, while operators can still personalize
        the final message.
      </p>
      <div className="mt-8 grid gap-5 lg:grid-cols-[.9fr_1.1fr]">
        <section className="glass-panel rounded-[22px] p-5">
          <p className="text-sm font-bold text-white">New canned reply</p>
          <div className="mt-4 space-y-3">
            <Input
              value={title}
              onChange={event => setTitle(event.target.value)}
              placeholder="Reply title"
              className="border-white/10 bg-white/5 text-white placeholder:text-indigo-100/30"
            />
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-teal-200">
                /
              </span>
              <Input
                value={shortcut}
                onChange={event =>
                  setShortcut(event.target.value.replace(/^\//, ""))
                }
                placeholder="shortcut"
                className="border-white/10 bg-white/5 pl-7 text-white placeholder:text-indigo-100/30"
              />
            </div>
            <Textarea
              value={body}
              onChange={event => setBody(event.target.value)}
              placeholder="Write the approved reply your team can adapt…"
              className="min-h-40 border-white/10 bg-white/5 text-sm text-white placeholder:text-indigo-100/30"
            />
            <Button
              onClick={() => upsert.mutate({ title, shortcut, body })}
              disabled={
                title.trim().length < 2 ||
                shortcut.trim().length < 2 ||
                body.trim().length < 2 ||
                upsert.isPending
              }
              className="w-full bg-[#4adfc3] font-bold text-[#10162a] hover:bg-[#70f0d9]"
            >
              {upsert.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <Plus className="mr-2 h-4 w-4" />
                  Save reply
                </>
              )}
            </Button>
          </div>
        </section>
        <section className="rounded-[22px] border border-white/10 bg-white/[.035] p-2">
          {replies.isLoading ? (
            <div className="grid h-48 place-items-center">
              <Loader2 className="h-5 w-5 animate-spin text-teal-200" />
            </div>
          ) : replies.data?.length ? (
            replies.data.map(reply => (
              <article
                key={reply.id}
                className="rounded-2xl px-4 py-4 hover:bg-white/[.045]"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm font-bold text-white">{reply.title}</p>
                  <span className="mono rounded-lg bg-teal-300/10 px-2 py-1 text-[10px] text-teal-100">
                    /{reply.shortcut}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-5 text-indigo-100/60">
                  {reply.body}
                </p>
              </article>
            ))
          ) : (
            <div className="grid min-h-52 place-items-center px-6 text-center text-xs leading-5 text-indigo-100/45">
              No canned replies yet. Add only copy your team has reviewed and
              approved.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function WidgetControlsView() {
  const utils = trpc.useUtils();
  const settings = trpc.settings.get.useQuery();
  const update = trpc.settings.update.useMutation({
    onSuccess: () => utils.settings.get.invalidate(),
  });
  const [welcomeTitle, setWelcomeTitle] = useState("");
  const [welcomeBody, setWelcomeBody] = useState("");
  const [offlineMessage, setOfflineMessage] = useState("");
  useEffect(() => {
    if (!settings.data) return;
    setWelcomeTitle(settings.data.welcomeTitle);
    setWelcomeBody(settings.data.welcomeBody);
    setOfflineMessage(settings.data.offlineMessage);
  }, [settings.data]);
  if (!settings.data)
    return (
      <div className="grid h-full place-items-center">
        <Loader2 className="h-5 w-5 animate-spin text-teal-200" />
      </div>
    );
  const data = settings.data;
  return (
    <div className="mx-auto max-w-5xl px-5 py-8 lg:px-10">
      <p className="mono text-[10px] tracking-[.18em] text-teal-200">
        WIDGET CONTROLS
      </p>
      <h2 className="mt-3 text-3xl font-extrabold tracking-[-.045em] text-white">
        Make the widget feel native to Wolvcapital.
      </h2>
      <div className="mt-8 grid gap-5 lg:grid-cols-2">
        <section className="glass-panel rounded-[22px] p-5">
          <p className="text-sm font-bold text-white">
            Welcome and offline flow
          </p>
          <label className="mt-4 block text-[10px] font-semibold text-indigo-100/55">
            WELCOME TITLE
          </label>
          <Input
            value={welcomeTitle}
            onChange={event => setWelcomeTitle(event.target.value)}
            className="mt-2 border-white/10 bg-white/5 text-white"
          />
          <label className="mt-4 block text-[10px] font-semibold text-indigo-100/55">
            WELCOME MESSAGE
          </label>
          <Textarea
            value={welcomeBody}
            onChange={event => setWelcomeBody(event.target.value)}
            className="mt-2 min-h-24 border-white/10 bg-white/5 text-sm text-white"
          />
          <label className="mt-4 block text-[10px] font-semibold text-indigo-100/55">
            OFFLINE MESSAGE
          </label>
          <Textarea
            value={offlineMessage}
            onChange={event => setOfflineMessage(event.target.value)}
            className="mt-2 min-h-24 border-white/10 bg-white/5 text-sm text-white"
          />
          <Button
            onClick={() =>
              update.mutate({ welcomeTitle, welcomeBody, offlineMessage })
            }
            className="mt-4 w-full bg-[#4adfc3] font-bold text-[#10162a] hover:bg-[#70f0d9]"
          >
            Save widget copy
          </Button>
        </section>
        <section className="rounded-[22px] border border-white/10 bg-white/[.035] p-5">
          <p className="text-sm font-bold text-white">Brand and behavior</p>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] font-semibold text-indigo-100/55">
                ACCENT
              </label>
              <Input
                type="color"
                value={data.brandColor}
                onChange={event =>
                  update.mutate({ brandColor: event.target.value })
                }
                className="mt-2 h-10 border-white/10 bg-white/5 p-1"
              />
            </div>
            <div>
              <label className="text-[10px] font-semibold text-indigo-100/55">
                POSITION
              </label>
              <select
                value={data.widgetPosition}
                onChange={event =>
                  update.mutate({
                    widgetPosition: event.target.value as "left" | "right",
                  })
                }
                className="mt-2 h-10 w-full rounded-xl border border-white/10 bg-white/5 px-3 text-xs text-white"
              >
                <option className="bg-[#19203c]" value="right">
                  Bottom right
                </option>
                <option className="bg-[#19203c]" value="left">
                  Bottom left
                </option>
              </select>
            </div>
          </div>
          <div className="mt-5 rounded-2xl border border-white/10 bg-white/[.035] p-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-white">
                  AI-first launcher
                </p>
                <p className="mt-1 text-[10px] text-indigo-100/45">
                  Let AI resolve before handoff.
                </p>
              </div>
              <button
                onClick={() => update.mutate({ aiEnabled: !data.aiEnabled })}
                className={`h-6 w-11 rounded-full p-1 ${data.aiEnabled ? "bg-teal-300" : "bg-white/15"}`}
              >
                <span
                  className={`block h-4 w-4 rounded-full bg-white transition ${data.aiEnabled ? "translate-x-5" : ""}`}
                />
              </button>
            </div>
          </div>
          <p className="mt-5 text-xs leading-6 text-indigo-100/55">
            The widget uses these settings at open time. The installation
            snippet remains stable while brand and behavior evolve.
          </p>
        </section>
      </div>
    </div>
  );
}

function InstallView() {
  const [copied, setCopied] = useState(false);
  const widgetSettings = trpc.settings.get.useQuery();
  const host = window.location.origin;
  const launcherSide =
    widgetSettings.data?.widgetPosition === "left" ? "left:20px" : "right:20px";
  const accent = widgetSettings.data?.brandColor ?? "#4adfc3";
  const snippet = `<script>\n  (function (w, d, h) {\n    var f = d.createElement('iframe');\n    function reportPage() {\n      f.contentWindow && f.contentWindow.postMessage({ source: 'wolvcapital-ai', type: 'navigation', pageUrl: w.location.href, pageTitle: d.title }, h);\n    }\n    f.src = h + '/embed?page=' + encodeURIComponent(w.location.href);\n    f.title = 'Wolvcapital AI support';\n    f.style = 'position:fixed;${launcherSide};bottom:12px;width:min(390px,calc(100vw - 24px));height:min(620px,calc(100vh - 24px));border:1px solid ${accent};border-radius:24px;z-index:2147483000;box-shadow:0 24px 80px rgba(5,8,28,.35);max-width:calc(100vw - 24px);max-height:calc(100vh - 24px)';\n    f.addEventListener('load', reportPage);\n    ['pushState', 'replaceState'].forEach(function (name) {\n      var original = w.history[name];\n      w.history[name] = function () { var result = original.apply(this, arguments); reportPage(); return result; };\n    });\n    w.addEventListener('popstate', reportPage);\n    d.body.appendChild(f);\n  })(window, document, '${host}');\n</script>`;
  const copy = async () => {
    await navigator.clipboard.writeText(snippet);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };
  return (
    <div className="mx-auto max-w-6xl px-5 py-8 lg:px-10">
      <p className="mono text-[10px] tracking-[.18em] text-teal-200">
        EMBED / INSTALL
      </p>
      <h2 className="mt-3 text-3xl font-extrabold tracking-[-.045em] text-white">
        One snippet. Any website.
      </h2>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-indigo-100/60">
        Place the loader before the closing{" "}
        <code className="rounded bg-white/8 px-1.5 py-0.5 text-indigo-100">
          &lt;/body&gt;
        </code>{" "}
        tag. The widget keeps a browser-scoped visitor key, so a visitor returns
        to the same transcript.
      </p>
      <div className="mt-8 grid gap-6 lg:grid-cols-[1.12fr_.88fr]">
        <section className="overflow-hidden rounded-[22px] border border-white/10 bg-[#0d1225]">
          <div className="flex items-center justify-between border-b border-white/10 px-5 py-3">
            <span className="mono text-[10px] tracking-[.13em] text-indigo-100/55">
              WOLVCAPITAL-AI.JS
            </span>
            <button
              onClick={copy}
              className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs text-teal-100 transition hover:bg-white/8"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {copied ? "Copied" : "Copy snippet"}
            </button>
          </div>
          <pre className="mono overflow-x-auto p-5 text-xs leading-6 text-indigo-100/75">
            <code>{snippet}</code>
          </pre>
        </section>
        <section className="glass-panel rounded-[22px] p-5">
          <p className="flex items-center gap-2 text-sm font-bold text-white">
            <ShieldCheck className="h-4 w-4 text-teal-200" />
            Portable by design
          </p>
          <p className="mt-3 text-xs leading-6 text-indigo-100/60">
            This implementation uses a regular Express server, relational
            database schema, browser EventSource updates, and server-side
            Groq/Gemini adapters. It can move to another Node host without a
            provider-specific frontend dependency.
          </p>
          <div className="mt-5 space-y-2 text-[11px] text-indigo-100/65">
            <p className="flex gap-2">
              <Check className="h-3.5 w-3.5 shrink-0 text-teal-200" />
              Use a single Node process for the included real-time stream.
            </p>
            <p className="flex gap-2">
              <Check className="h-3.5 w-3.5 shrink-0 text-teal-200" />
              Add a shared event broker only when horizontally scaling.
            </p>
            <p className="flex gap-2">
              <Check className="h-3.5 w-3.5 shrink-0 text-teal-200" />
              Keep Groq and Gemini credentials in host environment variables.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}

function SettingsView() {
  const utils = trpc.useUtils();
  const settings = trpc.settings.get.useQuery();
  const [guidance, setGuidance] = useState("");
  const [keywords, setKeywords] = useState("");
  const update = trpc.settings.update.useMutation({
    onSuccess: () => utils.settings.get.invalidate(),
  });
  const team = trpc.team.list.useQuery();
  const setAvailability = trpc.team.setAvailability.useMutation({
    onSuccess: () => team.refetch(),
  });
  useEffect(() => {
    if (settings.data) {
      setGuidance(settings.data.businessGuidance);
      setKeywords(settings.data.escalationKeywords);
    }
  }, [settings.data]);
  if (settings.isLoading || !settings.data)
    return (
      <div className="grid h-full place-items-center">
        <Loader2 className="h-5 w-5 animate-spin text-teal-200" />
      </div>
    );
  const data = settings.data;
  return (
    <div className="mx-auto max-w-5xl px-5 py-8 lg:px-10">
      <p className="mono text-[10px] tracking-[.18em] text-teal-200">
        OPERATOR CONTROLS
      </p>
      <h2 className="mt-3 text-3xl font-extrabold tracking-[-.045em] text-white">
        Tune the AI, team, and handoff rules.
      </h2>
      <div className="mt-8 grid gap-5 lg:grid-cols-2">
        <section className="glass-panel rounded-[22px] p-5">
          <p className="text-sm font-bold text-white">AI resolution policy</p>
          <label className="mt-4 block text-[11px] font-semibold text-indigo-100/55">
            BUSINESS GUIDANCE
          </label>
          <Textarea
            value={guidance}
            onChange={event => setGuidance(event.target.value)}
            className="mt-2 min-h-44 border-white/10 bg-white/5 text-sm leading-6 text-white"
          />
          <div className="mt-4 flex gap-2">
            <select
              value={data.preferredProvider}
              onChange={event =>
                update.mutate({
                  preferredProvider: event.target.value as "groq" | "gemini",
                })
              }
              className="h-9 rounded-xl border border-white/10 bg-white/5 px-3 text-xs text-white"
            >
              <option className="bg-[#19203c]" value="groq">
                Groq
              </option>
              <option className="bg-[#19203c]" value="gemini">
                Gemini
              </option>
            </select>
            <Input
              defaultValue={data.preferredModel}
              onBlur={event =>
                update.mutate({ preferredModel: event.target.value })
              }
              className="h-9 border-white/10 bg-white/5 text-xs text-white"
            />
          </div>
          <Button
            onClick={() => update.mutate({ businessGuidance: guidance })}
            disabled={update.isPending}
            className="mt-4 w-full bg-[#4adfc3] font-bold text-[#10162a] hover:bg-[#70f0d9]"
          >
            Save AI guidance
          </Button>
        </section>
        <section className="rounded-[22px] border border-white/10 bg-white/[.035] p-5">
          <p className="text-sm font-bold text-white">
            Escalation and availability
          </p>
          <div className="mt-4 space-y-4">
            <div className="rounded-2xl border border-white/10 bg-white/[.035] p-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-white">
                    Direct human requests
                  </p>
                  <p className="mt-1 text-[11px] text-indigo-100/50">
                    Escalate immediately when a visitor asks.
                  </p>
                </div>
                <button
                  onClick={() =>
                    update.mutate({
                      directHumanHandoff: !data.directHumanHandoff,
                    })
                  }
                  className={`h-6 w-11 rounded-full p-1 transition ${data.directHumanHandoff ? "bg-teal-300" : "bg-white/15"}`}
                >
                  <span
                    className={`block h-4 w-4 rounded-full bg-white transition ${data.directHumanHandoff ? "translate-x-5" : ""}`}
                  />
                </button>
              </div>
            </div>
            <div>
              <label className="text-[11px] font-semibold text-indigo-100/55">
                ESCALATION KEYWORDS
              </label>
              <Textarea
                value={keywords}
                onChange={event => setKeywords(event.target.value)}
                className="mt-2 min-h-20 border-white/10 bg-white/5 text-xs leading-5 text-white"
              />
              <Button
                size="sm"
                onClick={() => update.mutate({ escalationKeywords: keywords })}
                className="mt-2 h-8 bg-white/10 text-xs text-white hover:bg-white/15"
              >
                Save triggers
              </Button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-white/10 bg-white/[.035] p-3">
                <p className="text-[10px] text-indigo-100/45">AI attempts</p>
                <p className="mt-1 text-xl font-bold text-white">
                  {data.maxResolutionAttempts}
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[.035] p-3">
                <p className="text-[10px] text-indigo-100/45">
                  Expected response
                </p>
                <p className="mt-1 text-xl font-bold text-white">
                  {data.responseExpectationMinutes}
                  <span className="ml-1 text-[11px] font-medium text-indigo-100/45">
                    min
                  </span>
                </p>
              </div>
            </div>
            <div className="rounded-2xl border border-teal-200/10 bg-teal-300/[.045] p-3 text-[11px] leading-5 text-teal-100/80">
              <BellRing className="mb-2 h-4 w-4" />
              Owner alerts are automatically raised for visitor arrival,
              escalation, urgent priority, and assignment. Configure an external
              delivery adapter for team-specific channels when self-hosting.
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[.035] p-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-white">
                    My availability
                  </p>
                  <p className="mt-1 text-[10px] text-indigo-100/45">
                    Set your current support presence.
                  </p>
                </div>
                <div className="flex gap-1">
                  <button
                    onClick={() =>
                      setAvailability.mutate({ availability: "online" })
                    }
                    className="h-7 rounded-lg bg-teal-300/15 px-2 text-[10px] text-teal-100 hover:bg-teal-300/25"
                  >
                    Online
                  </button>
                  <button
                    onClick={() =>
                      setAvailability.mutate({ availability: "away" })
                    }
                    className="h-7 rounded-lg bg-white/7 px-2 text-[10px] text-indigo-100/70 hover:bg-white/12"
                  >
                    Away
                  </button>
                </div>
              </div>
              {team.data?.length ? (
                <div className="mt-3 border-t border-white/10 pt-2">
                  {team.data.map(member => (
                    <div
                      key={member.userId}
                      className="flex items-center justify-between py-1.5 text-[10px]"
                    >
                      <span className="truncate text-indigo-100/70">
                        {member.name || member.email || "Operator"}
                      </span>
                      <span className="flex items-center gap-1 capitalize text-indigo-100/45">
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${member.availability === "online" ? "bg-teal-300" : member.availability === "away" ? "bg-amber-300" : "bg-slate-400"}`}
                        />
                        {member.availability || "offline"}
                      </span>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

function Workspace({
  user,
  logout,
}: {
  user: { name?: string | null; email?: string | null };
  logout: () => void;
}) {
  const [view, setView] = useState<View>("inbox");
  const [widgetOpen, setWidgetOpen] = useState(false);
  return (
    <div className="min-h-screen bg-[#11142b] text-white md:flex">
      <Sidebar view={view} setView={setView} logout={logout} user={user} />
      <main className="min-w-0 flex-1 overflow-hidden">
        {view === "inbox" && <InboxView />}
        {view === "knowledge" && <KnowledgeView />}
        {view === "canned" && <CannedRepliesView />}
        {view === "widget" && <WidgetControlsView />}
        {view === "install" && <InstallView />}
        {view === "settings" && <SettingsView />}
      </main>
      {widgetOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-end bg-[#080b18]/45 p-4 backdrop-blur-sm">
          <div className="h-[min(680px,calc(100vh-32px))] w-full max-w-[390px]">
            <SupportWidget onClose={() => setWidgetOpen(false)} />
          </div>
        </div>
      )}
      <button
        onClick={() => setWidgetOpen(true)}
        className="fixed bottom-5 right-5 z-40 grid h-12 w-12 place-items-center rounded-2xl bg-[#4ae0c4] text-[#10162a] shadow-[0_14px_40px_rgba(50,230,198,.32)] transition hover:scale-105 md:bottom-7 md:right-7"
        aria-label="Preview support widget"
      >
        <MessageSquare className="h-5 w-5" />
      </button>
    </div>
  );
}

export default function Home() {
  const [widgetOpen, setWidgetOpen] = useState(false);
  const [portableToken, setPortableToken] = useState(
    () => window.localStorage.getItem("wolvcapital-ai-operator-token") ?? ""
  );
  const portableAccess = trpc.access.verify.useQuery(undefined, {
    enabled: Boolean(portableToken),
    retry: false,
    refetchOnWindowFocus: false,
  });
  const activatePortableAccess = (token: string) => {
    window.localStorage.setItem("wolvcapital-ai-operator-token", token);
    setPortableToken(token);
  };
  const clearPortableAccess = () => {
    window.localStorage.removeItem("wolvcapital-ai-operator-token");
    setPortableToken("");
  };
  const hasPortableAccess = Boolean(
    portableToken && portableAccess.data?.success
  );
  if (!hasPortableAccess)
    return (
      <>
        <Landing
          openWidget={() => setWidgetOpen(true)}
          onPortableAccess={activatePortableAccess}
        />
        {widgetOpen && (
          <div className="fixed inset-0 z-50 flex items-end justify-end bg-[#080b18]/45 p-4 backdrop-blur-sm">
            <div className="h-[min(680px,calc(100vh-32px))] w-full max-w-[390px]">
              <SupportWidget onClose={() => setWidgetOpen(false)} />
            </div>
          </div>
        )}
      </>
    );
  return (
    <Workspace
      user={{ name: "Wolvcapital Operator", email: "self-hosted access" }}
      logout={clearPortableAccess}
    />
  );
}
