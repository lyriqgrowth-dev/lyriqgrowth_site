import {NextRequest,NextResponse} from 'next/server';
import {z} from 'zod';
import {mutationGuard,requireUser,resultError,supabase} from '../../../lib/server/supabase';
export const runtime='edge';
export async function GET(){try{const {token}=await requireUser();return NextResponse.json({items:await supabase('/rest/v1/support_tickets?select=id,subject,category,priority,description,status,created_at&order=created_at.desc&limit=100',{token})})}catch(e){return resultError(e)}}
export async function POST(req:NextRequest){try{mutationGuard(req);const {token,user}=await requireUser();const b=z.object({subject:z.string().min(3).max(150),description:z.string().min(10).max(3000),category:z.string().min(2).max(60),priority:z.enum(['low','normal','high'])}).parse(await req.json());const rows=await supabase('/rest/v1/support_tickets?select=id',{method:'POST',token,prefer:'return=representation',body:{...b,client_user_id:user.id}}) as {id:string}[];return NextResponse.json({id:rows[0].id},{status:201})}catch(e){return resultError(e)}}
