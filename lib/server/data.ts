import {configured,supabase} from './supabase';
import {sourceCatalog,sourcePlans} from '../shared/catalog';
export async function catalog(){return configured()?await supabase('/rest/v1/services?select=*&order=code.asc&limit=500') as typeof sourceCatalog:sourceCatalog}
export async function plans(){return configured()?await supabase('/rest/v1/plans?select=*&order=name.asc') as typeof sourcePlans:sourcePlans}
