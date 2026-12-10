# Maria Filmmaker — Gerenciador do portfólio

Painel web para administrar os destaques do portfólio em formato Stories, com Supabase Auth, Database e Storage.

## Supabase

Projeto dedicado: **Mariatfilmmaker-Portfolio**  
Project ref: `rglekvpkralgkrqbxpyk`  
Região: `sa-east-1` (São Paulo)  
Dashboard: https://supabase.com/dashboard/project/rglekvpkralgkrqbxpyk

O cliente usa uma chave publishable pública. Nenhuma chave secreta está incluída neste repositório.

## Estrutura

```text
Site/
  admin/
    index.html
    admin.js
    admin-schema.sql
    ADMIN_SETUP.md
  destaques.js
  destaques.css
leads/
  supabase-config.js
supabase/
  migrations/
    20261210030000_create_portfolio_admin_system.sql
```

## Ativação do administrador

O banco, as políticas RLS e o bucket `portfolio` já foram provisionados. Crie o usuário em **Supabase → Authentication → Users → Add user** e depois insira o UUID em `public.portfolio_admins`. Consulte [`Site/admin/ADMIN_SETUP.md`](Site/admin/ADMIN_SETUP.md). O painel não tem cadastro público.

## Publicação

Publique este repositório como site estático com a raiz do repositório como diretório de publicação. O painel ficará em `/Site/admin/`. Para integrar ao site de produção existente, copie `Site/destaques.js`, `Site/destaques.css` e `leads/supabase-config.js` para os caminhos indicados no guia.
