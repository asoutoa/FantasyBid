'use client';
import {use,useCallback,useEffect,useState} from 'react';
import Link from 'next/link';
import Notifications from '@/components/Notifications';
import {authClient,authHeader} from '@/lib/auth-client';
type Auction={id:string;player_name:string;seller_name:string;start_price:number;min_increment:number;ends_at:string;highest_bid:number|null;bid_count:number};
type Bid={id:number;amount:number;created_at:string;bidder_name?:string};
const fmt=(n:number)=>new Intl.NumberFormat('es-ES').format(n)+' €';
const remain=(d:string)=>{const s=Math.max(0,Math.ceil((new Date(d).getTime()-Date.now())/1000));return [Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(x=>String(x).padStart(2,'0')).join(':')};
export default function AuctionPage({params}:{params:Promise<{id:string}>}){
 const {id}=use(params);
 const [auction,setAuction]=useState<Auction|null>(null),[bids,setBids]=useState<Bid[]>([]),[seller,setSeller]=useState(false);
 const [user,setUser]=useState<string|null>(null),[amount,setAmount]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[msg,setMsg]=useState('');
 const [tick,setTick]=useState(0);
 useEffect(()=>{const api=authClient();api.auth.getUser().then(({data})=>setUser(data.user?.id||null));const {data:listener}=api.auth.onAuthStateChange((_event,session)=>setUser(session?.user.id||null));return()=>listener.subscription.unsubscribe()},[]);
 const refresh=useCallback(async()=>{try{
   const token=new URLSearchParams(location.search).get('seller');
   const q=token?'?seller='+encodeURIComponent(token):'';
   const r=await fetch('/api/auctions/'+id+q,{headers:await authHeader(),cache:'no-store'}),v=await r.json();
   if(!r.ok)throw Error(v.error);
   setAuction(v.auction);setBids(v.bids);setSeller(v.isSeller);setError('');
  }catch(e){setError(e instanceof Error?e.message:'No se pudo cargar')}},[id,user]);
 useEffect(()=>{refresh();const timer=setInterval(()=>{setTick(x=>x+1);refresh()},10000);return()=>clearInterval(timer)},[refresh]);
 useEffect(()=>{const ch=authClient().channel('auction:'+id).on('broadcast',{event:'auction_changed'},()=>{void refresh()}).subscribe();return()=>{void authClient().removeChannel(ch)}},[id,refresh]);
 const min=auction?(auction.highest_bid===null?auction.start_price:auction.highest_bid+auction.min_increment):0;
 const ended=auction?new Date(auction.ends_at).getTime()<=Date.now():false;
 useEffect(()=>{if(auction&&(!amount||Number(amount)<min))setAmount(String(min))},[min,auction?.id]);
 async function place(e:React.FormEvent<HTMLFormElement>){e.preventDefault();setBusy(true);setError('');setMsg('');
  try{const headers={...await authHeader(),'Content-Type':'application/json'};
   const r=await fetch('/api/auctions/'+id+'/bids',{method:'POST',headers,body:JSON.stringify({amount:Number(amount)})}),v=await r.json();
   if(!r.ok)throw Error(v.error);
   setMsg('¡Puja registrada correctamente!');setAmount('');await refresh();
  }catch(e){setError(e instanceof Error?e.message:'Error en la puja');await refresh()}finally{setBusy(false)}
 }
 const publicUrl=typeof window==='undefined'?'':location.origin+'/subasta/'+id;
 async function copy(text:string,ok:string){try{await navigator.clipboard.writeText(text);setMsg(ok)}catch{setError('No se pudo copiar el enlace.')}}
 return <main className="wrap"><header className="header"><div><Link href="/"><div className="brand">fantasy<span>bid.</span></div></Link><div className="micro">SUBASTAS DE JUGADORES</div></div><div className="row"><Notifications/><span className="pill">{seller?'VENDEDOR':user?'COMPRADOR':'INVITADO'}</span></div></header>
 <div className="row between"><Link href="/" className="link">← Volver al mercado</Link><Link href="/mis-subastas" className="link">Mis subastas</Link></div>
 {!auction?<div className="panel">{error||'Cargando subasta…'}</div>:<div className="panel"><div className="row"><div className="avatar">⚽</div><div><h2>{auction.player_name}</h2><div className="muted">Vende: {auction.seller_name}</div></div></div>
 <div className="timer"><div className="micro">TIEMPO RESTANTE</div><div className="digits">{remain(auction.ends_at)}</div><div className="muted">Último minuto: cada puja da 60 segundos extra</div>{ended&&<div className="status">SUBASTA FINALIZADA</div>}</div>
 <div className="muted">PUJA MÁS ALTA</div><div className="price">{fmt(auction.highest_bid??auction.start_price)}</div><div className="muted">Precio inicial: {fmt(auction.start_price)} · {auction.bid_count} pujas</div>
 <div className="row" style={{margin:'16px 0',flexWrap:'wrap'}}><button className="secondary" onClick={()=>copy(publicUrl,'Enlace público copiado')}>Compartir subasta</button></div>
 {seller?<div className="timer"><div className="muted">MEJOR POSTOR</div><h2 style={{margin:9}}>{bids[0]?.bidder_name??'Sin pujas'}</h2><div className="status">{bids.length?fmt(bids[0].amount):'Esperando ofertas'}</div></div>:
 !ended&&!user?<div className="timer"><p>Inicia sesión para pujar con tu identidad verificada.</p><Link className="button primary full" href="/cuenta">Entrar / Registrarse</Link></div>:
 !ended?<form onSubmit={place}><div className="field"><label>Tu oferta (€) · Mínimo: {fmt(min)}</label><input required type="number" min={min} max={1e11} value={amount} onChange={e=>setAmount(e.target.value)}/></div><div className="row" style={{margin:'10px 0'}}>{[1,5,10].map(x=><button className="secondary grow" type="button" key={x} onClick={()=>setAmount(String(Math.max(Number(amount||0),min)+auction.min_increment*x))}>+{fmt(auction.min_increment*x)}</button>)}</div><button className="primary full" disabled={busy||!Number.isFinite(Number(amount))||Number(amount)<min}>{busy?'Pujando…':'Pujar anónimamente'}</button><p className="muted">🔒 El nombre de tu cuenta solo lo verá el vendedor. No puedes pujar con la identidad de otra persona.</p></form>:
 <div className="timer"><h2>Subasta terminada</h2><p>{bids.length?'Puja ganadora: '+fmt(bids[0].amount):'Nadie ha pujado.'}</p></div>}
 {msg&&<div className="ok">{msg}</div>}{error&&<div className="error">{error}</div>}
 <div style={{borderTop:'1px solid #364739',paddingTop:16,marginTop:16}}><div className="row between"><h2>Historial de pujas</h2><span className="muted">{auction.bid_count} ofertas</span></div><div style={{marginTop:14}}>{bids.length===0?<div className="muted">Todavía no hay ofertas.</div>:bids.map(b=><div className="bid row between" key={b.id}><div><strong>{seller?b.bidder_name:'🔒 Puja anónima'}</strong><div className="muted">{new Date(b.created_at).toLocaleString('es-ES')}</div></div><strong>{fmt(b.amount)}</strong></div>)}</div></div></div>}
 <div className="foot">FantasyBid · Pujas con identidad autenticada</div></main>;
}
