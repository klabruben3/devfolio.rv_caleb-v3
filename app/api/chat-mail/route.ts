import {randomInt,randomUUID}from'node:crypto';
import {emailCodeHash}from'@/lib/visitor-mail';
import {mailClient,mailRpc,mailSettings,sendMail,flushMail}from'@/lib/visitor-mail-server';
import {sameOriginRequest,conversationMailSite}from'@/lib/same-origin';
export const runtime='nodejs';
const headers={'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow'};
export async function POST(request:Request){
  if(process.env.DEVFOLIO_VISITOR_EMAIL_ENABLED!=='true')return new Response(null,{status:404,headers});
  const token=request.headers.get('authorization')?.replace(/^Bearer /,'');
  if(!sameOriginRequest(request)||!token)return new Response(null,{status:403,headers});
  try{
    const raw=await request.text();if(raw.length>1024)return new Response(null,{status:413,headers});
    const body=JSON.parse(raw);
    if(!['status','challenge','verify','disable','flush'].includes(body.action))return new Response(null,{status:400,headers});
    const {data:{user},error}=await mailClient(token).auth.getUser(token);
    if(error||!user||user.is_anonymous!==true)return new Response(null,{status:403,headers});
    const settings=mailSettings();
    const site=conversationMailSite(request,settings.site);
    if(body.action==='flush'){
      await mailRpc('route',{site},token);return Response.json(await flushMail(),{headers});
    }
    if(body.action==='status'||body.action==='disable')return Response.json(await mailRpc(body.action,{},token),{headers});
    const email=typeof body.email==='string'?body.email.trim().toLowerCase():'';
    if(email.length>254||!/^[^\s<>@,]+@[^\s<>@,]+\.[^\s<>@,]+$/.test(email))return Response.json({error:'Enter a valid email address.'},{status:400,headers});
    if(body.action==='verify'&&(typeof body.code!=='string'||!/^\d{6}$/.test(body.code)))return Response.json({error:'Enter the six-digit code.'},{status:400,headers});
    const code=body.action==='challenge'?String(randomInt(0,1000000)).padStart(6,'0'):body.code;
    const result=await mailRpc(body.action,{email,site,code_hash:emailCodeHash(process.env.DEVFOLIO_MAIL_SERVER_SECRET!,user.id,email,code)},token);
    if(result.limited)return Response.json({error:'Please wait before requesting another code.'},{status:429,headers});
    if(body.action==='challenge'){
      const sent=await sendMail({from:settings.from,to:[email],reply_to:settings.replyTo,subject:'Confirm your Devfolio email — Ruben Caleb',text:'Your Devfolio email code is '+code+'. It expires in 10 minutes.\n\nEnter it in the conversation where you requested it. This confirms optional offline email receipts; it does not sign you in.\n\nIf you did not request this, ignore this email.\n\nRuben Caleb'},'devfolio-code/'+randomUUID());
      if(!sent.ok)return Response.json({error:'The code could not be emailed. Your chat still works; try again in a minute.'},{status:503,headers});
    }else if(result.verified){await mailRpc('route',{site},token);await flushMail().catch(()=>{});}
    return Response.json(result,{headers});
  }catch{return Response.json({error:'Email receipts are unavailable right now. Your saved conversation is unaffected.'},{status:503,headers});}
}
