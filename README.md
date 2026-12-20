# Adailson Studio

Editor visual independente para criar e editar páginas web com React e Puck.

## Recursos

- Painel de projetos com criação, pesquisa, renomeação, duplicação, exclusão e abertura de projetos.
- Migração automática do rascunho salvo pela versão anterior do editor.
- Salvamento automático com debounce para reduzir gravações repetidas.
- Blocos de conteúdo organizados por categorias: cabeçalho, rodapé, seções, colunas, títulos, textos, imagens, galeria, vídeo, cards, depoimentos, FAQ, botões, WhatsApp, redes sociais, divisores e espaçamentos.
- Modelos iniciais para landing page, barbearia, clínica odontológica, loja e portfólio.
- Âncoras em seções e colunas para conectar links de navegação.
- Pré-visualização independente em desktop, notebook, tablet e celular.
- Exportação e importação de backups JSON.
- Exportação de uma página HTML estática, com metadados SEO básicos e estilos responsivos.
- Interface adaptada para desktop e dispositivos móveis.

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

Os projetos são guardados no `localStorage` do navegador. Isso significa que ficam disponíveis no mesmo navegador e perfil utilizados para editá-los. Limpar os dados do navegador, trocar de dispositivo ou abrir outro perfil não sincroniza os projetos. Use a exportação JSON para criar backups.

A exportação HTML gera uma página estática para download. Ela não faz deploy, não configura domínio, não hospeda imagens enviadas e não atualiza automaticamente outro site.

## Integrações planejadas

A integração GitHub com OAuth/App, sincronização de projetos entre dispositivos, edição direta de projetos React/Lovable existentes, armazenamento remoto, gerenciamento de vários caminhos/páginas por site e publicação automatizada em hospedagem são recursos separados e ainda não estão implementados.

O Adailson Studio usa o Puck como motor de edição visual. O documento editável é um objeto JSON e pode ser renderizado com os componentes deste projeto.
