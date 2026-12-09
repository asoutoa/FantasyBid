'use client';
import {useEffect,useState} from 'react';
import {auctionShareUrl,shareAuctionLink} from '@/lib/share-auction';

export default function ShareAuction({id,player}:{id:string;player:string}){
 const [hasNativeShare,setHasNativeShare]=useState(false);
 const [busy,setBusy]=useState(false);
 const [manualUrl,setManualUrl]=useState('');
 const [message,setMessage]=useState('');

 useEffect(()=>setHasNativeShare(typeof navigator.share==='function'),[]);

 async function share(preferNative=true){
  const url=auctionShareUrl(location.href,id);
  setBusy(true);setManualUrl('');setMessage('');
  try{
   const result=await shareAuctionLink(navigator,url,player+' · FantasyBid',preferNative);
   if(result==='copied')setMessage('Enlace público copiado.');
   if(result==='manual')setManualUrl(url);
  }finally{setBusy(false)}
 }

 return <div style={{margin:'16px 0'}}>
  <div className="row" style={{flexWrap:'wrap'}}>
   <button className="secondary" type="button" disabled={busy} onClick={()=>void share()}>Compartir subasta</button>
   {hasNativeShare&&<button className="secondary" type="button" disabled={busy} onClick={()=>void share(false)}>Copiar enlace</button>}
  </div>
  {manualUrl&&<div className="field">
   <label htmlFor="auction-share-url">Copia el enlace público</label>
   <input id="auction-share-url" type="url" readOnly value={manualUrl} onFocus={event=>event.currentTarget.select()}/>
  </div>}
  {message&&<div className="ok" role="status">{message}</div>}
 </div>;
}
