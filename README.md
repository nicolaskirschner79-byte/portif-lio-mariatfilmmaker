# Maria Filmmaker — Gerenciador do portfólio

Painel web para administrar os destaques em formato Stories do portfólio da Maria Filmmaker, com Supabase Auth, Database e Storage.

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
```

## Estado da configuração

Os arquivos do painel estão preparados, mas a conexão Supabase fica intencionalmente com valores de configuração de exemplo até que o projeto dedicado seja criado. Não reutilize a URL/chave de outro projeto.

Siga [`Site/admin/ADMIN_SETUP.md`](Site/admin/ADMIN_SETUP.md) para configurar a URL, a chave publishable, executar o SQL, cadastrar o administrador e integrar os destaques ao `Site/site.html` do site público.

## Segurança

Não há cadastro público. O acesso administrativo depende de usuário criado manualmente no Supabase e incluído em `public.portfolio_admins`. A chave `service_role`/`secret` nunca deve ser usada no frontend.
