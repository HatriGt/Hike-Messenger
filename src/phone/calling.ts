import { Capacitor, registerPlugin } from '@capacitor/core';

/** Keeps a call going while the screen is off or another app is open: see CallingPlugin.java. */
const Calling = registerPlugin<{ begin(options: { video: boolean }): Promise<void>; end(): Promise<void> }>('Calling');
const android = Capacitor.getPlatform() === 'android';

export const beginCall = async (video: boolean) => {
  if (android) await Calling.begin({ video });
};
export const endCall = async () => {
  if (android) await Calling.end();
};
