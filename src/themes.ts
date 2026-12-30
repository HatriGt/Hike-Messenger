/** Chat themes. Each one is a whole scene: see ThemeScene.tsx for the drawings and themes.css for the colours. */
export const THEMES = [
  { name: 'sky', label: 'Hike Sky', mood: 'Light and airy' },
  { name: 'love', label: 'Sweetheart', mood: 'For your someone' },
  { name: 'sunset', label: 'Goa Sunset', mood: 'Beach, no plans' },
  { name: 'midnight', label: 'Starry Night', mood: 'Late-night talks', night: true },
  { name: 'monsoon', label: 'Monsoon', mood: 'Rain and pakoras' },
  { name: 'festive', label: 'Festival Lights', mood: 'Diyas aglow', night: true },
  { name: 'ocean', label: 'Deep Sea', mood: 'Calm under water' },
  { name: 'arcade', label: 'Arcade', mood: 'Neon nights', night: true },
  { name: 'forest', label: 'Pine Forest', mood: 'Misty and quiet' },
  { name: 'snow', label: 'First Snow', mood: 'Bundle up' },
  { name: 'mint', label: 'Mint Garden', mood: 'Fresh and leafy' },
  { name: 'grape', label: 'Grape Soda', mood: 'Fizzy fun' },
  { name: 'chai', label: 'Chai Tapri', mood: 'One more cutting' },
  { name: 'kites', label: 'Kite Day', mood: 'Kai po che!' },
  { name: 'campfire', label: 'Campfire', mood: 'Stories till late', night: true },
  { name: 'holi', label: 'Holi', mood: 'Bura na mano' },
  { name: 'train', label: 'Hill Train', mood: 'Window seat' },
  { name: 'space', label: 'Outer Space', mood: 'Over the moon', night: true },
  { name: 'desert', label: 'Desert Dunes', mood: 'Golden hour' },
  { name: 'blossom', label: 'Cherry Blossom', mood: 'Spring is here' },
  { name: 'aurora', label: 'Northern Lights', mood: 'Look up', night: true },
] as const satisfies readonly { name: string; label: string; mood: string; night?: boolean }[];

export type ThemeName = (typeof THEMES)[number]['name'];

/** These scenes are dark even when the app is light. */
export const isNight = (theme: ThemeName) => THEMES.some((other) => other.name === theme && 'night' in other);
