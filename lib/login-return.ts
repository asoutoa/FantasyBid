const auctionPath = /^\/subasta\/[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;

export function safeLoginDestination(path: string | null): string {
 if (path === '/mis-subastas' || (path !== null && auctionPath.test(path))) return path;
 return '/';
}

export function loginDestination(search: string): string {
 return safeLoginDestination(new URLSearchParams(search).get('volver'));
}

export function accountHref(path: string): string {
 const destination = safeLoginDestination(path);
 return destination === '/' ? '/cuenta' : '/cuenta?' + new URLSearchParams({volver: destination});
}
