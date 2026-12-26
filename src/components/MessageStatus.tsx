import React from 'react';
import { Check, CheckCheck, Clock } from 'lucide-react';
import type { Message } from '../types';

/** Clock: sending. One tick: sent. Two ticks: delivered. Two ticks and "R": read. */
const MessageStatus: React.FC<{ message: Message; className?: string }> = ({ message, className = '' }) => {
  const label = message.pending
    ? 'Sending'
    : message.read
      ? 'Read'
      : message.delivered
        ? 'Delivered'
        : 'Sent';
  const Icon = message.pending ? Clock : message.read || message.delivered ? CheckCheck : Check;
  return (
    <span role="img" aria-label={label} title={label} className={`inline-flex shrink-0 items-center ${className}`}>
      <Icon size={message.pending ? 12 : 15} />
      {message.read && !message.pending && <span className="ml-0.5 text-[0.785rem] font-bold">R</span>}
    </span>
  );
};

export default MessageStatus;
