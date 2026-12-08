interface TravelPhoto {
  file: string;
  alt: string;
  width: number;
  height: number;
}

interface TravelerStory {
  id: string;
  destination: string;
  traveler: string;
  quote: string[];
  photos: { day: TravelPhoto[]; night: TravelPhoto[] };
}

// Keep the original paragraphs, spelling and signatures supplied by the travelers.
export const travelerStories: TravelerStory[] = [
  {
    id: "isadora-felipe",
    destination: "Lençóis Maranhenses",
    traveler: "Isadora e Felipe",
    quote: [
      "Minha viagem para os Lençóis Maranhenses foi simplesmente incrível!",
      "Paisagens de tirar o fôlego, lagoas com uma cor que não dá pra acreditar que é de verdade, dunas que parecem infinitas... foi uma das viagens mais bonitas que já fiz.",
      "E o melhor: o roteiro foi muito bem montado, com tudo bem definido pela Camila. Cada dia, cada passeio, cada horário, tudo pensado nos detalhes. Deu pra aproveitar sem nenhuma preocupação, só curtindo.",
    ],
    photos: {
      day: [
        {
          file: "relatos/isadora-felipe-casal-na-lagoa.webp",
          alt: "Isadora e Felipe com os pés dentro da lagoa, diante de uma faixa de areia branca.",
          width: 1080, height: 1440,
        },
        {
          file: "relatos/isadora-felipe-descanso-na-rede.webp",
          alt: "Uma rede colorida com um viajante deitado à sombra de uma árvore.",
          width: 1080, height: 1440,
        },
        {
          file: "relatos/isadora-felipe-poente-nas-dunas.webp",
          alt: "O sol se põe atrás das dunas e ilumina de laranja a água entre elas.",
          width: 1080, height: 1440,
        },
      ],
      night: [],
    },
  },
  {
    id: "juliana-tiago",
    destination: "Orlando",
    traveler: "Juliana e Tiago",
    quote: [
      "Nossa viagem foi maravilhosa! A Camila cuidou de tudo com muito carinho e esteve sempre atenta a cada detalhe. Ter a ajuda dela fez toda a diferença e tornou nossa experiência ainda mais especial. Foi tudo incrível! 🩷",
    ],
    photos: {
      day: [
        {
          file: "relatos/juliana-tiago-sorvete.webp",
          alt: "Juliana e Tiago mostram um sorvete em formato de Mickey no Magic Kingdom.",
          width: 1440, height: 810,
        },
        {
          file: "relatos/juliana-tiago-epcot.webp",
          alt: "Juliana e Tiago entre os jardins do Epcot, com a esfera prateada ao fundo.",
          width: 1440, height: 1080,
        },
      ],
      night: [
        {
          file: "relatos/juliana-tiago-islands.webp",
          alt: "Juliana e Tiago diante do arco de entrada do Islands of Adventure, iluminado à noite.",
          width: 1080, height: 1440,
        },
      ],
    },
  },
  {
    id: "fernanda-andre",
    destination: "Canadá",
    traveler: "Fernanda e André",
    quote: [
      "Cami, a gente amou a experiencia de viajar com a rara! Amamos o atendimento, o suporte imediato que tinhamos pra tudo, sem falar do roteiro que ficou PERFEITO e deu pra gente as fotos mais insanas do mundo (inclusive meu Instagram bateu recorde de resposta de stories pedindo roteiro kkkk)!!!! Ja recomendamos pra todo mundo que a gente conhece e ja estamos planejando nossas proximas com vcs! Realmente mudou muuuuito a qualidade e o espírito da viagem ter sido organizada por alguem profissional e que escutou todas as nossas demandas e todos os nossos desejos e transformou tudo em realidade! Amamos muito",
    ],
    photos: {
      day: [
        {
          file: "relatos/fernanda-andre-emerald-lake.webp",
          alt: "Fernanda e André à beira do Emerald Lake, com montanhas e pinheiros refletidos na água.",
          width: 960, height: 1280,
        },
        {
          file: "relatos/fernanda-andre-ponte-capilano.webp",
          alt: "Fernanda e André na ponte suspensa de Capilano, cercados pela mata.",
          width: 960, height: 1280,
        },
        {
          file: "relatos/fernanda-andre-moraine-lake.webp",
          alt: "O casal diante do Moraine Lake, onde os picos nevados se refletem na água.",
          width: 960, height: 1280,
        },
        {
          file: "relatos/fernanda-andre-lake-louise.webp",
          alt: "Uma viajante sentada nas rochas à margem do Lake Louise, em frente às montanhas nevadas.",
          width: 960, height: 1280,
        },
      ],
      night: [],
    },
  },
  {
    id: "giovana",
    destination: "Viagens solo",
    traveler: "Giovana",
    quote: [
      "Já fiz várias viagens para diferentes países com o suporte da Rara e a organização é sempre impecável! Principalmente nas viagens que faço sozinha, ter todo o planejamento de trens, horários, reservas e escolhas estratégicas de hospedagem me dá 100% de segurança e tranquilidade para focar apenas em curtir cada destino. O cuidado e a atenção da Camila em cada etapa transformam qualquer roteiro em uma experiência inesquecível. Não abro mão!",
    ],
    photos: {
      day: [
        {
          file: "relatos/giovana-tallinn.webp",
          alt: "Giovana no mirante de Tallinn, com os telhados vermelhos da cidade velha ao fundo.",
          width: 960, height: 1280,
        },
        {
          file: "relatos/giovana-annecy.webp",
          alt: "Giovana à beira do lago de Annecy, com as montanhas refletidas na água.",
          width: 960, height: 1280,
        },
      ],
      night: [
        {
          file: "relatos/giovana-london-eye.webp",
          alt: "Giovana na margem do Tâmisa à noite, ao lado da London Eye iluminada de azul.",
          width: 960, height: 1280,
        },
        {
          file: "relatos/giovana-super-nintendo.webp",
          alt: "Giovana no Super Nintendo World, com o cenário do parque iluminado à noite.",
          width: 960, height: 1280,
        },
      ],
    },
  },
  {
    id: "bernardo-mariana",
    destination: "Espanha e Itália",
    traveler: "Bernardo e Mariana",
    quote: [
      "Ficamos muito felizes com tudo e a viagem foi incrível! Adoramos a organização do roteiro e as indicações de passeios, restaurantes e hotéis. Também gostamos muito da sua atenção e agilidade quando precisamos resolver a questão do voo de ida. Muito obrigada por todo o cuidado e por contribuir para que a nossa viagem fosse tão especial! Mal podemos esperar para agendar a próxima com você! ❤️",
    ],
    photos: {
      day: [
        {
          file: "relatos/bernardo-mariana-noivado-ao-entardecer.webp",
          alt: "Mariana mostra o anel de noivado enquanto o casal sorri junto ao mar ao entardecer.",
          width: 1440, height: 1080,
        },
        {
          file: "relatos/bernardo-mariana-fontana-di-trevi.webp",
          alt: "Bernardo e Mariana em frente à Fontana di Trevi, em Roma.",
          width: 1080, height: 1440,
        },
        {
          file: "relatos/bernardo-mariana-coliseu.webp",
          alt: "O casal no interior do Coliseu, com as arquibancadas de pedra ao fundo.",
          width: 1080, height: 1440,
        },
      ],
      night: [],
    },
  },
  {
    id: "mariana-mae",
    destination: "Lençóis Maranhenses",
    traveler: "Mariana e mãe",
    quote: [
      "Conhecer os Lençóis Maranhenses sempre foi um sonho meu e da minha mãe e foi maravilhoso poder fazer isso com a Rara!",
      "Assistência do início ao fim da viagem, um roteiro de tirar o fôlego, com os melhores passeios e vistas. A nossa experiência foi maravilhosa e muito emocionante!",
      "Muita gratidão à Rara e Camila pela participação mais que essencial na realização do nosso sonho. Foi incrível viver esses dias de mãe e filha!",
    ],
    photos: {
      day: [
        {
          file: "relatos/mariana-mae-cadeiras-ao-entardecer.webp",
          alt: "Mariana e a mãe, de costas em cadeiras de praia, veem o sol baixar sobre as dunas.",
          width: 1080, height: 1440,
        },
        {
          file: "relatos/mariana-mae-sol-sobre-a-lagoa.webp",
          alt: "O sol alaranjado aparece sobre a lagoa, com curvas de areia na margem.",
          width: 1080, height: 1440,
        },
        {
          file: "relatos/mariana-mae-lagoa-e-dunas.webp",
          alt: "Água azul de uma lagoa junto às dunas claras dos Lençóis Maranhenses.",
          width: 1080, height: 1440,
        },
      ],
      night: [],
    },
  },
  {
    id: "eshylla",
    destination: "Itália e México",
    traveler: "Eshylla",
    quote: [
      "Tive duas incríveis experiências com a Rara para a Itália e para o México e foram viagens simplesmente surreais! Não só pela paisagem, mas por todo o roteiro totalmente personalizado e o suporte 24hs na viagem, isso fez toda a diferença pois as vezes estamos visitando um local com a cultura diferente mas a Camila foi excepcional e não tem como mais viajar sem a Rara. É uma agência que confio de olhos fechados e são essenciais em todas as minhas viagens agora ❤️",
    ],
    photos: {
      day: [
        {
          file: "relatos/eshylla-praia-cancun.webp",
          alt: "Eshylla junto ao letreiro de Cancún, com a praia e o mar ao fundo.",
          width: 1080, height: 1440,
        },
        {
          file: "relatos/eshylla-roma-coliseu.webp",
          alt: "Eshylla em um mirante diante do Coliseu, em Roma.",
          width: 1080, height: 1440,
        },
        {
          file: "relatos/eshylla-chichen-itza.webp",
          alt: "Eshylla diante da pirâmide de Chichén Itzá, no México.",
          width: 1080, height: 1440,
        },
        {
          file: "relatos/eshylla-fontana-di-trevi.webp",
          alt: "Eshylla junto à água verde-clara da Fontana di Trevi, em Roma.",
          width: 1080, height: 1440,
        },
      ],
      night: [],
    },
  },
  {
    id: "danielle",
    destination: "Itália e Espanha",
    traveler: "Danielle",
    quote: [
      "Fiz uma viagem entre amigas para Itália e Espanha no verão europeu e foi incrível! O roteiro, o suporte, as dicas de restaurantes e passeios, tudo foi pensado nos mínimos detalhes. De Barcelona à Costa Amalfitana, cada dia foi especial e a gente só precisou se preocupar em aproveitar. Vocês foram super atenciosos do início ao fim e isso fez toda a diferença. Já quero a próxima com a Rara!",
    ],
    photos: {
      day: [
        {
          file: "relatos/danielle-positano.webp",
          alt: "Danielle entre vasos de cerâmica colorida, com as casas de Positano na encosta ao fundo.",
          width: 1080, height: 1440,
        },
        {
          file: "relatos/danielle-sagrada-familia.webp",
          alt: "Danielle junto ao lago do parque, com as torres da Sagrada Família ao fundo, em Barcelona.",
          width: 1080, height: 1440,
        },
      ],
      night: [],
    },
  },
  {
    id: "breno",
    destination: "Mendoza",
    traveler: "Breno",
    quote: [
      "Um sonho realizado, uma experiência incrível num lugar que nos fascina pela paisagem exuberante e a genialidade da fabricação de vinhos perfeitos.",
      "Tal sonho não seria perfeito se não existisse a Rara por trás de todo o planejamento, desde o embarque, até o desembarque, construindo todos os roteiros com perfeição e maestria.",
      "Aqui vai nosso agradecimento. Obrigado Rara turismo.",
    ],
    photos: {
      day: [
        {
          file: "relatos/breno-represa-potrerillos.webp",
          alt: "Breno e sua companheira abraçados diante da água azul e das montanhas da represa de Potrerillos.",
          width: 1080, height: 1440,
        },
      ],
      night: [],
    },
  },
];

export function storiesForEdition(edition: "day" | "night") {
  return travelerStories.filter(story => story.photos[edition].length > 0);
}
