import {asyncHandler} from "../../utilities/asyncHandler.js"
import APIResponse from "../../utilities/APIResponse.js";
import APIError from "../../utilities/APIError.js";

// Functions
import sandboxAuthenticationAccessToken from "../../config/getSandboxServiceAccessToken.config.js";

const bankVerificationController = asyncHandler(async(req, res, next) => {
    try {
        const response = await sandboxAuthenticationAccessToken();
        console.log(response)
    } catch (err) {
        console.log(err);
        throw new APIError(500, "Cannot continue with bank verification at the moment", {err: "SERVER_ERROR"});
    }
    
    return res
    .status(200)
    .json({
        data: null
    })
})

export {bankVerificationController};