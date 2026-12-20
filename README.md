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
- `VERCEL_TOKEN`: Access Token da Vercel com permissão para listar/criar projetos e criar/consultar deployments. Obrigatório para provisionamento automático.
- `VERCEL_TEAM_ID`: opcional. ID da equipe Vercel quando o token deve operar em uma equipe específica; omita para usar o escopo padrão do token.

Gere `SESSION_SECRET` com `openssl rand -hex 32`. Crie o `VERCEL_TOKEN` em [Vercel Account Tokens](https://vercel.com/account/tokens). Nunca faça commit desses segredos. O OAuth do GitHub solicita o escopo `repo`, que concede acesso amplo aos repositórios autorizados pela conta.

### Provisionamento automático da Vercel

Ao importar um repositório pelo Studio, o backend:
1. Procura um projeto Vercel já vinculado ao repositório.
2. Se não existir, cria um projeto Vercel via `POST /v11/projects`, conectando o GitHub repo.
3. Cria uma implantação de Preview da branch de edição via `POST /v13/deployments` com o SHA do commit.
4. Consulta o estado do deployment até que a URL esteja pronta.
5. Repete a criação de uma prévia a cada novo commit de edição.

A conexão GitHub da Vercel precisa ter acesso ao repositório. O token é usado somente no backend, nunca é enviado ao navegador. A criação automática usa a equipe padrão do token ou `VERCEL_TEAM_ID`, se configurado.

Depois de cadastrar ou alterar variáveis de ambiente, faça um novo deploy de produção do Adailson Studio.

## Desenvolvimento

```bash
npm install
npm run dev
npm run build
```

As rotas GitHub são funções serverless da Vercel em `api/github/[...path].js`. Para testar a API localmente, use `vercel dev`.

## Prévia protegida dentro do iframe

Novos projetos Vercel normalmente usam Vercel Authentication para proteger URLs de Preview. A tela de login não pode ser concluída dentro de um iframe, portanto o Studio oferece um campo de **Protection Bypass for Automation**.

No projeto Vercel do site que está sendo editado:
1. Abra **Settings → Deployment Protection**.
2. Em **Protection Bypass for Automation**, crie um secret com o nome `Adailson Studio Preview`.
3. Copie o secret gerado.
4. Cole no campo **Acesso à prévia protegida** do editor e clique em **Aplicar acesso**.

O Studio adiciona os parâmetros `x-vercel-protection-bypass` e `x-vercel-set-bypass-cookie=samesitenone` ao endereço de preview. O valor fica em `sessionStorage` apenas durante a sessão da aba, não é salvo no GitHub nem no banco de dados do Studio. Como a Vercel documenta o método por query string para clientes que não conseguem adicionar headers (como um iframe), o segredo também fica visível no URL da prévia e para o JavaScript executado pelo site editado. Use apenas em repositórios/sites sob seu controle e revogue o secret nas configurações do projeto Vercel quando não precisar mais dele. A proteção global do projeto não é desativada.
