import express from "express";

// Controller import
import { provideCreatorData } from "../controllers/provideCreatorData.controller.js";
import { guestRegisterController } from "../controllers/guestRegister.controller.js";

//Middleware imports
import { authorizeUser } from "../middlewares/authoriseUser.middleware.js";
import { sessionRefreshMW } from "../middlewares/refreshsession.middleware.js";
import { ensureExistingUserSession } from "../middlewares/ensureExistingUserSession.middleware.js.js";


const authRouter = express.Router();

authRouter.route("/refresh").get(sessionRefreshMW, provideCreatorData)

// Default login routes
// authRouter.route("/magic-link/send").post(magicLinkMailSendController);

// Continue as Guest
authRouter.route("/guest").get(ensureExistingUserSession, guestRegisterController);

export default authRouter;
