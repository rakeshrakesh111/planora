import {apiRequest} from "./api";
export const register=(payload)=>apiRequest("/api/auth/register",{method:"POST",body:payload});
export const login=(payload)=>apiRequest("/api/auth/login",{method:"POST",body:payload});
export const currentUser=(token)=>apiRequest("/api/auth/me",{token});
