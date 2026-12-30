import { Capacitor, registerPlugin } from '@capacitor/core';

/** Keeps a call going while the screen is off or another app is open, and says where its sound comes out: see CallingPlugin.java. */
const Calling = registerPlugin<{ begin(options: { video: boolean; loud: boolean }): Promise<void>; speaker(options: { loud: boolean; pressed: boolean }): Promise<void>; end(): Promise<void> }>('Calling');
const android = Capacitor.getPlatform() === 'android';

export const beginCall = async (video: boolean, loud: boolean) => {
  if (android) await Calling.begin({ video, loud });
};
export const useSpeaker = async (loud: boolean, pressed: boolean) => {
  if (android) await Calling.speaker({ loud, pressed });
};
export const endCall = async () => {
  if (android) await Calling.end();
};
