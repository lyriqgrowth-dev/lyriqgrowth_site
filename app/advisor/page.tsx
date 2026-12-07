import type {Metadata} from 'next';
import Advisor from './rule-advisor';
export const metadata:Metadata={title:'Growth Advisor',description:'Encontre serviços Lyriq Growth a partir do catálogo oficial.'};
export default function AdvisorPage(){return <main className="section wrap page-main"><p className="eyebrow">LYRIQ GROWTH / GROWTH ADVISOR</p><h1>O próximo passo<br/><em>começa aqui.</em></h1><p className="page-lead">Um guia para explorar soluções da tabela comercial e selecionar o que vai entrar no seu orçamento.</p><Advisor/></main>}
