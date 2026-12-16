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

## Rodar localmente

```bash
npm install
npm run dev
```

## Importante: integração com projetos Lovable

Esta versão usa um documento de demonstração e salva localmente no navegador. Ainda não altera automaticamente projetos React/Lovable existentes nem publica mudanças em sites reais. A importação desses projetos exigirá um conversor que leia a estrutura dos arquivos e transforme os componentes compatíveis em blocos editáveis. A integração GitHub será uma etapa separada, com OAuth/app e permissões mínimas, leitura do repositório, criação de branch e commits controlados.

Nunca coloque tokens do GitHub no frontend ou no repositório.
