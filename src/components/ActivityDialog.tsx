import React, { useEffect, useState } from 'react';
import { useNow } from '../hooks/useNow';
import { loadActivity } from '../services/timeline';
import type { Activity } from '../types';
import { formatListTime } from '../utils';
import Avatar from './Avatar';
import Dialog from './Dialog';

const ActivityDialog: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const now = useNow();
  const [items, setItems] = useState<Activity[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    loadActivity().then(setItems, () => setFailed(true));
  }, []);

  return (
    <Dialog title="Activity" onClose={onClose}>
      <ul className="-mx-2 h-80 max-h-[55vh] overflow-y-auto">
        {items?.map((item) => (
          <li key={`${item.kind}${item.postId}${item.author.id}${item.at.getTime()}`} className="flex items-start gap-3 p-2">
            <Avatar name={item.author.displayName} photoURL={item.author.photoURL} className="h-10 w-10 text-sm" />
            <p className="min-w-0 flex-1 text-[0.9375rem] leading-snug">
              <span className="font-semibold">{item.author.displayName}</span>{' '}
              {item.kind === 'like' ? 'liked your post' : `commented: ${item.text}`}
              {item.postText && <span className="block truncate text-sm text-muted">{item.postText}</span>}
            </p>
            <span className="shrink-0 text-[0.8125rem] text-muted">{formatListTime(item.at, now)}</span>
          </li>
        ))}
        {(failed || items?.length === 0) && (
          <li className="px-6 py-12 text-center text-muted">
            {failed ? 'Activity didn’t load. Close this and try again.' : 'Likes and comments on your posts show up here.'}
          </li>
        )}
      </ul>
    </Dialog>
  );
};

export default ActivityDialog;
