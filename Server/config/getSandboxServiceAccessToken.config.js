import axios from "axios";
import Redis from "ioredis";

const redis = new Redis();

const SANDBOX_AUTHENTICATION_URL = process.env.BANK_VERIFICATION_SERVICE_AUTHENTICATION_URL;
async function sandboxAuthenticationAccessToken(){
    const saved_sandbox_access_token = await redis.get("sandbox:access-token");
    if(saved_sandbox_access_token){
        return saved_sandbox_access_token;
    }else{
        try {
            const response  = await axios.post(SANDBOX_AUTHENTICATION_URL, {}, {
                headers: {
                    "x-api-key": process.env.BANK_VERIFICATIONA_API_KEY,
                    "x-api-secret": process.env.BANK_VERIFICATIONA_API_SECRET,
                    "Content-Type": "application/json",
                }
            });
            const access_token = response.data.access_token;
            
            const set_access_token = await redis.set("sandbox:access-token", access_token, "EX", 86100);
            if(set_access_token==="OK"){
                return access_token;
            }else{ return "Error" }
            
        } catch (error) {
            throw error
        }
    }
    
}

export default sandboxAuthenticationAccessToken;