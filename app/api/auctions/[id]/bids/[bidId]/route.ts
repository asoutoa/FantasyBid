import {NextResponse} from 'next/server';
import {z} from 'zod';
import {db} from '@/lib/db';
import {verifiedUser} from '@/lib/request-auth';
export const dynamic='force-dynamic';
type Context={params:Promise<{id:string;bidId:string}>};
const schema=z.object({reason:z.string().trim().min(5).max(250)});
export async function DELETE(req:Request,{params}:Context){
 try{
  const user=await verifiedUser(req);
  if(!user)return NextResponse.json({error:'Debes iniciar sesión.'},{status:401});
  const {id,bidId}=await params;
  const bid=Number(bidId);
  if(!/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(id)||!Number.isSafeInteger(bid)||bid<=0)return NextResponse.json({error:'Identificador inválido.'},{status:400});
  const parsed=schema.safeParse(await req.json());
  if(!parsed.success)return NextResponse.json({error:'Indica un motivo de 5 a 250 caracteres.'},{status:400});
  const {error}=await db().rpc('void_seller_bid',{p_auction_id:id,p_bid_id:bid,p_seller_id:user.id,p_reason:parsed.data.reason});
  if(error){
   if(error.message.includes('NO_AUTORIZADO'))return NextResponse.json({error:'Solo el vendedor puede anular sus pujas.'},{status:403});
   if(error.message.includes('PUJA_NO_ENCONTRADA'))return NextResponse.json({error:'La puja no existe o ya fue anulada.'},{status:404});
   if(error.message.includes('SUBASTA_CANCELADA'))return NextResponse.json({error:'La subasta está cancelada.'},{status:409});
   console.error('void bid rpc',error);return NextResponse.json({error:'No se pudo anular la puja.'},{status:503});
  }
  return NextResponse.json({ok:true});
 }catch(e){console.error('void bid',e);return NextResponse.json({error:'Error al anular la puja.'},{status:503})}
}
