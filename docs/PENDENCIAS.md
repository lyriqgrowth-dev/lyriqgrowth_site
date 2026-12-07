# Estado dos módulos e dependências externas

| Módulo | Estado atual | Próximo passo |
| --- | --- | --- |
| Site, catálogo, busca, páginas de 273 serviços, 13 planos, segmentos, ajuda/termos | Implementado no código local | Revisão de conteúdo e valores da planilha antes de publicar |
| Simulador | Interface e cálculo local; envio via RPC PostgreSQL | Configurar Supabase de testes e executar integração ponta a ponta |
| Cadastro/login/recuperação | Integração implementada com Supabase Auth | Credenciais, URLs autorizadas e testes reais de e-mail |
| Propostas | Criação admin, versão inicial, visualização, aceite/recusa/ajustes | Edição de versões, PDF, link seguro, contrato formal |
| Workspace | Visão real de orçamentos, propostas, etapas de projetos e chamados | Comentários, arquivos, aprovações, finanças e notificações |
| Growth Admin | Leitura de dados, métricas parciais, alterações de preços/planos/etapas e CSV | CRM editável, gestão operacional, contabilidade e faturamento abrangentes |
| Advisor | Recomendador por regras ligado ao catálogo | IA backend somente após provedor configurado, limites e avaliação |
| Lyriq Core | Nenhum endpoint presumido | Inspecionar documentação real, criar adaptadores e testar |
| Pagamentos/assinaturas | Somente schema de preparação | Provedor autorizado/Core, credenciais, webhooks assinados, idempotência e reconciliação |
| E-mail/WhatsApp | Ausentes | Provedor e preferências de notificação |
| Armazenamento de anexos | Ausente | Bucket privado, política por recurso, URLs temporárias, inspeção e limite |
| Idiomas | Português brasileiro | Traduções reais e formatação multimoeda |
| Hospedagem | Não publicada | Homologação, configuração e validação antes de produção |

A planilha não inclui limites/entregáveis detalhados por plano, nem descrições completas por serviço. Não foram inventados. Faltam dados de contato institucionais reais, responsáveis pelo tratamento de dados e termos jurídicos aprovados.
