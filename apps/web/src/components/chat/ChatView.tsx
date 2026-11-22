"use client";

import type { Track } from "@music/providers";
import {
  IconArrowLeft,
  IconCheck,
  IconChevronRight,
  IconLink,
  IconLoader2,
  IconMessageCircle,
  IconMusic,
  IconPlayerPause,
  IconPlayerPlay,
  IconSend,
  IconShare,
  IconTrash,
  IconUsers,
} from "@tabler/icons-react";
import { type FormEvent, useEffect, useRef, useState } from "react";

import { PlayerSheet } from "@/components/player/PlayerSheet";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useFriends } from "@/hooks/useFriends";
import { usePreviewPlayer } from "@/hooks/usePreviewPlayer";
import { friendInviteUrl } from "@/lib/friends/client";
import type { FriendMessage, FriendView } from "@/lib/friends/types";
import { toggleTrack } from "@/lib/previewPlayer";
import { type ProfileAccent, profileAccentGradient } from "@/lib/profile";

function presence(friend: FriendView): string {
  if (friend.typing) {
    return "typing…";
  }

  if (friend.nowPlaying) {
    return `♪ ${friend.nowPlaying.title} · ${friend.nowPlaying.artist}`;
  }

  if (!friend.online) {
    const minutes = Math.max(1, Math.round((Date.now() - friend.lastSeenAt) / 60_000));

    if (minutes < 60) {
      return `Offline · ${minutes}m ago`;
    }

    const hours = Math.round(minutes / 60);

    return hours < 24 ? `Offline · ${hours}h ago` : "Offline";
  }

  return "Online · not playing anything";
}

function friendGradient(friend: FriendView): string {
  return profileAccentGradient(friend.accent as ProfileAccent);
}

function clockTime(at: number): string {
  return new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(at);
}

type ThreadMessage = FriendMessage & { mine: boolean };

