import {NextResponse} from 'next/server';
import {z} from 'zod';
import {db} from '@/lib/db';
import {verifiedUser} from '@/lib/request-auth';
export const dynamic='force-dynamic';
type Context={params:Promise<{id:string}>};
const schema=z.object({amount:z.number().int().positive().max(1e11)});
export async function POST(req:Request,{params}:Context){
 try{
  const user=await verifiedUser(req);
  if(!user)return NextResponse.json({error:'Debes iniciar sesión para pujar.'},{status:401});
  const {id}=await params;
  if(!/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(id))return NextResponse.json({error:'ID inválido'},{status:400});
  const input=schema.safeParse(await req.json());
  if(!input.success)return NextResponse.json({error:'La oferta es inválida.'},{status:400});
  const {error}=await db().rpc('place_bid',{p_auction_id:id,p_bidder_user_id:user.id,p_amount:input.data.amount});
  if(error){
   const msg=error.message;
   const description=msg.includes('PUJA_DEMASIADO_BAJA')?'Otra persona ya ha hecho una puja superior.':
    msg.includes('SUBASTA_FINALIZADA')?'La subasta ha terminado.':
    msg.includes('SUBASTA_CANCELADA')?'La subasta ha sido cancelada.':
    msg.includes('VENDEDOR_NO_PUEDE_PUJAR')?'No puedes pujar por tu propio jugador.':
    msg.includes('CUENTA_NO_ENCONTRADA')?'Tu cuenta no está configurada.':
    msg.includes('SUBASTA_ANTIGUA_NO_DISPONIBLE')?'Esta subasta es de la versión anterior y no admite nuevas pujas.':
    msg.includes('SUBASTA_NO_ENCONTRADA')?'Subasta no encontrada.':'No se pudo guardar la oferta.';
   return NextResponse.json({error:description},{status:409});
  }
  return NextResponse.json({ok:true},{status:201});
 }catch(e){console.error('place bid',e);return NextResponse.json({error:'No se pudo guardar la puja.'},{status:503})}
}
