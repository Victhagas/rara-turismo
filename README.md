# Rara Turismo

Site estático em Astro para a Rara Turismo. As rotas `/` e `/noite/` têm capas e seleções de destinos e experiências próprias. O carrossel acompanha a rolagem vertical no desktop, com setas e navegação lateral no celular.

As capas do Lago de Como e de Tromsø são composições panorâmicas criadas com IA a partir das fotografias anteriores. A edição diurna anima a água e a bandeira. Na noturna, a textura da própria aurora reage ao ponteiro. Ao rolar, a marca dá lugar ao convite para planejar a viagem e as estrelas aparecem no céu noturno. A rosa dos ventos da Rara marca a passagem dos destinos para as experiências. O controle de ambiente pausa os efeitos, e a preferência por movimento reduzido oferece cenas estáticas.

As fontes e licenças das fotografias editoriais estão em `public/creditos-fotograficos.html`. No perfil, Camila aparece entre as tulipas na edição diurna e junto à ponte iluminada na edição noturna. Ela forneceu o retrato noturno no álbum de fotos da Rara.

Em Viagens realizadas, cada registro de `src/data/traveler-stories.ts` reúne a assinatura, os parágrafos originais e as fotos da viagem, que ficam em `public/images/relatos/`. Cada foto pertence a uma única edição de acordo com a luz da cena. O seletor mostra os relatos com fotos naquela edição. Ao mudar de edição, o site mantém o viajante selecionado quando ele tem fotos em ambas.

A assinatura e o monograma em `public/brand/` vêm do manual de identidade da Rara. O texto corrido usa Dunbar Tall quando instalada e Jost, distribuída sob a SIL Open Font License, como alternativa local.

“Envie sua mensagem” e “Fale conosco” abrem o WhatsApp da Rara Turismo em +55 (21) 99020-7949 nas duas edições, inclusive na prévia do GitHub Pages. O número no rodapé também permite fazer uma ligação. O título da aba identifica a prévia. O atalho do Instagram fica ativo no build de produção.

## Rodar e compilar

```sh
npm ci
npm run dev
npm run build
npm run preview
```

O Astro gera o site em `dist/`. Na compilação local com `npm run build`, as páginas recebem `noindex` se `RARA_SITE_URL` estiver ausente. A prévia do GitHub Pages usa `PUBLIC_GITHUB_PREVIEW=true` e sempre desativa a indexação.

## Publicar na Cloudflare

Na conta da Rara, use Workers com arquivos estáticos e Node 24. O `wrangler.jsonc` configura os domínios `raraturismo.com.br` e `www.raraturismo.com.br`, sem endereços públicos em `workers.dev`. Antes da primeira publicação, confira os registros existentes e o DNSSEC ao ativar a zona na Cloudflare.

Use `npx wrangler@4.177.0 deploy --dry-run` para simular e `npx wrangler@4.177.0 deploy` para publicar. O Wrangler chama `npm run build` e o Astro gera links canônicos, `sitemap.xml` e `robots.txt` para `https://raraturismo.com.br`. A publicação é interrompida se a opção de prévia estiver ativa ou se `RARA_SITE_URL` indicar outro endereço. Para testar os cabeçalhos de `public/_headers` localmente, defina `RARA_SITE_URL=https://raraturismo.com.br` e execute `npx wrangler@4.177.0 dev --local`.

Com os certificados ativos, habilite **Always Use HTTPS** na zona e configure uma regra de redirecionamento 301 de `http*://www.raraturismo.com.br/*` para `https://raraturismo.com.br/${2}` com preservação da consulta. Confira o redirecionamento com `https://www.raraturismo.com.br/noite/?origem=teste` e teste a capa, a edição noturna e os créditos no domínio principal.

O site carrega scripts e estilos de arquivos locais. Ao atualizar o Astro ou o SVGO, confira se as versões transitivas já incluem as correções de `css-what` e `domutils` e revise as substituições temporárias de `svgo@4.1.0` em `package.json`. Rode `npm ci`, `npm audit` e as compilações de prévia e produção antes de publicar.
