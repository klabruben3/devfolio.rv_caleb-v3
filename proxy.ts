import {NextRequest, NextResponse} from 'next/server';
import {legacyDestination} from './lib/domain-routing';
export function proxy(request:NextRequest) {
  const target=legacyDestination(request.nextUrl.hostname,request.nextUrl.pathname,request.nextUrl.search,process.env.KLAB_REDIRECT_ENABLED==='true',process.env.KLAB_LEGACY_CHAT_MIGRATION_APPROVED==='true');
  if(target&&['GET','HEAD'].includes(request.method))return NextResponse.redirect(target,308);
  const response=NextResponse.next();
  if(/^\/(api|inbox|auth|login|qa|preview)(\/|$)/.test(request.nextUrl.pathname)||process.env.VERCEL_ENV==='preview')response.headers.set('X-Robots-Tag','noindex, nofollow, noarchive');
  return response;
}
export const config={matcher:['/((?!_next/static|_next/image|favicon.ico).*)']};
