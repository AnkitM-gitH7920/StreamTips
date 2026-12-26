import express from "express";
import { googleOAuth, googleOAuthCallback } from "../controllers/googleOAuth.controller.js";

const googleOAuthRouter = express.Router();

googleOAuthRouter.route("/").get(googleOAuth);
googleOAuthRouter.route("/callback").get(googleOAuthCallback);

export default googleOAuthRouter;
