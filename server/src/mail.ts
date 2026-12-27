import { createTransport } from 'nodemailer';
import type { Config } from './config.ts';

export type SendMail = (to: string, subject: string, text: string) => Promise<unknown>;

export function createMailer(config: Config): SendMail | null {
  if (!config.smtpUrl) return null;
  const transport = createTransport(config.smtpUrl);
  return (to, subject, text) => transport.sendMail({ from: config.mailFrom, to, subject, text });
}
