# Painel administrador — Maria Filmmaker

O projeto dedicado **Mariatfilmmaker-Portfolio** (`rglekvpkralgkrqbxpyk`), na região São Paulo, já possui tabelas, RLS, bucket de mídia e Realtime. O SQL está versionado em `admin-schema.sql` e `supabase/migrations/`.

## Ativar o acesso administrativo (uma única vez)

1. Abra o projeto [Mariatfilmmaker-Portfolio](https://supabase.com/dashboard/project/rglekvpkralgkrqbxpyk).
2. Entre em **Authentication → Users → Add user** e crie o usuário administrador com o e-mail que será usado no painel. Não existe botão de cadastro público no painel.
3. Copie o UUID do usuário recém-criado e execute no **SQL Editor**:

   ```sql
   insert into public.portfolio_admins (user_id)
   values ('UUID-DO-USUARIO-AQUI')
   on conflict (user_id) do nothing;
   ```

4. Publique o repositório como site estático com a raiz do repositório como diretório de publicação. Acesse `/Site/admin/` e entre com o e-mail e senha criados no passo 2.

## O que o painel permite

- Criar e renomear destaques (por exemplo: Casamentos, Marcas e Bastidores).
- Alterar a imagem de capa.
- Enviar fotos e vídeos ou adicionar o link de um post/reel público do Instagram.
- Editar legendas, reordenar conteúdo, publicar/ocultar e excluir destaques ou itens.
- Atualizar o site público em tempo real por Supabase Realtime, sem novo deploy, depois que ele estiver integrado.

O upload aceita JPG, PNG, WebP, MP4, MOV e WebM, até 50 MB por arquivo.

## Integrar ao site público existente

O site público usa uma conexão de captura de leads própria. **Não substitua nem altere** `/leads/supabase-config.js`, pois esse arquivo pertence ao fluxo de leads.

1. Copie `portfolio-config.js` deste repositório para a raiz do site público.
2. Copie `Site/destaques.js` e `Site/destaques.css` para a pasta `Site/` do site público.
3. Na seção de portfólio do `Site/site.html`, adicione o contêiner:

   ```html
   <div class="hl-row" id="hl-row" role="list" aria-label="Destaques de trabalhos"></div>
   ```

4. No `<head>` do site, inclua:

   ```html
   <link rel="stylesheet" href="destaques.css">
   ```

5. Antes de `</body>`, carregue:

   ```html
   <script src="destaques.js" defer></script>
   ```

6. Publique o site. O painel e o site público podem ficar em projetos de hospedagem diferentes, desde que ambos entreguem `portfolio-config.js` e os arquivos de destaques nos caminhos acima.

## Segurança

- O painel não contém cadastro público.
- A autorização de escrita depende de `public.portfolio_admins` e das políticas RLS no banco e no Storage.
- A leitura pública é limitada a destaques publicados e seus itens publicados.
- `portfolio-config.js` contém somente a chave publishable pública. Nunca coloque chaves `service_role` ou `sb_secret_...` no navegador ou no GitHub.

## Instagram

Os links de posts/reels precisam estar públicos para serem exibidos pelo player oficial do Instagram. Para reprodução direta no site, envie o arquivo de vídeo.
