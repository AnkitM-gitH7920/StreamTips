import axios from "axios";

const axiosInstance = axios.create({
     baseURL: import.meta.env.VITE_API_BASE_URL,
     withCredentials: true,
     headers: {
          "Content-Type": "application/json",
     },
});

axiosInstance.interceptors.response.use(
     (response) => {
          const { data: axiosDataObj } = response;
          console.log(axiosDataObj)
          console.log(window.location.href);
          console.log(axiosDataObj.data.redirectTo)
          if (axiosDataObj.data.redirectTo && window.location.href !== axiosDataObj.data.redirectTo) {
               window.location.href = axiosDataObj.data.redirectTo;
          }
          return Promise.resolve(axiosDataObj);
     },
     async (error) => {
          // Handle all global errors
          const errResponse = error.response.data;
          if(errResponse.status === 401 && errResponse.data?.error === "ACCESS_TOKEN_EXPIRED"){
               const {data} = await axios.get(`${import.meta.env.VITE_API_BASE_URL}/auth/refresh`, {withCredentials: true});
               console.log("Access and refresh tokens")
               console.log(data)
          }else if(errResponse.status === 401 && errResponse.data?.error === "UNAUTHORISED_ACCESS" && errResponse.data.redirectTo){
               window.location.href = errResponse.data.redirectTo;
               return;
               
          }else{
               console.log(error);
               return Promise.reject(error.response.data);
          }
     },
);

export { axiosInstance };
