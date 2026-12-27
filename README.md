# Hike Messenger

A messaging app where people chat through stickers, inspired by the original Hike. It runs in the browser, can be installed on a phone or computer, and uses its own server and database.

<p>
  <img src="docs/chat-light.webp" alt="A chat with the sticker panel open" width="260">
  <img src="docs/chat-dark.webp" alt="The same chat in dark mode" width="260">
</p>

- [Features](#features)
- [Run it on your computer](#run-it-on-your-computer)
- [Tests and checks](#tests-and-checks)
- [Settings](#settings)
- [Put it on a server](#put-it-on-a-server)
- [How it works](#how-it-works)
- [Where things are](#where-things-are)
- [Stickers](#stickers)
- [Moving from Firebase](#moving-from-firebase)
- [Credits](#credits)

## Features

**Stickers**
- 19 packs: everyday replies, love, festivals, Bruno the dog, and film packs in Tamil, Telugu, Malayalam and Kannada
- Stickers pop up while you type. They are found by words, by meaning, and when a word is misspelled
- When someone sends a sticker, the app offers stickers that answer it
- Swipe between packs, and add or remove packs in the Stickers tab

**Chats**
- Text, stickers, emoji, GIFs, voice messages, photos, videos, documents (up to 100 MB each) and locations
- Nudges, with their own sound
- Sent, delivered and read ticks, typing, online and last seen
- Replies (swipe a message), reactions, forwarding, stars and search in every chat
- Change your own message for an hour, or take it back from everyone for two days
- Pin, archive, mute, mark as unread, block and delete chats
- 12 chat themes, and light and dark mode
- Groups of up to 100 people, with admins, a name and a picture

**People and timeline**
- Find someone by their exact username, phone number or email
- Posts and stories with likes and comments, seen only by people you chat with
- A page for each contact with everything you shared
- Hide your last seen or your read ticks

**Accounts**
- Sign up with email, password and a username, or continue with Google
- Notifications while the app is closed
- Changing the password signs out other devices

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
public/               icons, app manifest and service worker
server/
  src/                the server
  migrations/         database changes, run in name order
  scripts/            development server and the Firebase import
  test/               server tests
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
