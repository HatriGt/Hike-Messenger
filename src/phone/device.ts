import { Capacitor } from '@capacitor/core';
import { Media } from '@capacitor-community/media';
import { FileTransfer } from '@capacitor/file-transfer';
import { FileViewer } from '@capacitor/file-viewer';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { Geolocation } from '@capacitor/geolocation';
import { Share } from '@capacitor/share';

const ALBUM = 'Hike';

const asBase64 = (data: Blob) =>
  new Promise<string>((done, failed) => {
    const reader = new FileReader();
    reader.onload = () => done(String(reader.result).split(',')[1]);
    reader.onerror = () => failed(reader.error);
    reader.readAsDataURL(data);
  });

/** Puts a file in the app's own temporary folder and answers where that is. */
async function bring(src: string, folder: string, name: string) {
  const place = { directory: Directory.Cache, path: `${folder}/${name.replace(/[\\/:*?"<>|]/g, '_')}` };
  await Filesystem.mkdir({ directory: Directory.Cache, path: folder, recursive: true }).catch(() => undefined);
  const { uri } = await Filesystem.getUri(place);
  const there = await Filesystem.stat(place).catch(() => null);
  if (there?.size) return uri;
  if (src.startsWith('blob:')) await Filesystem.writeFile({ ...place, data: await asBase64(await (await fetch(src)).blob()) });
  else {
    try {
      await FileTransfer.downloadFile({ url: src, path: uri });
    } catch (error) {
      // Half a file must not count as downloaded the next time.
      await Filesystem.deleteFile(place).catch(() => undefined);
      throw error;
    }
  }
  return uri;
}

/** Downloads a document and opens it in whatever app can show it, or offers to pass it on. */
export async function openDocument(id: string, src: string, name: string) {
  const uri = await bring(src, `documents/${id}`, name);
  try {
    await FileViewer.openDocumentFromLocalPath({ path: uri });
  } catch {
    await Share.share({ title: name, files: [uri] }).catch(() => undefined);
  }
}

/** Saves a photo to the phone's gallery. */
export async function savePhoto(src: string, name: string) {
  const path = await bring(src, `photos/${src.replace(/\W+/g, '').slice(-48)}`, /\.jpe?g$/i.test(name) ? name : `${name.replace(/\.\w+$/, '')}.jpg`);
  if (Capacitor.getPlatform() !== 'android') return Media.savePhoto({ path });
  const find = async () => {
    const [{ albums }, { path: root }] = await Promise.all([Media.getAlbums(), Media.getAlbumsPath()]);
    return albums.find(({ name, identifier }) => name === ALBUM && identifier.startsWith(root))?.identifier;
  };
  let album = await find();
  if (!album) {
    await Media.createAlbum({ name: ALBUM }).catch(() => undefined);
    album = (await find()) ?? `${(await Media.getAlbumsPath()).path}/${ALBUM}`;
  }
  return Media.savePhoto({ path, albumIdentifier: album });
}

export const tap = () => Haptics.impact({ style: ImpactStyle.Light });
export const bump = () => Haptics.impact({ style: ImpactStyle.Medium });
export async function shake() {
  await Haptics.impact({ style: ImpactStyle.Heavy });
  setTimeout(() => Haptics.impact({ style: ImpactStyle.Heavy }), 100);
}

/** `denied` is true when the person said no, rather than the phone not finding a place. */
export async function whereAmI(): Promise<{ lat: number; lng: number; accuracy: number } | { denied: boolean }> {
  try {
    const { location, coarseLocation } = await Geolocation.requestPermissions();
    if (location !== 'granted' && coarseLocation !== 'granted') return { denied: true };
    const { coords } = await Geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 20_000, maximumAge: 30_000 });
    return { lat: coords.latitude, lng: coords.longitude, accuracy: coords.accuracy };
  } catch {
    return { denied: false };
  }
}
