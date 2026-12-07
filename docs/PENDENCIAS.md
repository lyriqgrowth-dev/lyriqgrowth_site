# Estado dos módulos e dependências externas

| Módulo | Estado atual | Próximo passo |
| --- | --- | --- |
| Site, catálogo, busca, páginas de 273 serviços, 13 planos, segmentos, ajuda/termos | Implementado no código local | Revisão de conteúdo e valores da planilha antes de publicar |
| Simulador | Cálculo local e envio real para D1 no Site privado; RPC PostgreSQL preparado | Verificar o fluxo hospedado com conta ChatGPT e depois configurar Supabase para produção |
| Cadastro/login/recuperação | Integração implementada com Supabase Auth | Credenciais, URLs autorizadas e testes reais de e-mail |
| Propostas | Criação admin, versão inicial, visualização, aceite/recusa/ajustes | Edição de versões, PDF, link seguro, contrato formal |
| Workspace | No Site privado, mostra pedidos reais do usuário no D1; estrutura Supabase para propostas/projetos | Propostas, comentários, arquivos, aprovações, finanças e notificações |
| Growth Admin | Leitura de dados, métricas parciais, alterações de preços/planos/etapas e CSV | CRM editável, gestão operacional, contabilidade e faturamento abrangentes |
| Advisor | Guia interativo por objetivo, segmento, dificuldade e orçamento; recomenda somente serviços disponíveis do catálogo e transfere seleção ao simulador | Melhorar curadoria comercial e considerar IA no backend somente após provedor configurado, limites e avaliação |
| Conversa cliente–especialista | D1 ativo no Site; caminho Supabase Auth/PostgreSQL com RLS preparado na migration 003 | Testar cadastro, especialista admin e cliente em contas distintas antes de mudar o backend; adicionar leitura/notificações |
| Entregas no portal | R2 privado e metadados no D1 ativo; caminho PostgreSQL/RLS preparado na migration 003 | Testar upload/download/aprovação em duas contas, versões formais e comentário obrigatório na revisão |
| Lyriq Core | Nenhum endpoint presumido | Inspecionar documentação real, criar adaptadores e testar |
| Pagamentos/assinaturas | Somente schema de preparação | Provedor autorizado/Core, credenciais, webhooks assinados, idempotência e reconciliação |
| E-mail/WhatsApp | Ausentes | Provedor e preferências de notificação |
| Armazenamento de anexos | Ausente | Bucket privado, política por recurso, URLs temporárias, inspeção e limite |
| Idiomas | Português brasileiro | Traduções reais e formatação multimoeda |
| Hospedagem | Site de teste privado publicado em lyriq-growth-teste-2027.rogerioweymar.chatgpt.site | Homologação com conta do proprietário; publicação no domínio definitivo depende de autorização |

A planilha não inclui limites/entregáveis detalhados por plano, nem descrições completas por serviço. Não foram inventados. Faltam dados de contato institucionais reais, responsáveis pelo tratamento de dados e termos jurídicos aprovados.

## Próximo fluxo comercial pedido pelo proprietário

1. Cliente monta e registra orçamento, sem pagamento automático.
2. Especialista autorizado assume o pedido em `/especialista` e responde na conversa vinculada ao orçamento. Mensagens ficam persistidas e isoladas por pedido.
3. Proposta aprovada e contrato formal criam o projeto; a equipe publica entregáveis privados com versão e pedido de aprovação.
4. Cliente comenta, aprova ou pede revisão no mesmo portal.
5. Cobrança nasce da proposta/contrato aprovado; o pagamento só muda para confirmado após evento válido do provedor ou ação administrativa auditada. Nenhuma tela deve sugerir checkout operacional antes da integração e teste do provedor.

Prioridade seguinte: configurar uma conta real de especialista e validar diálogo, arquivo e aprovação entre dois usuários; depois criar cobranças vinculadas a propostas aprovadas e integrar um provedor autorizado. O Lyriq Core só pode ser usado após inspeção de seus endpoints reais.

## Supabase de homologação — 07/12/2026

- Projeto `pdqjpjhqizpfveymcfyv`: migrations 001–004 aplicadas; 273 serviços, 13 planos, 17 categorias e 62 políticas verificadas no SQL Editor. Três novas tabelas de colaboração têm RLS habilitado.
- Cópia privada: `https://lyriq-growth-supabase-homologacao.rogerioweymar.chatgpt.site` com `GROWTH_DATA_BACKEND=supabase`. API hospedada confirmou catálogo do banco (LG-001), 13 planos e resposta 401 para orçamentos sem login.
- Site privado original permanece em D1; API hospedada confirmou catálogo da planilha e storage ativo. Os pedidos D1 não são migrados automaticamente entre identidades ChatGPT e Supabase Auth.
- Auth Site URL aponta para a homologação e o redirecionamento de recuperação foi permitido. Falta cadastro real confirmado, promoção controlada da conta administrativa, testes de orçamento, mensagens, upload, aprovação e isolamento entre contas. Sem esses testes, não ativar Supabase no site original.
- A senha do PostgreSQL foi compartilhada na conversa e precisa ser trocada pelo proprietário; não foi armazenada no código, no GitHub nem no ambiente do Site. A chave publicável está configurada como variável secreta do Site por higiene operacional.
