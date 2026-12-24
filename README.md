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

O Astro gera o site em `dist/`. Sem `RARA_SITE_URL`, as páginas recebem `noindex`. A prévia do GitHub Pages usa `PUBLIC_GITHUB_PREVIEW=true` e sempre desativa a indexação.

## Publicar na Cloudflare

Na conta da Rara, use Workers com arquivos estáticos e Node 24. O `wrangler.jsonc` aponta para `dist/`. O comando de compilação é `npm run build` e o de publicação é `npx wrangler deploy`. Configure o domínio personalizado e verifique o HTTPS, incluindo o redirecionamento de `www` para o endereço principal.

No ambiente oficial, defina `RARA_SITE_URL` com a origem HTTPS registrada pela agência e compile novamente. O build gera links canônicos, `sitemap.xml` e `robots.txt`. Confira a resposta HTTP das duas edições e dos créditos. A Cloudflare aplica a política de segurança de `public/_headers`. Para testar os cabeçalhos localmente, execute `npx wrangler dev --local` após a compilação.

O site carrega scripts e estilos de arquivos locais. Ao atualizar o Astro ou o SVGO, confira se as versões transitivas já incluem as correções de `css-what` e `domutils` e revise as substituições temporárias de `svgo@4.1.0` em `package.json`. Rode `npm ci`, `npm audit` e as compilações de prévia e produção antes de publicar.
