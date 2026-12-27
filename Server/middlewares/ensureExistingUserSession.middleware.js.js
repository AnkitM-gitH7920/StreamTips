import { asyncHandler } from "../utilities/asyncHandler.js";
import APIError from "../utilities/APIError.js";
import APIResponse from "../utilities/APIResponse.js";
import jwt from "jsonwebtoken";
import Users from "../database/users.database.js";
import { issueCookieOptions } from "../utilities/cookiesOptions.js";
import { generateAccessToken } from "../utilities/jwtOperations.js";

const JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET;
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET;
const DEPLOYED_FRONTEND_URL = process.env.DEPLOYED_FRONTEND_URL;

const ensureExistingUserSession = asyncHandler(async(req, res, next) => {
    const accessToken = req.cookies.user_session_A;
    const refreshToken = req.cookies.user_session_R;
    
    if(accessToken === undefined && refreshToken === undefined) return next();
    
    let tokenData;
    if(accessToken){
        try {
            tokenData = await jwt.verify(accessToken, JWT_ACCESS_SECRET);
        
        } catch (jwtError) {
            console.log(jwtError.message);
            if(jwtError.name === "TokenExpiredError"){
                throw new APIError(401, "Access token expired", {error: "ACCESS_TOKEN_EXPIRED"});
            }else{
                throw new APIError(500, "Something went wrong, please try again later", {error: "SERVER_ERROR"});
            }
        }
    }else if(refreshToken){
        try {
            tokenData = await jwt.verify(refreshToken, JWT_REFRESH_SECRET);
            const {userID, userType} = tokenData;
            const newAccessToken = await generateAccessToken({userID, userType}, "15m")
            res.cookie("user_session_A", newAccessToken, issueCookieOptions("access"))
        
        } catch (jwtError) {
            console.log(jwtError.message);
            if(jwtError.name === "TokenExpiredError"){
                throw new APIError(401, "Refresh token expired", {error: "REFRESH_TOKEN_EXPIRED"});
            }else{
                throw new APIError(500, "Something went wrong, please try again later", {error: "SERVER_ERROR"});
            }
        }
        
    }
    
    
    const {userID, userType} = tokenData;
    const storedUser = await Users.findOne({userID, userType});
    if(!storedUser){
        res.clearCookie("user_session_A")
        res.clearCookie("user_session_R")
        return next();
    }
    
    return res
    .status(200)
    .json(new APIResponse(200, "User is already logged in", {
        redirectTo: DEPLOYED_FRONTEND_URL + "/me"
    }))
})

export {ensureExistingUserSession}

// Start from this middlware