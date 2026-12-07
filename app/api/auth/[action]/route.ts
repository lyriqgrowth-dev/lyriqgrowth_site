import {NextRequest,NextResponse} from 'next/server';
import {z} from 'zod';
import {ApiError,clearSession,mutationGuard,resultError,setSession,supabase,requireUser,refreshToken} from '../../../../lib/server/supabase';
export const runtime='edge';
const credentials=z.object({email:z.string().email().max(200),password:z.string().min(8).max(128)});
export async function GET(_req:NextRequest,{params}:{params:Promise<{action:string}>}){
  const {action}=await params;if(action!=='me')return NextResponse.json({error:'Não encontrado'},{status:404});
  try{const {user,token}=await requireUser();const profile=await supabase(`/rest/v1/profiles?select=role,full_name&user_id=eq.${user.id}&limit=1`,{token}) as {role:string,full_name:string}[];return NextResponse.json({user:{id:user.id,email:user.email,name:profile[0]?.full_name||'',role:profile[0]?.role||'client'}})}catch(e){return resultError(e)}
}
export async function POST(req:NextRequest,{params}:{params:Promise<{action:string}>}){
  try{
    mutationGuard(req);const {action}=await params;
    if(action==='logout')return clearSession(NextResponse.json({ok:true}));
    if(action==='refresh'){const token=await refreshToken();if(!token)throw new ApiError('Sessão expirada.',401);const data=await supabase('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:token}}) as {access_token:string,refresh_token:string,expires_in:number};return setSession(NextResponse.json({ok:true}),data)}
    const body=await req.json() as Record<string,unknown>;
    if(action==='recover'){
      const email=z.string().email().safeParse(body.email);if(!email.success)throw new ApiError('E-mail inválido.');
      const redirect=process.env.NEXT_PUBLIC_SITE_URL;
      await supabase('/auth/v1/recover'+(redirect?'?redirect_to='+encodeURIComponent(redirect.replace(/\/$/,'')+'/redefinir-senha'):''),{method:'POST',body:{email:email.data}});
      return NextResponse.json({ok:true,message:'Se o e-mail estiver cadastrado, você receberá as instruções.'});
    }
    if(action==='reset'){
      const password=z.string().min(8).max(128).parse(body.password);const recoveryToken=z.string().min(20).parse(body.token);
      await supabase('/auth/v1/user',{method:'PUT',token:recoveryToken,body:{password}});
      return NextResponse.json({ok:true});
    }
    if(action!=='login'&&action!=='signup')throw new ApiError('Não encontrado.',404);
    const parsed=credentials.safeParse(body);if(!parsed.success)throw new ApiError('Informe um e-mail válido e uma senha de ao menos 8 caracteres.');
    const endpoint=action==='login'?'/auth/v1/token?grant_type=password':'/auth/v1/signup';
    const data=await supabase(endpoint,{method:'POST',body:action==='login'?parsed.data:{...parsed.data,data:{full_name:String(body.name||'').slice(0,100)}}}) as {access_token?:string,refresh_token?:string,expires_in?:number};
    if(!data.access_token||!data.refresh_token)return NextResponse.json({ok:true,confirmation_required:true});
    return setSession(NextResponse.json({ok:true,confirmation_required:false}),data as {access_token:string,refresh_token:string,expires_in?:number});
  }catch(e){return resultError(e)}
}
