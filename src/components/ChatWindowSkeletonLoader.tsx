import React from 'react';

const SkeletonLoader: React.FC = () => (
  <div className="flex h-dvh items-center justify-center md:p-6" role="status" aria-label="Loading Hike">
    <div className="flex h-full w-full max-w-6xl flex-col overflow-hidden bg-surface shadow-lift md:rounded-3xl">
      <div className="flex flex-1">
        <div className="brand-sky flex w-full flex-col md:w-[25rem]">
          <div className="h-[4.75rem] shrink-0" />
          <div className="flex-1 animate-pulse space-y-6 rounded-t-2xl bg-surface px-5 pt-6">
            {[0, 1, 2, 3].map((row) => (
              <div key={row} className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-full bg-soft" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-1/2 rounded bg-soft" />
                  <div className="h-3 w-3/4 rounded bg-soft" />
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="hidden flex-1 bg-canvas md:block" />
      </div>
    </div>
  </div>
);

export default SkeletonLoader;
