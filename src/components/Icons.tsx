import React from 'react';

type IconProps = React.SVGProps<SVGSVGElement> & { size?: number };
const Icon: React.FC<IconProps> = ({ size = 25, children, ...rest }) => (
  <svg width={size} height={size} viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden {...rest}>
    {children}
  </svg>
);

/** The "hi" from the Hike logo, without its circle. */
export const HiMark: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 44 40" className={className} role="img" aria-label="Hike" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 5v28M5 22c0-5 3-8 7-8s7 3 7 8v5c0 5 3 8 7.500 8s7.500-3 7.500-8V16" />
    <circle cx="34" cy="6" r="3.700" fill="currentColor" stroke="none" />
  </svg>
);

/** A smiling sticker with one corner peeling off. */
export const StickerFace: React.FC<{ size?: number }> = ({ size }) => (
  <Icon size={size}>
    <path d="M24.500 14.500V10A6.500 6.500 0 0 0 18 3.500h-8A6.500 6.500 0 0 0 3.500 10v8a6.500 6.500 0 0 0 6.500 6.500h4.500" />
    <path d="M14.500 24.500c1.200 0 2.100-.4 3-1.300l5.700-5.700c.9-.9 1.300-1.800 1.300-3h-4.500a5.500 5.500 0 0 0-5.500 5.500Z" fill="currentColor" fillOpacity=".18" />
    <path d="M10 10v.8M18 10v.8" strokeWidth="2.600" />
    <path d="M9.200 15c.8 1.300 1.900 2.100 3.300 2.400" />
  </Icon>
);

/** Tab icons fill in when their tab is open. */
interface TabIconProps {
  active: boolean;
}
export const TimelineIcon: React.FC<TabIconProps> = ({ active }) => (
  <Icon>
    <rect x="4" y="4" width="20" height="20" rx="5" fill={active ? 'currentColor' : 'none'} />
    <path d="M4 12h20" stroke={active ? 'var(--surface)' : 'currentColor'} />
    <path d="M8 8h.1M12 8h7" stroke={active ? 'var(--surface)' : 'currentColor'} />
  </Icon>
);
export const ChatsIcon: React.FC<TabIconProps> = ({ active }) => (
  <Icon>
    <path d="M14 4c6 0 10.500 3.800 10.500 9S20 22 14 22c-1.300 0-2.500-.2-3.600-.5L5.500 24l.9-4.400C4.600 18 3.500 15.700 3.500 13 3.500 7.800 8 4 14 4Z" fill={active ? 'currentColor' : 'none'} />
    <path d="M9.500 11h9M9.500 15h6" stroke={active ? 'var(--surface)' : 'currentColor'} />
  </Icon>
);
export const StickersIcon: React.FC<TabIconProps> = ({ active }) => (
  <Icon>
    <rect x="3.500" y="3.500" width="21" height="21" rx="9" fill={active ? 'currentColor' : 'none'} />
    <g stroke={active ? 'var(--surface)' : 'currentColor'}>
      <path d="M10.500 10v1M17.500 10v1" />
      <path d="M9 15h10c0 3-2 5-5 5s-5-2-5-5Z" fill={active ? 'var(--surface)' : 'none'} />
    </g>
  </Icon>
);
