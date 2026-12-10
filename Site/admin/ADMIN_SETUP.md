# Painel administrador — Maria Filmmaker

O banco e o bucket `portfolio` já foram criados no projeto dedicado **Mariatfilmmaker-Portfolio** (`rglekvpkralgkrqbxpyk`), na região São Paulo. O SQL está versionado em `admin-schema.sql` e também em `supabase/migrations/`.

## Ativar o acesso administrativo (uma única vez)

1. Abra o projeto [Mariatfilmmaker-Portfolio](https://supabase.com/dashboard/project/rglekvpkralgkrqbxpyk).
2. Entre em **Authentication → Users → Add user** e crie o usuário administrador com o e-mail que será usado no painel. Não existe botão de cadastro no painel.
3. Copie o UUID do usuário recém-criado e rode no **SQL Editor**:

   ```sql
   insert into public.portfolio_admins (user_id)
   values ('UUID-DO-USUARIO-AQUI')
   on conflict (user_id) do nothing;
   ```

4. Publique o repositório como site estático e acesse `/Site/admin/`. Entre com o e-mail e a senha criados no passo 2.

## Uso

- **Novo destaque:** crie círculos como Casamentos, Marcas ou Bastidores.
- **Capa:** toque na capa para enviar uma imagem.
- **Conteúdo:** envie foto/vídeo (máximo 50 MB) ou cole o link de um post/reel público do Instagram.
- **Organização:** use ↑ e ↓ para reordenar; 🗑 para remover; “Visível no site” para publicar ou ocultar.
- As alterações são salvas no Supabase; não é necessário editar os arquivos ou fazer novo deploy para atualizar o conteúdo.

## Integração no site público

No `Site/site.html` do site público, mantenha o elemento `<div class="hl-row" id="hl-row"></div>` dentro da seção de portfólio, inclua `<link rel="stylesheet" href="destaques.css">` no `<head>` e carregue `<script src="destaques.js" defer></script>` antes de `</body>`. Publique também a pasta `leads/` na raiz do domínio para que `/leads/supabase-config.js` seja acessível. Os arquivos `Site/destaques.js` e `Site/destaques.css` deste repositório implementam os destaques e o visualizador.

## Segurança

- O painel não oferece cadastro público. A autorização de escrita depende de `public.portfolio_admins` e das políticas RLS no banco e no Storage.
- As tabelas públicas retornam apenas destaques publicados e itens pertencentes a destaques publicados.
- A chave `sb_publishable_...` presente no frontend é uma chave pública, limitada pelas políticas RLS. Nunca coloque chaves `service_role` ou `sb_secret_...` em arquivos do navegador ou no GitHub.

## Instagram

Links de Reels/posts são incorporados pelo player oficial do Instagram e precisam estar públicos. Para reprodução direta no site, envie o arquivo de vídeo.
