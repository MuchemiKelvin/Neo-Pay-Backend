# Neo Pay Backend

Standalone M-Pesa backend service you can reuse from multiple other backends.

## What this provides

- M-Pesa OAuth token generation
- STK Push initiation endpoint
- B2B transfer endpoint
- STK/B2B webhook receiver endpoints
- API key protection for business endpoints
- Optional webhook forwarding to your main backend
- HMAC signature headers on forwarded webhooks
- PostgreSQL persistence for transactions and webhook events
- Simple HTTP interface for other apps/backends

## Quick start

1. Install dependencies

```bash
npm install
```

2. Copy env file

```bash
cp .env.example .env
```

3. Fill your Daraja credentials in `.env`
4. Set a strong `NEO_PAY_API_KEY`
5. Set PostgreSQL `DATABASE_URL`
6. (Optional) set webhook forwarding URLs and auth token

7. Generate Prisma client and push schema

```bash
npm run prisma:generate
npm run prisma:push
```

8. Run in development

```bash
npm run dev
```

## API endpoints

- `GET /api/mpesa/health`
- `POST /api/mpesa/token`
- `GET /api/mpesa/transactions?limit=50`
- `GET /api/mpesa/transactions/:txUid`
- `POST /api/mpesa/stk-push`
- `POST /api/mpesa/b2b-transfer`
- `POST /api/mpesa/webhook/stk`
- `POST /api/mpesa/webhook/b2b/result`
- `POST /api/mpesa/webhook/b2b/timeout`

## Security

Protected endpoints require header:

- `x-api-key: <NEO_PAY_API_KEY>`

Protected:

- `POST /api/mpesa/token`
- `GET /api/mpesa/transactions?limit=50`
- `GET /api/mpesa/transactions/:txUid`
- `POST /api/mpesa/stk-push`
- `POST /api/mpesa/b2b-transfer`

Webhook endpoints remain open for M-Pesa callbacks.

## Webhook signature verification

Forwarded webhooks include:

- `x-neopay-timestamp`: unix timestamp seconds
- `x-neopay-signature`: `sha256=<hmac>`

HMAC payload format:

- `${timestamp}.${rawJsonBody}`

Use `WEBHOOK_SIGNING_SECRET` in both Neo Pay and your target backend verifier.

## Database tables (PostgreSQL via Prisma)

- `PaymentTransaction` for STK/B2B request audit
- `WebhookEvent` for incoming callback + forward result audit

## Example STK Push request

`POST /api/mpesa/stk-push`

```json
{
  "amount": 100,
  "phoneNumber": "2547XXXXXXXX",
  "accountReference": "ORDER-1001",
  "description": "Top up"
}
```

## Using from other backends

Any backend can call this service over HTTP and keep business logic separate.

Example:

- Your main backend creates an order.
- It calls `neo-pay-backend` `/api/mpesa/stk-push`.
- Neo Pay backend handles Daraja interaction.
- Webhook payloads can be forwarded automatically by setting:
  - `WEBHOOK_FORWARD_STK_URL`
  - `WEBHOOK_FORWARD_B2B_RESULT_URL`
  - `WEBHOOK_FORWARD_B2B_TIMEOUT_URL`
  - `WEBHOOK_FORWARD_AUTH_TOKEN` (optional bearer token)

