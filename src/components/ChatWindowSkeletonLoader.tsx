import React from 'react';

const SkeletonLoader: React.FC = () => (
  <div className="flex h-dvh items-center justify-center md:p-4" role="status" aria-label="Loading Hike">
    <div className="flex h-full w-full max-w-7xl flex-col overflow-hidden bg-surface md:rounded-3xl">
      <div className="flex flex-1">
        <div className="flex w-full flex-col border-line md:w-1/3 md:max-w-sm md:border-r">
          <div className="h-[8.25rem] shrink-0 bg-brand" />
          <div className="animate-pulse space-y-5 px-6 pt-6">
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
