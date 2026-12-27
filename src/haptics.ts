import { isApp } from './phone/is';

/** iPhones ignore the browser's way of vibrating, so the apps ask the phone itself. */
const buzz = (name: 'tap' | 'bump' | 'shake', pattern: number | number[]) => () => {
  if (isApp) import('./phone/device').then((device) => device[name]()).catch(() => undefined);
  else navigator.vibrate?.(pattern);
};
export const tap = buzz('tap', 12);
export const bump = buzz('bump', 25);
export const shake = buzz('shake', [60, 40, 60]);
