# Segurança e limites da verificação

- Autenticação por Supabase Auth; JWT do usuário em cookie HttpOnly/Secure (em produção), SameSite=Lax. A API usa a chave anon e o token do usuário, preservando RLS. Não usa service role.
- RLS aplicada às tabelas, com acesso de cliente por `auth.uid()`, leitura pública apenas do catálogo e papel admin para gestão. As funções de orçamento/proposta foram criadas `SECURITY DEFINER`, revogadas de `PUBLIC` e concedidas a `authenticated`; verificam dono/admin e limites.
- O preço do orçamento é consultado no servidor SQL e congelado em `quote_items`. Desconto só entra em proposta criada por admin. Aceite registra o autor e exige status válido; não gera contrato ou pagamento automaticamente.
- APIs usam Zod, consultas PostgREST com seletor codificado, verificação de origem e tamanho básico de corpo. Conteúdo de texto é renderizado pelo React, evitando HTML não confiável.
- Dados de pagamento têm schema de preparação, mas **nenhum pagamento é processado**. Não há armazenamento de cartão.
- Arquivos privados e envio de notificações ainda não foram implementados; não prometa segurança de upload não existente.

**Pendente antes da produção:** ensaios com Supabase real e dois usuários de organizações diferentes, revisão de privilégios de funções e SQL por especialista, rate limiting no edge (além do limite SQL de 10 orçamentos/hora), mecanismos antispam para cadastro/recuperação, rotação e renovação de sessão automática, armazenamento privado e auditoria de anexos, testes de CSRF/XSS/IDOR, revisão jurídica/LGPD, testes WCAG 2.2 AA e proteção de webhooks ao integrar pagamentos. Não foi realizada auditoria de penetração.
