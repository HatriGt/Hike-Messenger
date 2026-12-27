/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Where the phone apps find the server. */
  readonly VITE_SERVER: string;
}

/** Whether the Android app was built with a google-services.json. */
declare const PHONE_PUSH: boolean;
