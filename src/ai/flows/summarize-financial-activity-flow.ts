'use server';
/**
 * @fileOverview A Genkit flow for generating an AI-powered summary of financial activity.
 *
 * - summarizeFinancialActivity - A function that handles the financial summary generation process.
 * - SummarizeFinancialActivityInput - The input type for the summarizeFinancialActivity function.
 * - SummarizeFinancialActivityOutput - The return type for the summarizeFinancialActivity function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const SummarizeFinancialActivityInputSchema = z.object({
  startDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format')
    .describe('The start date for the financial summary period (YYYY-MM-DD).'),
  endDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format')
    .describe('The end date for the financial summary period (YYYY-MM-DD).'),
  wallets: z
    .array(
      z.object({
        id: z.string().describe('Unique identifier for the wallet.'),
        name: z.string().describe('Name of the wallet.'),
        balance: z.number().describe('Current balance of the wallet.'),
        goalAmount: z.number().optional().describe('Optional financial goal for the wallet.'),
      })
    )
    .describe('List of user wallets with their current balances and goals.'),
  transactions: z
    .array(
      z.object({
        id: z.string().describe('Unique identifier for the transaction.'),
        type: z.enum(['income', 'expense']).describe('Type of transaction (income or expense).'),
        amount: z.number().describe('Amount of the transaction.'),
        description: z.string().describe('Description of the transaction.'),
        date: z
          .string()
          .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format')
          .describe('Date of the transaction (YYYY-MM-DD).'),
        walletAllocations: z
          .array(z.object({ walletId: z.string(), amount: z.number() }))
          .describe('Allocation of this transaction across one or more wallets.'),
      })
    )
    .describe('List of transactions within the specified period.'),
});
export type SummarizeFinancialActivityInput = z.infer<typeof SummarizeFinancialActivityInputSchema>;

const SummarizeFinancialActivityOutputSchema = z.object({
  summary: z.string().describe('A concise natural language summary of financial activity for the period.'),
  totalIncome: z.number().describe('Total income recorded during the period.'),
  totalExpenses: z.number().describe('Total expenses recorded during the period.'),
  netChange: z.number().describe('The net change in funds (total income - total expenses).'),
  keyTrends: z.array(z.string()).describe('A list of key financial trends or observations, e.g., "Increased spending on dining out." or "Significant income from freelancing."'),
  incomeDistributionByWallet: z.array(z.object({
    walletName: z.string(),
    amount: z.number(),
  })).describe('Distribution of income across different wallets.'),
  expenseDistributionByWallet: z.array(z.object({
    walletName: z.string(),
    amount: z.number(),
  })).describe('Distribution of expenses across different wallets.'),
  goalProgress: z.array(z.object({
    walletName: z.string(),
    currentBalance: z.number(),
    goalAmount: z.number(),
    progressPercentage: z.number(),
    status: z.string(),
  })).describe('Progress update for each wallet with a defined financial goal.'),
});
export type SummarizeFinancialActivityOutput = z.infer<typeof SummarizeFinancialActivityOutputSchema>;

export async function summarizeFinancialActivity(input: SummarizeFinancialActivityInput): Promise<SummarizeFinancialActivityOutput> {
  return summarizeFinancialActivityFlow(input);
}

const summarizeFinancialActivityPrompt = ai.definePrompt({
  name: 'summarizeFinancialActivityPrompt',
  input: { schema: SummarizeFinancialActivityInputSchema },
  output: { schema: SummarizeFinancialActivityOutputSchema },
  prompt: `You are an AI financial analyst. Your task is to provide a concise, natural language summary of the user's financial activity for the period from {{startDate}} to {{endDate}}.
Highlight key trends, analyze income and expense distribution across wallets, and report on progress towards any defined wallet goals.

Here is the financial data:

Wallets:
{{#each wallets}}
- Name: {{{this.name}}}, Current Balance: €{{{this.balance}}}{{#if this.goalAmount}}, Goal: €{{{this.goalAmount}}}{{/if}}
{{/each}}

Transactions (from {{startDate}} to {{endDate}}):
{{#each transactions}}
- Date: {{{this.date}}}, Type: {{{this.type}}}, Amount: €{{{this.amount}}}, Description: {{{this.description}}},
  Allocated to: {{#each this.walletAllocations}} Wallet ID: {{{this.walletId}}}, Amount: €{{{this.amount}}}{{/each}}
{{/each}}

Based on this data, generate a summary including:
1. A concise natural language summary of the financial activity.
2. Total income for the period.
3. Total expenses for the period.
4. Net change in funds (income - expenses).
5. A list of 2-4 key financial trends or observations.
6. Income distribution by wallet (wallet name and total income amount for that wallet).
7. Expense distribution by wallet (wallet name and total expense amount for that wallet).
8. Progress for each wallet with a goal, including current balance, goal amount, percentage achieved, and a brief status (e.g., "on track," "needs attention").

Ensure the output strictly adheres to the JSON schema provided.
`,
});

const summarizeFinancialActivityFlow = ai.defineFlow(
  {
    name: 'summarizeFinancialActivityFlow',
    inputSchema: SummarizeFinancialActivityInputSchema,
    outputSchema: SummarizeFinancialActivityOutputSchema,
  },
  async (input) => {
    const { output } = await summarizeFinancialActivityPrompt(input);
    return output!;
  }
);
