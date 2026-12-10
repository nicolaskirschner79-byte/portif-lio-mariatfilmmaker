# Painel administrador — Maria Filmmaker

O projeto dedicado **Mariatfilmmaker-Portfolio** (`rglekvpkralgkrqbxpyk`), na região São Paulo, já possui tabelas, RLS, bucket de mídia, Realtime e uma lista privada de e-mails administrativos autorizados.

## Ativar o acesso do administrador

O endereço combinado já está autorizado no Supabase. **Ainda é necessário criar ou convidar a conta de autenticação**:

1. Abra [Authentication → Users](https://supabase.com/dashboard/project/rglekvpkralgkrqbxpyk/auth/users).
2. Use **Add user** ou **Invite user** com o endereço de e-mail previamente combinado.
3. Se enviar um convite, abra o e-mail e conclua a confirmação.
4. Depois que o endereço estiver confirmado no Supabase, um gatilho do banco adicionará automaticamente o UUID em `public.portfolio_admins`.
5. Acesse o [painel administrativo](https://portif-lio-mariatfilmmaker.vercel.app/Site/admin/) e entre com o e-mail e senha da conta criada.

Não é necessário copiar UUID nem executar SQL manualmente. O painel não oferece cadastro público. Apenas os endereços incluídos na lista privada podem receber o vínculo de administrador.

## O que o painel permite

- Criar e renomear destaques (por exemplo: Casamentos, Marcas e Bastidores).
- Alterar a imagem de capa.
- Enviar fotos e vídeos ou adicionar o link de um post/reel público do Instagram.
- Editar legendas, reordenar conteúdo, publicar/ocultar e excluir destaques ou itens.
- Atualizar o site público em tempo real por Supabase Realtime, sem novo deploy.

O upload aceita JPG, PNG, WebP, MP4, MOV e WebM, até 50 MB por arquivo.

## Integrar ao site público existente

O site público usa uma conexão de captura de leads própria. **Não substitua nem altere** `/leads/supabase-config.js`, pois esse arquivo pertence ao fluxo de leads.

A integração já foi publicada no repositório [mariatfilmmaker02](https://github.com/nicolaskirschner79-byte/mariatfilmmaker02):

- `portfolio-config.js` na raiz;
- `Site/destaques.js` e `Site/destaques.css`;
- contêiner `#hl-row` e carregamento dos arquivos em `Site/site.html`.

## Segurança

- O painel não contém cadastro público.
- A lista de e-mails autorizados fica em schema privado, sem acesso pela API pública.
- A autorização de escrita depende de `public.portfolio_admins` e das políticas RLS no banco e no Storage.
- A leitura pública é limitada a destaques publicados e seus itens.
- `portfolio-config.js` contém somente a chave publishable pública. Nunca coloque chaves `service_role` ou `sb_secret_...` no navegador ou no GitHub.

## Instagram

Os links de posts/reels precisam estar públicos para serem exibidos pelo player oficial do Instagram. Para reprodução direta no site, envie o arquivo de vídeo.
