type ShareClient = Pick<Navigator, 'share' | 'clipboard'>;
export type ShareResult = 'shared' | 'copied' | 'cancelled' | 'manual';

export function auctionShareUrl(pageUrl: string, id: string): string {
 return new URL('/subasta/' + encodeURIComponent(id), pageUrl).href;
}

export async function shareAuctionLink(client: Partial<ShareClient>, url: string, title: string, preferNative = true): Promise<ShareResult> {
 if (preferNative && typeof client.share === 'function') {
  try {
   await client.share({title, url});
   return 'shared';
  } catch (error) {
   if (typeof error === 'object' && error !== null && 'name' in error && error.name === 'AbortError') return 'cancelled';
   return 'manual';
  }
 }
 if (typeof client.clipboard?.writeText !== 'function') return 'manual';
 try {
  await client.clipboard.writeText(url);
  return 'copied';
 } catch {
  return 'manual';
 }
}
