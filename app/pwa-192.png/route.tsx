import {ImageResponse} from 'next/og';
export const runtime='edge';
export function GET(){
 return new ImageResponse(
  <div style={{width:'100%',height:'100%',display:'flex',alignItems:'center',justifyContent:'center',background:'#101711',borderRadius:56}}>
   <div style={{display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center'}}>
    <div style={{width:108,height:108,borderRadius:'50%',background:'#b9fc6c',display:'flex',justifyContent:'center',alignItems:'center',fontSize:54,fontWeight:900,color:'#101711'}}>⚽</div>
    <div style={{fontSize:31,color:'#b9fc6c',fontWeight:900,marginTop:6}}>BID</div>
   </div>
  </div>,{width:192,height:192}
 );
}
