# Adailson Studio

Editor visual independente para criar e editar páginas web. O fluxo do produto será baseado em **GitHub para código e arquivos** e **Vercel para pré-visualizações e publicação**.

## Recursos atuais

- Painel de projetos com criação, pesquisa, renomeação, duplicação, exclusão e abertura de projetos.
- Migração automática do rascunho salvo pela versão anterior do editor.
- Salvamento automático dos projetos no navegador.
- Blocos de conteúdo: cabeçalho, rodapé, seções, colunas, títulos, textos, imagens, galeria, vídeo, cards, depoimentos, FAQ, botões, WhatsApp, redes sociais, divisores e espaçamentos.
- Modelos iniciais para landing page, barbearia, clínica odontológica, loja e portfólio.
- Âncoras em seções para conectar links de navegação.
- Pré-visualização local em desktop, notebook, tablet e celular.
- Exportação e importação de backups JSON.
- Exportação de uma página HTML estática, com metadados SEO básicos e estilos responsivos.
- Interface adaptada para desktop e dispositivos móveis.

## Fluxo oficial de trabalho

1. **GitHub — código e arquivos:** cada site conectado terá um repositório e uma branch de trabalho. Os arquivos, imagens e alterações de código serão lidos e versionados pelo GitHub.
2. **Adailson Studio — edição:** o editor deverá abrir os arquivos compatíveis, permitir alterações visuais e de conteúdo e mostrar as mudanças antes de salvá-las.
3. **Vercel — pré-visualização:** pushes e pull requests deverão gerar uma URL de Preview Deployment. A URL de pré-visualização será apresentada dentro do Adailson Studio.
4. **Publicação:** depois da revisão, a alteração será integrada à branch de produção e a Vercel fará o deploy de produção.

A conexão será feita por OAuth ou GitHub App, com permissões mínimas. Tokens e credenciais nunca devem ser armazenados no frontend, em arquivos públicos ou no repositório. A integração Vercel deverá usar o projeto conectado ao mesmo repositório.

## Status das integrações

A interface atual já oferece o editor visual, o gerenciamento local de projetos e os recursos de backup/exportação descritos acima. **A conexão autenticada com repositórios GitHub, a leitura e gravação dos arquivos de sites externos, a criação de branches/commits e a exibição de Preview Deployments da Vercel ainda precisam ser implementadas.** Não existe, nesta versão, sincronização em nuvem entre navegadores.

## Rodar localmente

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
npm run preview
```

## Armazenamento e limites atuais

Os projetos do editor são guardados no `localStorage` do navegador. Isso significa que ficam disponíveis no mesmo navegador e perfil utilizados para editá-los. Limpar os dados do navegador, trocar de dispositivo ou abrir outro perfil não sincroniza os projetos. Use a exportação JSON para criar backups.

A exportação HTML gera uma página estática para download. Ela não faz deploy, não configura domínio, não hospeda imagens enviadas e não atualiza automaticamente outro site.

## Tecnologia

O Adailson Studio usa React, TypeScript, Vite e Puck como motor de edição visual. O documento editável é um objeto JSON e pode ser renderizado com os componentes deste projeto.
