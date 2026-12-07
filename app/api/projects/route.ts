import {NextResponse} from 'next/server';
import {requireUser,resultError,supabase} from '../../../lib/server/supabase';
export const runtime='edge';
export async function GET(){try{const {token}=await requireUser();const items=await supabase('/rest/v1/projects?select=id,name,description,status,starts_at,due_at,milestones(id,name,status,position,due_at),deliverables(id,title,description,version,status)&order=created_at.desc&limit=100',{token});return NextResponse.json({items})}catch(e){return resultError(e)}}
