import {NextRequest,NextResponse} from 'next/server';
import {z} from 'zod';
import {mutationGuard,requireAdmin,resultError,supabase,ApiError} from '../../../../lib/server/supabase';
export const runtime='edge';
const allowed=['quotes','leads','opportunities','services','plans','projects','support_tickets','invoices','expenses','audit_logs'] as const;
export async function GET(_req:NextRequest,{params}:{params:Promise<{resource:string}>}){try{const {resource}=await params;if(!allowed.includes(resource as typeof allowed[number]))throw new ApiError('Não encontrado',404);const {token}=await requireAdmin();const items=await supabase(`/rest/v1/${resource}?select=*&limit=${resource==='services'?500:200}&order=${['services','plans'].includes(resource)?'code.asc':'created_at.desc'}`,{token});return NextResponse.json({items})}catch(e){return resultError(e)}}
export async function PATCH(req:NextRequest,{params}:{params:Promise<{resource:string}>}){try{mutationGuard(req);const {resource}=await params;if(!['services','plans','quotes','support_tickets'].includes(resource))throw new ApiError('Não encontrado',404);const {token}=await requireAdmin();const b=await req.json() as Record<string,unknown>;
  let id='',patch:Record<string,unknown>={};
  if(resource==='services'){id=z.string().regex(/^LG-\d{3}$/).parse(b.code);patch=z.object({name:z.string().min(2).max(150).optional(),summary:z.string().max(500).nullable().optional(),details:z.string().max(5000).nullable().optional(),price_cents:z.number().int().min(0).max(1e10).nullable().optional(),availability:z.enum(['available','consultation','planned','unavailable']).optional()}).strict().parse(b.patch)}
  if(resource==='plans'){id=z.string().min(2).max(80).parse(b.code);patch=z.object({setup_cents:z.number().int().min(0).nullable().optional(),monthly_cents:z.number().int().min(0).nullable().optional(),scope:z.string().max(1000).optional(),availability:z.enum(['available','consultation','planned','unavailable']).optional()}).strict().parse(b.patch)}
  if(resource==='quotes'){id=z.string().uuid().parse(b.id);patch=z.object({status:z.enum(['new','qualification','quoted','negotiation','closed'])}).strict().parse(b.patch)}
  if(resource==='support_tickets'){id=z.string().uuid().parse(b.id);patch=z.object({status:z.enum(['open','in_progress','resolved','closed'])}).strict().parse(b.patch)}
  const selector=resource==='services'||resource==='plans'?'code':'id';
  const rows=await supabase(`/rest/v1/${resource}?${selector}=eq.${encodeURIComponent(id)}&select=${selector}`,{method:'PATCH',token,prefer:'return=representation',body:patch}) as unknown[];
  if(!rows.length)throw new ApiError('Registro não encontrado',404);return NextResponse.json({ok:true});
 }catch(e){return resultError(e)}}
