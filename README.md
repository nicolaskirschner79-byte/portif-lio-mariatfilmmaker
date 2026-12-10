# Maria Filmmaker — Gerenciador do portfólio

Painel web para administrar os destaques do portfólio em formato Stories, com Supabase Auth, Database, Storage e atualização em tempo real.

## Acesso ao painel

URL: https://portif-lio-mariatfilmmaker.vercel.app/  
Repositório: https://github.com/nicolaskirschner79-byte/portif-lio-mariatfilmmaker

## Supabase

Projeto dedicado: **Mariatfilmmaker-Portfolio**  
Project ref: `rglekvpkralgkrqbxpyk`  
Região: `sa-east-1` (São Paulo)  
Dashboard: https://supabase.com/dashboard/project/rglekvpkralgkrqbxpyk

A configuração pública está em `portfolio-config.js`. Ela usa uma chave publishable; nenhuma chave secreta está incluída no repositório. Ela é separada do projeto usado pela captura de leads do site.

## Estrutura

```text
portfolio-config.js
Site/
  admin/
    index.html
    admin.js
    admin-schema.sql
    ADMIN_SETUP.md
  destaques.js
  destaques.css
supabase/
  migrations/
    20261210040234_create_portfolio_admin_system.sql
    20261210040428_move_portfolio_auth_helper_to_private_schema.sql
    20261210041132_enable_realtime_for_portfolio_content.sql
    20261210041445_split_portfolio_admin_write_policies.sql
    20261210041850_allowlist_portfolio_admin_email.sql
```

## Ativação do administrador

O banco, as políticas RLS, o bucket `portfolio`, a publicação Realtime e a lista privada de e-mails autorizados já foram provisionados. Crie ou convide a conta de autenticação com o endereço previamente combinado e confirme o e-mail; o banco vincula o usuário ao grupo administrativo automaticamente. Consulte [`Site/admin/ADMIN_SETUP.md`](Site/admin/ADMIN_SETUP.md). O painel não oferece cadastro público.

## Publicação

O projeto Vercel está vinculado ao GitHub e recebe automaticamente as próximas alterações no branch `main`. O painel fica em `/Site/admin/`. A integração do site público está no repositório [mariatfilmmaker02](https://github.com/nicolaskirschner79-byte/mariatfilmmaker02), com a seção de destaques em [`Site/site.html`](https://github.com/nicolaskirschner79-byte/mariatfilmmaker02/blob/main/Site/site.html).

O site público mantém a configuração Supabase do formulário de leads separada. Para o portfólio, use `portfolio-config.js` e os arquivos `Site/destaques.js` e `Site/destaques.css`.

## Segurança

- O painel não oferece cadastro público.
- A autorização de escrita depende de `public.portfolio_admins` e das políticas RLS no banco e no Storage.
- A leitura pública é limitada a destaques publicados e seus itens.
- `portfolio-config.js` contém somente a chave publishable pública. Nunca coloque chaves `service_role` ou `sb_secret_...` no navegador ou no GitHub.
