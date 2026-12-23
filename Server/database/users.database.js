import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
     userID: {
          type: String,
          required: true,
     },
     email: {
          type: String,
          trim: true,
          lowercase: true,
          required: function () {
               return this.userType !== "guest";
          },
     },
     guestID: {
          type: String,
          trim: true,
          required: function () {
               return this.userType === "guest";
          },
     },
     phoneNumber: {
          type: String,
          required: false, //later required for payments
          trim: true,
     },
     refreshToken: {
          type: String,
          required: true,
     },
     fullName: {
          type: String,
          required: false,
          default: function () {
               return this.userID;
          },
     },
     isIdentified: {
          type: Boolean,
          required: false,
          default: false,
     },
     userType: {
          type: String,
          enum: ["guest", "google"],
          required: true
     },
     avatarURL: {
          type: String,
          required: false,
          default: undefined
     },
     isLoggedOut: {
          type: Boolean,
          default: false,
          required: true,
     },
}, {timestamps: true});

const Users = mongoose.model("users", userSchema);
export default Users
