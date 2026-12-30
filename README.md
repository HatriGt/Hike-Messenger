<p align="center">
  <img src="docs/hero.webp" alt="Hike Messenger: the chat list and two chats full of stickers" width="100%">
</p>

<h1 align="center">Hike Messenger</h1>

<p align="center">
  A complete messenger built around stickers, inspired by the original Hike.<br>
  It works in the browser, installs on phones and computers, and runs on your own server.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-18-0095e6" alt="React 18">
  <img src="https://img.shields.io/badge/TypeScript-5-0095e6" alt="TypeScript">
  <img src="https://img.shields.io/badge/Node.js-24-0095e6" alt="Node.js 24">
  <img src="https://img.shields.io/badge/Postgres-16-0095e6" alt="Postgres 16">
  <img src="https://img.shields.io/badge/PWA-installable-0095e6" alt="Installable web app">
</p>

<p align="center">
  <a href="#a-look-around">Screenshots</a> ·
  <a href="#features">Features</a> ·
  <a href="#run-it-on-your-computer">Run it</a> ·
  <a href="#put-it-on-a-server">Host it</a> ·
  <a href="#the-android-and-iphone-apps">Phone apps</a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="#stickers">Add stickers</a>
</p>

## A look around

### Chat through stickers

Type, and matching stickers appear above the message box. Get a sticker, and Hike offers ones that answer it.

<img src="docs/chatting.webp" alt="A chat with stickers to answer with, stickers found while typing, and the sticker panel" width="100%">

### Every chat has its own look

Pick a drawn theme for a chat, and the other person sees it too.

<img src="docs/themes.webp" alt="A Sweetheart chat, a birthday chat in the Arcade theme, and a group in the Pine Forest theme" width="100%">

### More than 450 stickers in 19 packs

<img src="docs/stickers.webp" alt="Stickers from many packs" width="100%">

### Timeline, stories and the sticker shop

<img src="docs/around.webp" alt="The timeline with stories and a post, an open story, and the sticker shop" width="100%">

### Themes, contact pages and your profile

<img src="docs/details.webp" alt="The list of chat themes, a contact page and the profile page" width="100%">

### Dark mode

<img src="docs/dark.webp" alt="The chat list, a group and the sticker shop in dark mode" width="100%">

### On a computer

<img src="docs/desktop.webp" alt="Hike in a wide window, with the chat list beside an open chat" width="100%">

## Features

### Stickers

| | |
| --- | --- |
| **19 packs** | Greetings, quick replies, love, moods, festivals, cricket, Bruno the dog, Vadivelu comedy, and packs from five Indian film industries |
| **While you type** | Stickers are found by words, by meaning, and when a word is misspelled. This happens on your device |
| **Answers** | A sticker you receive brings up stickers that answer it |
| **Sticker shop** | Picks for the time of day, a preview of each sticker, and packs you can add or remove |
| **Panel** | Recent, emoji, GIFs and stickers in one place. Swipe between packs |

### Messages

| | |
| --- | --- |
| **What you can send** | Text, stickers, emoji, GIFs, voice messages, photos, videos, documents and locations. Files can be up to 100 MB each |
| **Nudges** | A tap that shakes the other person's chat, with its own sound |
| **Voice messages** | Recorded in the chat, with a waveform and playback speed |
| **Replies and reactions** | Swipe a message to answer it, or react with an emoji |
| **Changing your mind** | Edit a message for an hour, or take it back from everyone for two days |
| **Keeping track** | Star, forward or select several messages, and search one chat or all of them |
| **Ticks and presence** | Sent, delivered and read ticks, typing, online and last seen |

### Chats and groups

| | |
| --- | --- |
| **Groups** | Up to 100 people, with admins, a name and a picture |
| **Themes** | 12 drawn chat themes, from Goa Sunset to Monsoon, that both sides see |
| **Tidy list** | Pin, archive, mute, mark as unread, block and delete |
| **Contact pages** | Photos, videos, documents, links, places and voice messages you shared, in one place |

### Timeline

| | |
| --- | --- |
| **Posts** | Words and photos, with likes, comments and an activity list |
| **Stories** | Photos or words on a colourful background. They last 24 hours and show you who has seen them |
| **Audience** | Only people you chat with can see them |

### Account and privacy

| | |
| --- | --- |
| **Signing in** | Email and password with a username, or Google |
| **Finding people** | By exact username, phone number or email. Phone numbers and emails are never shown to others |
| **Privacy** | Hide your last seen or read ticks, and block people |
| **Security** | A new password signs out other devices. You can delete your account in the app |
| **Everywhere** | Notifications while the app is closed, a choice of message sounds, opening without a connection, light and dark mode |

