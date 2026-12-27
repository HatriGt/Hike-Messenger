import React, { useEffect, useState } from 'react';
import { authErrorMessage, isUsernameFree } from '../services/account';
import { ApiError } from '../services/api';

interface UsernameFieldProps {
  value: string;
  /** The username this person already has. */
  mine?: string;
  onChange: (username: string) => void;
}

type Answer = { ok: boolean; text: string } | null;

/** Says right away whether a username can still be taken. */
const UsernameField: React.FC<UsernameFieldProps> = ({ value, mine, onChange }) => {
  const [answer, setAnswer] = useState<Answer>(null);
  const wanted = value.trim();

  useEffect(() => {
    setAnswer(null);
    if (wanted.length < 3 || wanted === mine) return;
    let current = true;
    const timer = setTimeout(async () => {
      let next: Answer = null;
      try {
        next = (await isUsernameFree(wanted))
          ? { ok: true, text: `@${wanted.toLowerCase()} is yours if you want it` }
          : { ok: false, text: `@${wanted.toLowerCase()} is taken. Try another.` };
      } catch (e) {
        // Any other trouble can wait until the form is sent.
        if (e instanceof ApiError && e.code === 'bad-username') next = { ok: false, text: authErrorMessage(e) };
      }
      if (current) setAnswer(next);
    }, 350);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [wanted, mine]);

  return (
    <div>
      <label htmlFor="username" className="block text-sm font-medium">
        Username
      </label>
      <div className="relative mt-1">
        <span aria-hidden className="absolute left-4 top-1/2 -translate-y-1/2 text-muted">
          @
        </span>
        <input
          id="username"
          className="field pl-9"
          value={value}
          onChange={(e) => onChange(e.target.value.replace(/^@/, ''))}
          minLength={3}
          maxLength={20}
          autoCapitalize="none"
          autoCorrect="off"
          autoComplete="off"
          spellCheck={false}
          aria-describedby="username-hint"
          required
        />
      </div>
      <p
        id="username-hint"
        role="status"
        className={`mt-1 text-sm ${!answer ? 'text-muted' : answer.ok ? 'font-medium text-[#0b7a43] dark:text-[#5fd699]' : 'font-medium text-danger'}`}
      >
        {answer?.text ?? 'Letters, numbers, dots or underscores'}
      </p>
    </div>
  );
};

export default UsernameField;
