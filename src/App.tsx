import React, { lazy, Suspense, useEffect, useState } from 'react';
import WelcomePopup from './components/WelcomePopup';
import SkeletonLoader from './components/ChatWindowSkeletonLoader';
import { isApp } from './phone/is';
import { checkSession, session } from './services/account';

const ChatLayout = lazy(() => import('./components/ChatLayout'));

const App: React.FC = () => {
  const { user, loading, unreachable, googleFailed } = session.use((state) => state);
  // Emailed links, notifications and failed Google sign-ins put their details after the #.
  const [link, setLink] = useState(() => new URLSearchParams(window.location.hash.slice(1)));
  const resetToken = link.get('reset');

  useEffect(() => {
    checkSession();
    // There is only one page, so tidy up any other address.
    if (window.location.hash || window.location.pathname !== '/') window.history.replaceState(window.history.state, '', '/');
  }, []);

  useEffect(() => {
    if (isApp && (!loading || unreachable)) import('./phone/start').then(({ hideSplash }) => hideSplash());
  }, [loading, unreachable]);

  if (loading) {
    return (
      <>
        {unreachable && (
          <p role="alert" className="fixed inset-x-0 top-0 z-10 bg-surface px-5 py-2 text-center text-sm font-medium text-danger">
            Can’t reach Hike. Trying again…
          </p>
        )}
        <SkeletonLoader />
      </>
    );
  }

  if (user && !resetToken) {
    return (
      <Suspense fallback={<SkeletonLoader />}>
        <ChatLayout key={user.id} user={user} startWith={link.get('chat')} />
      </Suspense>
    );
  }
  return (
    <WelcomePopup
      resetToken={resetToken}
      googleFailed={googleFailed || link.has('error')}
      onResetDone={() => setLink(new URLSearchParams())}
    />
  );
};

export default App;
