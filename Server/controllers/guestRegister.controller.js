import { asyncHandler } from "../utilities/asyncHandler.js";
import APIResponse from "../utilities/APIResponse.js";
import { generateAccessToken, generateRefreshToken } from "../utilities/jwtOperations.js";
import APIError from "../utilities/APIError.js";
import Users from "../database/users.database.js";
import crypto from "node:crypto";
import chalk from "chalk";
import { issueCookieOptions } from "../utilities/cookiesOptions.js";

const guestRegisterController = asyncHandler(async (req, res, next) => {
     const createdOn = Date.now(); //provides the timestamps
     const userID = "user_" + Date.now();
     const uniqueGuestID = "guest_" + crypto.randomUUID();

     const accessToken = await generateAccessToken(
          { userID, loginType: "guest"},
          "15d",
     ); //Access token
     const refreshToken = await generateRefreshToken(
          { userID, loginType: "guest" },
          "30d",
     ); //Refresh token
     if (!accessToken || !refreshToken) {
          console.log(chalk.bgRed("Guest token generation error while registering guest user"));
          throw new APIError(500, "Something went wrong, please try again later", { error: "TOKEN_GENERATION_ERROR" });
     }

     let createdUser;
     try {
          createdUser = await Users.create({
               userID: userID,
               userType: "guest",
               guestID: uniqueGuestID,
               refreshToken
          });
          if (!createdUser) {
               throw new APIError(500, "Something went wrong while logging in the user", { error: "SERVER_ERROR" });
          }
     } catch (mongoDBError) {
          console.log(chalk.bgRed("CATCHED DB ERROR"));
          console.log(mongoDBError.message);
          throw new APIError(500, "Something went wrong, please try again later", { error: "SERVER_ERROR" });
     }

     console.log(chalk.green("Successfully created guest user"));
     return res
          .status(200)
          .cookie("user_session_A", accessToken, issueCookieOptions("access"))
          .cookie("user_session_R", refreshToken, issueCookieOptions("refresh"))
          .json(
               new APIResponse(200, "Guest account created successfully", {
                    guestID: uniqueGuestID,
                    user_session_A: accessToken,
                    loginType: "guest",
                    createdAt: createdUser.createdAt,
                    // redirectTo: `${process.env.DEPLOYED_FRONTEND_URL}/me`,
               }),
          );
});
export { guestRegisterController };
