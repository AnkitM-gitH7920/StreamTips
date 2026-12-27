import { randomUUID } from "node:crypto";

export const mockBankVerification = async (payload) => {
     const { bank_account } = payload.fund_account;

     // Simulate network delay
     await new Promise((resolve) => setTimeout(resolve, 1500));

     // Simulate invalid account
     const isValid = !bank_account.account_number.endsWith("000");

     return {
          data: {
               id: `fav_mock_${randomUUID()}`,
               entity: "fund_account.validation",
               status: "completed",

               validation_results: {
                    account_status: isValid ? "active" : "invalid",
                    registered_name: isValid ? bank_account.name : null,
                    name_match_score: isValid ? 100 : null,
               },

               fund_account: {
                    id: `fa_mock_${randomUUID()}`,
                    account_type: "bank_account",
                    bank_account,
               },
          },
     };
};