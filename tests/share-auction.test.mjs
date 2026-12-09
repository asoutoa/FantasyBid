import test from 'node:test';
import assert from 'node:assert/strict';
import {auctionShareUrl,shareAuctionLink} from '../lib/share-auction.ts';

const id='00000000-0000-4000-8000-000000000075';
const publicUrl='https://fantasybid.example/subasta/'+id;
const title='Jugador de prueba · FantasyBid';

test('builds a public share URL without copying query parameters or fragments',()=>{
 assert.equal(auctionShareUrl(publicUrl+'?source=fixture#history',id),publicUrl);
});

test('passes only the public link and title to the native menu',async()=>{
 const client={
  share:async function(payload){assert.equal(this,client);assert.deepEqual(payload,{url:publicUrl,title});},
  clipboard:{writeText:async()=>assert.fail('native sharing should not use the clipboard')}
 };
 assert.equal(await shareAuctionLink(client,publicUrl,title),'shared');
});

test('does not copy if the user dismisses the native share menu',async()=>{
 const client={share:async()=>{throw new DOMException('Dismissed','AbortError');},clipboard:{writeText:async()=>assert.fail('dismissal is not a request to copy')}};
 assert.equal(await shareAuctionLink(client,publicUrl,title),'cancelled');
});

test('copies the public link when native share is unavailable or copy is chosen',async()=>{
 const clipboard={writeText:async value=>assert.equal(value,publicUrl)};
 assert.equal(await shareAuctionLink({clipboard},publicUrl,title),'copied');
 assert.equal(await shareAuctionLink({clipboard,share:async()=>assert.fail('copy button opened the native share menu')},publicUrl,title,false),'copied');
});

test('offers manual copying when permissions or capabilities are unavailable',async()=>{
 const forbidden=async()=>{throw new DOMException('Not allowed','NotAllowedError');};
 assert.equal(await shareAuctionLink({clipboard:{writeText:forbidden}},publicUrl,title),'manual');
 assert.equal(await shareAuctionLink({share:forbidden},publicUrl,title),'manual');
 assert.equal(await shareAuctionLink({},publicUrl,title),'manual');
});
