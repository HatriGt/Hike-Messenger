import React, { useEffect, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import HikeLogo from '../media/images/HikeLogo.png';
import Sticker from './Sticker';
import UsernameField from './UsernameField';
import { ApiError } from '../services/api';
import {
  authErrorMessage,
  choosePassword,
  getSignInOptions,
  sendResetLink,
  signIn,
  signInWithGoogle,
  signUp,
} from '../services/account';

type Mode = 'signin' | 'signup' | 'reset' | 'choose';

const COPY: Record<Mode, { title: string; action: string; busy: string }> = {
  signin: { title: 'Welcome back', action: 'Sign in', busy: 'Signing in…' },
  signup: { title: 'Create your account', action: 'Create account', busy: 'Creating account…' },
  reset: { title: 'Reset your password', action: 'Email me a reset link', busy: 'Sending…' },
  choose: { title: 'Choose a new password', action: 'Save and sign in', busy: 'Saving…' },
};

interface WelcomePopupProps {
  /** From the link in a password email. */
  resetToken: string | null;
  googleFailed: boolean;
  onResetDone: () => void;
}

const WelcomePopup: React.FC<WelcomePopupProps> = ({ resetToken, googleFailed, onResetDone }) => {
  const [mode, setMode] = useState<Mode>(resetToken ? 'choose' : 'signin');
  const [options, setOptions] = useState({ google: false, reset: false });
  const isNew = mode === 'signup' || mode === 'choose';
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  useEffect(() => {
    if (googleFailed) setError(authErrorMessage(new ApiError('google')));
  }, [googleFailed]);

  useEffect(() => {
    // Without an answer the extra buttons stay hidden. Email and password always work.
    getSignInOptions().then(setOptions, () => undefined);
  }, []);

  const switchTo = (next: Mode) => {
    if (mode === 'choose') onResetDone();
    setMode(next);
    setError('');
    setNotice('');
  };

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await action();
    } catch (e) {
      setError(authErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const address = email.trim();
    if (mode === 'signup' && !name.trim()) {
      setError('Enter the name your friends will see.');
      return;
    }
    run(async () => {
      if (mode === 'signin') await signIn(address, password);
      else if (mode === 'signup') await signUp({ name: name.trim(), username: username.trim(), email: address, password });
      else if (mode === 'choose') {
        await choosePassword(resetToken ?? '', password);
        onResetDone();
      } else {
        await sendResetLink(address);
        setNotice('If that email has an account, a reset link is on its way.');
      }
    });
  };

  return (
    <main className="doodles relative flex min-h-dvh flex-col items-center justify-center gap-6 brand-sky p-4 [--doodle:var(--on-brand)]">
      <img src={HikeLogo} alt="Hike" className="relative h-20 w-20" />
      <div className="pop-in relative w-full max-w-md rounded-[2rem] bg-surface p-6 text-ink shadow-2xl sm:p-8">
        <Sticker id="hiballoon" play className="absolute -top-[5.75rem] right-3 h-28 w-28" />
        <h1 className="text-balance text-2xl font-semibold">{COPY[mode].title}</h1>
        <p className="mb-6 mt-1 text-muted">
          {mode === 'reset'
            ? 'We’ll email you a link to choose a new one.'
            : mode === 'choose'
              ? 'This signs you out on your other devices.'
              : mode === 'signup'
                ? 'Pick a username so friends can find you.'
                : 'Your friends are waiting.'}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <>
              <label className="block text-sm font-medium">
                Name
                <input
                  className="field mt-1 text-base font-normal"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="What friends call you"
                  autoComplete="name"
                  maxLength={50}
                  required
                />
              </label>
              <UsernameField value={username} onChange={setUsername} />
            </>
          )}
          {mode !== 'choose' && (
            <label className="block text-sm font-medium">
              Email
              <input
                className="field mt-1 text-base font-normal"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </label>
          )}
          {mode !== 'reset' && (
            <div>
              <label htmlFor="password" className="block text-sm font-medium">
                Password
              </label>
              <div className="relative mt-1">
                <input
                  id="password"
                  className="field pr-14"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete={isNew ? 'new-password' : 'current-password'}
                  aria-describedby={isNew ? 'password-hint' : undefined}
                  minLength={isNew ? 8 : undefined}
                  required
                />
                <button
                  type="button"
                  className="icon-button absolute right-1 top-1/2 -translate-y-1/2"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
              {isNew ? (
                <p id="password-hint" className="mt-1 text-sm text-muted">
                  At least 8 characters
                </p>
              ) : (
                options.reset && (
                  <button
                    type="button"
                    onClick={() => switchTo('reset')}
                    className="mt-2 text-sm font-medium text-link hover:underline"
                  >
                    Forgot password?
                  </button>
                )
              )}
            </div>
          )}

          {error && (
            <p role="alert" className="text-sm font-medium text-danger">
              {error}
            </p>
          )}
          {notice && (
            <p role="status" className="text-sm font-medium">
              {notice}
            </p>
          )}

          <button type="submit" className="primary-button w-full" disabled={busy}>
            {busy ? COPY[mode].busy : COPY[mode].action}
          </button>
        </form>

        {options.google && (mode === 'signin' || mode === 'signup') && (
          <button
            type="button"
            className="quiet-button mt-3 w-full"
            onClick={signInWithGoogle}
            disabled={busy}
          >
            Continue with Google
          </button>
        )}

        <p className="mt-6 text-center text-sm text-muted">
          {mode === 'signin' ? 'New to Hike? ' : mode === 'signup' ? 'Already have an account? ' : ''}
          <button
            type="button"
            className="font-semibold text-link hover:underline"
            onClick={() => switchTo(mode === 'signin' ? 'signup' : 'signin')}
          >
            {mode === 'signin' ? 'Create an account' : mode === 'signup' ? 'Sign in' : 'Back to sign in'}
          </button>
        </p>
      </div>
    </main>
  );
};

export default WelcomePopup;
