import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Keyboard, SendHorizontal, Smile, WifiOff, X } from 'lucide-react';
import { useBack } from '../hooks/useBack';
import { GLIDE } from '../motion';
import { motionOk } from '../utils';
import { remember } from '../hooks/useRecents';
import { sendGif, sendSticker, sendText, setTyping } from '../services/chat';
import type { Message } from '../types';
import type { StickerId } from '../stickers';
import ExpressionPanel, { type PanelTab } from './ExpressionPanel';
import { StickerFace } from './Icons';
import { NudgeIcon } from './Nudge';
import Quote from './Quote';

/** Unsent text per chat, kept while the app is open. */
const drafts = new Map<string, string>();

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
}

const isTouch = () => matchMedia('(pointer: coarse)').matches;

/** The message box. Its round button nudges while the box is empty, and sends once there is something to send. */
const Composer: React.FC<ComposerProps> = ({ myUid, contactId, contactName, online, dark, error, onError, onNudge, replying, onReplying }) => {
  const draftKey = `${myUid}_${contactId}`;
  const [text, setText] = useState(() => drafts.get(draftKey) ?? '');
  const [panel, setPanel] = useState<PanelTab | null>(null);
  const rootRef = useRef<HTMLElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const typingSentAt = useRef(0);
  const sentAt = useRef(0);
  const ready = !!text.trim();

  const showPanel = useCallback((next: PanelTab | null) => {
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
  const replyId = replying?.id;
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
    drafts.set(draftKey, value);
    if (!value.trim()) stopTyping();
    else if (Date.now() - typingSentAt.current > 3000) {
      typingSentAt.current = Date.now();
      setTyping(contactId, true);
    }
  };

  const handleSend = async () => {
    const body = text.trim();
    if (!body || !online) return;
    sentAt.current = Date.now();
    updateText('');
    onError('');
    onReplying(null);
    try {
      await sendText(contactId, body, replying);
    } catch (e) {
      console.error('Could not send message:', e);
      onError('Your message wasn’t sent. Try again.');
      // Put the text back, unless they have started typing something new.
      setText((current) => current || body);
      if (replying) onReplying(replying);
      if (!drafts.get(draftKey)) drafts.set(draftKey, body);
    }
  };

  const handleSticker = (id: StickerId) => {
    if (!online) return;
    onError('');
    remember('stickers', id);
    onReplying(null);
    sendSticker(contactId, id, replying).catch(() => onError('Your sticker wasn’t sent. Try again.'));
  };

  const handleGif = (gif: string) => {
    if (!online) return;
    onError('');
    remember('gifs', gif);
    onReplying(null);
    sendGif(contactId, gif, replying).catch(() => onError('Your GIF wasn’t sent. Try again.'));
  };

  const addEmoji = (emoji: string) => {
    remember('emoji', emoji);
    const input = inputRef.current;
    const at = input?.selectionStart ?? text.length;
    const end = input?.selectionEnd ?? at;
    updateText(text.slice(0, at) + emoji + text.slice(end));
    requestAnimationFrame(() => input?.setSelectionRange(at + emoji.length, at + emoji.length));
  };

  /** The left button opens everything used lately, the right one the stickers. Each stays lit for the tabs next to it. */
  const side = panel && (panel === 'stickers' ? 'stickers' : 'recent');
  const toggle = (tab: 'recent' | 'stickers') => {
    if (side === tab) {
      closePanel();
      inputRef.current?.focus();
      return;
    }
    // The panel takes the keyboard's place.
    if (isTouch()) inputRef.current?.blur();
    showPanel(tab);
  };
  const toggleButton = (tab: 'recent' | 'stickers', icon: React.ReactNode, label: string) => (
    <button
      type="button"
      className="icon-button aria-expanded:text-link"
      onClick={() => toggle(tab)}
      aria-expanded={side === tab}
      aria-label={side === tab ? 'Back to typing' : label}
      title={side === tab ? 'Back to typing' : label}
    >
      {side === tab ? <Keyboard size={22} /> : icon}
    </button>
  );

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
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className={`flex items-end gap-2 px-2.5 pt-1 md:px-5 ${panel ? 'pb-2.5' : 'pb-[max(0.625rem,env(safe-area-inset-bottom))] md:pb-4'}`}
      >
        <div className="min-w-0 flex-1 rounded-[1.5625rem] bg-surface p-[0.1875rem] shadow-card ring-1 ring-line transition-shadow focus-within:ring-2 focus-within:ring-[var(--bubble)]">
          {replying && (
            <div ref={quoteRef} key={replying.id} className="quote-in flex items-center gap-1 pl-2 pt-1.5">
              <Quote reply={replying} myUid={myUid} name={contactName} className="flex-1" />
              <button type="button" onClick={() => onReplying(null)} className="icon-button h-10 w-10" aria-label="Stop replying" title="Stop replying">
                <X size={19} />
              </button>
            </div>
          )}
          <div className="flex min-h-[2.75rem] items-end">
          {toggleButton('recent', <Smile size={23} />, 'Emoji, GIFs and more')}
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
              if (e.key === 'Escape' && replying) onReplying(null);
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="Message"
            aria-label={`Message ${contactName}`}
            className="block min-w-0 flex-1 resize-none bg-transparent px-1 py-[0.6875rem] leading-snug outline-none placeholder:text-muted"
          />
          {toggleButton('stickers', <StickerFace size={24} />, 'Send a sticker')}
          </div>
        </div>
        <button
          type={ready ? 'submit' : 'button'}
          // Keeps the keyboard open while sending.
          onPointerDown={(e) => e.preventDefault()}
          onClick={() => {
            // A second quick tap on "send" isn't meant as a nudge.
            if (!ready && Date.now() - sentAt.current > 600) onNudge();
          }}
          className="my-bubble flex h-[3.125rem] w-[3.125rem] shrink-0 items-center justify-center rounded-full text-white shadow-card transition duration-300 ease-spring hover:brightness-110 active:scale-[0.86] disabled:opacity-60"
          disabled={!online}
          aria-label={ready ? 'Send message' : 'Send a nudge'}
          title={ready ? 'Send message' : 'Send a nudge'}
        >
          {ready ? <SendHorizontal key="send" size={22} className="pop-in" /> : <span key="nudge" className="pop-in"><NudgeIcon size={27} /></span>}
        </button>
      </form>
      {panel && <ExpressionPanel tab={panel} dark={dark} online={online} onEmoji={addEmoji} onSticker={handleSticker} onGif={handleGif} onError={onError} onTab={showPanel} />}
    </footer>
  );
};

export default Composer;
