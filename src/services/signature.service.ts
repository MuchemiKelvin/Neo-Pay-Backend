import crypto from 'crypto';
import { env } from '../config/env';

export const createForwardSignature = (payload: unknown, timestamp: string): string => {
  const body = JSON.stringify(payload);
  const raw = `${timestamp}.${body}`;
  const digest = crypto
    .createHmac('sha256', env.webhookSigningSecret)
    .update(raw)
    .digest('hex');
  return `sha256=${digest}`;
};

