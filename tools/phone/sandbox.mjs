/**
 * Builds the Android app on a remote Linux machine that has the Android SDK and a device on adb, and opens it there.
 *
 *   npm run phone            build, install, open and take a picture
 *   npm run phone -- live    the same, then keep it open: every saved change shows up in the app at once
 *   npm run phone -- look    only take a picture
 *   npm run phone -- release build the app for people's phones, for the server in .env.phone, and sign it on this computer
 *
 * HIKE_SANDBOX says how to reach it, like "user@host:2222". It can be in .env, which stays out of git: for some
 * machines the user name is the password.
 */
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, watch, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

const APP = 'com.hatrigt.hike';
const FOLDER = '/data/workspace/hike';
/** Where Vite runs in live mode: next to the device, so nothing has to travel back to this computer. */
const LIVE = `${FOLDER}/live`;
const SHOT = 'dist-phone-shots/app.png';
const setting = (name) => process.env[name] ?? (existsSync('.env') ? new RegExp(`^${name}=(.+)$`, 'm').exec(readFileSync('.env', 'utf8'))?.[1].trim() : undefined);

const target = setting('HIKE_SANDBOX');
if (!target) throw new Error('Set HIKE_SANDBOX, like user@host:2222');
const [, host, port = '22'] = /^(.*?)(?::(\d+))?$/.exec(target);
const SSH = ['-o', 'BatchMode=yes', '-o', 'ServerAliveInterval=20', '-p', port];
const mode = process.argv[2] ?? 'build';
const live = mode === 'live';
const release = mode === 'release';
const env = {
  ...process.env,
  // The test server runs next to the device. `adb reverse` makes it the device's own localhost.
  ...(!release && { VITE_SERVER: process.env.VITE_SERVER ?? 'http://localhost:4180' }),
  ...(live && { HIKE_LIVE: 'http://localhost:4174' }),
};

function run(command, args, options = {}) {
  const { status, stdout } = spawnSync(command, args, { stdio: ['pipe', options.quiet ? 'pipe' : 'inherit', 'inherit'], maxBuffer: 1 << 28, ...options });
  if (status) process.exit(status);
  return stdout;
}
const node = (script, ...args) => run(process.execPath, [script, ...args], { env });
const remote = (script, options) => run('ssh', [...SSH, host, script], options);
const step = (words) => console.log(`\n${words}`);

/** Sends files as one stream. `paths` are relative to the project folder. */
function send(paths, folder = FOLDER) {
  const pack = spawnSync('tar', ['-czf', '-', '--exclude=build', '--exclude=.gradle', '-T', '-'], { input: paths.join('\n'), maxBuffer: 1 << 29, stdio: ['pipe', 'pipe', 'inherit'] });
  if (pack.status) process.exit(pack.status);
  remote(`mkdir -p ${folder} && tar xzf - -C ${folder}`, { input: pack.stdout });
}

function look() {
  mkdirSync('dist-phone-shots', { recursive: true });
  writeFileSync(SHOT, remote('adb exec-out screencap -p', { quiet: true }));
  console.log(`Picture: ${SHOT}`);
}

function build() {
  step('Making the pages');
  node('node_modules/vite/bin/vite.js', 'build', '--mode', 'phone', '--logLevel', 'warn');
  node('node_modules/@capacitor/cli/bin/capacitor', 'sync', 'android');

  step('Sending what changed');
  // Plugins only change together with this file.
  const plugins = createHash('sha256').update(readFileSync('package-lock.json')).digest('hex').slice(0, 16);
  // Build files have a hash in their name, so one that is there already is the same.
  const assets = 'android/app/src/main/assets/public/assets';
  const [known, ...there] = remote(`cd ${FOLDER} 2>/dev/null && cat .plugins 2>/dev/null || echo none; ls ${FOLDER}/${assets} 2>/dev/null || true`, { quiet: true }).toString().trim().split('\n');
  const mine = readdirSync(assets);
  const gone = there.filter((name) => !mine.includes(name));
  if (gone.length) remote(`cd ${FOLDER}/${assets} && xargs -d '\\n' rm -f`, { input: gone.join('\n') });
  const native = known === plugins ? [] : readdirSync('node_modules', { withFileTypes: true })
    .filter(({ name }) => /^@(capacitor|capacitor-community|aparajita)$/.test(name))
    .flatMap(({ name: scope }) => readdirSync(`node_modules/${scope}`).map((name) => `node_modules/${scope}/${name}`))
    .flatMap((folder) => (folder.endsWith('/android') ? [`${folder}/capacitor`] : [`${folder}/android`]).filter((path) => existsSync(path)));
  const files = spawnSync('git', ['ls-files', '-co', '--exclude-standard', 'android', 'src/media/tones'], { encoding: 'utf8' }).stdout.trim().split('\n').filter((path) => existsSync(path));
  const copied = readdirSync(join(assets, '..')).filter((name) => name !== 'assets').map((name) => `android/app/src/main/assets/public/${name}`);
  send([
    ...native, ...files, ...copied,
    ...mine.filter((name) => !there.includes(name)).map((name) => `${assets}/${name}`),
    'android/app/src/main/assets/capacitor.config.json', 'android/app/src/main/assets/capacitor.plugins.json',
    // Not in git: whose Firebase project it is differs for everyone.
    ...['android/app/google-services.json'].filter((path) => existsSync(path)),
    'android/capacitor-cordova-android-plugins', 'android/app/src/main/res/xml/config.xml',
  ]);
  remote(`echo ${plugins} > ${FOLDER}/.plugins`);

  step('Building the app');
  if (release) return remote(`cd ${FOLDER}/android && chmod +x gradlew && ./gradlew assembleRelease --console=plain -q`);
  remote(`cd ${FOLDER}/android && chmod +x gradlew && ./gradlew assembleDebug --console=plain -q && adb install --no-streaming -r app/build/outputs/apk/debug/app-debug.apk`);
}

