import {NextResponse} from 'next/server';
import {z} from 'zod';
import {db} from '@/lib/db';
import {verifiedUser} from '@/lib/request-auth';
export const dynamic='force-dynamic';
type Context={params:Promise<{id:string}>};
const schema=z.object({reason:z.string().trim().min(5).max(250)});
export async function POST(req:Request,{params}:Context){
 try{
  const user=await verifiedUser(req);
  if(!user)return NextResponse.json({error:'Debes iniciar sesión.'},{status:401});
  const {id}=await params;
  if(!/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(id))return NextResponse.json({error:'Subasta inválida'},{status:400});
  const parsed=schema.safeParse(await req.json());
  if(!parsed.success)return NextResponse.json({error:'Indica un motivo de 5 a 250 caracteres.'},{status:400});
  const {error}=await db().rpc('cancel_seller_auction',{p_auction_id:id,p_seller_id:user.id,p_reason:parsed.data.reason});
  if(error){
   if(error.message.includes('NO_AUTORIZADO'))return NextResponse.json({error:'Solo el vendedor o un administrador pueden cancelar esta subasta.'},{status:403});
   if(error.message.includes('SUBASTA_CANCELADA'))return NextResponse.json({error:'La subasta ya está cancelada.'},{status:409});
   if(error.message.includes('SUBASTA_NO_ENCONTRADA'))return NextResponse.json({error:'Subasta no encontrada.'},{status:404});
   console.error('cancel auction rpc',error);return NextResponse.json({error:'No se pudo cancelar la subasta.'},{status:503});
  }
  return NextResponse.json({ok:true});
 }catch(e){console.error('cancel auction',e);return NextResponse.json({error:'Error al cancelar la subasta.'},{status:503})}
}
