import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { isApp } from '../phone/is';
import { Check, ChevronLeft, ChevronUp, Keyboard, Lock, LockOpen, Mic, Paperclip, Smile, Trash2, WifiOff, X } from 'lucide-react';
import { answersTo } from '../answers';
import { bump, shake, tap } from '../haptics';
import { useBack } from '../hooks/useBack';
import { useNow } from '../hooks/useNow';
import { useStickersFor } from '../hooks/useStickersFor';
import { GLIDE } from '../motion';
import { isTouch, motionOk } from '../utils';
import { remember } from '../hooks/useRecents';
import { ApiError } from '../services/api';
import { editMessage, isBlockedError, sendGif, sendLocation, sendSticker, sendText, setTyping } from '../services/chat';
import { drafts, setDraft } from '../services/drafts';
import { fileError, formatLength, isCancelled, sendFile, sendVoice, tooBig, type Picked } from '../services/files';
import { uploadGif } from '../services/gifs';
import type { Message } from '../types';
import { isShort, type StickerId } from '../stickers';
import { canRecord, LONGEST, useRecorder } from '../voice';
import AttachPanel from './AttachPanel';
import ExpressionPanel, { type PanelTab } from './ExpressionPanel';
import { SendIcon, StickerFace } from './Icons';
import { NudgeIcon } from './Nudge';
import { ReplyBar } from './Quote';
import SendFiles from './SendFiles';
import SendLocation from './SendLocation';
import Sticker from './Sticker';

interface ComposerProps {
  myUid: string;
  contactId: string;
  contactName: string;
  online: boolean;
  dark: boolean;
  error: string;
  onError: (message: string) => void;
  onNudge: () => void;
  /** The message being answered. */
  replying: Message | null;
  onReplying: (message: Message | null) => void;
  /** My own message being changed. */
  editing: Message | null;
  onEditing: (message: Message | null) => void;
  /** The newest message in the chat. */
  last: Message | null;
}

/** A sticker older than this doesn't wait for an answer any more. */
const ANSWER_WITHIN = 6 * 3_600_000;

/** More than this at once is likely a slip of the finger. */
const MOST_FILES = 20;

type Side = 'recent' | 'attach' | 'stickers';


