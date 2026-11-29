import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { sellerAllowed } from '@/lib/security';
export const dynamic='force-dynamic';
type Context={params:Promise<{id:string}>};
export async function GET(req:Request,{params}:Context) {
 try{
  const {id}=await params;
  if(!/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(id))return NextResponse.json({error:'ID inválido'},{status:400});
  const client=db();
  const {data:a,error}=await client.from('auctions').select('*').eq('id',id).single();
  if(error||!a)return NextResponse.json({error:'Subasta no encontrada'},{status:404});
  const isSeller=sellerAllowed(new URL(req.url).searchParams.get('seller'),a.seller_token_hash);
  const {data:bids,error:be}=await client.from('bids').select('id,bidder_name,amount,created_at').eq('auction_id',id).order('created_at',{ascending:false}).limit(100);
  if(be)throw be;
  const {seller_token_hash:_secret,...auction}=a;
  return NextResponse.json({auction,isSeller,bids:(bids||[]).map(b=>({id:b.id,amount:b.amount,created_at:b.created_at,...(isSeller?{bidder_name:b.bidder_name}:{})}))},{headers:{'Cache-Control':'no-store'}});
 }catch{return NextResponse.json({error:'No se pudo cargar la subasta'},{status:503});}
}
