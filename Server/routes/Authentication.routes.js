import express from "express";

// Controller import
import { provideCreatorData } from "../controllers/provideCreatorData.controller.js";
import { registerController } from "../controllers/register.controller.js";
import { guestRegisterController } from "../controllers/guestRegister.controller.js";
import { magicLinkMailSendController, magicLinkMailVerifyController } from "../controllers/magicLinkRegister.controller.js";

//Middleware imports
import { authorizeUser } from "../middlewares/authoriseUser.middleware.js";
import { sessionRefreshMW } from "../middlewares/refreshsession.middleware.js";


const authRouter = express.Router();

authRouter.route("/refresh").get(sessionRefreshMW, provideCreatorData)

// Default login routes
authRouter.route("/register").post(registerController);
authRouter.route("/magic-link/send").post(magicLinkMailSendController);

// Continue as Guest
authRouter.route("/guest").get(guestRegisterController);
// authRouter.route("/guest").get(authorizeUser, guestRegisterController);

export default authRouter;
