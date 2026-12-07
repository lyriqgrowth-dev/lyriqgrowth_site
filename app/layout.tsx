import type {Metadata} from 'next';
import {SiteHeader,SiteFooter} from './site-chrome';
import './globals.css';
import './refinements.css';
const origin=process.env.NEXT_PUBLIC_SITE_URL||'http://localhost:5173';
export const metadata:Metadata={metadataBase:new URL(origin),title:{default:'Lyriq Growth — Technology. Creativity. Growth.',template:'%s | Lyriq Growth'},description:'Desenvolvimento, design, marketing e tecnologia para empresas. Explore os serviços e solicite uma proposta personalizada.',icons:{icon:'/growth-logo.png'},openGraph:{type:'website',locale:'pt_BR',siteName:'Lyriq Growth',title:'Lyriq Growth',description:'Technology. Creativity. Growth.'},robots:{index:process.env.NODE_ENV==='production',follow:process.env.NODE_ENV==='production'}};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="pt-BR"><body><SiteHeader/>{children}<SiteFooter/></body></html>}
