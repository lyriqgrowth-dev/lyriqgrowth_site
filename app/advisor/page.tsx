import type {Metadata} from 'next';
import Advisor from './rule-advisor';
export const metadata:Metadata={title:'Growth Advisor',description:'Encontre serviços Lyriq Growth a partir do catálogo oficial.'};
export default function AdvisorPage(){return <main className="section wrap page-main"><p className="eyebrow">GROWTH ADVISOR / GUIA COMERCIAL</p><h1>Descubra por onde<br/><em>começar.</em></h1><p className="page-lead">Responda algumas perguntas. As recomendações usam regras transparentes e apenas os serviços existentes na tabela. Um projeto complexo merece avaliação humana.</p><Advisor/></main>}
