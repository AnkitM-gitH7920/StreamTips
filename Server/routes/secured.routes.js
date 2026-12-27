import express from "express";
// Controller imports 
import { provideCreatorData } from "../controllers/provideCreatorData.controller.js";

// Middlware imports
import { authorizeUser } from "../middlewares/authoriseUser.middleware.js";

// Utils imports
import APIError from "../utilities/APIError.js";

const securedRouter = express.Router();

// Dashboard Routes
securedRouter.route("/me").get(authorizeUser, provideCreatorData);

export default securedRouter;