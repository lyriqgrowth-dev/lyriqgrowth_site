import {cookies} from 'next/headers';
import {NextRequest,NextResponse} from 'next/server';
import {ZodError} from 'zod';
const COOKIE='growth_access'; const REFRESH='growth_refresh';
export class ApiError extends Error {constructor(message:string,public status=400){super(message)}}
// Keep the private Site's D1 conversation and delivery flows active until their
// Supabase equivalents are migrated and verified together with quotes.
export function configured(){return process.env.GROWTH_DATA_BACKEND==='supabase'&&Boolean(process.env.SUPABASE_URL&&(process.env.SUPABASE_PUBLISHABLE_KEY||process.env.SUPABASE_ANON_KEY))}
function config(){
  if(!configured()) throw new ApiError('Supabase ainda não configurado neste ambiente.',503);
  const url=process.env.SUPABASE_URL!;
  if(!/^https:\/\/[a-z0-9.-]+\/?$/.test(url)) throw new ApiError('SUPABASE_URL inválida.',503);
  return {url:url.replace(/\/$/,''),key:(process.env.SUPABASE_PUBLISHABLE_KEY||process.env.SUPABASE_ANON_KEY)!};
}
export async function supabase(path:string,opts:{method?:string,token?:string,body?:unknown,prefer?:string}={}){
  const {url,key}=config();
  const response=await fetch(`${url}${path}`,{method:opts.method||'GET',headers:{apikey:key,...(opts.token?{Authorization:`Bearer ${opts.token}`}:{}),'Content-Type':'application/json',...(opts.prefer?{Prefer:opts.prefer}:{})},body:opts.body===undefined?undefined:JSON.stringify(opts.body),cache:'no-store'});
  const raw=await response.text(); let data:unknown;
  try{data=raw?JSON.parse(raw):null}catch{data=raw}
  if(!response.ok){const err=data as {message?:string,error_description?:string,details?:string};throw new ApiError(err?.error_description||err?.message||'Falha ao consultar os dados.',response.status)}
  return data;
}
export async function getSession(){const jar=await cookies();return jar.get(COOKIE)?.value||null}
export async function requireUser(){const token=await getSession();if(!token) throw new ApiError('Faça login para continuar.',401);const user=await supabase('/auth/v1/user',{token}) as {id:string,email:string};return {token,user}}
export async function requireAdmin(){const {token,user}=await requireUser();const profile=await supabase(`/rest/v1/profiles?select=role&user_id=eq.${encodeURIComponent(user.id)}&limit=1`,{token}) as {role:string}[];if(profile[0]?.role!=='admin')throw new ApiError('Acesso restrito.',403);return {token,user}}
export function sameOrigin(req:NextRequest){const origin=req.headers.get('origin');if(!origin)return true;return new URL(origin).host===req.headers.get('host')}
export function mutationGuard(req:NextRequest){if(!sameOrigin(req))throw new ApiError('Origem não autorizada.',403);if(Number(req.headers.get('content-length')||0)>25000)throw new ApiError('Solicitação muito grande.',413)}
export function resultError(error:unknown){const e=error instanceof ApiError?error:error instanceof ZodError?new ApiError('Confira os campos informados.',400):new ApiError('Erro ao processar a solicitação.',500);return NextResponse.json({error:e.message},{status:e.status})}
export function setSession(response:NextResponse,data:{access_token:string,refresh_token:string,expires_in?:number}){
  const common={httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax' as const,path:'/'};
  response.cookies.set(COOKIE,data.access_token,{...common,maxAge:data.expires_in||3600});
  response.cookies.set(REFRESH,data.refresh_token,{...common,maxAge:60*60*24*30});return response;
}
export function clearSession(response:NextResponse){response.cookies.delete(COOKIE);response.cookies.delete(REFRESH);return response}
export async function refreshToken(){const jar=await cookies();return jar.get(REFRESH)?.value||null}
