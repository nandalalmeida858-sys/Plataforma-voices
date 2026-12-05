# Guia de Configuração e Publicação — Vozes

Este guia explica passo a passo como configurar o banco de dados **Supabase**, definir **somente a sua conta como administradora** e publicar o site **Vozes** no **Netlify**.

---

## Parte 1 — Configurar o Supabase

### 1. Criar o projeto
1. Acesse [https://supabase.com](https://supabase.com) e entre na sua conta.
2. Clique em **New project**.
3. Escolha sua organização, dê um nome (ex.: `vozes-louvor`), defina uma senha forte para o banco de dados e escolha a região mais próxima (ex.: `South America (São Paulo)`).
4. Aguarde a criação do projeto terminar.

### 2. Executar o SQL das tabelas, RLS e Storage
1. No menu lateral esquerdo do Supabase, clique em **SQL Editor**.
2. Clique em **New query**.
3. Abra o arquivo [`supabase/schema.sql`](./supabase/schema.sql) deste projeto, copie **todo o conteúdo**, cole no SQL Editor e clique em **Run**.
4. Verifique se apareceu a mensagem de sucesso (`Success. No rows returned`).

O que esse SQL cria automaticamente:
- Tabela `public.profiles` (com `is_admin = false` por padrão para todo novo usuário e trava que impede qualquer usuário de virar admin pelo site/API).
- Tabelas `public.songs` e `public.song_guides`, com índices e chaves estrangeiras.
- Políticas **RLS** garantindo que:
  - Usuários autenticados podem apenas consultar músicas e guias.
  - **Somente** a conta com `is_admin = true` pode cadastrar, editar ou excluir músicas, guias e arquivos.
- Bucket privado `song-audio` no Storage (máximo 25 MB por arquivo), liberando acesso apenas para usuários autenticados.

### 3. Configurar as URLs de autenticação (para login e recuperação de senha)
1. No Supabase, vá em **Authentication > URL Configuration**.
2. Em **Site URL**, coloque o endereço do seu site no Netlify (ex.: `https://seu-site.netlify.app`). Enquanto estiver testando no computador, pode usar `http://localhost:5173`.
3. Em **Redirect URLs**, adicione:
   - `https://seu-site.netlify.app/redefinir-senha`
   - `http://localhost:5173/redefinir-senha`
4. Salve as alterações.

> **Importante sobre cadastro de cantores:** Como o site não tem tela pública de auto-cadastro (o acesso é liberado pela coordenação), você pode cadastrar os cantores em **Authentication > Users > Add user > Create new user** (marcando **Auto Confirm User** para já poderem entrar com e-mail e senha), ou desativar o cadastro aberto em **Authentication > Providers > Email** se preferir manter controle total pela equipe.

### 4. Criar a sua conta administradora e descobrir seu UUID
1. No menu lateral, vá em **Authentication > Users**.
2. Clique em **Add user > Create new user**.
3. Digite **seu e-mail** e **sua senha** de administrador, marque **Auto Confirm User** e clique em **Create user**.
4. Na lista de usuários que aparecerá, localize a coluna **User UID** da sua conta e copie o código UUID (algo parecido com `a1b2c3d4-e5f6-7890-abcd-1234567890ef`).
   - *Alternativa via SQL:* se preferir ver pelo SQL Editor, rode:
     ```sql
     select id, email, created_at from auth.users order by created_at desc;
     ```

### 5. Marcar APENAS o seu UUID como administrador
1. Vá em **SQL Editor > New query**.
2. Cole e execute o comando abaixo substituindo `SEU-UUID-AQUI` pelo UUID da sua conta:
   ```sql
   update public.profiles
   set is_admin = true
   where id = 'SEU-UUID-AQUI';
   ```
3. Confirme que **apenas** a sua conta ficou com `is_admin = true`:
   ```sql
   select id, email, is_admin from public.profiles;
   ```

> **Nunca** compartilhe sua chave `service_role` nem a coloque no projeto. O site usa apenas a chave pública `anon`.

### 6. Pegar a URL e a chave pública (`anon`) do Supabase
1. No Supabase, vá em **Project Settings** (ícone de engrenagem) **> Data API / API Keys** (ou **API**).
2. Copie:
   - **Project URL** → será a variável `VITE_SUPABASE_URL`
   - **anon / public key** → será a variável `VITE_SUPABASE_ANON_KEY`

---

## Parte 2 — Testar no seu computador (opcional)

1. Copie o arquivo `.env.example` para `.env`.
2. Preencha as duas linhas com os valores copiados do Supabase:
   ```env
   VITE_SUPABASE_URL=https://seu-projeto.supabase.co
   VITE_SUPABASE_ANON_KEY=sua-chave-anon-aqui
   ```
3. No terminal, dentro da pasta do projeto, rode:
   ```bash
   npm install
   npm run dev
   ```
4. Acesse o endereço exibido no terminal (geralmente `http://localhost:5173`).

---

## Parte 3 — Publicar no Netlify

O projeto já inclui o arquivo [`netlify.toml`](./netlify.toml) e [`public/_redirects`](./public/_redirects) configurados para que:
- O comando de build seja `npm run build`
- A pasta publicada seja `dist`
- Atualizar qualquer página interna (como `/musicas` ou `/admin`) funcione normalmente sem erro 404.

### Passo a passo no painel do Netlify
1. Envie esta pasta do projeto para um repositório no **GitHub** (lembre-se: **nunca** envie o arquivo `.env` com suas chaves; o `.gitignore` já bloqueia isso automaticamente).
2. Acesse [https://app.netlify.com](https://app.netlify.com) e clique em **Add new site > Import an existing project**.
3. Conecte seu repositório do GitHub.
4. Confira as configurações de build (já preenchidas automaticamente pelo `netlify.toml`):
   - **Build command:** `npm run build`
   - **Publish directory:** `dist`
5. Antes de finalizar (ou logo após criar o site), vá em **Site configuration > Environment variables > Add a variable** e adicione **exatamente** estas duas variáveis:
   - Chave: `VITE_SUPABASE_URL` | Valor: sua **Project URL** do Supabase
   - Chave: `VITE_SUPABASE_ANON_KEY` | Valor: sua **anon public key** do Supabase
6. Clique em **Deploys > Trigger deploy > Deploy site** para publicar com as variáveis ativas.
7. Após publicar, copie a URL gerada (ex.: `https://vozes-suaigreja.netlify.app`) e volte na **Parte 1, passo 3** para colocá-la no **Site URL** e **Redirect URLs** do Supabase.
