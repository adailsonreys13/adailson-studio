# Adailson Studio

Editor visual independente para projetos web.

## Base atual do editor visual

O motor do editor é o [Puck](https://github.com/puckeditor/puck), um editor visual React de código aberto sob licença MIT. A interface do Adailson Studio usa esse motor para fornecer arrastar e soltar, organização por categorias, edição de propriedades, seções com componentes aninhados e visualizações responsivas.

A experiência visual é inspirada em construtores como Wix, sem copiar código ou recursos proprietários do Wix.

## Recursos atuais

- Painel inicial para organizar projetos.
- Editor visual baseado no Puck, com arrastar e soltar.
- Edição de texto, cor, fundo, tipografia, tamanho e alinhamento.
- Inserção de imagens, botões e links.
- Blocos organizados por categorias e seções aninhadas.
- Pré-visualizações desktop, notebook, tablet e celular.
- Salvamento automático do documento no navegador (localStorage).
- Biblioteca ampliada com cabeçalho, rodapé, seção, colunas, cards, banner de chamada, lista, depoimento, FAQ, galeria, vídeo YouTube/Vimeo, linha divisória e espaçamento.
- Campos de metadados SEO (título, descrição e slug) salvos no documento para a etapa de publicação.
- Modelos iniciais para landing page, barbearia e portfólio.
- Importação e exportação de backups JSON do documento do Puck.

## Rodar localmente

```bash
npm install
npm run dev
```

## Importante: integração com projetos Lovable

Esta versão oferece modelos editáveis, blocos de conteúdo e importação/exportação de backup JSON, e salva localmente no navegador. Ainda não altera automaticamente projetos React/Lovable existentes nem publica mudanças em sites reais. A importação de projetos existentes exigirá um conversor que leia a estrutura dos arquivos e transforme os componentes compatíveis em blocos editáveis. Os metadados SEO estão armazenados no documento, mas ainda não são aplicados a um site publicado. A integração GitHub será uma etapa separada, com OAuth/app e permissões mínimas, leitura do repositório, criação de branch e commits controlados.

Nunca coloque tokens do GitHub no frontend ou no repositório.
