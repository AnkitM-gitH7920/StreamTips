// File imports
import { asyncHandler } from "../utilities/asyncHandler.js";
import APIError from "../utilities/APIError.js";
import Users from "../database/users.database.js";

// Library imports
import jwt from "jsonwebtoken";

// Constant Variables
const ACCESS_TOKEN_SECRET = process.env.JWT_ACCESS_SECRET;
const REFRESH_TOKEN_SECRET = process.env.JWT_REFRESH_SECRET;
const DEPLOYED_FRONTEND_URL = process.env.DEPLOYED_FRONTEND_URL;

const authorizeUser = asyncHandler(async (req, res, next) => {
     const accessToken = req.cookies.user_session_A;
     const refreshToken = req.cookies.user_session_R;
     
     if (accessToken === undefined || refreshToken === undefined){
          throw new APIError(401, "Please relogin to get access.", 
               {
                    error: "UNAUTHORISED_ACCESS",
                    redirectTo: DEPLOYED_FRONTEND_URL + "/login"
               }) 
     }
     
     const decodedAccessToken = jwt.decode(accessToken);
     const decodedRefreshToken = jwt.decode(refreshToken);
     
     if (
          decodedAccessToken.userType !== decodedRefreshToken.userType &&
          decodedAccessToken.userID !== decodedRefreshToken.userID
     ) throw new APIError(401, "Cannot continue at the moment", { error: "UNAUTHORIZED_ACCESS" });

     try {
          const verifiedToken = await jwt.verify(accessToken, ACCESS_TOKEN_SECRET);
          const {userID, userType} = verifiedToken;
          console.log(verifiedToken)
          const storedUser = await Users.findOne({ userID, userType });
          if (!storedUser) {
               return res.status(404).json({
                    statusCode: 404,
                    message: "User not found",
                    success: false,
                    data: {
                         error: "USER_NOT_FOUND",
                    },
               });
          }
          
          const user = { ...storedUser._doc };
          req.user = user;
          return next();
          
     } catch (err) {
          console.log(err.message)
          if(err.name === "TokenExpiredError"){
               throw new APIError(401, "Access token expired", {error: "ACCESS_TOKEN_EXPIRED"})
          }
          throw new APIError(500, "Something went wrong, please try again later", { error: "SERVER_ERROR" });
     }
});

export { authorizeUser };
