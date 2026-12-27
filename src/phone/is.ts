/** True in the Android and iPhone apps. Decided while building, so the website never carries their code. */
export const isApp = import.meta.env.MODE === 'phone';

/** The apps bring their own pages, so they have to know where the server is. The website is served by it. */
export const SERVER = isApp ? import.meta.env.VITE_SERVER.replace(/\/$/, '') : '';
