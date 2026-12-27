import { existsSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/** Inter's "extra" part has plain drawings of ❤, ☺ and others, which would take the place of the phone's own emojis. */
const keepEmojis: Plugin = {
  name: 'keep-emojis',
  enforce: 'pre',
  transform: (code, id) => (/@fontsource[\\/]inter[\\/]\d+\.css/.test(id) ? code.replace(/@font-face\s*\{[^}]*inter-extra-[^}]*\}/g, '') : undefined),
};

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [react(), keepEmojis],
  // `--mode phone` makes the pages inside the Android and iPhone apps.
  build: { outDir: mode === 'phone' ? 'dist-phone' : 'dist' },
  define: { PHONE_PUSH: JSON.stringify(existsSync('android/app/google-services.json')) },
  server: {
    port: 4174,
    open: true,
    // The Hike server, started with `npm run server`.
    // The apps say where they come from, which a page from this server can't.
    proxy: { '/api': { target: 'http://127.0.0.1:4180', ws: true, ...(mode === 'phone' && { headers: { origin: 'https://localhost' } }) } },
  },
}));
