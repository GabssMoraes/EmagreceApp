import type { CatalogExercise } from '../types';

export const EXERCISE_CATALOG: CatalogExercise[] = [
  // PEITO
  {
    id: 'supino-reto-maquina',
    name: 'Supino Reto na Máquina',
    muscleGroup: 'peito',
    bodyRegion: 'upper',
    equipment: 'machine',
    isCompound: true,
    steps: [
      'Ajuste o banco para que as manoplas fiquem na linha do meio do peitoral.',
      'Encoste bem as escápulas no encosto, abra o peito e apoie os pés firmes no chão.',
      'Empurre até quase estender os cotovelos (sem travar) e volte controlando em 2-3 segundos.'
    ],
    commonMistakes: [
      'Elevar os ombros em direção às orelhas durante o empurrão.',
      'Desencostar a lombar excessivamente ou bater as placas na volta.'
    ],
    youtubeQuery: 'como fazer supino reto na maquina execucao correta'
  },
  {
    id: 'supino-inclinado-halteres',
    name: 'Supino Inclinado com Halteres',
    muscleGroup: 'peito',
    bodyRegion: 'upper',
    equipment: 'dumbbell',
    isCompound: true,
    steps: [
      'Regule o banco em 30° a 45° de inclinação.',
      'Desça os halteres com os cotovelos levemente fechados (~45° em relação ao tronco) até a linha superior do peito.',
      'Empurre para cima aproximando os halteres sem bater um no outro.'
    ],
    commonMistakes: [
      'Abrir os cotovelos a 90°, sobrecarregando o ombro.',
      'Inclinar o banco demais (acima de 45°), transformando o exercício em ombro.'
    ],
    youtubeQuery: 'como fazer supino inclinado com halteres execucao correta'
  },
  {
    id: 'crucifixo-maquina',
    name: 'Crucifixo na Máquina (Peck Deck)',
    muscleGroup: 'peito',
    bodyRegion: 'upper',
    equipment: 'machine',
    isCompound: false,
    steps: [
      'Ajuste o banco para que os braços fiquem paralelos ao chão na altura do peito.',
      'Mantenha os cotovelos levemente flexionados e fixos durante todo o movimento.',
      'Feche os braços espremendo o peitoral por 1 segundo e volte controlando até sentir alongar sem dor no ombro.'
    ],
    commonMistakes: [
      'Abrir demais para trás forçando a articulação do ombro.',
      'Dobrar e esticar os cotovelos em vez de fazer um arco fixo.'
    ],
    youtubeQuery: 'como fazer peck deck crucifixo maquina execucao correta'
  },
  {
    id: 'flexao-bracos',
    name: 'Flexão de Braços',
    muscleGroup: 'peito',
    bodyRegion: 'upper',
    equipment: 'bodyweight',
    isCompound: true,
    steps: [
      'Apoie as mãos um pouco além da largura dos ombros e mantenha o corpo reto como uma prancha.',
      'Desça o peito em direção ao chão com os cotovelos a cerca de 45° do tronco.',
      'Empurre o chão mantendo abdômen e glúteos contraídos.'
    ],
    commonMistakes: [
      'Deixar o quadril cair (lombar afundada) ou subir demais o bumbum.',
      'Fazer meia repetição sem controlar a descida.'
    ],
    youtubeQuery: 'como fazer flexao de bracos execucao correta iniciante'
  },

  // COSTAS
  {
    id: 'puxada-frontal-polia',
    name: 'Puxada Frontal na Polia (Pulley)',
    muscleGroup: 'costas',
    bodyRegion: 'upper',
    equipment: 'cable',
    isCompound: true,
    steps: [
      'Segure a barra um pouco além da largura dos ombros e prenda bem as coxas no apoio.',
      'Incline levemente o tronco (~10-15°) e puxe a barra em direção ao topo do peito, levando os cotovelos para baixo.',
      'Volte estendendo os braços com controle até alongar bem as dorsais.'
    ],
    commonMistakes: [
      'Jogar o tronco muito para trás usando embalo.',
      'Puxar a barra atrás da nuca (alto risco para os ombros).'
    ],
    youtubeQuery: 'como fazer puxada frontal pulley costas execucao correta'
  },
  {
    id: 'remada-sentada-maquina',
    name: 'Remada Sentada na Máquina / Polia Baixa',
    muscleGroup: 'costas',
    bodyRegion: 'upper',
    equipment: 'machine',
    isCompound: true,
    steps: [
      'Mantenha a coluna neutra e o peito aberto.',
      'Puxe as manoplas trazendo os cotovelos rentes ao tronco e fechando as escápulas no final.',
      'Retorne devagar controlando o peso sem arredondar a lombar.'
    ],
    commonMistakes: [
      'Balançar o tronco para frente e para trás para puxar mais peso.',
      'Puxar só com o bíceps sem contrair as costas.'
    ],
    youtubeQuery: 'como fazer remada baixa na polia maquina execucao correta'
  },
  {
    id: 'remada-unilateral-halter',
    name: 'Remada Unilateral com Halter (Serrote)',
    muscleGroup: 'costas',
    bodyRegion: 'upper',
    equipment: 'dumbbell',
    isCompound: true,
    steps: [
      'Apoie um joelho e a mão do mesmo lado no banco, mantendo as costas retas.',
      'Puxe o halter em direção ao quadril (não para o ombro), mantendo o cotovelo próximo ao corpo.',
      'Desça controlando até alongar a dorsal.'
    ],
    commonMistakes: [
      'Girar o tronco para ajudar a subir o peso.',
      'Arredondar a coluna lombar.'
    ],
    youtubeQuery: 'como fazer remada serrote unilateral halter execucao correta'
  },

  // PERNAS
  {
    id: 'leg-press-45',
    name: 'Leg Press 45°',
    muscleGroup: 'pernas',
    bodyRegion: 'lower',
    equipment: 'machine',
    isCompound: true,
    steps: [
      'Apoie os pés na largura dos ombros no meio da plataforma, pontas levemente para fora.',
      'Destrave a máquina e desça a plataforma controlando até os joelhos formarem ~90° sem tirar o quadril do banco.',
      'Empurre com os pés inteiros apoiados e nunca trave totalmente os joelhos no topo.'
    ],
    commonMistakes: [
      'Travar/hiperestender os joelhos no topo da repetição.',
      'Deixar o bumbum levantar do banco no fundo do movimento (sobrecarrega a lombar).'
    ],
    youtubeQuery: 'como fazer leg press 45 execucao correta sem lesionar'
  },
  {
    id: 'agachamento-goblet',
    name: 'Agachamento Goblet com Halter',
    muscleGroup: 'pernas',
    bodyRegion: 'lower',
    equipment: 'dumbbell',
    isCompound: true,
    steps: [
      'Segure um halter verticalmente junto ao peito com as duas mãos.',
      'Afaste os pés na largura dos ombros, pontas levemente viradas para fora.',
      'Agache levando o quadril para trás e para baixo mantendo o peito alto e os joelhos alinhados com os pés.'
    ],
    commonMistakes: [
      'Deixar os joelhos caírem para dentro (valgo dinâmico).',
      'Tirar os calcanhares do chão durante a descida.'
    ],
    youtubeQuery: 'como fazer agachamento goblet com halter execucao correta'
  },
  {
    id: 'cadeira-extensora',
    name: 'Cadeira Extensora',
    muscleGroup: 'pernas',
    bodyRegion: 'lower',
    equipment: 'machine',
    isCompound: false,
    steps: [
      'Alinhe o eixo da máquina com a articulação do seu joelho e ajuste o rolo logo acima do tornozelo.',
      'Segure nas alças laterais mantendo o quadril colado no banco.',
      'Estenda os joelhos até contrair bem o quadríceps por 1 segundo e desça devagar.'
    ],
    commonMistakes: [
      'Dar chutes rápidos usando impulso.',
      'Desencostar o quadril do banco ao estender.'
    ],
    youtubeQuery: 'como fazer cadeira extensora execucao correta'
  },
  {
    id: 'mesa-flexora',
    name: 'Mesa ou Cadeira Flexora',
    muscleGroup: 'pernas',
    bodyRegion: 'lower',
    equipment: 'machine',
    isCompound: false,
    steps: [
      'Ajuste o rolo logo acima dos calcanhares e mantenha o quadril bem apoiado.',
      'Flexione os joelhos contraindo a parte posterior da coxa com controle.',
      'Volte devagar até quase estender completamente as pernas.'
    ],
    commonMistakes: [
      'Levantar o quadril na mesa flexora usando a lombar.',
      'Soltar o peso de uma vez na descida.'
    ],
    youtubeQuery: 'como fazer mesa flexora cadeira flexora execucao correta'
  },
  {
    id: 'panturrilha-maquina',
    name: 'Panturrilha em Pé ou Sentado na Máquina',
    muscleGroup: 'pernas',
    bodyRegion: 'lower',
    equipment: 'machine',
    isCompound: false,
    steps: [
      'Apoie a ponta dos pés na borda da plataforma mantendo o equilíbrio.',
      'Desça os calcanhares devagar até alongar bem a panturrilha.',
      'Suba o máximo que conseguir, segure 1 segundo no topo e repita sem quicar.'
    ],
    commonMistakes: [
      'Fazer repetições curtas e rápidas demais (quicando).',
      'Dobrar os joelhos para ajudar na subida.'
    ],
    youtubeQuery: 'como fazer panturrilha na maquina execucao correta'
  },

  // OMBROS
  {
    id: 'desenvolvimento-halteres',
    name: 'Desenvolvimento de Ombros com Halteres',
    muscleGroup: 'ombros',
    bodyRegion: 'upper',
    equipment: 'dumbbell',
    isCompound: true,
    steps: [
      'Sente-se no banco com encosto quase reto (~80°) e abdômen firme.',
      'Posicione os halteres na altura das orelhas com cotovelos levemente à frente do tronco.',
      'Empurre para cima sem bater os halteres e desça controlando.'
    ],
    commonMistakes: [
      'Arquear demais a lombar para compensar peso excessivo.',
      'Jogar os cotovelos muito para trás, forçando o ombro.'
    ],
    youtubeQuery: 'como fazer desenvolvimento de ombros com halteres execucao correta'
  },
  {
    id: 'elevacao-lateral-halteres',
    name: 'Elevação Lateral com Halteres',
    muscleGroup: 'ombros',
    bodyRegion: 'upper',
    equipment: 'dumbbell',
    isCompound: false,
    steps: [
      'Em pé, segure os halteres ao lado do corpo com cotovelos levemente dobrados.',
      'Eleve os braços lateralmente (levemente à frente da linha do corpo) até a altura dos ombros.',
      'Desça devagar controlando o movimento sem balançar o tronco.'
    ],
    commonMistakes: [
      'Subir acima da linha dos ombros ativando demais o trapézio.',
      'Usar peso exagerado e balançar a lombar para subir.'
    ],
    youtubeQuery: 'como fazer elevacao lateral com halteres execucao correta'
  },

  // BÍCEPS
  {
    id: 'rosca-direta-halteres',
    name: 'Rosca Direta com Halteres ou Barra',
    muscleGroup: 'biceps',
    bodyRegion: 'upper',
    equipment: 'dumbbell',
    isCompound: false,
    steps: [
      'Fique em pé com postura firme e cotovelos colados ao lado do tronco.',
      'Flexione os braços subindo o peso sem jogar os cotovelos para frente.',
      'Desça devagar em 2-3 segundos até quase estender os braços.'
    ],
    commonMistakes: [
      'Balançar o tronco (roubar com a lombar) para subir a carga.',
      'Não estender o suficiente na descida.'
    ],
    youtubeQuery: 'como fazer rosca direta com halteres execucao correta'
  },
  {
    id: 'rosca-martelo-halteres',
    name: 'Rosca Martelo com Halteres',
    muscleGroup: 'biceps',
    bodyRegion: 'upper',
    equipment: 'dumbbell',
    isCompound: false,
    steps: [
      'Segure os halteres com as palmas voltadas uma para a outra (pegada neutra).',
      'Suba mantendo os cotovelos fixos junto ao corpo.',
      'Desça controlando o movimento.'
    ],
    commonMistakes: [
      'Usar impulso com os ombros e costas.',
      'Girar os punhos durante o exercício.'
    ],
    youtubeQuery: 'como fazer rosca martelo com halteres execucao correta'
  },

  // TRÍCEPS
  {
    id: 'triceps-corda-polia',
    name: 'Tríceps Corda na Polia Alta',
    muscleGroup: 'triceps',
    bodyRegion: 'upper',
    equipment: 'cable',
    isCompound: false,
    steps: [
      'Segure a corda com os cotovelos fixos colados ao tronco e leve inclinação à frente.',
      'Estenda os cotovelos para baixo abrindo levemente as pontas da corda no final.',
      'Suba devagar controlando até o antebraço passar um pouco de 90°.'
    ],
    commonMistakes: [
      'Mover os cotovelos para frente e para trás durante a série.',
      'Deitar o peso do corpo sobre a corda.'
    ],
    youtubeQuery: 'como fazer triceps corda na polia execucao correta'
  },
  {
    id: 'triceps-frances-halter',
    name: 'Tríceps Francês com Halter',
    muscleGroup: 'triceps',
    bodyRegion: 'upper',
    equipment: 'dumbbell',
    isCompound: false,
    steps: [
      'Sentado ou em pé, segure um halter acima da cabeça com as duas mãos.',
      'Flexione os cotovelos descendo o halter atrás da cabeça mantendo os cotovelos apontando para cima.',
      'Estenda os braços contraindo o tríceps sem abrir demais os cotovelos.'
    ],
    commonMistakes: [
      'Abrir muito os cotovelos para os lados.',
      'Arquear a lombar ao estender o peso.'
    ],
    youtubeQuery: 'como fazer triceps frances com halter execucao correta'
  },

  // ABDÔMEN
  {
    id: 'prancha-isometrica',
    name: 'Prancha Abdominal Isométrica',
    muscleGroup: 'abdomen',
    bodyRegion: 'core',
    equipment: 'bodyweight',
    isCompound: false,
    steps: [
      'Apoie os antebraços e a ponta dos pés no chão, cotovelos embaixo dos ombros.',
      'Contraia forte o abdômen e os glúteos mantendo cabeça, tronco e pernas numa linha reta.',
      'Respire de forma constante e segure pelo tempo proposto (cada 10s pode ser contado como 1 rep no registro).'
    ],
    commonMistakes: [
      'Deixar a lombar afundar em direção ao chão.',
      'Prender a respiração.'
    ],
    youtubeQuery: 'como fazer prancha abdominal execucao correta'
  },
  {
    id: 'abdominal-infra-chao',
    name: 'Abdominal Supra / Crunch no Solo',
    muscleGroup: 'abdomen',
    bodyRegion: 'core',
    equipment: 'bodyweight',
    isCompound: false,
    steps: [
      'Deite-se de costas com os joelhos dobrados e pés apoiados no chão.',
      'Tire apenas os ombros e a parte superior das costas do chão enrolando o tronco.',
      'Solte o ar ao subir e desça controlando sem puxar o pescoço com as mãos.'
    ],
    commonMistakes: [
      'Puxar a cabeça com as mãos forçando a cervical.',
      'Subir dando tranco com o quadril.'
    ],
    youtubeQuery: 'como fazer abdominal crunch execucao correta'
  }
];

export function findCatalogExercise(idOrName: string): CatalogExercise | undefined {
  const normalized = idOrName.trim().toLowerCase();
  return EXERCISE_CATALOG.find(
    (ex) => ex.id === normalized || ex.name.toLowerCase() === normalized
  );
}

export function getYoutubeSearchUrl(queryOrName: string): string {
  const q = encodeURIComponent(queryOrName);
  return `https://www.youtube.com/results?search_query=${q}`;
}
