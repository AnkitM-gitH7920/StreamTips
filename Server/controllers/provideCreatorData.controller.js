import GuestUser from "../database/guestUsers.databases.js";
import APIResponse from "../utilities/APIResponse.js";
import { asyncHandler } from "../utilities/asyncHandler.js";

const provideCreatorData = asyncHandler(async (req, res) => {
     const { decodedAccessToken, decodedRefreshToken } = req;
     console.log(decodedAccessToken);

     if (decodedAccessToken.loginType === "guest") {
          try {
               const guestUserDocument = await GuestUser.findOne({ guestID: decodedAccessToken.guestID });
               if (!guestUserDocument) {
                    return res.status(500).json({
                         statusCode: 500,
                         message: "Something went wrong, please try again later",
                         success: false,
                         data: {
                              error: "SERVER_ERROR",
                         },
                    });
               }
               if (!guestUserDocument.isIdentified) {
                    console.log("User is not identified");
                    return res
                         .status(200)
                         .json({
                              statusCode: 200,
                              message: "User is not identified",
                              success: false,
                              data: {
                                   redirectTo: process.env.DEPLOYED_FRONTEND_URL+"/me/setup"
                              }
                         })
               }
               return res.status(200).json(new APIResponse(200, "User data found", guestUserDocument));
               
          } catch (err) {
               console.log(err);
               throw err;
          }
     }
});

export { provideCreatorData };
