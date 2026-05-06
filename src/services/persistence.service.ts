import { TransactionKind, TransactionStatus, WebhookKind } from '@prisma/client';
import { prisma } from '../lib/prisma';

interface TransactionInput {
  txUid: string;
  kind: TransactionKind;
  amount: number;
  phoneNumber?: string;
  accountReference?: string;
  description?: string;
  receiverShortcode?: string;
  remarks?: string;
}

export const saveTransactionInitiated = async (
  input: TransactionInput,
  providerStatus?: number,
  providerResponse?: unknown
) => {
  return prisma.paymentTransaction.create({
    data: {
      ...input,
      status: TransactionStatus.INITIATED,
      providerStatus,
      providerResponse: providerResponse as any
    }
  });
};

export const saveTransactionFailed = async (
  input: TransactionInput,
  errorMessage: string
) => {
  return prisma.paymentTransaction.create({
    data: {
      ...input,
      status: TransactionStatus.FAILED,
      errorMessage
    }
  });
};

export const saveWebhookEvent = async (data: {
  kind: WebhookKind;
  payload: unknown;
  forwarded: boolean;
  forwardTarget?: string;
  forwardStatus?: number;
  forwardError?: string;
}) => {
  return prisma.webhookEvent.create({
    data: {
      kind: data.kind,
      payload: data.payload as any,
      forwarded: data.forwarded,
      forwardTarget: data.forwardTarget,
      forwardStatus: data.forwardStatus,
      forwardError: data.forwardError
    }
  });
};

export const listTransactions = async (limit = 50) => {
  return prisma.paymentTransaction.findMany({
    orderBy: { createdAt: 'desc' },
    take: limit
  });
};

export const getTransactionByTxUid = async (txUid: string) => {
  return prisma.paymentTransaction.findUnique({
    where: { txUid }
  });
};

