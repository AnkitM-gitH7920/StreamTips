import express from "express";
import { bankVerificationController } from "../controllers/Bank controllers/bankaccountverification.controller.js";

const bankRouter = express.Router();

bankRouter.route("/verify-account").post(bankVerificationController);

export default bankRouter;