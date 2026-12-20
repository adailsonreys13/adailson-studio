# Adailson Studio

Editor visual para sites conectados ao GitHub, com pré-visualização de branches pela Vercel. O objetivo do produto é permitir que você selecione elementos de uma página real, ajuste conteúdo e estilo visualmente e grave essas alterações em arquivos versionados no repositório.

## O que está implementado

- Painel de projetos locais com criação, pesquisa, renomeação, duplicação, exclusão e backup JSON.
- Login OAuth do GitHub com sessão criptografada em cookie `HttpOnly`, `Secure` em produção e `SameSite=Lax`.
- Lista de repositórios acessíveis pela conta conectada.
- Importação de repositórios com `index.html` na raiz ou `public/index.html`.
- Criação de uma branch isolada `adailson-studio/<site>-<id>`, sem gravar diretamente na branch de produção.
- Instalação de um runtime de inspeção visual no site importado.
- Seleção de elementos na prévia da Vercel e edição de texto em elementos de texto simples, URLs de links e imagens, dimensões, cores, margens, espaçamentos, arredondamento e deslocamento horizontal/vertical.
- Gravação das alterações no próprio repositório: estilos em `public/adailson-studio-overrides.css` e conteúdo/atributos em `public/adailson-studio-overrides.json`.
- Pré-visualização responsiva da branch pela URL de Preview Deployment comunicada pela integração GitHub da Vercel.
- Criação de Pull Request para revisão e integração manual na branch principal.

## Como o fluxo funciona

1. Conecte uma conta GitHub pelo OAuth.
2. Selecione um repositório com permissão de escrita.
3. O Studio cria uma branch separada e instala o inspetor visual no ponto de entrada HTML.
4. A Vercel gera um Preview Deployment quando o repositório está conectado ao projeto Vercel e recebe um push na branch.
5. Selecione elementos na prévia, faça as alterações e clique em **Salvar no GitHub**.
6. O Studio grava CSS e ajustes de conteúdo como arquivos no repositório. A Vercel recompila a branch.
7. Depois de revisar a prévia, use **Revisar e publicar** para criar um Pull Request. A publicação em produção só ocorre quando você aprovar e integrar esse PR.

## Compatibilidade atual e limitações

A primeira versão do adaptador visual conectado suporta sites estáticos, Vite e Create React App que tenham `index.html` na raiz ou `public/index.html`, e que estejam conectados a um projeto Vercel.

**Importante:** os estilos visuais são persistidos em um CSS gerado e o conteúdo/atributos compatíveis em um JSON carregado pelo runtime. Esta versão ainda não reescreve diretamente os componentes JSX/TSX originais, nem altera lógica de negócio, rotas, consultas, estados ou componentes complexos. Elementos com filhos complexos não têm edição de texto direto. Projetos Next.js sem `index.html`, monorepos com diretório raiz diferente, aplicações sem ponto de entrada HTML e componentes que exigem mudanças estruturais precisam de adaptadores específicos antes de serem editados com segurança.

A prévia precisa estar acessível pela Vercel. Se o projeto usar Vercel Deployment Protection, talvez seja necessário autenticar a prévia separadamente ou ajustar as regras de proteção para o ambiente Preview.

## Configuração obrigatória na Vercel

### 1. Criar uma GitHub OAuth App

Em GitHub, abra **Settings → Developer settings → OAuth Apps → New OAuth App**.

Use:
- **Application name:** Adailson Studio
- **Homepage URL:** o endereço de produção do Adailson Studio, por exemplo `https://adailson-studio.vercel.app`
- **Authorization callback URL:** o mesmo endereço seguido de `/api/github/callback`

Copie o **Client ID** e gere um **Client Secret**. O Studio solicita o escopo `repo` para ler e escrever nos repositórios selecionados pela conta e `read:user` para identificar a conta conectada. O escopo `repo` é amplo; conceda a autorização apenas se estiver de acordo com esse acesso.

### 2. Cadastrar variáveis na Vercel

No projeto Adailson Studio, abra **Settings → Environment Variables** e cadastre:

| Nome | Valor |
|---|---|
| `APP_URL` | URL principal de produção, sem barra no final |
| `GITHUB_CLIENT_ID` | Client ID da OAuth App |
| `GITHUB_CLIENT_SECRET` | Client Secret da OAuth App |
| `SESSION_SECRET` | Segredo aleatório com pelo menos 32 caracteres |

Para gerar um segredo seguro em um terminal com OpenSSL:

```bash
openssl rand -hex 32
```

Cadastre as variáveis em Production e Preview conforme necessário e faça um novo deploy. Nunca coloque esses valores em arquivos versionados, no frontend ou em mensagens de commit.

### 3. Conectar cada site à Vercel

O repositório do site que você deseja editar também precisa estar conectado a um projeto Vercel. A integração GitHub da Vercel deve estar habilitada para esse repositório. Assim, pushes na branch de edição podem gerar Preview Deployments. O Adailson Studio consulta a API de Deployments do GitHub para obter a URL dessa prévia.

## Desenvolvimento

```bash
npm install
npm run dev
npm run build
```

As rotas OAuth e GitHub usam funções serverless da Vercel em `api/github/[...path].js`. O servidor de desenvolvimento do Vite sozinho não executa essas funções; para testar a integração localmente, use o ambiente local da Vercel com `vercel dev`.

## Armazenamento local

Os projetos criados no construtor Puck continuam sendo guardados no `localStorage` deste navegador e podem ser exportados em JSON. Os repositórios GitHub conectados também ficam listados localmente; o código e os arquivos de edição são armazenados no próprio GitHub.
