import {NextResponse} from 'next/server';
import {configured,resultError,supabase} from '../../../lib/server/supabase';
import {sourcePlans} from '../../../lib/shared/catalog';
export const runtime='edge';
export async function GET(){try{return NextResponse.json({items:configured()?await supabase('/rest/v1/plans?select=*&order=name.asc'):sourcePlans,source:configured()?'database':'workbook-preview'})}catch(e){return resultError(e)}}
