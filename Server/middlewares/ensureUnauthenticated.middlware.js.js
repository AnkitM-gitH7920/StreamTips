import { asyncHandler } from "../utilities/asyncHandler";
import APIError from "../utilities/APIError";
import APIResponse from "../utilities/APIResponse";

const optionalLoginVerify = asyncHandler(async(req, res, next) => {
    return res
    .status(200)
    .json({
        message: "all ok"
    })
})

export {optionalLoginVerify}

// Start from this middlware