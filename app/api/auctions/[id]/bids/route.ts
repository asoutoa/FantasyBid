import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
export const dynamic='force-dynamic';
type Context={params:Promise<{id:string}>};
const schema=z.object({name:z.string().trim().min(2).max(50),amount:z.number().int().positive().max(1e11)});
export async function POST(req:Request,{params}:Context){
 try{
  const {id}=await params;
  if(!/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(id))return NextResponse.json({error:'ID inválido'},{status:400});
  const parsed=schema.safeParse(await req.json());
  if(!parsed.success)return NextResponse.json({error:'Nombre u oferta inválidos'},{status:400});
  const {error}=await db().rpc('place_bid',{p_auction_id:id,p_bidder_name:parsed.data.name,p_amount:parsed.data.amount});
  if(error){
   const message=error.message;
   return NextResponse.json({error:message.includes('PUJA_DEMASIADO_BAJA')?'Ya hay una oferta mayor. Actualiza la página.':message.includes('SUBASTA_FINALIZADA')?'La subasta ha terminado':message.includes('SUBASTA_NO_ENCONTRADA')?'Subasta no encontrada':'No se pudo guardar la puja'},{status:409});
  }
  return NextResponse.json({ok:true},{status:201});
 }catch{return NextResponse.json({error:'No se pudo guardar la puja'},{status:503});}
}
