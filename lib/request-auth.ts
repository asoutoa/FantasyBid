import {db} from '@/lib/db';
export async function verifiedUser(req:Request){
 const header=req.headers.get('authorization')??'';
 const token=/^Bearer (.+)$/i.exec(header)?.[1];
 if(!token)return null;
 const {data,error}=await db().auth.getUser(token);
 return error?null:data.user;
}
