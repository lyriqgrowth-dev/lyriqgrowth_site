import {NextRequest,NextResponse} from 'next/server';
import {z} from 'zod';
import {mutationGuard,requireUser,resultError,supabase} from '../../../../lib/server/supabase';
export const runtime='edge';
export async function POST(req:NextRequest,{params}:{params:Promise<{id:string}>}){try{mutationGuard(req);const {id}=await params;z.string().uuid().parse(id);const {token}=await requireUser();const b=z.object({decision:z.enum(['accepted','rejected','changes_requested']),note:z.string().max(2000).default('')}).parse(await req.json());const status=await supabase('/rest/v1/rpc/respond_growth_proposal',{method:'POST',token,body:{target:id,decision:b.decision,note:b.note}});return NextResponse.json({status})}catch(e){return resultError(e)}}
