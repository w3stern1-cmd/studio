'use server';
/**
 * @fileOverview This file implements a Genkit flow for suggesting transaction categories
 * and wallet allocations based on a transaction description and historical data.
 *
 * - suggestTransactionDetails - The main function to call for AI-driven transaction detail suggestions.
 * - SuggestTransactionDetailsInput - The input type for the suggestTransactionDetails function.
 * - SuggestTransactionDetailsOutput - The return type for the suggestTransactionDetails function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const SuggestTransactionDetailsInputSchema = z.object({
  transactionDescription: z
    .string()
    .describe('A detailed description of the new financial transaction.'),
  availableCategories: z
    .array(z.string())
    .describe('A list of available categories to choose from for categorization.'),
  availableWallets: z
    .array(z.string())
    .describe('A list of available wallet names for fund allocation.'),
  historicalTransactions: z
    .array(
      z.object({
        description: z.string(),
        category: z.string(),
        walletAllocations: z.array(
          z.object({
            walletName: z.string(),
            amount: z.number(),
          })
        ),
      })
    )
    .optional()
    .describe(
      'Optional: An array of previous transaction data including descriptions, categories, and wallet allocations to learn from.'
    ),
});
export type SuggestTransactionDetailsInput = z.infer<
  typeof SuggestTransactionDetailsInputSchema
>;

const SuggestTransactionDetailsOutputSchema = z.object({
  suggestedCategory: z
    .string()
    .describe('The AI-suggested category for the transaction.'),
  suggestedWalletAllocations: z
    .array(
      z.object({
        walletName: z.string().describe('The name of the wallet.'),
        amountPercentage: z
          .number()
          .min(0)
          .max(100)
          .describe('The percentage of the transaction amount to be allocated to this wallet. Sums to 100 across all allocations.'),
      })
    )
    .describe('AI-suggested allocation of the transaction amount across wallets, as percentages.'),
});
export type SuggestTransactionDetailsOutput = z.infer<
  typeof SuggestTransactionDetailsOutputSchema
>;

export async function suggestTransactionDetails(
  input: SuggestTransactionDetailsInput
): Promise<SuggestTransactionDetailsOutput> {
  return suggestTransactionDetailsFlow(input);
}

const suggestTransactionDetailsPrompt = ai.definePrompt({
  name: 'suggestTransactionDetailsPrompt',
  input: { schema: SuggestTransactionDetailsInputSchema },
  output: { schema: SuggestTransactionDetailsOutputSchema },
  prompt: `You are an AI assistant specialized in personal finance. Your task is to suggest a category and wallet allocations for a new financial transaction based on its description, provided historical data, and available options.

Available Categories: {{json availableCategories}}
Available Wallets: {{json availableWallets}}

{{#if historicalTransactions}}
Historical Transaction Patterns:
{{#each historicalTransactions}}
- Description: {{{this.description}}}, Category: {{{this.category}}}, Wallets: {{#each this.walletAllocations}}{{{this.walletName}}}: {{{this.amount}}} {{/each}}
{{/each}}
{{/if}}

New Transaction Description: {{{transactionDescription}}}

Based on the above, suggest the most fitting category from 'Available Categories' and how the transaction amount should be allocated among the 'Available Wallets' as percentages. The sum of 'amountPercentage' in 'suggestedWalletAllocations' should always be 100. If you cannot confidently determine a specific category or allocation, provide a reasonable default or a generic one from the provided lists.

Output only a JSON object matching the 'SuggestTransactionDetailsOutputSchema'.`,
});

const suggestTransactionDetailsFlow = ai.defineFlow(
  {
    name: 'suggestTransactionDetailsFlow',
    inputSchema: SuggestTransactionDetailsInputSchema,
    outputSchema: SuggestTransactionDetailsOutputSchema,
  },
  async (input) => {
    const { output } = await suggestTransactionDetailsPrompt(input);
    return output!;
  }
);
