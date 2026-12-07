import type {MetadataRoute} from 'next';
export default function robots():MetadataRoute.Robots{const base=process.env.NEXT_PUBLIC_SITE_URL||'http://localhost:5173';return {rules:[{userAgent:'*',allow:['/','/catalogo','/planos','/servicos','/segmentos'],disallow:['/admin','/workspace','/api','/orcamento','/propostas']}],sitemap:`${base.replace(/\/$/,'')}/sitemap.xml`}}
