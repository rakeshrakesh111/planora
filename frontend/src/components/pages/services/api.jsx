const API_BASE=(import.meta.env.VITE_API_URL||"http://127.0.0.1:8000").replace(/\/$/,"");
export async function apiRequest(path,{method="GET",body,token}={}){
 let response;
 try{response=await fetch(API_BASE+path,{method,headers:{"Content-Type":"application/json",...(token?{Authorization:"Bearer "+token}:{})},...(body!==undefined?{body:JSON.stringify(body)}:{})});}
 catch{throw new Error("Cannot reach the PLANORA API. Check that the backend is running.");}
 const data=await response.json().catch(()=>({}));
 if(!response.ok)throw new Error(data.detail||"Request failed ("+response.status+")");
 return data;
}
