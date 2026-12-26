import { asyncHandler } from "../utilities/asyncHandler.js";
import APIError from "../utilities/APIError.js";
import APIResponse from "../utilities/APIResponse.js";
import Users from "../database/users.database.js";
import { genAccessAndRefreshTokens } from "../utilities/jwtOperations.js";
import { issueCookieOptions } from "../utilities/cookiesOptions.js";

const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET;

const sessionRefreshMW = asyncHandler(async(req, res, next) => {
    const refreshToken = req.cookies.user_session_R;
    if(refreshToken === undefined){
        throw new APIError(400, "Refresh token is required", {error: "TOKEN_NOT_FOUND"});
    }
    
    let tokenData;
    console.log("decoded refresh logged");
    console.log(tokenData)
    try {
        tokenData = await jwt.verify(refreshToken, JWT_REFRESH_SECRET);
    } catch (jwtError) {
        const {userID, userType} = tokenData;
        
        if(jwtError.name === "TokenExpiredError"){
            const storedUser = await Users.findOneAndUpdate({userID, userType}, {$set: {refreshToken: null}}, {returnDocument: "after"});
            if(!storedUser){
                console.log("user not found for setting logged out");
                throw new APIError(500, "This was not supposed to happen,  we are looking into it :(", {error: "SERVER_ERROR"});
            }
            
            return res
            .status(200)
            .json(new APIResponse(200, "User logged out due to inactivity", {userID, loginType}))
        }else{
            throw new APIError(401, "Cannot continue at the moment, please try again later", {error: "UNAUTHORIZED_ACCESS"});
        }
        
    }

    let {userID, userType} = tokenData;
    const {accessToken: newAccessToken, refreshToken: newRefreshToken} = await genAccessAndRefreshTokens({userID, userType}, "15d", "30d");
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
    
    const updatedUserDocument = await findOneAndUpdate({userID, userType},
        { $set: {refreshToken: newRefreshToken} },
        {returnDocument: "after"
    })
    console.log("Updated document is followed")
    console.log(updatedUserDocument)
    if(!updatedUserDocument) throw new APIError(500, "Cannot update session at the moment", {error: "SERVER_ERROR"});
    
    res.cookie("user_session_A", newAccessToken, issueCookieOptions("access"));
    res.cookie("user_session_R", newRefreshToken, issueCookieOptions("refresh"));
    
    res.user = updatedUserDocument;
    return next();
    
})

export { sessionRefreshMW }