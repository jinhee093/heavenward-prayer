export function validQrToken(token:string):boolean{return /^[0-9a-f]{32}$/.test(token);}
export function validChurchSlug(slug:string):boolean{return /^[a-z0-9-]{1,100}$/.test(slug);}
export function validNickname(nickname:string):boolean{return nickname.trim().length>0&&nickname.trim().length<=40;}
export function makeQrJoinUrl(base:string,slug:string,token:string):string{
 if(!validChurchSlug(slug)||!validQrToken(token))throw new Error('QR 초대 정보 오류');
 const url=new URL(`/join/${slug}`,base);if(url.protocol!=='https:'&&!(url.protocol==='http:'&&['localhost','127.0.0.1'].includes(url.hostname)))throw new Error('HTTPS 앱 주소가 필요합니다.');
 url.searchParams.set('code',token);return url.toString();
}
