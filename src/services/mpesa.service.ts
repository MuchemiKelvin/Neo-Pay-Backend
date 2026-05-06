import crypto from 'crypto';
import { env } from '../config/env';
import { B2BRequest, StkPushRequest } from '../types/mpesa';
import { jsonFetch } from '../utils/http';

const toBasicAuth = (key: string, secret: string): string =>
  Buffer.from(`${key}:${secret}`).toString('base64');

const formatTimestamp = (): string => {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}${pad(
    d.getHours()
  )}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
};

const generatePassword = (
  shortcode: string,
  passkey: string,
  timestamp: string
): string => Buffer.from(`${shortcode}${passkey}${timestamp}`).toString('base64');

export const getAccessToken = async (): Promise<string> => {
  const { data } = await jsonFetch(
    `${env.mpesa.baseUrl}/oauth/v1/generate?grant_type=client_credentials`,
    {
      method: 'GET',
      headers: {
        Authorization: `Basic ${toBasicAuth(
          env.mpesa.consumerKey,
          env.mpesa.consumerSecret
        )}`
      }
    }
  );
  return String(data.access_token);
};

export const stkPush = async (req: StkPushRequest): Promise<any> => {
  const token = await getAccessToken();
  const timestamp = formatTimestamp();
  const password = generatePassword(
    env.mpesa.shortcode,
    env.mpesa.passkey,
    timestamp
  );

  const payload = {
    BusinessShortCode: env.mpesa.shortcode,
    Password: password,
    Timestamp: timestamp,
    TransactionType: 'CustomerPayBillOnline',
    Amount: req.amount,
    PartyA: req.phoneNumber,
    PartyB: env.mpesa.shortcode,
    PhoneNumber: req.phoneNumber,
    CallBackURL: env.mpesa.callbackUrl,
    AccountReference: req.accountReference || 'NeoPay',
    TransactionDesc: req.description || 'NeoPay STK Push'
  };

  return jsonFetch(`${env.mpesa.baseUrl}/mpesa/stkpush/v1/processrequest`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(payload)
  });
};

export const b2bTransfer = async (req: B2BRequest): Promise<any> => {
  if (
    !env.mpesa.initiatorName ||
    !env.mpesa.securityCredential ||
    !env.mpesa.b2bResultUrl ||
    !env.mpesa.b2bTimeoutUrl
  ) {
    throw new Error('B2B env is incomplete');
  }

  const token = await getAccessToken();
  const payload = {
    Initiator: env.mpesa.initiatorName,
    SecurityCredential: env.mpesa.securityCredential,
    CommandID: env.mpesa.b2bCommandId,
    SenderIdentifierType: '4',
    RecieverIdentifierType: '4',
    Amount: req.amount,
    PartyA: env.mpesa.shortcode,
    PartyB: req.receiverShortcode || env.mpesa.b2bReceiverShortcode,
    Remarks: req.remarks || 'NeoPay B2B transfer',
    QueueTimeOutURL: env.mpesa.b2bTimeoutUrl,
    ResultURL: env.mpesa.b2bResultUrl,
    AccountReference: req.accountReference || env.mpesa.b2bAccountReference
  };

  return jsonFetch(`${env.mpesa.baseUrl}/mpesa/b2b/v1/paymentrequest`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(payload)
  });
};

// Optional helper that partner backends can use as a deterministic id.
export const createTxUid = (seed: string): string =>
  crypto.createHash('sha256').update(seed).digest('hex').slice(0, 24);

