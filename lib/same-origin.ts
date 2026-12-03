// Next's internal request URL can use localhost behind a proxy. Compare the browser
// Origin with the actual HTTP Host; authentication and database ownership are still required.
export function sameOriginRequest(request:Request){
  const origin=request.headers.get('origin');if(!origin)return false;
  try{
    const internal=new URL(request.url);
    const protocol=(request.headers.get('x-forwarded-proto')||internal.protocol.slice(0,-1)).split(',')[0].trim();
    const host=request.headers.get('host')||internal.host;
    if(!['http','https'].includes(protocol)||/[\s/@\\]/.test(host))return false;
    return origin===new URL(protocol+'://'+host).origin;
  }catch{return false;}
}
export function conversationMailSite(request:Request,fallback:string){
  const origin=request.headers.get('origin');
  return origin==='https://klab.nullorigin.tech'||origin==='https://devfolio-rv-caleb-v3.vercel.app'?origin+'/':fallback;
}
