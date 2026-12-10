# Maria Filmmaker — Gerenciador do portfólio

Painel web para administrar os destaques do portfólio em formato Stories, com Supabase Auth, Database, Storage e atualização em tempo real.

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
    20261210030000_create_portfolio_admin_system.sql
```

## Ativação do administrador

O banco, as políticas RLS, o bucket `portfolio` e a publicação Realtime já foram provisionados. Crie o usuário em **Supabase → Authentication → Users → Add user** e depois insira o UUID em `public.portfolio_admins`. Consulte [`Site/admin/ADMIN_SETUP.md`](Site/admin/ADMIN_SETUP.md). O painel não oferece cadastro público.

## Publicação

Publique este repositório como site estático com a raiz do repositório como diretório de publicação. O painel ficará em `/Site/admin/`. Para integrar ao site público em outro repositório, copie `portfolio-config.js`, `Site/destaques.js` e `Site/destaques.css`, coloque o elemento `<div id="hl-row"></div>` na seção do portfólio e carregue os dois arquivos de apresentação. O guia tem o passo a passo.
