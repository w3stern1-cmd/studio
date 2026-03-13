export type Wallet = {
  id: string;
  name: string;
  balance: number;
  goalAmount?: number;
  color: string;
  icon: string; // Icon name or emoji character
  iconType: 'icon' | 'emoji';
  userId: string;
  orderIndex: number;
};

export type TransactionType = 'income' | 'expense';

export type Frequency = 'daily' | 'weekly' | 'biweekly' | 'monthly' | 'one-time';

export type WalletAllocation = {
  walletId: string;
  amount: number;
};

export type Transaction = {
  id: string;
  type: TransactionType;
  amount: number;
  description: string;
  date: string;
  isRecurring: boolean;
  frequency?: Frequency;
  walletAllocations: WalletAllocation[];
  category?: string;
  userId: string;
};

export type UserProfile = {
  id: string;
  appBackgroundColor?: string;
  appTextColor?: 'white' | 'black';
  appAccentColor?: string;
  insightsResetDate?: string;
};
