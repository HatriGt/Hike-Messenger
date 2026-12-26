import React from 'react';
import { Check, CheckCheck, Clock } from 'lucide-react';
import type { Status } from '../types';

const LABELS: Record<Status, string> = { pending: 'Sending', sent: 'Sent', delivered: 'Delivered', read: 'Read' };

/** Clock: sending. One tick: sent. Two ticks: delivered. Two ticks and "R": read. */
const MessageStatus: React.FC<{ status: Status; className?: string }> = ({ status, className = '' }) => {
  const Icon = status === 'pending' ? Clock : status === 'sent' ? Check : CheckCheck;
  return (
    <span role="img" aria-label={LABELS[status]} title={LABELS[status]} className={`inline-flex shrink-0 items-center ${className}`}>
      <Icon size={status === 'pending' ? 12 : 15} />
      {status === 'read' && <span className="ml-0.5 text-[0.785rem] font-bold">R</span>}
    </span>
  );
};

export default MessageStatus;
