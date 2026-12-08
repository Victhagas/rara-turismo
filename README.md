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

O Astro gera o site em `dist/`. A prévia inclui a diretiva `noindex` em `src/components/TravelPage.astro`. Na versão oficial, após a revisão, remova essa diretiva para permitir a indexação.

## Publicar no Cloudflare

Na conta da Rara Turismo, use um projeto Workers com arquivos estáticos. O comando de build é `npm run build` e a pasta de saída é `dist`. O arquivo `wrangler.jsonc` também permite publicar pelo Wrangler autenticado na conta da empresa. A prévia não requer segredos nem serviços de backend.
