import {NextResponse} from 'next/server';
import {db} from '@/lib/db';
import {verifiedUser} from '@/lib/request-auth';
export const dynamic='force-dynamic';
export async function GET(req:Request){
 try{
  const user=await verifiedUser(req);
  if(!user)return NextResponse.json({error:'Inicia sesión para ver tus subastas.'},{status:401});
  const client=db();
  const fields='id,player_name,seller_name,start_price,min_increment,ends_at,created_at,highest_bid,bid_count,cancelled_at';
  const {data:mine,error:e1}=await client.from('auctions').select(fields).eq('seller_user_id',user.id).order('created_at',{ascending:false}).limit(100);
  if(e1)throw e1;
  const {data:myBids,error:e2}=await client.from('bids').select('auction_id,amount').eq('bidder_user_id',user.id).is('voided_at',null).order('created_at',{ascending:false}).limit(500);
  if(e2)throw e2;
  const ids=[...new Set((myBids||[]).map(b=>b.auction_id))];
  let participating:typeof mine=[];
  if(ids.length){
   const {data,error}=await client.from('auctions').select(fields).in('id',ids).order('created_at',{ascending:false});
   if(error)throw error;
   participating=(data||[]).filter(a=>!(mine||[]).some(m=>m.id===a.id));
  }
  return NextResponse.json({selling:mine||[],participating:participating||[],offers:myBids||[]},{headers:{'Cache-Control':'no-store'}});
 }catch(e){console.error('mine endpoint',e);return NextResponse.json({error:'No se pudieron cargar tus subastas.'},{status:503});}
}
