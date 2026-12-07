# Estado dos módulos e dependências externas

| Módulo | Estado atual | Próximo passo |
| --- | --- | --- |
| Site, catálogo, busca, páginas de 273 serviços, 13 planos, segmentos, ajuda/termos | Implementado no código local | Revisão de conteúdo e valores da planilha antes de publicar |
| Simulador | Cálculo local e envio real para D1 no Site privado; RPC PostgreSQL preparado | Verificar o fluxo hospedado com conta ChatGPT e depois configurar Supabase para produção |
| Cadastro/login/recuperação | Integração implementada com Supabase Auth | Credenciais, URLs autorizadas e testes reais de e-mail |
| Propostas | Criação admin, versão inicial, visualização, aceite/recusa/ajustes | Edição de versões, PDF, link seguro, contrato formal |
| Workspace | No Site privado, mostra pedidos reais do usuário no D1; estrutura Supabase para propostas/projetos | Propostas, comentários, arquivos, aprovações, finanças e notificações |
| Growth Admin | Leitura de dados, métricas parciais, alterações de preços/planos/etapas e CSV | CRM editável, gestão operacional, contabilidade e faturamento abrangentes |
| Advisor | Recomendador por regras ligado ao catálogo | IA backend somente após provedor configurado, limites e avaliação |
| Lyriq Core | Nenhum endpoint presumido | Inspecionar documentação real, criar adaptadores e testar |
| Pagamentos/assinaturas | Somente schema de preparação | Provedor autorizado/Core, credenciais, webhooks assinados, idempotência e reconciliação |
| E-mail/WhatsApp | Ausentes | Provedor e preferências de notificação |
| Armazenamento de anexos | Ausente | Bucket privado, política por recurso, URLs temporárias, inspeção e limite |
| Idiomas | Português brasileiro | Traduções reais e formatação multimoeda |
| Hospedagem | Não publicada | Homologação, configuração e validação antes de produção |

A planilha não inclui limites/entregáveis detalhados por plano, nem descrições completas por serviço. Não foram inventados. Faltam dados de contato institucionais reais, responsáveis pelo tratamento de dados e termos jurídicos aprovados.
