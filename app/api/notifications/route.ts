import {NextResponse} from 'next/server';
import {z} from 'zod';
import {db} from '@/lib/db';
import {verifiedUser} from '@/lib/request-auth';
export const dynamic='force-dynamic';
export async function GET(req:Request){
 try{
  const user=await verifiedUser(req);
  if(!user)return NextResponse.json({notifications:[],unread:0},{status:401});
  const client=db();
  const {error:syncError}=await client.rpc('sync_auction_notifications',{p_user_id:user.id});
  if(syncError)throw syncError;
  const {data,error}=await client.from('notifications').select('id,auction_id,kind,message,created_at,read_at').eq('user_id',user.id).order('created_at',{ascending:false}).limit(50);
  if(error)throw error;
  return NextResponse.json({notifications:data||[],unread:(data||[]).filter(n=>!n.read_at).length},{headers:{'Cache-Control':'no-store'}});
 }catch(e){console.error('notification read',e);return NextResponse.json({error:'Error al consultar las notificaciones.'},{status:503});}
}
const schema=z.object({ids:z.array(z.number().int().positive()).min(1).max(50)});
export async function PATCH(req:Request){
 try{
  const user=await verifiedUser(req);
  if(!user)return NextResponse.json({error:'Inicia sesión.'},{status:401});
  const p=schema.safeParse(await req.json());
  if(!p.success)return NextResponse.json({error:'Notificaciones no válidas.'},{status:400});
  const {error}=await db().from('notifications').update({read_at:new Date().toISOString()}).eq('user_id',user.id).in('id',p.data.ids).is('read_at',null);
  if(error)throw error;
  return NextResponse.json({ok:true});
 }catch(e){console.error('notification update',e);return NextResponse.json({error:'No se pudieron marcar como leídas.'},{status:503})}
}
