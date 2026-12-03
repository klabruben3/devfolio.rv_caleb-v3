import {timingSafeEqual}from'node:crypto';
import {flushMail}from'@/lib/visitor-mail-server';
export const runtime='nodejs';
const headers={'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow'};
export async function GET(request:Request){
  if(process.env.DEVFOLIO_VISITOR_EMAIL_ENABLED!=='true')return new Response(null,{status:404,headers});
  const expected='Bearer '+(process.env.CRON_SECRET||''),received=request.headers.get('authorization')||'';
  if(!process.env.CRON_SECRET||Buffer.byteLength(expected)!==Buffer.byteLength(received)||!timingSafeEqual(Buffer.from(expected),Buffer.from(received)))return new Response(null,{status:401,headers});
  try{return Response.json(await flushMail(5),{headers})}catch{return Response.json({error:'Delivery is queued for retry.'},{status:503,headers})}
}