/** The message box. Its round button nudges while the box is empty, and sends once there is something to send. */
const Composer: React.FC<ComposerProps> = ({ myUid, contactId, contactName, online, dark, error, onError, onNudge, replying, onReplying, editing, onEditing, last }) => {
  // The apps keep what is sent without a connection, and send it later. A change to a sent message can't wait.
  const canSend = online || (isApp && !editing);
  const [text, setText] = useState(() => drafts.get()[contactId] ?? '');
  const [panel, setPanel] = useState<PanelTab | 'attach' | null>(null);
  const [picked, setPicked] = useState<{ files: File[]; asDocuments: boolean } | null>(null);
  const [locating, setLocating] = useState(false);
  const rootRef = useRef<HTMLElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  /** The text for which the suggested stickers were put away. */
  const [dismissed, setDismissed] = useState('');
  /** The message whose answering stickers were put away. */
  const [unanswered, setUnanswered] = useState('');
  const now = useNow();
  const [pokes, setPokes] = useState(0);
  const typingSentAt = useRef(0);
  const sentAt = useRef(0);
  const ready = !!text.trim() || !!editing;
  const unchanged = !!editing && (!text.trim() || text.trim() === editing.text);

  // Putting the keyboard away with the phone's back button leaves the cursor in the box, and then Android brings the
  // keyboard back on the next tap, whatever is tapped. So the cursor goes away with the keyboard.
  const keyboardOpen = useRef(false);
  useEffect(() => {
    const view = window.visualViewport;
    if (!view || !isTouch()) return;
    let { width } = view;
    let tallest = view.height;
    const measure = () => {
      if (view.scale > 1.01) return;
      if (view.width !== width) {
        width = view.width;
        tallest = 0;
      }
      tallest = Math.max(tallest, view.height);
      const open = view.height < tallest - 120;
      if (keyboardOpen.current && !open) inputRef.current?.blur();
      keyboardOpen.current = open;
    };
    view.addEventListener('resize', measure);
    return () => view.removeEventListener('resize', measure);
  }, []);

  const showPanel = useCallback((next: PanelTab | 'attach' | null) => {
    heightBefore.current = rootRef.current?.offsetHeight ?? null;
    setPanel(next);
  }, []);
  const closePanel = useCallback(() => showPanel(null), [showPanel]);
  useBack(!!panel, closePanel);
  useEffect(() => {
    if (!panel) return;
    const escape = (e: KeyboardEvent) => e.key === 'Escape' && closePanel();
    document.addEventListener('keydown', escape);
    return () => document.removeEventListener('keydown', escape);
  }, [panel, closePanel]);

  useLayoutEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    input.style.height = 'auto';
    input.style.height = `${Math.min(input.scrollHeight, 132)}px`;
    input.style.overflowY = input.scrollHeight > 132 ? 'auto' : 'hidden';
  }, [text]);

  // The panel pushes the message box and the chat up, instead of making them jump.
  const heightBefore = useRef<number | null>(null);
  const hasPanel = !!panel;
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const moved = heightBefore.current === null ? 0 : root.offsetHeight - heightBefore.current;
    // Later changes, such as a second line of text, are measured from here.
    heightBefore.current = null;
    if (!moved || !motionOk()) return;
    for (const part of [root, root.previousElementSibling]) {
      part?.animate([{ transform: `translateY(${moved}px)` }, { transform: 'none' }], { duration: moved > 0 ? 360 : 260, easing: GLIDE });
    }
  }, [hasPanel]);

  // Answering makes the message box taller. The chat glides up to make room, and back down.
  const quoteRef = useRef<HTMLDivElement>(null);
  const quoteHeight = useRef(0);
  const replyId = (editing ?? replying)?.id;
  useLayoutEffect(() => {
    const before = quoteHeight.current;
    quoteHeight.current = quoteRef.current?.offsetHeight ?? 0;
    const moved = quoteHeight.current - before;
    if (moved && motionOk()) {
      rootRef.current?.previousElementSibling?.animate([{ transform: `translateY(${moved}px)` }, { transform: 'none' }], { duration: 320, easing: GLIDE });
    }
    if (replyId) inputRef.current?.focus();
  }, [replyId]);

  const stopTyping = useCallback(() => {
    if (!typingSentAt.current) return;
    typingSentAt.current = 0;
    setTyping(contactId, false);
  }, [contactId]);
  useEffect(() => stopTyping, [stopTyping]);

  const updateText = (value: string) => {
    setText(value);
    if (!value) setDismissed('');
    if (editing) return;
    setDraft(contactId, value);
    if (!value.trim()) stopTyping();
    else if (Date.now() - typingSentAt.current > 3000) {
      typingSentAt.current = Date.now();
      setTyping(contactId, true);
    }
  };

  const reason = (error: unknown, otherwise: string) => (isBlockedError(error) ? `${contactName} can’t get messages from you.` : otherwise);

  // Changing a message borrows the box. What was being written comes back afterwards.
  const editId = editing?.id;
  useLayoutEffect(() => {
    if (!editing) return;
    setText(editing.text);
    return () => setText(drafts.get()[contactId] ?? '');
    // Only when another message is picked. A reaction to this one also makes it a new object.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editId, contactId]);
  const stopEditing = useCallback(() => onEditing(null), [onEditing]);
  useBack(!!editing, stopEditing);

  const saveEdit = async (message: Message, words: string) => {
    stopEditing();
    if (words === message.text) return;
    try {
      await editMessage(message.id, words);
    } catch (e) {
      onError(e instanceof ApiError && e.code === 'too-late' ? 'Messages can only be changed for an hour.' : 'Your change wasn’t saved. Try again.');
    }
  };

  const handleSend = async () => {
    const body = text.trim();
    if (!body || !canSend) return;
    onError('');
    sentAt.current = Date.now();
    if (editing) return saveEdit(editing, body);
    updateText('');
    onReplying(null);
    try {
      await sendText(contactId, body, replying);
    } catch (e) {
      console.error('Could not send message:', e);
      onError(reason(e, 'Your message wasn’t sent. Try again.'));
      // Put the text back, unless they have started typing something new.
      setText((current) => current || body);
      if (replying) onReplying(replying);
      if (!drafts.get()[contactId]) setDraft(contactId, body);
    }
  };

  const handleSticker = (id: StickerId) => {
    if (!canSend) return;
    onError('');
    remember('stickers', id);
    onReplying(null);
    sendSticker(contactId, id, replying).catch((e) => onError(reason(e, 'Your sticker wasn’t sent. Try again.')));
  };

  const handleGif = (gif: string) => {
    if (!canSend) return;
    onError('');
    remember('gifs', gif);
    onReplying(null);
    sendGif(contactId, gif, replying).catch((e) => onError(reason(e, 'Your GIF wasn’t sent. Try again.')));
  };

  const handleLocation = (place: string) => {
    onError('');
    onReplying(null);
    sendLocation(contactId, place, replying).catch((e) => onError(reason(e, 'Your location wasn’t sent. Try again.')));
  };

  const { levels, seconds, start, cancel, finish } = useRecorder(onError);
  const recording = !!levels;
  useBack(recording, cancel);
  const handleVoice = useCallback(async () => {
    const recorded = await finish();
    if (!recorded) return;
    onReplying(null);
    sendVoice(contactId, recorded, replying).catch((e) => isCancelled(e) || onError(isBlockedError(e) ? `${contactName} can’t get messages from you.` : fileError(e, 'Voice message')));
  }, [finish, contactId, contactName, replying, onReplying, onError]);
  useEffect(() => {
    if (seconds >= LONGEST) handleVoice();
  }, [seconds, handleVoice]);

  // Held down, the microphone records. Letting go sends, a pull to the left throws it away, a pull upwards keeps it going with the hands free.
  const CANCEL_AT = 120;
  const LOCK_AT = 84;
  const [held, setHeld] = useState<{ x: number; y: number } | null>(null);
  const [pull, setPull] = useState({ x: 0, y: 0 });
  const [gone, setGone] = useState<'' | 'binned' | 'sent'>('');
  const [hint, setHint] = useState(false);
  const sendVoiceNow = useRef(handleVoice);
  sendVoiceNow.current = handleVoice;
  const letGo = useRef<(() => void) | null>(null);
  /** Where the finger last had it, to fly off from. */
  const spot = useRef({ x: 0, y: 0 });
  useEffect(() => () => letGo.current?.(), []);
  useEffect(() => {
    if (!hint) return;
    const timer = setTimeout(() => setHint(false), 2400);
    return () => clearTimeout(timer);
  }, [hint]);
  useEffect(() => {
    if (!gone) return;
    const timer = setTimeout(() => setGone(''), gone === 'binned' ? 900 : 320);
    return () => clearTimeout(timer);
  }, [gone]);

  const hold = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button || letGo.current || recording) return;
    e.preventDefault();
    // The finger may wander off the button, which is about to be hidden.
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    const box = e.currentTarget.getBoundingClientRect();
    const from = { x: e.clientX, y: e.clientY, at: e.timeStamp, id: e.pointerId, finger: e.pointerType !== 'mouse' };
    closePanel();
    onError('');
    setHint(false);
    setGone('');
    setPull({ x: 0, y: 0 });
    setHeld((spot.current = { x: box.left + box.width / 2, y: box.top + box.height / 2 }));
    tap();
    start();

    const done = (how: 'send' | 'bin' | 'lock' | 'tap') => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', lost);
      window.removeEventListener('blur', lost);
      letGo.current = null;
      setHeld(null);
      if (how === 'send') {
        setGone('sent');
        sendVoiceNow.current();
      } else if (how === 'bin') {
        cancel();
        setGone('binned');
        shake();
      } else if (how === 'tap') {
        cancel();
        setHint(true);
      } else bump();
    };
    const move = (now: PointerEvent) => {
      if (now.pointerId !== from.id) return;
      const x = Math.min(0, now.clientX - from.x);
      const y = Math.min(0, now.clientY - from.y);
      // One way or the other, never both.
      const next = -x >= -y ? { x, y: 0 } : { x: 0, y };
      if (-next.x >= CANCEL_AT) done('bin');
      else if (-next.y >= LOCK_AT) done('lock');
      else {
        spot.current = { x: box.left + box.width / 2 + next.x, y: box.top + box.height / 2 + next.y };
        setPull(next);
      }
    };
    // A quick tap wasn't meant to record: a mouse then records with the hands free, a finger is told how it works.
    // Timed by when the screen was touched, as a busy phone hears of it late.
    const up = (now: PointerEvent) => {
      if (now.pointerId !== from.id) return;
      const lasted = now.timeStamp - from.at;
      done(from.finger ? (lasted < 700 ? 'tap' : 'send') : lasted < 350 ? 'lock' : 'send');
    };
    const lost = () => done('bin');
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', lost);
    window.addEventListener('blur', lost);
    letGo.current = () => done('bin');
  };
  const loud = Math.min(1, (levels?.[levels.length - 1] ?? 0) * 9);
  const toBin = Math.min(1, -pull.x / CANCEL_AT);
  const toLock = Math.min(1, -pull.y / LOCK_AT);

  useEffect(() => {
    if (!recording) return;
    const escape = (e: KeyboardEvent) => e.key === 'Escape' && cancel();
    document.addEventListener('keydown', escape);
    return () => document.removeEventListener('keydown', escape);
  }, [recording, cancel]);

  const choose = useCallback(
    (files: File[], asDocuments = false) => {
      const fine = files.filter((file) => !tooBig(file));
      onError(fine.length < files.length ? 'Files can be up to 100 MB each.' : files.length > MOST_FILES ? `Only the first ${MOST_FILES} were picked.` : '');
      if (!fine.length) return;
      closePanel();
      setPicked({ files: fine.slice(0, MOST_FILES), asDocuments });
    },
    [closePanel, onError]
  );
  const handleFiles = (files: { file: Picked; caption: string }[]) => {
    onError('');
    onReplying(null);
    files.forEach(({ file, caption }, i) => {
      const answering = i ? null : replying;
      const sent = file.kind === 'gif' ? uploadGif(file.data as File).then((gif) => sendGif(contactId, gif, answering)) : sendFile(contactId, file, caption, answering);
      sent.catch((e) => isCancelled(e) || onError(reason(e, fileError(e, file.name))));
    });
  };

  // Files can also be pasted, or dropped anywhere on the chat.
  useEffect(() => {
    const chat = rootRef.current?.closest('section');
    if (!chat) return;
    const over = (e: DragEvent) => e.dataTransfer?.types.includes('Files') && e.preventDefault();
    const take = (e: Event, files?: FileList) => {
      if (!files?.length || !canSend) return;
      e.preventDefault();
      choose([...files]);
    };
    const drop = (e: DragEvent) => {
      over(e);
      take(e, e.dataTransfer?.files);
    };
    const paste = (e: ClipboardEvent) => take(e, e.clipboardData?.files);
    chat.addEventListener('dragover', over);
    chat.addEventListener('drop', drop);
    chat.addEventListener('paste', paste);
    return () => {
      chat.removeEventListener('dragover', over);
      chat.removeEventListener('drop', drop);
      chat.removeEventListener('paste', paste);
    };
  }, [choose, canSend]);

  const addEmoji = (emoji: string) => {
    remember('emoji', emoji);
    const input = inputRef.current;
    const at = input?.selectionStart ?? text.length;
    const end = input?.selectionEnd ?? at;
    updateText(text.slice(0, at) + emoji + text.slice(end));
    requestAnimationFrame(() => input?.setSelectionRange(at + emoji.length, at + emoji.length));
  };

  /** The left button opens everything used lately, the right ones files and stickers. The first stays lit for the tabs next to it. */
  const side: Side | null = panel && (panel === 'stickers' || panel === 'attach' ? panel : 'recent');
  const toggle = (tab: Side) => {
    if (side === tab) {
      closePanel();
      inputRef.current?.focus();
      return;
    }
    // The panel takes the keyboard's place.
    if (isTouch()) inputRef.current?.blur();
    showPanel(tab);
  };
  const toggleButton = (tab: Side, icon: React.ReactNode, label: string) => (
    <button
      type="button"
      className={`icon-button aria-expanded:text-link ${tab === 'stickers' ? '' : 'w-10'} ${tab === 'recent' && !panel ? 'max-[359px]:hidden' : ''}`}
      onClick={() => toggle(tab)}
      aria-expanded={side === tab}
      aria-label={side === tab ? 'Back to typing' : label}
      title={side === tab ? 'Back to typing' : label}
    >
      {side === tab ? <Keyboard size={22} /> : icon}
    </button>
  );

  const matching = useStickersFor(text);
  // Their sticker can be answered with a sticker, without typing anything.
  const asked = replying ?? (last && now.getTime() - last.createdAt.getTime() < ANSWER_WITHIN ? last : null);
  const answering = !text && asked?.kind === 'sticker' && asked.uid !== myUid && asked.id !== unanswered;
  const suggested = editing || recording || panel || !canSend ? [] : answering ? answersTo(asked.text) : text === dismissed ? [] : matching;
  // They get a row of their own, so the last message stays readable. The chat glides out of the way.
  const suggestionsRef = useRef<HTMLDivElement>(null);
  const suggestionsHeight = useRef(0);
  const suggesting = suggested.length > 0;
  useLayoutEffect(() => {
    const before = suggestionsHeight.current;
    suggestionsHeight.current = suggestionsRef.current?.offsetHeight ?? 0;
    const moved = suggestionsHeight.current - before;
    if (moved && motionOk()) {
      rootRef.current?.previousElementSibling?.animate([{ transform: `translateY(${moved}px)` }, { transform: 'none' }], { duration: 320, easing: GLIDE });
    }
  }, [suggesting, answering]);
  const sendSuggested = (id: StickerId) => {
    // A longer message says more than the sticker, so it stays in the box.
    if (isShort(text)) updateText('');
    else setDismissed(text);
    handleSticker(id);
  };

  const mainLabel = recording ? 'Send voice message' : editing ? 'Save change' : ready ? 'Send message' : 'Send a nudge';

  return (
    <footer ref={rootRef} className="relative z-[6] shrink-0">
      {(!online || error) && (
        <p role={online ? 'alert' : 'status'} className="pb-2 text-center text-sm font-medium text-danger">
          <span className="pop-in inline-flex items-center gap-2 rounded-full bg-surface px-3.5 py-1.5 shadow-card">
            {!online && <WifiOff size={16} />}
            {online ? error : 'No connection. Reconnecting…'}
          </span>
        </p>
      )}
      {suggested.length > 0 && (
        <div role="group" aria-label={answering ? 'Stickers to answer with' : 'Stickers for what you typed'} ref={suggestionsRef} className="suggestions no-scrollbar flex items-center gap-1 overflow-x-auto px-3 pb-1 pt-0.5 md:px-6">
          {suggested.map((id) => (
            <button
              key={id}
              type="button"
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => sendSuggested(id)}
              className="sticker-button pop-in shrink-0 transition duration-200 ease-out-expo hover:scale-105 active:scale-90"
            >
              <Sticker id={id} className={answering ? 'h-[4.75rem] w-[4.75rem]' : 'h-[5.5rem] w-[5.5rem]'} />
            </button>
          ))}
          {answering && (
            <button type="button" onPointerDown={(e) => e.preventDefault()} onClick={() => setUnanswered(asked.id)} className="icon-button h-9 w-9 shrink-0" aria-label="Hide these stickers" title="Hide these stickers">
              <X size={18} />
            </button>
          )}
        </div>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className={`flex items-end gap-2 px-2.5 pt-1 md:px-5 ${panel ? 'pb-2.5' : 'pb-[max(0.625rem,env(safe-area-inset-bottom))] md:pb-4'}`}
      >
        <div className="min-w-0 flex-1 rounded-[1.5625rem] bg-surface p-[0.1875rem] shadow-card ring-1 ring-line transition-shadow focus-within:ring-2 focus-within:ring-[var(--bubble)]">
          {(editing ?? replying) && (
            <div ref={quoteRef} key={replyId} className="quote-in">
              <ReplyBar reply={(editing ?? replying)!} myUid={myUid} editing={!!editing} onClose={() => (editing ? stopEditing() : onReplying(null))} />
            </div>
          )}
          {held && (
            <div className="relative flex min-h-[2.75rem] items-center gap-2 overflow-hidden pl-3">
              {toBin > 0.35 ? <Trash2 size={21} className="shrink-0 text-danger transition-transform duration-150" style={{ transform: `scale(${0.9 + toBin * 0.5})` }} /> : <span className="recording mx-[0.3125rem] h-2.5 w-2.5 shrink-0 rounded-full bg-danger" />}
              <span role="timer" aria-label="Recording" className="w-10 shrink-0 tabular-nums">
                {formatLength(seconds)}
              </span>
              <span aria-hidden className="voice-slide flex flex-1 items-center justify-center gap-0.5 pr-16 text-[0.9375rem] font-medium" style={{ transform: `translateX(${pull.x * 0.55}px)`, opacity: 1 - toBin * 1.15 }}>
                <ChevronLeft size={18} className="voice-slide-arrow" /> Slide to cancel
              </span>
            </div>
          )}
          {gone === 'binned' && (
            <div aria-hidden className="flex min-h-[2.75rem] items-center pl-3">
              <span className="voice-binned text-danger">
                <Trash2 size={22} />
              </span>
            </div>
          )}
          {levels && !held && (
            <div className="voice-locked flex min-h-[2.75rem] items-center gap-2">
              <button type="button" onClick={cancel} className="icon-button text-danger" aria-label="Delete recording" title="Delete recording">
                <Trash2 size={21} />
              </button>
              <span className="recording h-2.5 w-2.5 shrink-0 rounded-full bg-danger" />
              <span role="timer" aria-label="Recording" className="w-10 shrink-0 tabular-nums">
                {formatLength(seconds)}
              </span>
              {/* The newest sound comes in on the right. */}
              <span aria-hidden className="mr-3 flex h-7 min-w-0 flex-1 items-center justify-end gap-[3px] overflow-hidden">
                {levels.slice(-90).map((level, i) => (
                  <span key={i} className="w-[3px] shrink-0 rounded-full bg-link" style={{ height: `${Math.min(100, 12 + level * 420)}%` }} />
                ))}
              </span>
            </div>
          )}
          <div className={`min-h-[2.75rem] items-end ${recording || held || gone === 'binned' ? 'hidden' : 'flex'}`}>
          {toggleButton('stickers', <StickerFace size={24} />, 'Send a sticker')}
          <textarea
            ref={inputRef}
            rows={1}
            value={text}
            maxLength={2000}
            enterKeyHint="send"
            onChange={(e) => updateText(e.target.value)}
            onFocus={() => isTouch() && closePanel()}
            onBlur={stopTyping}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                if (answering && suggested.length) setUnanswered(asked.id);
                else if (suggested.length) setDismissed(text);
                else if (editing) stopEditing();
                else if (replying) onReplying(null);
              }
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="Message"
            aria-label={editing ? 'Edit message' : `Message ${contactName}`}
            className="block min-w-0 flex-1 resize-none bg-transparent px-1 py-[0.6875rem] leading-snug outline-none placeholder:text-muted"
          />
          {!editing && toggleButton('attach', <Paperclip size={21} />, 'Attach a photo, file or location')}
          {toggleButton('recent', <Smile size={23} />, 'Emoji, GIFs and more')}
          {!ready && canRecord() && (
            <button
              type="button"
              className="icon-button relative w-10 touch-none select-none [-webkit-touch-callout:none]"
              disabled={!canSend}
              onPointerDown={hold}
              onContextMenu={(e) => e.preventDefault()}
              // The keyboard has nothing to hold down, so it records with the hands free.
              onClick={(e) => {
                if (e.detail) return;
                closePanel();
                onError('');
                start();
              }}
              aria-label="Record a voice message"
              title="Hold to record, release to send"
            >
              <Mic size={22} />
              {hint && (
                <span role="status" className="pop-in pointer-events-none absolute bottom-[calc(100%+0.625rem)] right-[-0.5rem] w-max rounded-2xl bg-ink px-3.5 py-2 text-sm font-medium text-surface shadow-lift">
                  Hold to record, release to send
                </span>
              )}
            </button>
          )}
          </div>
        </div>
        <button
          type={ready && !recording ? 'submit' : 'button'}
          // An open keyboard stays open while sending, and a closed one stays closed.
          onPointerDown={(e) => {
            e.preventDefault();
            if (isTouch() && !keyboardOpen.current) inputRef.current?.blur();
          }}
          onClick={() => {
            if (recording) return void handleVoice();
            // A second quick tap on "send" isn't meant as a nudge.
            if (ready || Date.now() - sentAt.current <= 600) return;
            setPokes((count) => count + 1);
            onNudge();
          }}
          className="my-bubble send-button flex h-[3.125rem] w-[3.125rem] shrink-0 items-center justify-center rounded-full text-white transition duration-300 ease-spring hover:brightness-110 active:scale-[0.9] disabled:opacity-60"
          disabled={!(ready || recording ? canSend : online) || unchanged}
          aria-label={mainLabel}
          title={mainLabel}
        >
          {editing ? <Check key="save" size={24} className="pop-in" /> : ready || recording ? <SendIcon key="send" size={25} className="pop-in" /> : <span key="nudge" className="pop-in"><NudgeIcon key={pokes} size={34} tapped={pokes > 0} /></span>}
        </button>
      </form>
      {(held || gone === 'sent') && (
        // What the finger holds: the microphone grown large, with the voice ringing around it, and above it the lock.
        <div aria-hidden className="pointer-events-none fixed inset-0 z-[60]">
          {held && (
            <span className="voice-rail absolute flex w-11 flex-col items-center gap-1 rounded-full bg-surface pb-2 pt-2.5 text-muted shadow-lift ring-1 ring-line" style={{ left: held.x - 22, top: held.y - 168 - toLock * 10, height: 92 - toLock * 34, opacity: toBin > 0.2 ? 0 : 1 }}>
              {toLock > 0.6 ? <Lock size={20} className="text-link" /> : <LockOpen size={20} />}
              <ChevronUp size={18} className="voice-rail-arrow" style={{ opacity: 1 - toLock }} />
            </span>
          )}
          <span className={`absolute flex h-[5.25rem] w-[5.25rem] items-center justify-center ${held ? 'voice-held' : 'voice-sent'}`} style={held ? { left: held.x - 42 + pull.x, top: held.y - 42 + pull.y } : { left: spot.current.x - 42, top: spot.current.y - 42 }}>
            <span className="voice-ring absolute inset-0 rounded-full" style={{ transform: `scale(${1 + loud * 0.75})` }} />
            <span className="voice-ring absolute inset-0 rounded-full opacity-60" style={{ transform: `scale(${1 + loud * 0.38})` }} />
            <span className={`my-bubble relative flex h-full w-full items-center justify-center rounded-full text-white shadow-lift transition-[filter,transform] duration-150 ${toBin > 0.6 ? 'scale-90 grayscale' : ''}`}>
              <Mic size={32} />
            </span>
          </span>
        </div>
      )}
      {panel === 'attach' && (
        <AttachPanel
          camera={isTouch()}
          disabled={!canSend}
          onFiles={choose}
          onLocation={() => {
            closePanel();
            setLocating(true);
          }}
        />
      )}
      {picked && <SendFiles {...picked} name={contactName} onSend={handleFiles} onClose={() => setPicked(null)} />}
      {locating && <SendLocation name={contactName} onSend={handleLocation} onClose={() => setLocating(false)} />}
      {panel && panel !== 'attach' && <ExpressionPanel tab={panel} dark={dark} online={canSend} onEmoji={addEmoji} onSticker={handleSticker} onGif={handleGif} onError={onError} onTab={showPanel} />}
    </footer>
  );
};

export default Composer;
