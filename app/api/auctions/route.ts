import {NextResponse} from 'next/server';
import {z} from 'zod';
import {db} from '@/lib/db';
import {verifiedUser} from '@/lib/request-auth';
import {makeToken,hashToken} from '@/lib/security';
export const dynamic='force-dynamic';
const schema=z.object({playerName:z.string().trim().min(2).max(80),startPrice:z.number().int().positive().max(1e11),minIncrement:z.number().int().positive().max(1e10),durationMinutes:z.number().int().min(1).max(10080)});
export async function GET(){
 try{
  const {data,error}=await db().from('auctions').select('id,player_name,seller_name,start_price,min_increment,ends_at,created_at,highest_bid,bid_count,cancelled_at').is('cancelled_at',null).order('created_at',{ascending:false}).limit(60);
  if(error)throw error;
  return NextResponse.json({auctions:data},{headers:{'Cache-Control':'no-store'}});
 }catch(e){console.error('list auctions',e);return NextResponse.json({error:'No se pudo cargar el mercado'},{status:503})}
}
export async function POST(req:Request){
 try{
  const user=await verifiedUser(req);
  if(!user)return NextResponse.json({error:'Inicia sesión para vender.'},{status:401});
  const parsed=schema.safeParse(await req.json());
  if(!parsed.success)return NextResponse.json({error:'Revisa los datos de la subasta'},{status:400});
  const client=db();
  const {data:profile,error:profileError}=await client.from('profiles').select('username').eq('user_id',user.id).single();
  if(profileError||!profile)return NextResponse.json({error:'Tu cuenta no tiene un nombre de usuario válido.'},{status:403});
  const v=parsed.data;
  const {data,error}=await client.from('auctions').insert({
    player_name:v.playerName,seller_name:profile.username,seller_user_id:user.id,seller_token_hash:hashToken(makeToken()),
    start_price:v.startPrice,min_increment:v.minIncrement,ends_at:new Date(Date.now()+v.durationMinutes*60000).toISOString()
  }).select('id').single();
  if(error)throw error;
  return NextResponse.json({id:data.id},{status:201});
 }catch(e){console.error('create auction',e);return NextResponse.json({error:'No se pudo crear la subasta'},{status:503})}
}
