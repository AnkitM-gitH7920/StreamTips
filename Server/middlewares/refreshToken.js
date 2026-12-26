import jwt from "jsonwebtoken";
import crypto from "node:crypto";
import Users from "../database/users.database.js";
import APIError from "../utilities/APIError.js";
import { asyncHandler } from "../utilities/asyncHandler.js";
import { genAccessAndRefreshTokens } from "../utilities/jwtOperations.js";
import { issueCookieOptions } from "../utilities/cookiesOptions.js";

const REFRESH_TOKEN_SECRET = process.env.JWT_REFRESH_SECRET;

function unauthorizedAccess() {
     return new APIError(401, "Please log in again", { error: "UNAUTHORIZED_ACCESS" });
}

const refreshTokenMiddleware = asyncHandler(async (req, res, next) => {
     // The access cookie may already have expired.
     const refreshToken = req.cookies.user_session_R;
     if (!refreshToken || typeof refreshToken !== "string") throw unauthorizedAccess();

     if (!REFRESH_TOKEN_SECRET || !process.env.JWT_ACCESS_SECRET ||
          REFRESH_TOKEN_SECRET === process.env.JWT_ACCESS_SECRET) {
          throw new APIError(500, "Unable to refresh session", { error: "SERVER_ERROR" });
     }

     // Verify the signature and expiration before using any claims.
     let verifiedToken;
     try {
          verifiedToken = jwt.verify(refreshToken, REFRESH_TOKEN_SECRET, { algorithms: ["HS256"] });
     } catch (err) {
          if (err instanceof jwt.JsonWebTokenError) throw unauthorizedAccess();
          throw err;
     }

     const { userID, loginType, exp } = verifiedToken;
     if (typeof userID !== "string" || !userID || typeof loginType !== "string" || !Number.isFinite(exp)) {
          throw unauthorizedAccess();
     }

     // A unique JWT ID keeps tokens different even if issued in the same second.
     const { accessToken: newAccessToken, refreshToken: newRefreshToken } = await genAccessAndRefreshTokens(
          { userID, loginType, jti: crypto.randomUUID() },
          "15m",
          "30d",
     );

     // Check and replace the old token in one database operation.
     // If two requests use the same token, only the first can replace it.
     const storedUser = await Users.findOneAndUpdate(
          { userID, userType: loginType, refreshToken, isLoggedOut: false },
          { $set: { refreshToken: newRefreshToken } },
          { returnDocument: "after", projection: { refreshToken: 0 } },
     );

     if (!storedUser) throw unauthorizedAccess();

     // Match the access cookie lifetime to the 15-minute JWT.
     res.cookie("user_session_A", newAccessToken, {
          ...issueCookieOptions("access"),
          maxAge: 15 * 60 * 1000,
     });
     res.cookie("user_session_R", newRefreshToken, issueCookieOptions("refresh"));

     req.user = storedUser;
     return next();
});

export { refreshTokenMiddleware };