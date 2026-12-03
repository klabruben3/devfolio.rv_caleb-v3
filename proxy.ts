import {NextRequest, NextResponse} from 'next/server';
import {legacyDestination} from './lib/domain-routing';
export function proxy(request:NextRequest) {
  // Preserve original bytes while preventing legacy private CVs from being served.
  // Match the filesystem's decoded path, including encoded separators on Windows.
  let pathname: string;
  try {
    pathname = decodeURIComponent(request.nextUrl.pathname).replaceAll('\\', '/').replace(/\/{2,}/g, '/').toLowerCase();
  } catch {
    return new NextResponse('Invalid path', {status: 400, headers: {'X-Robots-Tag': 'noindex, noarchive', 'Cache-Control': 'no-store'}});
  }
  if (pathname.startsWith('/cv/') && pathname !== '/cv/ruben_caleb_software_engineering_cv_public.pdf') {
    return new NextResponse('This archived CV is unavailable. Use the public CV linked from the portfolio.', {status: 410, headers: {'X-Robots-Tag': 'noindex, noarchive', 'Cache-Control': 'no-store'}});
  }
  const target=legacyDestination(request.nextUrl.hostname,request.nextUrl.pathname,request.nextUrl.search,process.env.KLAB_REDIRECT_ENABLED==='true',process.env.KLAB_LEGACY_CHAT_MIGRATION_APPROVED==='true');
  if(target&&['GET','HEAD'].includes(request.method))return NextResponse.redirect(target,308);
  const response=NextResponse.next();
  if(request.nextUrl.pathname==='/recover-guest'){
    response.headers.set('Cache-Control','no-store');
    response.headers.set('Referrer-Policy','no-referrer');
    response.headers.set('X-Frame-Options','DENY');
    response.headers.set('X-Robots-Tag','noindex, nofollow, noarchive');
  }
  if(/^\/(api|inbox|auth|login|qa|preview)(\/|$)/.test(request.nextUrl.pathname)||process.env.VERCEL_ENV==='preview')response.headers.set('X-Robots-Tag','noindex, nofollow, noarchive');
  return response;
}
export const config={matcher:['/((?!_next/static|_next/image|favicon.ico).*)']};
