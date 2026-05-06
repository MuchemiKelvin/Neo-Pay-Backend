import { Router, Request, Response } from 'express';
import { WebhookKind } from '@prisma/client';
import { b2bTransfer, createTxUid, getAccessToken, stkPush } from '../services/mpesa.service';
import { requireApiKey } from '../middleware/apiKey';
import { forwardWebhook } from '../services/webhook-forwarder.service';
import {
  getTransactionByTxUid,
  listTransactions,
  saveTransactionFailed,
  saveTransactionInitiated,
  saveWebhookEvent
} from '../services/persistence.service';

const router = Router();

router.get('/health', (_req: Request, res: Response) => {
  res.json({ success: true, service: 'neo-pay-backend', status: 'ok' });
});

router.post('/token', requireApiKey, async (_req: Request, res: Response) => {
  try {
    const token = await getAccessToken();
    res.json({ success: true, token });
  } catch (error) {
    res.status(500).json({ success: false, message: (error as Error).message });
  }
});

router.get('/transactions', requireApiKey, async (req: Request, res: Response) => {
  try {
    const rawLimit = Number(req.query.limit ?? 50);
    const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(rawLimit, 1), 200) : 50;
    const data = await listTransactions(limit);
    return res.json({ success: true, count: data.length, data });
  } catch (error) {
    return res.status(500).json({ success: false, message: (error as Error).message });
  }
});

router.get('/transactions/:txUid', requireApiKey, async (req: Request, res: Response) => {
  try {
    const { txUid } = req.params;
    const record = await getTransactionByTxUid(txUid);
    if (!record) {
      return res.status(404).json({ success: false, message: 'Transaction not found' });
    }
    return res.json({ success: true, data: record });
  } catch (error) {
    return res.status(500).json({ success: false, message: (error as Error).message });
  }
});

router.post('/stk-push', requireApiKey, async (req: Request, res: Response) => {
  let txUid = '';
  try {
    const { amount, phoneNumber, accountReference, description } = req.body || {};
    if (typeof amount !== 'number' || !phoneNumber) {
      return res
        .status(400)
        .json({ success: false, message: 'amount (number) and phoneNumber are required' });
    }

    txUid = createTxUid(`${phoneNumber}:${amount}:${Date.now()}`);
    const result = await stkPush({ amount, phoneNumber, accountReference, description });
    await saveTransactionInitiated(
      {
        txUid,
        kind: 'STK_PUSH',
        amount,
        phoneNumber,
        accountReference,
        description
      },
      result.status,
      result.data
    );

    return res.status(201).json({
      success: true,
      txUid,
      message: 'STK push initiated',
      data: result
    });
  } catch (error) {
    const { amount, phoneNumber, accountReference, description } = req.body || {};
    if (txUid && typeof amount === 'number') {
      await saveTransactionFailed(
        {
          txUid,
          kind: 'STK_PUSH',
          amount,
          phoneNumber,
          accountReference,
          description
        },
        (error as Error).message
      );
    }
    return res.status(500).json({ success: false, message: (error as Error).message });
  }
});

router.post('/b2b-transfer', requireApiKey, async (req: Request, res: Response) => {
  let txUid = '';
  try {
    const { amount, receiverShortcode, accountReference, remarks } = req.body || {};
    if (typeof amount !== 'number') {
      return res.status(400).json({ success: false, message: 'amount (number) is required' });
    }

    txUid = createTxUid(`${receiverShortcode || 'default'}:${amount}:${Date.now()}`);
    const result = await b2bTransfer({ amount, receiverShortcode, accountReference, remarks });
    await saveTransactionInitiated(
      {
        txUid,
        kind: 'B2B_TRANSFER',
        amount,
        receiverShortcode,
        accountReference,
        remarks
      },
      result.status,
      result.data
    );
    return res.status(201).json({ success: true, message: 'B2B request submitted', data: result });
  } catch (error) {
    const { amount, receiverShortcode, accountReference, remarks } = req.body || {};
    if (txUid && typeof amount === 'number') {
      await saveTransactionFailed(
        {
          txUid,
          kind: 'B2B_TRANSFER',
          amount,
          receiverShortcode,
          accountReference,
          remarks
        },
        (error as Error).message
      );
    }
    return res.status(500).json({ success: false, message: (error as Error).message });
  }
});

router.post('/webhook/stk', async (req: Request, res: Response) => {
  const forward = await forwardWebhook('stk', req.body);
  await saveWebhookEvent({
    kind: WebhookKind.STK,
    payload: req.body,
    forwarded: forward.forwarded,
    forwardTarget: forward.target,
    forwardStatus: forward.status,
    forwardError: forward.error
  });
  return res.json({
    success: true,
    message: 'STK webhook received',
    forwarding: forward,
    data: req.body
  });
});

router.post('/webhook/b2b/result', async (req: Request, res: Response) => {
  const forward = await forwardWebhook('b2bResult', req.body);
  await saveWebhookEvent({
    kind: WebhookKind.B2B_RESULT,
    payload: req.body,
    forwarded: forward.forwarded,
    forwardTarget: forward.target,
    forwardStatus: forward.status,
    forwardError: forward.error
  });
  return res.json({
    success: true,
    message: 'B2B result webhook received',
    forwarding: forward,
    data: req.body
  });
});

router.post('/webhook/b2b/timeout', async (req: Request, res: Response) => {
  const forward = await forwardWebhook('b2bTimeout', req.body);
  await saveWebhookEvent({
    kind: WebhookKind.B2B_TIMEOUT,
    payload: req.body,
    forwarded: forward.forwarded,
    forwardTarget: forward.target,
    forwardStatus: forward.status,
    forwardError: forward.error
  });
  return res.json({
    success: true,
    message: 'B2B timeout webhook received',
    forwarding: forward,
    data: req.body
  });
});

export default router;

