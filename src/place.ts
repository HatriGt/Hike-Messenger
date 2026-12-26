export interface Place {
  lat: number;
  lng: number;
}
export function readPlace(text: string): Place | null {
  const [lat, lng] = text.split(',').map(Number);
  return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;
}
export const mapLink = ({ lat, lng }: Place) => `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