## Run it on your computer

You need [Node.js](https://nodejs.org) 24 or newer. You don't need to install a database: the development server brings its own Postgres.

```bash
git clone https://github.com/HatriGt/Hike-Messenger.git
cd Hike-Messenger
npm install
npm install --prefix server
```

Then start these in two terminals:

```bash
npm run server   # server and database, on http://127.0.0.1:4180
npm run dev      # the app, on http://localhost:4174
```

Create two accounts, one of them in a private window, and find the other by username to start a chat. No settings are needed. Emails are printed in the server's terminal instead of being sent.

The local database is kept in `server/.data` and sent files in `server/.data-files`. Neither goes into git.

## Tests and checks

```bash
npm run lint                          # code style of the app
npx tsc --noEmit -p .                 # types of the app
npm run build                         # the app, ready to serve, in dist/
npm test --prefix server              # server tests, with a real Postgres
npm run typecheck --prefix server     # types of the server
```

## Settings

The server reads these from the environment. Development needs none of them. [server/.env.example](server/.env.example) is a starting point.

| Name | What it is for |
| --- | --- |
| `DATABASE_URL` | Address of the Postgres database. Always needed outside development |
| `PUBLIC_URL` | The `https://` address people open. Needed in production |
| `HOST`, `PORT` | Where the server listens. `127.0.0.1` and `4180` unless set |
| `WEB_ROOT` | Folder with the built app, so the server serves it too |
| `FILES_DIR` | Folder for photos, videos and documents |
| `TRUST_PROXY` | How many proxies are in front of the server |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | "Continue with Google". Allow `<PUBLIC_URL>/api/auth/google/callback` as the redirect address |
| `GIPHY_KEY` | GIF search |
| `FCM_SERVICE_ACCOUNT` | Messages on Android while the app is closed: the service account's JSON, on one line |
| `TURN_URLS`, `TURN_SECRET` | Calls between different networks, see below |
| `STUN_URLS` | Tells devices in a call their own address. Google's public one unless set |
| `SMTP_URL`, `MAIL_FROM` | Password reset emails |
| `FIREBASE_SIGNER_KEY`, `FIREBASE_SALT_SEPARATOR`, `FIREBASE_ROUNDS`, `FIREBASE_MEM_COST` | Let people from an older Firebase version keep their passwords |

Google sign-in, GIF search and "Forgot password?" stay hidden until their settings are there. Never commit a `.env` file.

## Put it on a server

The [Dockerfile](Dockerfile) builds the app and the server into one image. [compose.yml](compose.yml) runs it with Postgres 16, behind Traefik on a network called `dokploy-network`, as [Dokploy](https://dokploy.com) sets it up.

1. Put a `.env` file next to `compose.yml`:

   ```ini
   HIKE_HOST=hike.example.com
   POSTGRES_PASSWORD=a-long-random-password
   HIKE_PUBLIC=false
   ```

   Add the Google, GIPHY and email settings here if you want them. The password goes into a web address, so use only letters and digits.
2. Point the domain at the server.
3. Set `HIKE_PUBLIC=true` once the domain works. Before that, requests for a certificate fail and get limited.
4. Run `docker compose up -d --build`.
5. Open `https://<your domain>/api/health`. It answers `{"ok":true}`.

The database changes in `server/migrations` run by themselves at every start. Messages are in the `data` volume and sent files in the `files` volume, so back up both. Run only one copy of the app: live updates are passed between people inside that one process.

### Calls

Voice and video calls go straight from one device to the other, and in a group from everyone to everyone, up to 8 people. The server only helps them find each other, over the same live connection that carries messages. Nothing of a call is stored except the line "Voice call, 4 min" in the chat. Anyone in a call can ring more people into it, from the people they chat with. Those who have never chatted get each other's name and picture for it, and nothing more.

On the same Wi-Fi that works as it is. Between different networks, and on most mobile ones, the devices can't reach each other, and a relay has to pass the call on. `compose.yml` has one, [coturn](https://github.com/coturn/coturn):

1. Add to the `.env` file, with your own domain and a long random secret:

   ```ini
   TURN_SECRET=a-long-random-secret
   TURN_URLS=turn:hike.example.com:3478,turn:hike.example.com:3478?transport=tcp
   ```
2. Open ports 3478 (UDP and TCP) and 49160-49260 (UDP) in the server's firewall.
3. Run `docker compose --profile calls up -d`.

The relay only accepts people who are signed in to Hike: the server hands each a password made from the secret, which stops working after a few hours. If the server sits behind another router, coturn also needs `--external-ip`.

## The Android and iPhone apps

`android/` and `ios/` are real apps around the same pages, made with [Capacitor](https://capacitorjs.com). A change to the website is a change to the apps. What only the apps do is in `src/phone/`:

- They open at once with the chats the phone remembers, also without a connection.
- What you send without a connection waits on the phone, and goes out later, even if the app was closed in between.
- The sign-in is kept in the phone's Keychain or Keystore.
- Notifications ring with the message sound picked in Settings, also on a locked phone. Android ties a sound to a notification channel, so each one in `src/media/tones/raw` has its own, and the server sends the matching name.
- A call goes on while the screen is off or another app is open (Android), and an incoming one rings with its own sound.
- Notifications, vibration, the back button, saving photos to an album and opening documents are the phone's own.

```bash
npm run build:phone          # makes the pages and puts them in both projects
npx cap open android         # or ios, which needs a Mac
```

The apps talk to the server in `.env.phone`. Build with another `VITE_SERVER` to use your own.

**While developing,** `npm run phone` builds the Android app on a remote Linux machine with the Android SDK, installs it on the device there and takes a picture. `npm run phone -- live` also keeps it open, and shows every saved change in it within about two seconds. Put the machine in `.env` as `HIKE_SANDBOX=user@host:port`.

**Messages while the app is closed** need a free Firebase project, only for delivery. Put its `google-services.json` in `android/app/`, and the key of a service account in the server's `FCM_SERVICE_ACCOUNT`. On iPhones this isn't built yet.

**For the store,** put `storeFile`, `storePassword`, `keyAlias` and `keyPassword` in `android/keystore.properties`, then run `./gradlew bundleRelease` in `android/`. `npm run phone -- release` makes a signed `dist-phone-shots/Hike.apk` to install directly. Keep a copy of the key: phones only accept updates signed with the same one. New icons are made by `python tools/phone/icons.py`.

## How it works

- **App:** React 18, TypeScript, Tailwind CSS and Vite. A service worker lets it open without a connection and shows notifications.
- **Server:** Node.js 24 with Fastify. It runs the TypeScript files directly, so there is no build step.
- **Database:** Postgres 16, with plain SQL and no ORM.
- **Live updates:** each open app keeps one WebSocket. It gets a full picture first, then every change as it happens.
- **Messages** are numbered in order within each chat. Sending one again after a lost connection stores it only once.
- **Sign-in** uses a cookie. Passwords are stored as scrypt hashes, and guessing is slowed down.
- **Privacy:** emails and phone numbers are never shown to others, and files open only for people in the chat. Messages are not end-to-end encrypted, so whoever runs the server can read them.

## Where things are

```
src/                  the app
  components/         screens and their parts
  hooks/, services/   live connection, account, sounds and saved choices
  stickers.ts         sticker packs, labels and search words
  answers.ts          which stickers answer which
  meaning.ts          finds stickers by what a message means
  themes.ts           chat themes
  assets/stickers/    one picture for each sticker
  phone/              what only the Android and iPhone apps do
public/               icons, app manifest and service worker
server/
  src/                the server
  migrations/         database changes, run in name order
  scripts/            development server and the Firebase import
  test/               server tests
android/, ios/        the phone apps
tools/phone/          builds and tries the Android app on another machine, and draws the icons
tools/stickers/       scripts that draw and cut stickers
docs/                 pictures for this page
```

## Stickers

To add a sticker:

1. Save a square 448 × 448 picture as `src/assets/stickers/<id>.webp`.
2. In [src/stickers.ts](src/stickers.ts), add its id and label to `STICKERS`, its id to a pack in `PACKS`, and what people type for it to `WORDS`.
3. In [src/answers.ts](src/answers.ts), add it to one line of `TALK`, so it gets replies.

Don't remove ids. Older chats still use them.

[tools/stickers/README.md](tools/stickers/README.md) explains how the pictures are drawn and cut, and how the list of word meanings is made.

## Moving from Firebase

Hike used Firebase before it had its own server. [server/scripts/import-firebase.ts](server/scripts/import-firebase.ts) copies accounts, messages, reactions and themes, and only reads from Firebase:

```bash
cd server
DATABASE_URL=postgres://... node scripts/import-firebase.ts <service-account.json>
```

Delete the service account file afterwards.

## Credits

- Word meanings: [potion-base-8M](https://huggingface.co/minishlab/potion-base-8M) (MIT)
- Attachment icons: Microsoft Fluent Emoji, see [the licence](src/media/fluent/LICENSE.txt)
- Lettering fonts: see [the licence](src/media/fonts/LICENSE.txt)
- GIF search: [GIPHY](https://giphy.com)

This is a fan project. It is not connected to Hike Private Limited or to the people shown in its stickers.
