import express from "express";

import { verifyBank } from "../controllers/BankControllers/verifyBankAccount.controller.js";

const bankRouter = express.Router();

bankRouter.route("/verify").post(verifyBank)


export default bankRouter;