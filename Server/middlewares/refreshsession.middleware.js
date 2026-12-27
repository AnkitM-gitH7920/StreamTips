import { asyncHandler } from "../utilities/asyncHandler.js";
import APIError from "../utilities/APIError.js";
import APIResponse from "../utilities/APIResponse.js";
import Users from "../database/users.database.js";
import jwt from "jsonwebtoken"
import { genAccessAndRefreshTokens } from "../utilities/jwtOperations.js";
import { issueCookieOptions } from "../utilities/cookiesOptions.js";

const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET;
const DEPLOYED_FRONTEND_URL = process.env.DEPLOYED_FRONTEND_URL;

const sessionRefreshMW = asyncHandler(async(req, res, next) => {
    const refreshToken = req.cookies.user_session_R;
    if(refreshToken === undefined){
        throw new APIError(400, "Refresh token is required", {error: "TOKEN_NOT_FOUND"});
    }
    
    let tokenData;
    try {
        tokenData = await jwt.verify(refreshToken, JWT_REFRESH_SECRET);
    } catch (jwtError) {
        const {userID, userType} = jwt.decode(refreshToken);
        let user;
        if(jwtError.name === "TokenExpiredError"){
            if(userType==="guest"){
                const deletedUser = await Users.findOneAndDelete({userID, userType});
                if(!deletedUser) throw new APIError(500, "Something went wrong from our side", {error: "SERVER_ERROR"});
                user = deletedUser;
                
            }else{
                const storedUser = await Users.findOneAndUpdate({userID, userType}, {$set: {refreshToken: null, isLoggedOut: true}}, {returnDocument: "after"});
                
                if(!storedUser){
                    console.log("user not found for setting logged out");
                    throw new APIError(500, "This was not supposed to happen,  we are looking into it :(", {error: "SERVER_ERROR"});
                }
                user = storedUser
                // This should be removed it is providing the data with refresh token to the client
        }
        res.clearCookie("user_session_A")
        res.clearCookie("user_session_R")
            
        return res
        .status(200)
        .json(new APIResponse(200, "User logged out due to inactivity", {...user, redirectTo: DEPLOYED_FRONTEND_URL+"/login"}))
            
        }else{
            throw new APIError(401, "Cannot continue at the moment, please try again later", {error: "UNAUTHORIZED_ACCESS"});
        }
        
    }
    
    const {userID, userType} = tokenData;
    const {accessToken: newAccessToken, refreshToken: newRefreshToken} = await genAccessAndRefreshTokens({userID, userType}, "15m", "20d");
    if(!newAccessToken || !newRefreshToken) {
        return res
        .status(500)
        .json({
            statusCode: 500,
            message: "Oo oh! :( . Something went wrong from our side, please try again later",
            success: false,
            data: {
                error: "SERVER_ERROR"
            } 
        })
    }
    
    const updatedUserDocument = await Users.findOneAndUpdate({userID, userType},
        { $set: {refreshToken: newRefreshToken} },
        {returnDocument: "after"
    })
    
    console.log("Updated document")
    console.log(updatedUserDocument)
    if(!updatedUserDocument) throw new APIError(500, "Cannot update session at the moment", {error: "SERVER_ERROR"});
    
    res.cookie("user_session_A", newAccessToken, issueCookieOptions("access"));
    res.cookie("user_session_R", newRefreshToken, issueCookieOptions("refresh"));
    
    req.user = updatedUserDocument;
    return next();
    
})

export { sessionRefreshMW }