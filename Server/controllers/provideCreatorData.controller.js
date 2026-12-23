import GuestUser from "../database/guestUsers.databases.js";
import APIError from "../utilities/APIError.js";
import APIResponse from "../utilities/APIResponse.js";
import { asyncHandler } from "../utilities/asyncHandler.js";

const provideCreatorData = asyncHandler(async (req, res) => {
     const { user } = req;
     console.log(user);
     
     if (user.loginType === "guest") {
          try {
               // const guestUserDocument = await GuestUser.findOne({ guestID: decodedAccessToken.guestID });
               if (!user) {
                    return res.status(500).json({
                         statusCode: 500,
                         message: "This was not supposed to happen, we are sorry :(",
                         success: false,
                         data: {
                              error: "SERVER_ERROR",
                         },
                    });
               }
               if (!user.isIdentified) {
                    console.log("User is not identified");
                    return res.status(200).json({
                         statusCode: 200,
                         message: "User is not identified",
                         success: false,
                         data: {
                              // redirectTo: process.env.DEPLOYED_FRONTEND_URL + "/me/setup",
                         },
                    });
               }
               
               const return_userdata = {
                    guestID: user.guestID,
                    fullName: user.fullName,
                    createdOn: user.createdOn,
                    updatedAt: user.updatedAt,
                    loginType: user.updatedAt
               }
               console.log(return_userdata)
               return res.status(200).json(new APIResponse(200, "User data found", return_userdata));
          } catch (err) {
               console.log(err);
               throw err;
          }
     } else {
          throw new APIError(500, "This was not supposed to happen, we are sorry :(", { error: "SERVER_ERROR" });
     }
});

export { provideCreatorData };
