import React from 'react';
import { MapPin } from 'lucide-react';
import type { Place } from '../place';

const ZOOM = 16;
/** Drawn a little smaller than they are, so that they look sharp on phones. */
const TILE = 200;
/** Half of the largest space a map gets here. */
const REACH = { x: 190, y: 110 };

/** A still map with a pin in the middle. */
const MapView: React.FC<{ place: Place; className?: string }> = ({ place, className = '' }) => {
  const across = 2 ** ZOOM;
  const angle = (Math.min(85, Math.max(-85, place.lat)) * Math.PI) / 180;
  const x = ((place.lng + 180) / 360) * across;
  const y = ((1 - Math.asinh(Math.tan(angle)) / Math.PI) / 2) * across;
  const tiles = [];
  for (let column = Math.floor(x - REACH.x / TILE); column <= x + REACH.x / TILE; column++) {
    for (let row = Math.floor(y - REACH.y / TILE); row <= y + REACH.y / TILE; row++) {
      if (row >= 0 && row < across) tiles.push({ column, row });
    }
  }
  return (
    <span className={`map relative block overflow-hidden ${className}`}>
      <span className="map-tiles absolute left-1/2 top-1/2 block">
        {tiles.map(({ column, row }) => (
          <img
            key={`${column} ${row}`}
            src={`https://tile.openstreetmap.org/${ZOOM}/${((column % across) + across) % across}/${row}.png`}
            alt=""
            decoding="async"
            draggable={false}
            // The map's rules ask for the site's address.
            referrerPolicy="origin"
            onError={(e) => (e.currentTarget.style.visibility = 'hidden')}
            className="absolute max-w-none"
            style={{ width: TILE, height: TILE, left: Math.round((column - x) * TILE), top: Math.round((row - y) * TILE) }}
          />
        ))}
      </span>
      <MapPin size={38} strokeWidth={1.5} aria-hidden className="map-pin absolute left-1/2 top-1/2" />
      <span className="absolute bottom-0 right-0 rounded-tl-md bg-white/80 px-1 text-[0.625rem] leading-4 text-[#333]">© OpenStreetMap</span>
    </span>
  );
};

export default MapView;
