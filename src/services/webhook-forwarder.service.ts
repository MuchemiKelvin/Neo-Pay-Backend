import { env } from '../config/env';
import { createForwardSignature } from './signature.service';

type WebhookKind = 'stk' | 'b2bResult' | 'b2bTimeout';

const getForwardUrl = (kind: WebhookKind): string => {
  if (kind === 'stk') return env.webhookForward.stkUrl;
  if (kind === 'b2bResult') return env.webhookForward.b2bResultUrl;
  return env.webhookForward.b2bTimeoutUrl;
};

export const forwardWebhook = async (
  kind: WebhookKind,
  payload: unknown
): Promise<{ forwarded: boolean; target: string; status?: number; error?: string }> => {
  const target = getForwardUrl(kind);
  if (!target) {
    return { forwarded: false, target: '' };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), env.webhookForward.timeoutMs);

  try {
    const timestamp = String(Math.floor(Date.now() / 1000));
    const signature = createForwardSignature(payload, timestamp);
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'x-neopay-timestamp': timestamp,
      'x-neopay-signature': signature
    };

    if (env.webhookForward.authToken) {
      headers.Authorization = `Bearer ${env.webhookForward.authToken}`;
    }

    const response = await fetch(target, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
      signal: controller.signal
    });

    return {
      forwarded: response.ok,
      target,
      status: response.status
    };
  } catch (error) {
    return {
      forwarded: false,
      target,
      error: (error as Error).message
    };
  } finally {
    clearTimeout(timer);
  }
};

