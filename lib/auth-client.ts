'use client';
import {createClient,type SupabaseClient} from '@supabase/supabase-js';
let client:SupabaseClient|null=null;
export function authClient(){
 if(!client){
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if(!url||!key)throw new Error('Falta la configuración de autenticación.');
  client=createClient(url,key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
 }
 return client;
}
export async function authHeader():Promise<Record<string,string>>{
 const {data:{session}}=await authClient().auth.getSession();
 return session?.access_token?{Authorization:'Bearer '+session.access_token}:{};
}
