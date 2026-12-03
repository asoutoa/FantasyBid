'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {authClient,authHeader} from '@/lib/auth-client';
import {accountHref} from '@/lib/login-return';
import Notifications from '@/components/Notifications';
type Auction={id:string;player_name:string;seller_name:string;start_price:number;ends_at:string;highest_bid:number|null;bid_count:number;cancelled_at:string|null};
type Bid={auction_id:string;amount:number};
const money=(n:number)=>new Intl.NumberFormat('es-ES').format(n)+' €';
export default function Mine(){
 const [user,setUser]=useState<string|null>(null),[selling,setSelling]=useState<Auction[]>([]),[participating,setParticipating]=useState<Auction[]>([]),[offers,setOffers]=useState<Bid[]>([]),[error,setError]=useState(''),[busy,setBusy]=useState(true),[tick,setTick]=useState(0);
 useEffect(()=>{const api=authClient();api.auth.getUser().then(({data})=>{setUser(data.user?.id||null);setBusy(false)});const {data:l}=api.auth.onAuthStateChange((_e,s)=>setUser(s?.user.id||null));return()=>l.subscription.unsubscribe()},[]);
 useEffect(()=>{if(!user)return;let active=true;const refresh=async()=>{try{
  const r=await fetch('/api/mine',{headers:await authHeader(),cache:'no-store'});const v=await r.json();if(!r.ok)throw Error(v.error);
  if(active){setSelling(v.selling);setParticipating(v.participating);setOffers(v.offers);setError('')}
 }catch(e){if(active)setError(e instanceof Error?e.message:'Error al cargar')};};refresh();const t=setInterval(()=>{refresh();setTick(x=>x+1)},10000);return()=>{active=false;clearInterval(t)}},[user]);
 function card(a:Auction,owned:boolean){
  const over=Date.parse(a.ends_at)<=Date.now(),cancelled=!!a.cancelled_at;
  const myMax=Math.max(0,...offers.filter(b=>b.auction_id===a.id).map(b=>b.amount));
  return <div key={a.id} className="panel"><div className="row between"><span className="status">{cancelled?'● CANCELADA':over?'● FINALIZADA':'● EN SUBASTA'}</span><span className="muted">{a.bid_count} pujas</span></div><h2 style={{marginTop:12}}>{a.player_name}</h2><div className="muted">Vende: {a.seller_name}</div><div className="price">{money(a.highest_bid??a.start_price)}</div>{!owned&&<div className="muted">Tu última oferta: {money(myMax)} · {cancelled?'Subasta cancelada':myMax===a.highest_bid?(over?'Has ganado':'Vas ganando'):(over?'No has ganado':'Te han superado')}</div>}<Link className="button primary full" href={'/subasta/'+a.id}>{owned?'Gestionar y ver participantes':'Ver subasta'} →</Link></div>
 }
 return <main className="wrap"><header className="header"><Link href="/"><div className="brand">fantasy<span>bid.</span></div></Link><Notifications/></header><Link href="/" className="link">← Volver al mercado</Link><h1>Mis subastas</h1><p>Gestiona tus ventas y comprueba en qué jugadores estás participando.</p>
 {!busy&&!user?<div className="panel"><p>Inicia sesión para ver tus subastas.</p><Link className="button primary full" href={accountHref('/mis-subastas')}>Entrar / Registrarse</Link></div>:null}
 {user&&<><h2>Jugadores que vendo ({selling.length})</h2>{selling.length?selling.map(a=>card(a,true)):<div className="panel">Aún no has creado ninguna subasta.</div>}
 <h2 style={{marginTop:30}}>Subastas en las que pujo ({participating.length})</h2>{participating.length?participating.map(a=>card(a,false)):<div className="panel">Todavía no has pujado en ninguna subasta.</div>}</>}
 {error&&<div className="error">{error}</div>}</main>;
}
