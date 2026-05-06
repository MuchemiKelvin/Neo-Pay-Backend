import dotenv from 'dotenv';

dotenv.config();

const getEnv = (key: string, required = true, fallback = ''): string => {
  const value = process.env[key] ?? fallback;
  if (required && !String(value).trim()) {
    throw new Error(`Missing required env: ${key}`);
  }
  return String(value);
};

export const env = {
  port: Number(getEnv('PORT', false, '4100')),
  nodeEnv: getEnv('NODE_ENV', false, 'development'),
  allowedOrigins: getEnv('ALLOWED_ORIGINS', false, '*'),
  apiKey: getEnv('NEO_PAY_API_KEY'),
  webhookSigningSecret: getEnv('WEBHOOK_SIGNING_SECRET'),
  databaseUrl: getEnv(
    'DATABASE_URL',
    false,
    'postgresql://postgres:postgres@localhost:5432/neopay_db?schema=public'
  ),
  webhookForward: {
    stkUrl: getEnv('WEBHOOK_FORWARD_STK_URL', false, ''),
    b2bResultUrl: getEnv('WEBHOOK_FORWARD_B2B_RESULT_URL', false, ''),
    b2bTimeoutUrl: getEnv('WEBHOOK_FORWARD_B2B_TIMEOUT_URL', false, ''),
    authToken: getEnv('WEBHOOK_FORWARD_AUTH_TOKEN', false, ''),
    timeoutMs: Number(getEnv('WEBHOOK_FORWARD_TIMEOUT_MS', false, '8000'))
  },
  mpesa: {
    baseUrl: getEnv('MPESA_BASE_URL', false, 'https://sandbox.safaricom.co.ke'),
    consumerKey: getEnv('MPESA_CONSUMER_KEY'),
    consumerSecret: getEnv('MPESA_CONSUMER_SECRET'),
    shortcode: getEnv('MPESA_SHORTCODE'),
    passkey: getEnv('MPESA_PASSKEY'),
    callbackUrl: getEnv('MPESA_CALLBACK_URL'),
    initiatorName: getEnv('MPESA_INITIATOR_NAME', false, ''),
    securityCredential: getEnv('MPESA_SECURITY_CREDENTIAL', false, ''),
    b2bCommandId: getEnv('MPESA_B2B_COMMAND_ID', false, 'BusinessPayBill'),
    b2bReceiverShortcode: getEnv('MPESA_B2B_RECEIVER_SHORTCODE', false, '247247'),
    b2bAccountReference: getEnv('MPESA_B2B_ACCOUNT_REFERENCE', false, '925759'),
    b2bResultUrl: getEnv('MPESA_B2B_RESULT_URL', false, ''),
    b2bTimeoutUrl: getEnv('MPESA_B2B_TIMEOUT_URL', false, '')
  }
};

