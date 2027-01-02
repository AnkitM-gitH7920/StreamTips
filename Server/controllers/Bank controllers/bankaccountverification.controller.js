import {asyncHandler} from "../../utilities/asyncHandler.js"
import APIResponse from "../../utilities/APIResponse.js";
import APIError from "../../utilities/APIError.js";
import axios from "axios";

// Functions
import sandboxAuthenticationAccessToken from "../../config/getSandboxServiceAccessToken.config.js";

const bankVerificationController = asyncHandler(async(req, res, next) => {
    const {ifscCode, accountNumber} = req.body;
    let verification_result;
    try {
        const sandbox_access_token = await sandboxAuthenticationAccessToken();
        verification_result = await axios.get(`${process.env.BANK_VERIFICATION_API_URL}/bank/${ifscCode}/accounts/${accountNumber}/penniless-verify`, {
            headers: {
                "x-api-key": process.env.BANK_VERIFICATION_API_KEY,
                "Authorization": sandbox_access_token,
                "x-api-version": "1.0",
            }
        })
        console.log(verification_result.data);
        
    } catch (err) {
        const errObject = err?.response
        console.log(errObject)
        throw new APIError(err?.status, errObject?.data.message, {err: errObject.statusText});
    }
    
    const {data} = verification_result;
    
    return res
    .status(200)
    .json(data)
})

export {bankVerificationController};