'use client';
import {use,useCallback,useEffect,useState} from 'react';
import Link from 'next/link';
import Notifications from '@/components/Notifications';
import {authClient,authHeader} from '@/lib/auth-client';
import {accountHref} from '@/lib/login-return';
type Auction={id:string;player_name:string;seller_name:string;start_price:number;min_increment:number;ends_at:string;highest_bid:number|null;bid_count:number;cancelled_at:string|null;cancel_reason:string|null};
type Bid={id:number;amount:number;created_at:string;bidder_name?:string;voided_at?:string|null;void_reason?:string|null};
const fmt=(n:number)=>new Intl.NumberFormat('es-ES').format(n)+' €';
const remain=(d:string)=>{const s=Math.max(0,Math.ceil((new Date(d).getTime()-Date.now())/1000));return [Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(x=>String(x).padStart(2,'0')).join(':')};
export default function AuctionPage({params}:{params:Promise<{id:string}>}){
 const {id}=use(params);
 const [auction,setAuction]=useState<Auction|null>(null),[bids,setBids]=useState<Bid[]>([]),[seller,setSeller]=useState(false),[canManage,setCanManage]=useState(false),[isAdmin,setIsAdmin]=useState(false);
 const [user,setUser]=useState<string|null>(null),[amount,setAmount]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[loadError,setLoadError]=useState(''),[msg,setMsg]=useState('');
 const [tick,setTick]=useState(0),[moderating,setModerating]=useState(false),[reason,setReason]=useState(''),[target,setTarget]=useState<number|null>(null),[confirmCancel,setConfirmCancel]=useState(false);
 useEffect(()=>{const api=authClient();api.auth.getUser().then(({data})=>setUser(data.user?.id||null));const {data:listener}=api.auth.onAuthStateChange((_event,session)=>setUser(session?.user.id||null));return()=>listener.subscription.unsubscribe()},[]);
 const refresh=useCallback(async()=>{try{
   const token=new URLSearchParams(location.search).get('seller');
   const q=token?'?seller='+encodeURIComponent(token):'';
   const r=await fetch('/api/auctions/'+id+q,{headers:await authHeader(),cache:'no-store'}),v=await r.json();
   if(!r.ok)throw Error(v.error);
   setAuction(v.auction);setBids(v.bids);setSeller(v.isSeller);setCanManage(v.canManage);setIsAdmin(v.isAdmin);setLoadError('');
  }catch(e){setLoadError(e instanceof Error?e.message:'No se pudo cargar')}},[id,user]);
 useEffect(()=>{refresh();const timer=setInterval(refresh,10000);return()=>clearInterval(timer)},[refresh]);
 useEffect(()=>{const timer=setInterval(()=>setTick(x=>x+1),1000);return()=>clearInterval(timer)},[]);
 useEffect(()=>{const ch=authClient().channel('auction:'+id).on('broadcast',{event:'auction_changed'},()=>{void refresh()}).subscribe();return()=>{void authClient().removeChannel(ch)}},[id,refresh]);
 const min=auction?(auction.highest_bid===null?auction.start_price:auction.highest_bid+auction.min_increment):0;
 const ended=auction?new Date(auction.ends_at).getTime()<=Date.now():false;
 const cancelled=!!auction?.cancelled_at;
 const result=auction?.highest_bid ?? null;
 const activeBids=bids.filter(b=>!b.voided_at);
 useEffect(()=>{if(auction&&(!amount||Number(amount)<min))setAmount(String(min))},[min,auction?.id]);
 async function place(e:React.FormEvent<HTMLFormElement>){e.preventDefault();setBusy(true);setError('');setMsg('');
  try{const headers={...await authHeader(),'Content-Type':'application/json'};
   const r=await fetch('/api/auctions/'+id+'/bids',{method:'POST',headers,body:JSON.stringify({amount:Number(amount)})}),v=await r.json();
   if(!r.ok)throw Error(v.error);
   setMsg('¡Puja registrada correctamente!');setAmount('');await refresh();
  }catch(e){setError(e instanceof Error?e.message:'Error en la puja');await refresh()}finally{setBusy(false)}
 }
 async function moderate(){
  if(!auction||!canManage||reason.trim().length<5)return;
  setModerating(true);setError('');setMsg('');
  try{
   const path=target===null?'/api/auctions/'+id+'/moderation':'/api/auctions/'+id+'/bids/'+target;
   const res=await fetch(path,{method:target===null?'POST':'DELETE',headers:{...await authHeader(),'Content-Type':'application/json'},body:JSON.stringify({reason:reason.trim()})});
   const result=await res.json();if(!res.ok)throw Error(result.error||'Error de moderación');
   setMsg(target===null?'Subasta cancelada y retirada del mercado.':'Puja anulada. Se ha recalculado el resultado.');
   setConfirmCancel(false);setTarget(null);setReason('');
   await refresh();
  }catch(e){setError(e instanceof Error?e.message:'No se pudo realizar la acción')}
  finally{setModerating(false)}
 }
 const publicUrl=typeof window==='undefined'?'':location.origin+'/subasta/'+id;
 async function copy(text:string,ok:string){try{await navigator.clipboard.writeText(text);setMsg(ok)}catch{setError('No se pudo copiar el enlace.')}}
 return <main className="wrap"><header className="header"><div><Link href="/"><div className="brand">fantasy<span>bid.</span></div></Link><div className="micro">SUBASTAS DE JUGADORES</div></div><div className="row"><Notifications/><span className="pill">{isAdmin?'ADMIN':seller?'VENDEDOR':user?'COMPRADOR':'INVITADO'}</span></div></header>
 <div className="row between"><Link href="/" className="link">← Volver al mercado</Link><Link href="/mis-subastas" className="link">Mis subastas</Link></div>
 {!auction?<div className="panel">{loadError||'Cargando subasta…'}</div>:<div className="panel"><div className="row"><div className="avatar">⚽</div><div><h2>{auction.player_name}</h2><div className="muted">Vende: {auction.seller_name}</div></div></div>
 <div className="timer"><div className="micro">TIEMPO RESTANTE</div><div className="digits">{cancelled?'00:00:00':remain(auction.ends_at)}</div><div className="muted">Último minuto: cada puja da 60 segundos extra</div>{cancelled?<div className="status">SUBASTA CANCELADA</div>:ended&&<div className="status">SUBASTA FINALIZADA</div>}</div>
 <div className="muted">PUJA MÁS ALTA</div><div className="price">{fmt(auction.highest_bid??auction.start_price)}</div><div className="muted">Precio inicial: {fmt(auction.start_price)} · {auction.bid_count} pujas</div>
 <div className="row" style={{margin:'16px 0',flexWrap:'wrap'}}><button className="secondary" onClick={()=>copy(publicUrl,'Enlace público copiado')}>Compartir subasta</button></div>
 {cancelled?<div className="timer"><h2>Subasta cancelada</h2><p>Motivo: {auction.cancel_reason||'No especificado'}</p></div>:seller?<div className="timer"><div className="muted">MEJOR POSTOR</div><h2 style={{margin:9}}>{activeBids[0]?.bidder_name??'Sin pujas'}</h2><div className="status">{activeBids.length?fmt(activeBids[0].amount):'Esperando ofertas'}</div></div>:
 !ended&&!user?<div className="timer"><p>Inicia sesión para pujar con tu identidad verificada.</p><Link className="button primary full" href={accountHref('/subasta/'+id)}>Entrar / Registrarse</Link></div>:
 !ended?<form onSubmit={place}><div className="field"><label>Tu oferta (€) · Mínimo: {fmt(min)}</label><input required type="number" min={min} max={1e11} value={amount} onChange={e=>setAmount(e.target.value)}/></div><div className="row" style={{margin:'10px 0'}}>{[1,5,10].map(x=><button className="secondary grow" type="button" key={x} onClick={()=>setAmount(String(Math.max(Number(amount||0),min)+auction.min_increment*x))}>+{fmt(auction.min_increment*x)}</button>)}</div><button className="primary full" disabled={busy||!Number.isFinite(Number(amount))||Number(amount)<min}>{busy?'Pujando…':'Pujar anónimamente'}</button><p className="muted">🔒 El nombre de tu cuenta solo lo verá el vendedor. No puedes pujar con la identidad de otra persona.</p></form>:
 <div className="timer"><h2>Subasta terminada</h2><p>{result!==null?'Puja ganadora: '+fmt(result):'Nadie ha pujado.'}</p></div>}
 {msg&&<div className="ok" role="status">{msg}</div>}{error&&<div className="error" role="alert">{error}</div>}{loadError&&<div className="error" role="status">No se pudo actualizar la subasta. {loadError}</div>}
 {canManage&&!cancelled&&<section className="moderation"><div className="row between"><h2>Moderación {isAdmin&&!seller?'(administrador)':'(vendedor)'}</h2><button className="danger" type="button" onClick={()=>{setTarget(null);setReason('');setConfirmCancel(true)}}>Cancelar subasta</button></div><p>Las cancelaciones y anulaciones conservan el historial. No se admiten pujas en una subasta cancelada.</p></section>}
 {canManage&&(confirmCancel||target!==null)&&<div className="moderation-form"><h2>{target===null?'Cancelar esta subasta':'Anular puja #'+target}</h2><p>Indica un motivo (entre 5 y 250 caracteres). Esta acción afecta a los participantes y no puede deshacerse desde la aplicación.</p><textarea maxLength={250} minLength={5} value={reason} onChange={e=>setReason(e.target.value)} placeholder="Motivo de la moderación"/><div className="row"><button type="button" className="danger" disabled={moderating||reason.trim().length<5} onClick={moderate}>{moderating?'Procesando…':'Confirmar'}</button><button type="button" className="secondary" disabled={moderating} onClick={()=>{setTarget(null);setConfirmCancel(false);setReason('')}}>Volver</button></div></div>}
 <div style={{borderTop:'1px solid #364739',paddingTop:16,marginTop:16}}><div className="row between"><h2>Historial de pujas</h2><span className="muted">{auction.bid_count} ofertas</span></div><div style={{marginTop:14}}>{bids.length===0?<div className="muted">Todavía no hay ofertas.</div>:bids.map(b=><div className={'bid row between '+(b.voided_at?'bid-voided':'')} key={b.id}><div><strong>{seller?b.bidder_name:'🔒 Puja anónima'}</strong><div className="muted">{new Date(b.created_at).toLocaleString('es-ES')}</div>{b.voided_at&&<div className="muted">Anulada{seller&&b.void_reason?' · '+b.void_reason:''}</div>}</div><div style={{textAlign:'right'}}><strong>{fmt(b.amount)}</strong>{seller&&!cancelled&&!b.voided_at&&<div><button type="button" className="danger-small" onClick={()=>{setTarget(b.id);setConfirmCancel(false);setReason('')}}>Anular puja</button></div>}</div></div>)}</div></div></div>}
 <div className="foot">FantasyBid · Pujas con identidad autenticada</div></main>;
}