export function ChatView() {
  const social = useFriends();
  const { track, playingId } = usePreviewPlayer();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteCode, setInviteCode] = useState<string | null>(null);
  const [pendingInvite, setPendingInvite] = useState<string | null>(null);
  const [accepting, setAccepting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [removeOpen, setRemoveOpen] = useState(false);
  const typingTimer = useRef<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const me = social.me;
  const active = social.friends.find((friend) => friend.id === activeId) ?? null;

  const thread: ThreadMessage[] = social.messages
    .filter(
      (message) =>
        activeId !== null &&
        ((message.from === activeId && message.to === me?.id) ||
          (message.from === me?.id && message.to === activeId)),
    )
    .sort((a, b) => a.at - b.at)
    .map((message) => ({ ...message, mine: message.from === me?.id }));

  /* The friends link arrives as ?invite=CODE from WhatsApp. */
  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("invite");

    if (code) {
      setPendingInvite(code.trim().toLowerCase());
    }
  }, []);

  /* New messages land at the bottom, where the conversation is being read. */
  // biome-ignore lint/correctness/useExhaustiveDependencies: the effect only scrolls, and the newest message or a different conversation is what moves it
  useEffect(() => {
    const node = scrollRef.current;

    if (node) {
      node.scrollTop = node.scrollHeight;
    }
  }, [thread.length, activeId]);

  function clearTyping() {
    if (typingTimer.current !== null) {
      window.clearTimeout(typingTimer.current);
      typingTimer.current = null;
    }

    social.setTyping(null);
  }

  function updateDraft(value: string) {
    setDraft(value);

    if (!active) {
      return;
    }

    if (value.length === 0) {
      clearTyping();
      return;
    }

    social.setTyping(active.id);

    if (typingTimer.current !== null) {
      window.clearTimeout(typingTimer.current);
    }

    typingTimer.current = window.setTimeout(() => {
      typingTimer.current = null;
      social.setTyping(null);
    }, 2_500);
  }

  async function send(text: string, shared: Track | null = null) {
    if (!active || sending) {
      return;
    }

    if (text.trim().length === 0 && !shared) {
      return;
    }

    setSending(true);
    setError(null);

    try {
      await social.sendMessage(active.id, text.trim(), shared);
      setDraft("");
      clearTyping();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "That message did not send.");
    } finally {
      setSending(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void send(draft);
  }

  async function openInvite() {
    setError(null);
    setCopied(false);

    try {
      const code = await social.invite();

      setInviteCode(code);
      setInviteOpen(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not create a friends link.");
    }
  }

  async function copyLink() {
    if (!inviteCode) {
      return;
    }

    try {
      await navigator.clipboard.writeText(friendInviteUrl(inviteCode));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setError("The clipboard is blocked here. Select the link and copy it by hand.");
    }
  }

  /* One share action, not a pair of competing ones: the OS sheet picks the
     app, and the clipboard is only the fallback when there is no sheet. */
  async function shareLink() {
    if (!inviteCode) {
      return;
    }

    const url = friendInviteUrl(inviteCode);

    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: "Rheoson friends link",
          text: `${me?.name ?? "A friend"} sent you a Rheoson friends link. Tap it to accept and start swapping music.`,
          url,
        });

        return;
      } catch {
        // A dismissed sheet is not a failure; fall back to copying.
      }
    }

    await copyLink();
  }

  async function acceptInvite() {
    if (!pendingInvite || accepting) {
      return;
    }

    setAccepting(true);
    setError(null);

    try {
      const name = await social.accept(pendingInvite);

      setNotice(`${name} is now a friend. Say hello.`);
      setPendingInvite(null);
      window.history.replaceState({}, "", "/chat");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "That invite could not be accepted.");
    } finally {
      setAccepting(false);
    }
  }

  function declineInvite() {
    setPendingInvite(null);
    window.history.replaceState({}, "", "/chat");
  }

  const online = social.friends.filter((friend) => friend.online).length;

  return (
    <div className="flex flex-col gap-4">
      <header className="flex items-end justify-between gap-3 px-1">
        <div>
          <p className="eyebrow">
            {online} online · {social.friends.length}{" "}
            {social.friends.length === 1 ? "friend" : "friends"}
          </p>
          <h1 className="mt-1 font-display text-[34px] leading-none tracking-[-0.02em]">Chat</h1>
        </div>

        <button
          type="button"
          onClick={() => void openInvite()}
          className="inline-flex shrink-0 items-center gap-1 rounded-[2px] border border-foreground/30 px-2.5 py-1.5 text-[11px] font-medium outline-none transition-colors hover:border-foreground/60 hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring/50"
        >
          <IconLink aria-hidden stroke={1.9} className="size-3.5" />
          Invite
        </button>
      </header>

      {notice ? (
        <p
          role="status"
          className="rounded-lg bg-primary/10 px-3 py-2 text-[12px] font-medium text-primary"
        >
          {notice}
        </p>
      ) : null}

      {error ? (
        <p
          role="alert"
          className="rounded-lg bg-destructive/10 px-3 py-2 text-[12px] text-destructive"
        >
          {error}
        </p>
      ) : null}

      {pendingInvite ? (
        <section className="flex flex-col gap-3 border border-foreground/25 border-l-2 border-l-primary bg-card p-4">
          <div className="flex items-center gap-2">
            <span className="grid size-9 place-items-center rounded-full bg-primary/20 text-primary">
              <IconUsers aria-hidden stroke={1.9} className="size-4" />
            </span>
            <div>
              <p className="text-sm font-semibold">A friends link</p>
              <p className="text-[11px] text-muted-foreground">
                Accept and you both land on each other&apos;s list.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void acceptInvite()}
              disabled={accepting}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground outline-none transition-transform active:scale-95 disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-ring/60"
            >
              {accepting ? (
                <IconLoader2 aria-hidden stroke={2} className="size-3.5 animate-spin" />
              ) : (
                <IconCheck aria-hidden stroke={2.4} className="size-3.5" />
              )}
              Accept
            </button>
            <button
              type="button"
              onClick={declineInvite}
              className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-muted-foreground outline-none transition-colors hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
            >
              Not now
            </button>
          </div>
        </section>
      ) : null}

      {active ? (
        <div className="glass flex h-[calc(100svh-14rem)] min-h-[22rem] flex-col overflow-hidden rounded-[22px]">
          <div className="flex shrink-0 items-center gap-2 border-b border-border/70 px-2 py-2">
            <button
              type="button"
              onClick={() => {
                setActiveId(null);
                clearTyping();
                setRemoveOpen(false);
              }}
              aria-label="Back to friends"
              className="grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground outline-none transition-colors hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
            >
              <IconArrowLeft aria-hidden stroke={2} className="size-4" />
            </button>

            <span className="relative shrink-0">
              <span
                className={`grid size-9 place-items-center rounded-full bg-gradient-to-br ${friendGradient(
                  active,
                )} text-[11px] font-bold text-white`}
              >
                {active.name.slice(0, 1).toUpperCase()}
              </span>
              <span
                aria-hidden
                className={`absolute -right-0.5 -bottom-0.5 size-3 rounded-full border-2 border-card ${
                  active.online ? "bg-emerald-500" : "bg-muted-foreground/50"
                }`}
              />
            </span>

            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-semibold">{active.name}</p>
              <p className="truncate text-[10px] text-muted-foreground">
                {active.typing ? "typing…" : active.online ? "Online" : "Offline"}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setRemoveOpen(true)}
              aria-label={`Remove ${active.name}`}
              className="grid size-8 shrink-0 place-items-center rounded-full text-muted-foreground outline-none transition-colors hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
            >
              <IconTrash aria-hidden stroke={1.9} className="size-4" />
            </button>
          </div>

          <div
            ref={scrollRef}
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-3"
          >
            {thread.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center gap-2 px-4 text-center">
                <IconMessageCircle
                  aria-hidden
                  stroke={1.5}
                  className="size-7 text-muted-foreground"
                />
                <p className="text-sm font-medium">Say hello to {active.name}</p>
                <p className="max-w-[16rem] text-xs leading-relaxed text-muted-foreground">
                  You can both see what the other is listening to and send a track straight into
                  this thread.
                </p>
              </div>
            ) : (
              <ul className="flex flex-col gap-2">
                {thread.map((message) => (
                  <li
                    key={message.id}
                    className={`flex flex-col ${message.mine ? "items-end" : "items-start"}`}
                  >
                    {message.text ? (
                      <p
                        className={`max-w-[85%] rounded-[16px] px-3.5 py-2 text-[13px] leading-snug break-words ${
                          message.mine
                            ? "rounded-br-[5px] bg-primary text-primary-foreground"
                            : "rounded-bl-[5px] border border-foreground/15 bg-card/80 text-foreground"
                        }`}
                      >
                        {message.text}
                      </p>
                    ) : null}

                    {message.track ? (
                      <button
                        type="button"
                        onClick={() => {
                          if (message.track) {
                            void toggleTrack(message.track, [message.track]);
                          }
                        }}
                        className={`mt-1 flex w-[15rem] max-w-[85%] items-center gap-2 rounded-[2px] border p-1.5 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 ${
                          message.mine
                            ? "border-primary/40 bg-card"
                            : "border-foreground/25 bg-card hover:bg-secondary"
                        }`}
                      >
                        <span className="size-9 shrink-0 overflow-hidden rounded-[2px] border border-foreground/15 bg-secondary">
                          {message.track.artworkUrl ? (
                            // biome-ignore lint/performance/noImgElement: Audius artwork rotates between CDN hosts
                            <img
                              src={message.track.artworkUrl}
                              alt=""
                              loading="lazy"
                              className="size-full object-cover"
                            />
                          ) : (
                            <span className="grid size-full place-items-center text-muted-foreground">
                              <IconMusic aria-hidden className="size-3.5" />
                            </span>
                          )}
                        </span>

                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[11px] font-semibold">
                            {message.track.title}
                          </span>
                          <span className="block truncate text-[10px] text-muted-foreground">
                            {message.track.artist}
                          </span>
                        </span>

                        <span className="grid size-7 shrink-0 place-items-center rounded-[2px] bg-primary text-primary-foreground">
                          {playingId === message.track.id ? (
                            <IconPlayerPause aria-hidden stroke={2} className="size-3" />
                          ) : (
                            <IconPlayerPlay aria-hidden stroke={2} className="size-3" />
                          )}
                        </span>
                      </button>
                    ) : null}

                    <span className="mt-0.5 font-mono text-[9px] text-muted-foreground tabular-nums">
                      {clockTime(message.at)}
                    </span>
                  </li>
                ))}
              </ul>
            )}

            {active.typing ? (
              <p
                aria-live="polite"
                className="mt-2 flex items-center gap-1 text-[10px] text-muted-foreground"
              >
                <span className="flex gap-0.5">
                  <span className="size-1 animate-bounce rounded-full bg-muted-foreground [animation-delay:0ms]" />
                  <span className="size-1 animate-bounce rounded-full bg-muted-foreground [animation-delay:120ms]" />
                  <span className="size-1 animate-bounce rounded-full bg-muted-foreground [animation-delay:240ms]" />
                </span>
                {active.name} is typing
              </p>
            ) : null}
          </div>

          <form
            onSubmit={handleSubmit}
            className="flex shrink-0 items-center gap-1.5 border-t border-foreground/10 px-2.5 py-2.5"
          >
            {track ? (
              <button
                type="button"
                onClick={() => void send("", track)}
                aria-label={`Share ${track.title} by ${track.artist}`}
                title={`Share ${track.title}`}
                className="grid size-9 shrink-0 place-items-center rounded-[2px] border border-foreground/25 text-foreground outline-none transition-transform active:scale-90 focus-visible:ring-2 focus-visible:ring-ring/50"
              >
                <IconMusic aria-hidden stroke={1.9} className="size-4" />
              </button>
            ) : null}

            <input
              value={draft}
              onChange={(event) => updateDraft(event.target.value)}
              onBlur={clearTyping}
              placeholder={`Message ${active.name}`}
              name="message"
              autoComplete="off"
              aria-label={`Message ${active.name}`}
              maxLength={800}
              className="min-w-0 flex-1 rounded-full border border-foreground/15 bg-background/50 px-3.5 py-2 text-base outline-none placeholder:text-muted-foreground/60 transition-colors focus:border-primary"
            />

            <button
              type="submit"
              disabled={sending || draft.trim().length === 0}
              aria-label="Send message"
              className="grid size-9 shrink-0 place-items-center rounded-[2px] bg-primary text-primary-foreground outline-none transition-transform active:scale-90 disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              {sending ? (
                <IconLoader2 aria-hidden stroke={2} className="size-4 animate-spin" />
              ) : (
                <IconSend aria-hidden stroke={2} className="size-4" />
              )}
            </button>
          </form>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {social.friends.length === 0 ? (
            <div className="flex flex-col items-center gap-3 border border-dashed border-foreground/30 px-5 py-10 text-center">
              <span className="grid size-12 place-items-center border border-foreground/25 text-muted-foreground">
                <IconUsers aria-hidden stroke={1.5} className="size-5" />
              </span>
              <p className="font-display text-[22px] leading-tight">No friends on Rheoson yet</p>
              <p className="max-w-[19rem] text-[11px] leading-relaxed text-muted-foreground">
                Send a friends link over WhatsApp. When they accept, you are both on each
                other&apos;s list — and you can see what each other is playing.
              </p>
              <button
                type="button"
                onClick={() => void openInvite()}
                className="mt-1 inline-flex items-center gap-1.5 rounded-[2px] bg-primary px-3 py-1.5 text-[11px] font-semibold text-primary-foreground outline-none transition-transform active:scale-95 focus-visible:ring-2 focus-visible:ring-ring/50"
              >
                <IconLink aria-hidden stroke={2} className="size-3.5" />
                Send a friends link
              </button>
            </div>
          ) : null}

          {social.friends.length > 0 ? (
            <ul className="flex flex-col gap-2">
              {social.friends.map((friend) => (
                <li key={friend.id}>
                  <button
                    type="button"
                    onClick={() => setActiveId(friend.id)}
                    className="flex w-full items-center gap-3 border-b border-border/70 py-2.5 pr-1 text-left outline-none transition-colors hover:bg-foreground/[0.04] focus-visible:ring-2 focus-visible:ring-ring/50"
                  >
                    <span className="relative shrink-0">
                      <span
                        className={`grid size-11 place-items-center rounded-full bg-gradient-to-br ${friendGradient(
                          friend,
                        )} text-[13px] font-bold text-white`}
                      >
                        {friend.name.slice(0, 1).toUpperCase()}
                      </span>
                      <span
                        aria-hidden
                        className={`absolute -right-0.5 -bottom-0.5 size-3 rounded-full border-2 border-card ${
                          friend.online ? "bg-emerald-500" : "bg-muted-foreground/50"
                        }`}
                      />
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5">
                        <span className="truncate text-[13px] font-semibold">{friend.name}</span>
                        <span
                          className={`shrink-0 rounded px-1 py-0.5 text-[9px] font-semibold ${
                            friend.online
                              ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                              : "bg-secondary text-muted-foreground"
                          }`}
                        >
                          {friend.online ? "Online" : "Offline"}
                        </span>
                      </span>
                      <span
                        className={`mt-0.5 block truncate text-[11px] ${
                          friend.typing ? "text-primary" : "text-muted-foreground"
                        }`}
                      >
                        {presence(friend)}
                      </span>
                    </span>

                    <IconChevronRight
                      aria-hidden
                      stroke={1.9}
                      className="size-4 shrink-0 text-muted-foreground"
                    />
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      )}

      <ConfirmDialog
        open={removeOpen && active !== null}
        title={`Remove ${active?.name ?? "this friend"}?`}
        description="You both disappear from each other's friend lists and this conversation is removed from your view. You would need a new friends link to reconnect."
        confirmLabel="Remove friend"
        cancelLabel="Keep friend"
        onConfirm={async () => {
          if (!active) {
            return;
          }

          await social.remove(active.id);
          setRemoveOpen(false);
          setActiveId(null);
          setNotice(`Removed ${active.name}.`);
        }}
        onCancel={() => setRemoveOpen(false)}
      />

      <PlayerSheet
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title="Friends link"
        subtitle="They accept once and you are both connected"
      >
        {inviteCode ? (
          <div className="flex flex-col gap-3 pb-4">
            <p className="rounded-lg border border-border/60 bg-secondary/50 px-2.5 py-2 font-mono text-[12px] break-all">
              {friendInviteUrl(inviteCode)}
            </p>

            <button
              type="button"
              onClick={() => void shareLink()}
              className="inline-flex items-center justify-center gap-1.5 rounded-full bg-primary px-3 py-2.5 text-[13px] font-semibold text-primary-foreground outline-none transition-transform active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-ring/60"
            >
              {copied ? (
                <IconCheck aria-hidden stroke={2.4} className="size-4" />
              ) : (
                <IconShare aria-hidden stroke={1.9} className="size-4" />
              )}
              {copied ? "Link copied" : "Share link"}
            </button>

            <p className="text-[11px] leading-relaxed text-muted-foreground">
              When they open the link and tap Accept, their friend count goes up by one and so does
              yours.
            </p>

            <button
              type="button"
              onClick={() => void openInvite()}
              className="self-start rounded-lg px-1 py-1 text-[11px] font-medium text-primary outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
            >
              Create another link
            </button>
          </div>
        ) : (
          <p className="px-2 py-6 text-center text-xs text-muted-foreground">Creating a link…</p>
        )}
      </PlayerSheet>
    </div>
  );
}
