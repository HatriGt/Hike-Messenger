import { useSyncExternalStore } from 'react';

/** A small piece of state that lives outside React, so services can change it. */
export function createStore<T extends object>(initial: T) {
  let state = initial;
  const listeners = new Set<() => void>();
  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };
  return {
    get: () => state,
    subscribe,
    set(change: Partial<T>) {
      state = { ...state, ...change };
      listeners.forEach((listener) => listener());
    },
    /** `pick` must return a value from the state, not build a new one. */
    use: <S>(pick: (state: T) => S) => useSyncExternalStore(subscribe, () => pick(state)),
  };
}
