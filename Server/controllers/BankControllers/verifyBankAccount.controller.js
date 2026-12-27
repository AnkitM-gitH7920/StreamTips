import { verifyBankAccount } from "../../services/bank.service.js";

const verifyBank = async (req, res, next) => {
     try {
          const { accountHolderName, accountNumber, ifscCode } = req.body;

          // Perform input validation here

          const { data, mock } = await verifyBankAccount({
               accountHolderName,
               accountNumber,
               ifscCode,
          });

          const { status, validation_results } = data;

          const isVerified =
               status === "completed" &&
               validation_results?.account_status === "active" &&
               Number(validation_results?.name_match_score) === 100;

          return res.status(200).json({
               success: true,
               data: {
                    mock,
                    status,
                    isVerified,
                    validationId: data.id,
                    fundAccountId: data.fund_account?.id,
               },
          });

     } catch (error) {
          next(error);
     }
};

export {verifyBank}