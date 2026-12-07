import type {Metadata} from 'next';
import QuoteWizard from './quote-wizard';
export const metadata:Metadata={title:'Solicitar orçamento',description:'Monte uma estimativa e envie seu projeto para análise comercial.'};
export default function QuotePage(){return <main className="section wrap page-main"><p className="eyebrow">LYRIQ GROWTH / ORÇAMENTO</p><h1>Comece pelo que<br/><em>você precisa.</em></h1><p className="page-lead">Selecione serviços, informe o orçamento disponível e descreva o escopo. A estimativa não constitui preço final nem concede descontos automaticamente.</p><QuoteWizard/></main>}
