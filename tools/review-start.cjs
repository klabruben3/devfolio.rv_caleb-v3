/* eslint-disable @typescript-eslint/no-require-imports -- Local review CLI only. */
const {spawn}=require('node:child_process');
const child=spawn(process.execPath,[require.resolve('next/dist/bin/next'),'start','-H','127.0.0.1','-p','3107'],{
  stdio:'inherit',windowsHide:true,
  env:{...process.env,NEXT_PUBLIC_SUPABASE_URL:'https://devfolio-review.invalid',NEXT_PUBLIC_SUPABASE_ANON_KEY:'isolated-review-no-live-access',SUPABASE_URL:'https://devfolio-review.invalid',SUPABASE_SERVICE_ROLE_KEY:'',DEVFOLIO_CHAT_EMAIL_ENABLED:'false',KLAB_REDIRECT_ENABLED:'false',KLAB_LEGACY_CHAT_MIGRATION_APPROVED:'false'},
});
child.on('exit',code=>{process.exitCode=code??1;});
