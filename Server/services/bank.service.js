import razorpay from "../config/razorpay.config.js";
import { mockBankVerification } from "../mocks/razorpay.mock.js";

const verifyBankAccount = async ({
     accountHolderName,
     accountNumber,
     ifscCode,
}) => {
     const payload = {
          source_account_number: process.env.RAZORPAY_ACCOUNT_NUMBER,

          validation_type: "optimized",

          fund_account: {
               account_type: "bank_account",

               bank_account: {
                    name: accountHolderName,
                    account_number: accountNumber,
                    ifsc: ifscCode,
               },

               contact: {
                    name: accountHolderName,
               },
          },
     };

     const mode = process.env.RAZORPAY_MODE;

     if (mode === "mock" && process.env.NODE_ENV === "development") {
          const { data } = await mockBankVerification(payload);

          return { data, mock: true };
     }

     if (mode === "live") {
          const { data } = await razorpay.post(
               "/fund_accounts/validations",
               payload,
          );

          return { data, mock: false };
     }

     throw new Error("Invalid Razorpay configuration");
};

export {verifyBankAccount}