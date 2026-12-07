"""Convert the approved workbook to deterministic JSON and idempotent seed SQL.
Usage: python scripts/import_catalog.py path/to/Lyriq_Growth_Tabela_2027.xlsx
Requires openpyxl for authoring/import; runtime does not need it.
"""
import json
import sys
from pathlib import Path
import openpyxl

root=Path(__file__).resolve().parents[1]
source=Path(sys.argv[1]) if len(sys.argv)>1 else root/'data'/'Lyriq_Growth_Tabela_2027.xlsx'
book=openpyxl.load_workbook(source,read_only=True,data_only=True)
categories={'Web','Commerce','Apps','Software','AI','Social','Ads','Branding','Design','Studio','SEO','Content','Cloud','Security','Data','Esports','Consulting'}
services=[]
for row in book['Catálogo'].values:
    if not row or not isinstance(row[0],str) or not row[0].startswith('LG-'):continue
    code,category,name,price,unit,phase=row[:6]
    if category not in categories:raise ValueError(f'Unknown category {category}')
    if price is not None and (not isinstance(price,(int,float)) or price<0):raise ValueError(f'Invalid price {code}')
    services.append({'code':code,'category':category,'name':name,'price_cents':None if price is None else int(round(price*100)),'billing_unit':unit,'phase':phase,'availability':'available' if phase=='Lançamento' else 'planned','summary':None,'details':None,'deliverables':[],'requirements':[],'estimated_days':None,'complements':[],'options':[]})
if len(services)!=273 or len({s['code'] for s in services})!=273:raise ValueError('Expected 273 unique services')
plans=[]
for row in book['Planos e pacotes'].values:
    if not row or not isinstance(row[0],str) or row[0] in {'Plano','LYRIQ GROWTH / PLANOS'} or row[0].startswith('Mensalidades'):continue
    name,setup,monthly,scope=row[:4]
    plans.append({'code':name.lower().replace(' ','-'),'name':name,'setup_cents':None if setup is None else int(round(setup*100)),'monthly_cents':None if monthly is None else int(round(monthly*100)),'scope':scope,'availability':'available' if name.startswith(('Social','Care','Growth')) else 'planned'})
if len(plans)!=13:raise ValueError('Expected 13 plans')
conditions={r[0]:r[1] for r in book['Condições'].values if r and isinstance(r[0],str) and r[0] not in {'Tema','LYRIQ GROWTH / CONDIÇÕES COMERCIAIS'} and r[1]}
(root/'data'/'catalog.json').write_text(json.dumps(services,ensure_ascii=False,indent=2)+'\n')
(root/'data'/'plans.json').write_text(json.dumps(plans,ensure_ascii=False,indent=2)+'\n')
(root/'data'/'conditions.json').write_text(json.dumps(conditions,ensure_ascii=False,indent=2)+'\n')
q=lambda x:'NULL' if x is None else "'"+str(x).replace("'","''")+"'"
lines=['-- Generated from Lyriq_Growth_Tabela_2027.xlsx; 273 services and 13 plans.','-- Run after 001_platform.sql. Catalog edits in production belong in the admin UI.','BEGIN;']
for s in services:
 lines.append('INSERT INTO public.services (code,category_code,name,price_cents,billing_unit,phase,availability) VALUES ('+','.join([q(s['code']),q(s['category']),q(s['name']),str(s['price_cents']) if s['price_cents'] is not None else 'NULL',q(s['billing_unit']),q(s['phase']),q(s['availability'])])+') ON CONFLICT (code) DO NOTHING;')
for p in plans:
 lines.append('INSERT INTO public.plans (code,name,setup_cents,monthly_cents,scope,availability) VALUES ('+','.join([q(p['code']),q(p['name']),str(p['setup_cents']) if p['setup_cents'] is not None else 'NULL',str(p['monthly_cents']) if p['monthly_cents'] is not None else 'NULL',q(p['scope']),q(p['availability'])])+') ON CONFLICT (code) DO NOTHING;')
lines.append('COMMIT;')
(root/'sql'/'002_catalog_seed.sql').write_text('\n'.join(lines)+'\n')
print(f'Imported {len(services)} services in {len(categories)} divisions and {len(plans)} plans')