/** The key stays on this computer: phones only accept updates that are signed with the same one. */
function sign() {
  step('Signing it');
  const key = Object.fromEntries(readFileSync('android/keystore.properties', 'utf8').split(/\r?\n/).filter((line) => line.includes('=')).map((line) => [line.slice(0, line.indexOf('=')), line.slice(line.indexOf('=') + 1)]));
  const sdk = process.env.ANDROID_HOME ?? join(process.env.LOCALAPPDATA ?? '', 'Android', 'Sdk');
  const tools = join(sdk, 'build-tools', readdirSync(join(sdk, 'build-tools')).sort().at(-1));
  mkdirSync('dist-phone-shots', { recursive: true });
  const plain = 'dist-phone-shots/unsigned.apk';
  writeFileSync(plain, remote(`cat ${FOLDER}/android/app/build/outputs/apk/release/app-release-unsigned.apk`, { quiet: true }));
  run('java', ['-jar', join(tools, 'lib', 'apksigner.jar'), 'sign', '--ks', key.storeFile, '--ks-key-alias', key.keyAlias, '--ks-pass', 'env:STORE', '--key-pass', 'env:KEY', '--out', 'dist-phone-shots/Hike.apk', plain], { env: { ...process.env, STORE: key.storePassword, KEY: key.keyPassword } });
  rmSync(plain);
  console.log('App: dist-phone-shots/Hike.apk');
}

// In a container, Android's low-memory service can stop, or get stuck in a loop. Android then waits for it, freezes and
// restarts itself. A fresh one works.
const wake = () => remote('adb shell "stop lmkd; start lmkd"');
const open = () => remote(`adb reverse tcp:4180 tcp:4180 >/dev/null; adb reverse tcp:4174 tcp:4174 >/dev/null; adb shell am force-stop ${APP}; adb shell am start -W -n ${APP}/.MainActivity | grep -E "Status|TotalTime"; sleep 4`);

const PAGES = /^(src|public)[\\/]|^(index\.html|vite\.config\.ts|tailwind\.config\.js|postcss\.config\.js|tsconfig[\w.]*\.json|package(-lock)?\.json|\.env\.phone)$/;

async function startLive() {
  step('Starting live changes');
  const files = spawnSync('git', ['ls-files', '-co', '--exclude-standard'], { encoding: 'utf8', maxBuffer: 1 << 26 }).stdout.split('\n').filter((path) => PAGES.test(path) && existsSync(path));
  send(files, LIVE);
  remote(`cd ${LIVE} && { cmp -s package-lock.json .installed || { npm ci --no-audit --no-fund --loglevel=error && cp package-lock.json .installed; }; }`);
  // Vite stops when this connection does.
  const vite = spawn('ssh', [...SSH, host, `cd ${LIVE} && { VITE_SERVER=http://localhost:4174 node node_modules/vite/bin/vite.js --mode phone --no-open --host 127.0.0.1 --strictPort & } && cat > /dev/null; kill $!`], { stdio: ['pipe', 'inherit', 'inherit'] });
  vite.on('exit', (code) => process.exit(code ?? 0));

  const changed = new Set();
  let timer;
  watch('.', { recursive: true }, (_event, name) => {
    if (!name || !PAGES.test(name)) return;
    changed.add(name.replaceAll('\\', '/'));
    clearTimeout(timer);
    timer = setTimeout(() => {
      const paths = [...changed].filter((path) => existsSync(path) && statSync(path).isFile());
      changed.clear();
      if (!paths.length) return;
      send(paths, LIVE);
      console.log(`Sent ${paths.join(', ')}`);
    }, 60);
  });
  remote('for i in $(seq 1 40); do curl -fso /dev/null http://127.0.0.1:4174/ && exit 0; sleep 0.5; done; exit 1');
}

if (mode === 'look') look();
else if (release) {
  build();
  sign();
}
else {
  wake();
  build();
  if (live) await startLive();
  open();
  look();
  if (live) console.log('\nThe app now follows every change. Stop with Ctrl+C.');
}
