import {timingSafeEqual} from 'node:crypto';
import {notificationConfig,runNotifications} from '@/lib/chat-notify';
import {alertStore} from '@/lib/notification-server';
export const runtime='nodejs';
const headers={'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow'};
export async function POST(request:Request) {
  if(process.env.DEVFOLIO_CHAT_EMAIL_ENABLED!=='true')return new Response(null,{status:404,headers});
  const expected=process.env.DEVFOLIO_NOTIFY_WORKER_SECRET,received=request.headers.get('authorization');
  if(!expected||!received||Buffer.byteLength(received)!==Buffer.byteLength('Bearer '+expected)||!timingSafeEqual(Buffer.from(received),Buffer.from('Bearer '+expected)))return Response.json({error:'Not authorised'},{status:401,headers});
  try {
    const config=notificationConfig(process.env);
    const result=await runNotifications({store:alertStore(),config,send:async(delivery,key)=>{
      const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+config!.apiKey,'Content-Type':'application/json','Idempotency-Key':key},body:JSON.stringify(delivery),signal:AbortSignal.timeout(15000)});
      const body=await response.json().catch(()=>({}));return {ok:response.ok,id:body.id,status:response.status};
    }});
    return Response.json(result,{headers});
  }catch{return Response.json({error:'Notification processing unavailable; saved messages remain in the inbox.'},{status:503,headers});}
}
