import {NextRequest,NextResponse} from 'next/server';
import {env} from 'cloudflare:workers';
import {configured,resultError,supabase} from '../../../lib/server/supabase';
import {sourceCatalog} from '../../../lib/shared/catalog';
export const runtime='edge';
export async function GET(req:NextRequest){
  try{
    const query=req.nextUrl.searchParams;
    let rows:unknown[]=configured()?await supabase('/rest/v1/services?select=*&order=code.asc&limit=500') as unknown[]:sourceCatalog;
    const category=query.get('category'),search=query.get('q')?.toLocaleLowerCase('pt-BR'),mode=query.get('billing'),availability=query.get('availability');
    rows=rows.filter(x=>{const r=x as {name:string,code:string,category_code?:string,category?:string,billing_unit:string,availability:string,price_cents:number|null};return (!category||category==='all'||(r.category_code||r.category)===category)&&(!search||`${r.name} ${r.code}`.toLocaleLowerCase('pt-BR').includes(search))&&(!mode||mode==='all'||r.billing_unit===mode)&&(!availability||availability==='all'||r.availability===availability)&&(!query.get('max')||r.price_cents===null||r.price_cents<=Number(query.get('max'))*100)});
    return NextResponse.json({items:rows,source:configured()?'database':'workbook-preview',storage:Boolean(configured()||env.DB),count:rows.length});
  }catch(e){return resultError(e)}
}
