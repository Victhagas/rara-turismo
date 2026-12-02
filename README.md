# Rara Turismo

Site estático em Astro para a Rara Turismo. As rotas `/` e `/noite/` têm capas e seleções de destinos e experiências próprias. O carrossel acompanha a rolagem vertical no desktop, com setas e navegação lateral no celular.

As capas do Lago de Como e de Tromsø são composições panorâmicas criadas com IA a partir das fotografias anteriores. A edição diurna anima a água e a bandeira. Na noturna, a textura da própria aurora reage ao ponteiro. Ao rolar, a marca dá lugar ao convite para planejar a viagem e as estrelas aparecem no céu noturno. A rosa dos ventos da Rara marca a passagem dos destinos para as experiências. O controle de ambiente pausa os efeitos, e a preferência por movimento reduzido oferece cenas estáticas.

As fontes e licenças das fotografias editoriais estão em `public/creditos-fotograficos.html`. O perfil diurno usa a foto da Camila entre as tulipas. O retrato atual da edição noturna vem do conceito público em `rara-turismo.koreid.com.br`.

Em Viagens realizadas, cada registro de `src/data/traveler-stories.ts` reúne a assinatura, os parágrafos originais e duas seleções de fotos da mesma viagem. As fotos do álbum ficam em `public/images/relatos/`. O mesmo identificador mantém o relato selecionado ao trocar de edição.

A assinatura e o monograma em `public/brand/` vêm do manual de identidade da Rara. O texto corrido usa Dunbar Tall quando instalada e Jost, distribuída sob a SIL Open Font License, como alternativa local.

O botão de WhatsApp do rodapé abre a conversa com a Camila. O formulário de planejamento cria uma mensagem editável no navegador. A prévia do Pages oferece a cópia, e o build de produção também oferece abri-la no WhatsApp. O título da aba identifica a prévia. Os atalhos de telefone e Instagram estão ativos no build de produção.

## Rodar e compilar

```sh
npm ci
npm run dev
npm run build
npm run preview
```

O Astro gera o site em `dist/`. A prévia inclui a diretiva `noindex` em `src/components/TravelPage.astro`. Na versão oficial, após a revisão, remova essa diretiva para permitir a indexação.

## Publicar no Cloudflare

Na conta da Rara Turismo, use um projeto Workers com arquivos estáticos. O comando de build é `npm run build` e a pasta de saída é `dist`. O arquivo `wrangler.jsonc` também permite publicar pelo Wrangler autenticado na conta da empresa. A prévia não requer segredos nem serviços de backend.
