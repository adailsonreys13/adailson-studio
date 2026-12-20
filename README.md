# Adailson Studio

Editor visual para sites conectados ao GitHub, com pré-visualização de branches pela Vercel.

## Recursos

- Login OAuth do GitHub com sessão criptografada em cookie HttpOnly.
- Lista de repositórios autorizados e importação de projetos com permissão de escrita.
- Adaptadores de importação para HTML estático, Vite, Create React App, Next.js App Router e TanStack Start.
- Reconhecimento de entradas `index.html`, `src/app/layout.tsx`, `app/layout.tsx`, `src/routes/__root.tsx` e `routes/__root.tsx`.
- Criação de branch isolada `adailson-studio/<site>-<id>`, sem gravar diretamente na branch de produção.
- Inventário recursivo de todos os diretórios e arquivos versionados, agrupados por rotas, componentes, estilos, mídias, banco de dados, servidor, configurações, documentos e outros.
- Varredura automática do conteúdo de todos os arquivos textuais compatíveis (com limite agregado de 3 MB), criando um índice pesquisável dentro do código. Segredos e arquivos binários não são lidos como texto.
- Leitura sob demanda dos conteúdos reais de arquivos de código, páginas, componentes, CSS, configurações, documentação e SQL, com editor de código que salva commits na branch de edição.
- Pré-visualização de imagens do repositório diretamente no explorador de arquivos.
- Bloqueio de leitura/edição para `.env.local`, `.env` e arquivos de chaves privadas, preservando credenciais.
- Seleção de elementos na prévia, edição de texto simples, URLs de links e imagens, dimensões, cores, margens, espaçamentos, arredondamento e deslocamento.
- Persistência das alterações no repositório: estilos em `adailson-studio-overrides.css` e conteúdo/atributos em `adailson-studio-overrides.json`.
- Pré-visualização responsiva pelo Preview Deployment da Vercel.
- Criação de Pull Request para revisão e integração manual na branch de produção.

## Fluxo

1. Conecte o GitHub por OAuth.
2. Escolha um repositório com permissão de escrita.
3. O Studio identifica o framework e o ponto de entrada.
4. Uma branch isolada recebe o runtime visual e os arquivos auxiliares.
5. A Vercel cria uma prévia da branch.
6. Edite elementos na prévia e salve. O Studio cria um commit no GitHub e a Vercel recompila a branch.
7. Revise e crie um Pull Request para integrar as mudanças.

## Limites do adaptador visual

Os adaptadores adicionam um runtime de edição ao ponto de entrada do projeto. As alterações de estilo são salvas em um arquivo CSS e textos simples/atributos compatíveis são salvos em JSON. O explorador também lista o inventário recursivo do repositório e permite abrir/editar arquivos textuais compatíveis individualmente. Esta versão **não reescreve automaticamente os componentes React/JSX/TSX originais nem altera lógica de negócio, rotas, estados ou consultas de dados**. Elementos complexos e texto dentro de componentes com filhos precisam de um adaptador de código mais específico.

A prévia requer que o repositório esteja conectado a um projeto Vercel e que a integração GitHub da Vercel gere Preview Deployments nas branches.

## Configuração OAuth na Vercel

Crie uma GitHub OAuth App com:
- Homepage URL: URL de produção do Adailson Studio.
- Callback URL: `https://<dominio-do-studio>/api/github/callback`.

Cadastre estas variáveis somente em **Vercel → Project Settings → Environment Variables**:

- `APP_URL`: domínio principal de produção, sem barra no final.
- `GITHUB_CLIENT_ID`: Client ID da OAuth App.
- `GITHUB_CLIENT_SECRET`: Client Secret da OAuth App.
- `SESSION_SECRET`: string aleatória com pelo menos 32 caracteres.

Gere `SESSION_SECRET` com `openssl rand -hex 32`. Nunca faça commit dos segredos. O OAuth solicita o escopo `repo`, que concede acesso amplo aos repositórios autorizados pela conta.

Depois de alterar variáveis de ambiente, faça um novo deploy de produção.

## Desenvolvimento

```bash
npm install
npm run dev
npm run build
```

As rotas GitHub são funções serverless da Vercel em `api/github/[...path].js`. Para testar a API localmente, use `vercel dev`.
