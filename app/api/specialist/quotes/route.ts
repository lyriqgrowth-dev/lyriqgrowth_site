import {NextRequest,NextResponse} from 'next/server';
import {env} from 'cloudflare:workers';
import {z} from 'zod';
import {getChatGPTUser} from '../../../chatgpt-auth';
import {isSpecialist} from '../../../../lib/server/growth-conversations';
import {ApiError,configured,mutationGuard,requireAdmin,resultError,supabase} from '../../../../lib/server/supabase';
export const runtime='edge';
async function access(){if(configured())throw new ApiError('Painel do especialista no banco principal ainda não configurado.',503);const user=await getChatGPTUser();if(!user)throw new ApiError('Entre com ChatGPT.',401);if(!isSpecialist(user.userId))throw new ApiError('Acesso restrito.',403);if(!env.DB)throw new ApiError('Banco indisponível.',503);return {user,db:env.DB}}
export async function GET(){try{
  if(configured()){
    const {token,user}=await requireAdmin();
    const [quotes,assignments]=await Promise.all([
      supabase('/rest/v1/quotes?select=id,contact_name,company,description,status,created_at&order=created_at.desc&limit=100',{token}) as Promise<{id:string;contact_name:string;company:string|null;description:string;status:string;created_at:string}[]>,
      supabase('/rest/v1/growth_quote_assignments?select=quote_id,specialist_id',{token}) as Promise<{quote_id:string;specialist_id:string}[]>
    ]);
    const assigned=new Map(assignments.map(a=>[a.quote_id,a.specialist_id]));
    return NextResponse.json({items:quotes.filter(q=>!assigned.has(q.id)||assigned.get(q.id)===user.id).map(q=>({...q,specialist_id:assigned.get(q.id)||null}))},{headers:{'Cache-Control':'no-store'}});
  }
  const {db,user}=await access();const quotes=(await db.prepare('SELECT q.id,q.contact_name,q.company,q.description,q.status,q.created_at,a.specialist_id FROM growth_quotes q LEFT JOIN growth_quote_assignments a ON a.quote_id=q.id WHERE a.specialist_id=? OR a.specialist_id IS NULL ORDER BY q.created_at DESC LIMIT 100').bind(user.userId).all()).results;return NextResponse.json({items:quotes},{headers:{'Cache-Control':'no-store'}})
}catch(e){return resultError(e)}}
export async function POST(req:NextRequest){try{
  mutationGuard(req);
  const {id}=z.object({id:z.string().uuid()}).strict().parse(await req.json());
  if(configured()){const {token}=await requireAdmin();await supabase('/rest/v1/rpc/claim_growth_quote',{method:'POST',token,body:{target:id}});return NextResponse.json({ok:true})}
  const {db,user}=await access();const quote=await db.prepare('SELECT id FROM growth_quotes WHERE id=?').bind(id).first();if(!quote)throw new ApiError('Pedido não encontrado.',404);const existing=await db.prepare('SELECT specialist_id FROM growth_quote_assignments WHERE quote_id=?').bind(id).first<{specialist_id:string}>();if(existing&&existing.specialist_id!==user.userId)throw new ApiError('Pedido já atribuído a outro especialista.',409);await db.prepare('INSERT OR IGNORE INTO growth_quote_assignments (quote_id,specialist_id,assigned_at) VALUES (?,?,?)').bind(id,user.userId,new Date().toISOString()).run();return NextResponse.json({ok:true})
}catch(e){return resultError(e)}}
