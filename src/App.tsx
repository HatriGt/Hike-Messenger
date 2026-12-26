import React, { lazy, Suspense, useEffect, useState } from 'react';
import { BrowserRouter as Router, Navigate, Route, Routes } from 'react-router-dom';
import WelcomePopup from './components/WelcomePopup';
import SkeletonLoader from './components/ChatWindowSkeletonLoader';
import { checkSession, session } from './services/account';

const ChatLayout = lazy(() => import('./components/ChatLayout'));

const App: React.FC = () => {
  const { user, loading, unreachable } = session.use((state) => state);
  // Emailed links and failed Google sign-ins put their details after the #.
  const [link, setLink] = useState(() => new URLSearchParams(window.location.hash.slice(1)));
  const resetToken = link.get('reset');

  useEffect(() => {
    checkSession();
    if (window.location.hash) window.history.replaceState(null, '', window.location.pathname);
  }, []);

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

  return (
    <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Suspense fallback={<SkeletonLoader />}>
        <Routes>
          <Route path="/" element={
              user && !resetToken ? (
                <ChatLayout key={user.id} user={user} />
              ) : (
                <WelcomePopup
                  resetToken={resetToken}
                  googleFailed={link.has('error')}
                  onResetDone={() => setLink(new URLSearchParams())}
                />
              )
            } />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </Router>
  );
};

export default App;
