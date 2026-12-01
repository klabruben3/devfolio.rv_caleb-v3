import {createClient} from '@supabase/supabase-js';
import {notificationDatabase} from '@/lib/notification-server';
export const runtime='nodejs';
const headers={'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow'};
export async function POST(request:Request) {
  if(process.env.DEVFOLIO_CHAT_EMAIL_ENABLED!=='true')return new Response(null,{status:404,headers});
  const token=request.headers.get('authorization')?.replace(/^Bearer /,'');
  const origin=request.headers.get('origin');
  if(origin!==new URL(request.url).origin||!token||Number(request.headers.get('content-length')||0)>1024)return new Response(null,{status:403,headers});
  try {
    const client=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,{auth:{persistSession:false,autoRefreshToken:false}});
    const {data:{user},error}=await client.auth.getUser(token);
    if(error||!user||user.is_anonymous!==false||user.id!==process.env.DEVFOLIO_OWNER_USER_ID)return new Response(null,{status:403,headers});
    // getUser verified this exact token. Never trust visitor-supplied presence or metadata.
    const claims=JSON.parse(Buffer.from(token.split('.')[1],'base64url').toString());
    if(!/^[0-9a-f-]{36}$/.test(claims.session_id||''))return new Response(null,{status:403,headers});
    const raw=await request.text();if(raw.length>1024)return new Response(null,{status:413,headers});
    const body=JSON.parse(raw);if(typeof body.online!=='boolean')return new Response(null,{status:400,headers});
    const {error:writeError}=await notificationDatabase().rpc('devfolio_owner_heartbeat',{p_owner:user.id,p_session:claims.session_id,p_online:body.online});
    return new Response(null,{status:writeError?503:204,headers});
  }catch{return new Response(null,{status:503,headers});}
}
