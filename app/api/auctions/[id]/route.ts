import {NextResponse} from 'next/server';
import {db} from '@/lib/db';
import {sellerAllowed} from '@/lib/security';
import {verifiedUser} from '@/lib/request-auth';
export const dynamic='force-dynamic';
type Context={params:Promise<{id:string}>};
export async function GET(req:Request,{params}:Context){
 try{
  const {id}=await params;
  if(!/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(id))return NextResponse.json({error:'ID inválido'},{status:400});
  const client=db();
  const {data:a,error}=await client.from('auctions').select('*').eq('id',id).single();
  if(error||!a)return NextResponse.json({error:'Subasta no encontrada'},{status:404});
  const user=await verifiedUser(req);
  const isSeller=a.seller_user_id?!!user&&user.id===a.seller_user_id:sellerAllowed(new URL(req.url).searchParams.get('seller'),a.seller_token_hash);
  const {data:adminRow}=user?await client.from('app_admins').select('user_id').eq('user_id',user.id).maybeSingle():{data:null};
  const isAdmin=!!adminRow;
  const canManage=!!user&&(user.id===a.seller_user_id||isAdmin);
  const {data:bids,error:be}=await client.from('bids').select('id,bidder_name,amount,created_at,voided_at,void_reason').eq('auction_id',id).order('created_at',{ascending:false}).limit(100);
  if(be)throw be;
  const {seller_token_hash:_secret,seller_user_id:_owner,...auction}=a;
  return NextResponse.json({auction,isSeller,isAdmin,canManage,bids:(bids||[]).map(b=>({id:b.id,amount:b.amount,created_at:b.created_at,voided_at:b.voided_at,...(isSeller?{bidder_name:b.bidder_name,void_reason:b.void_reason}:{})}))},{headers:{'Cache-Control':'no-store'}});
 }catch(e){console.error('auction detail',e);return NextResponse.json({error:'No se pudo cargar la subasta'},{status:503})}
}
