import axios from "axios";

const razorpay = axios.create({
     baseURL: "https://api.razorpay.com/v1",

     auth: {
          username: process.env.RAZORPAY_KEY_ID,
          password: process.env.RAZORPAY_KEY_SECRET,
     },

     headers: {
          "Content-Type": "application/json",
     },

     timeout: 15000,
});

export default razorpay;