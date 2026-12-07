import type {Metadata} from 'next';
import {catalog} from '../../lib/server/data';
import CatalogClient from './catalog-client';
export const dynamic='force-dynamic';
export const metadata:Metadata={title:'Catálogo de serviços',description:'Explore o catálogo completo de 273 serviços da Lyriq Growth, com preços iniciais e disponibilidade.'};
export default async function CatalogPage(){const items=await catalog();return <main className="section wrap page-main"><p className="eyebrow">CATÁLOGO / 2027</p><h1>Encontre a solução<br/><em>para seu próximo passo.</em></h1><p className="page-lead">273 serviços, 17 divisões. Os preços são referências iniciais da tabela comercial e variam conforme escopo. Itens planejados podem ser consultados, sem promessa de entrega imediata.</p><CatalogClient initial={items}/></main>}
