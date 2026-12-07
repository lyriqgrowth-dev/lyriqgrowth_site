import {NextRequest,NextResponse} from 'next/server';
import {env} from 'cloudflare:workers';
import {z} from 'zod';
import {getChatGPTUser} from '../../chatgpt-auth';
import {sourceCatalog,sourcePlans} from '../../../lib/shared/catalog';
import {simulate} from '../../../lib/shared/pricing';
import {ApiError,configured,mutationGuard,requireUser,resultError,supabase} from '../../../lib/server/supabase';
export const runtime='edge';
const schema=z.object({contact_name:z.string().min(2).max(100),contact_email:z.string().email().max(200),company:z.string().max(120).optional(),phone:z.string().max(35).optional(),segment:z.string().max(100).optional(),objectives:z.array(z.string().max(80)).max(12).optional(),description:z.string().min(15).max(5000),functionality:z.string().max(2000).optional(),visual_references:z.string().max(1000).optional(),deadline:z.string().max(80).optional(),budget_cents:z.number().int().min(0).max(1e10).nullable().optional(),maintenance:z.boolean().optional(),hosting:z.boolean().optional(),special_conditions:z.string().max(1000).optional(),plan_code:z.string().max(80).optional(),items:z.array(z.object({code:z.string().regex(/^LG-\d{3}$/),quantity:z.number().int().min(1).max(1000)})).max(40)});
export async function GET(){try{
 if(configured()){const {token}=await requireUser();return NextResponse.json({items:await supabase('/rest/v1/quotes?select=id,company,description,status,one_time_cents,monthly_cents,has_consultation,created_at,quote_items(service_code,service_name_snapshot,billing_unit_snapshot,quantity,unit_price_cents,total_cents)&order=created_at.desc&limit=100',{token})})}
 const user=await getChatGPTUser();if(!user)throw new ApiError('Entre com sua conta ChatGPT para acompanhar pedidos.',401);const db=env.DB;if(!db)throw new ApiError('Banco de testes indisponível.',503);
 const rows=await db.prepare('SELECT id, company, description, status, one_time_cents, monthly_cents, has_consultation, created_at FROM growth_quotes WHERE user_id=? ORDER BY created_at DESC LIMIT 100').bind(user.userId).all();
 return NextResponse.json({items:rows.results});
 }catch(e){return resultError(e)}}
export async function POST(req:NextRequest){try{
 mutationGuard(req);const data=schema.parse(await req.json());
 if(configured()){if(!data.items.length)throw new ApiError('Selecione um serviço para enviar com o banco principal.');const {token}=await requireUser();const id=await supabase('/rest/v1/rpc/submit_growth_quote',{method:'POST',token,body:{payload:data}});return NextResponse.json({id},{status:201})}
 const user=await getChatGPTUser();if(!user)throw new ApiError('Entre com sua conta ChatGPT antes de enviar.',401);const db=env.DB;if(!db)throw new ApiError('Banco de testes indisponível.',503);
 const recent=await db.prepare("SELECT COUNT(*) AS total FROM growth_quotes WHERE user_id=? AND created_at>?").bind(user.userId,new Date(Date.now()-3600000).toISOString()).first<{total:number}>();
 if((recent?.total||0)>=10)throw new ApiError('Limite de 10 pedidos por hora. Tente novamente depois.',429);
 const plan=data.plan_code?sourcePlans.find(p=>p.code===data.plan_code):null;if(data.plan_code&&!plan)throw new ApiError('Plano não encontrado.');if(!data.items.length&&!plan)throw new ApiError('Selecione um serviço ou plano.');let estimated;try{estimated=data.items.length?simulate(data.items,sourceCatalog):{lines:[],one_time_cents:0,monthly_cents:0,has_consultation:false}}catch(e){throw new ApiError(e instanceof Error?e.message:'Seleção inválida.')}
 const id=crypto.randomUUID(),created=new Date().toISOString();
 const statements=[db.prepare('INSERT INTO growth_quotes (id,user_id,contact_name,contact_email,company,phone,segment,objectives,description,functionality,visual_references,deadline,budget_cents,maintenance,hosting,special_conditions,status,one_time_cents,monthly_cents,has_consultation,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)').bind(id,user.userId,data.contact_name,data.contact_email,data.company||null,data.phone||null,data.segment||null,JSON.stringify(data.objectives||[]),data.description,data.functionality||null,data.visual_references||null,data.deadline||null,data.budget_cents??null,data.maintenance?1:0,data.hosting?1:0,data.special_conditions||null,'new',estimated.one_time_cents+(plan?.setup_cents||0),estimated.monthly_cents+(plan?.monthly_cents||0),estimated.has_consultation?1:0,created)];
 for(const line of estimated.lines){const service=sourceCatalog.find(s=>s.code===line.code)!;statements.push(db.prepare('INSERT INTO growth_quote_items (id,quote_id,service_code,service_name,billing_unit,unit_price_cents,quantity,total_cents) VALUES (?,?,?,?,?,?,?,?)').bind(crypto.randomUUID(),id,line.code,service.name,line.billing_unit,line.unit_cents,line.quantity,line.total_cents))}
 if(plan)statements.push(db.prepare('INSERT INTO growth_quote_items (id,quote_id,service_code,service_name,billing_unit,unit_price_cents,quantity,total_cents) VALUES (?,?,?,?,?,?,?,?)').bind(crypto.randomUUID(),id,'PLAN-'+plan.code,plan.name,plan.monthly_cents?'mês':'projeto',plan.monthly_cents??plan.setup_cents,1,plan.monthly_cents??plan.setup_cents));await db.batch(statements);return NextResponse.json({id},{status:201});
 }catch(e){return resultError(e)}}
