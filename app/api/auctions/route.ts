import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { makeToken, hashToken } from '@/lib/security';
export const dynamic = 'force-dynamic';
const schema=z.object({
  playerName:z.string().trim().min(2).max(80),
  sellerName:z.string().trim().min(2).max(50),
  startPrice:z.number().int().positive().max(1e11),
  minIncrement:z.number().int().positive().max(1e10),
  durationMinutes:z.number().int().min(1).max(10080)
});
export async function GET() {
 try {
  const {data,error}=await db().from('auctions').select('id,player_name,seller_name,start_price,min_increment,ends_at,created_at,highest_bid,bid_count').order('created_at',{ascending:false}).limit(60);
  if(error) throw error;
  return NextResponse.json({auctions:data},{headers:{'Cache-Control':'no-store'}});
 }catch{return NextResponse.json({error:'No se pudo cargar el mercado.'},{status:503});}
}
export async function POST(req:Request){
 try{
  const parsed=schema.safeParse(await req.json());
  if(!parsed.success)return NextResponse.json({error:'Revisa los datos de la subasta.'},{status:400});
  const v=parsed.data, token=makeToken();
  const {data,error}=await db().from('auctions').insert({
   player_name:v.playerName,seller_name:v.sellerName,
   start_price:v.startPrice,min_increment:v.minIncrement,
   ends_at:new Date(Date.now()+v.durationMinutes*60000).toISOString(),
   seller_token_hash:hashToken(token)
  }).select('id').single();
  if(error)throw error;
  return NextResponse.json({id:data.id,sellerToken:token},{status:201});
 }catch{return NextResponse.json({error:'No se pudo crear la subasta.'},{status:503});}
}
