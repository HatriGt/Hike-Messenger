import React, { useCallback, useEffect, useState } from 'react';
import { isApp } from '../phone/is';
import type { Place } from '../place';
import Dialog from './Dialog';
import MapView from './MapView';

interface SendLocationProps {
  name: string;
  onSend: (text: string) => void;
  onClose: () => void;
}

/** Asks the device where it is, and shows that before anything is sent. */
const SendLocation: React.FC<SendLocationProps> = ({ name, onSend, onClose }) => {
  const [found, setFound] = useState<(Place & { accuracy: number }) | null>(null);
  const [problem, setProblem] = useState('');

  const look = useCallback(async () => {
    setProblem('');
    if (isApp) {
      const answer = await (await import('../phone/device')).whereAmI();
      if ('lat' in answer) setFound(answer);
      else setProblem(answer.denied ? 'Hike isn’t allowed to see your location. Allow it in your phone’s settings, then try again.' : 'Your location wasn’t found. Check that location is on, then try again.');
      return;
    }
    if (!navigator.geolocation) return setProblem('This browser can’t tell where you are.');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => setFound({ lat: coords.latitude, lng: coords.longitude, accuracy: coords.accuracy }),
      ({ code }) => setProblem(code === 1 ? 'Hike isn’t allowed to see your location. Allow it in your browser’s settings for this site, then try again.' : 'Your location wasn’t found. Check that location is on, then try again.'),
      { enableHighAccuracy: true, timeout: 20_000, maximumAge: 30_000 }
    );
  }, []);
  useEffect(() => {
    look();
  }, [look]);

  return (
    <Dialog title="Send location" onClose={onClose}>
      {found ? (
        <>
          <MapView place={found} className="fade-in h-44 rounded-2xl" />
          <p className="pt-3 text-sm text-muted">Accurate to about {found.accuracy < 1000 ? `${Math.max(1, Math.round(found.accuracy))} m` : `${Math.round(found.accuracy / 1000)} km`}</p>
        </>
      ) : (
        <div className="flex h-44 items-center justify-center rounded-2xl bg-soft px-6 text-center text-sm text-muted">
          {problem ? <p role="alert">{problem}</p> : <p role="status">Finding where you are…</p>}
        </div>
      )}
      <button
        type="button"
        disabled={!found && !problem}
        onClick={() => {
          if (!found) return look();
          onSend(`${found.lat.toFixed(6)},${found.lng.toFixed(6)}`);
          onClose();
        }}
        className="primary-button mt-4 w-full"
      >
        {problem ? 'Try again' : `Send to ${name}`}
      </button>
    </Dialog>
  );
};

export default SendLocation;
