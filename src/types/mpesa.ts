export interface StkPushRequest {
  amount: number;
  phoneNumber: string;
  accountReference?: string;
  description?: string;
}

export interface B2BRequest {
  amount: number;
  receiverShortcode?: string;
  accountReference?: string;
  remarks?: string;
}

