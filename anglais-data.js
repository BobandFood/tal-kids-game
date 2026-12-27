// Geometry is expressed in canvas pixels. Each patrol stays on its own bank.
const englishLevels = [
  {
    id: 'palais', title: 'Buckingham Palace', guests: ['Le dentiste', 'Son ami'],
    attacks: ['rouge', 'bleu'],
    ground: [[0,425],[480,960],[1020,1490],[1550,2060],[2120,2600]],
    branches: [[144,298,298],[370,525,267],[800,956,290],[1180,1360,278],[1520,1680,293],[1930,2100,281],[2250,2410,289]],
    patrols: [[248,365],[542,675],[790,910],[1130,1310],[1640,1810],[2190,2400]],
    questions: [
      { text: 'Tu arrives le matin au palais. Comment dis-tu bonjour ?', choices:['Good night!', 'Good morning!', 'Goodbye!'], correct:1, hint:'Morning veut dire « matin ».' },
      { text: 'Le dentiste te dit « Open your mouth ». Que dois-tu ouvrir ?', choices:['La porte', 'Les yeux', 'La bouche'], correct:2, hint:'C’est là que se trouvent tes dents.' },
      { text: 'Comment dis-tu « Merci beaucoup » ?', choices:['Thank you very much!', 'See you soon!', 'How are you?'], correct:0, hint:'Pour remercier quelqu’un, commence par « Thank ».' }
    ]
  },
  {
    id: 'sous-marin', title: 'Le sous-marin jaune', guests: ['Papi Albert', 'Son ami'],
    attacks: ['bille', 'sabre'],
    ground: [[0,510],[564,1090],[1150,1690],[1750,2220],[2280,2700]],
    branches: [[175,330,268],[455,640,296],[699,873,246],[1010,1200,287],[1310,1480,247],[1570,1775,289],[1980,2130,279],[2190,2350,295]],
    patrols: [[266,408],[630,770],[900,1030],[1270,1440],[1810,1970],[2315,2510]],
    questions: [
      { text:'De quelle couleur est un « yellow submarine » ?', choices:['Bleu','Rouge','Jaune'], correct:2, hint:'Yellow, c’est la couleur du soleil.' },
      { text:'« I see two fish. » Combien de poissons vois-tu ?', choices:['Deux','Trois','Douze'], correct:0, hint:'Compte en anglais : one, two, three…' },
      { text:'Complète la phrase « A fish can … » pour dire qu’un poisson sait nager.', choices:['read','swim','sing'], correct:1, hint:'Pense au sport que tu pratiques dans une piscine.' }
    ]
  },
  {
    id:'parc', title:'Hyde Park', guests:['Le promeneur','Le garçon'],
    attacks:['coeur','vert'],
    ground:[[0,386],[445,870],[934,1330],[1390,1870],[1930,2340],[2400,2820]],
    branches:[[121,285,284],[340,517,260],[735,890,286],[1020,1200,281],[1270,1430,310],[1630,1810,277],[1850,2010,294],[2190,2370,262],[2480,2650,279]],
    patrols:[[200,330],[540,720],[995,1150],[1480,1660],[2000,2170],[2450,2630]],
    questions:[
      { text:'« The bird is in the tree. » Où est l’oiseau ?', choices:['Dans l’arbre','Sous le banc','Sur le lac'], correct:0, hint:'Un arbre se dit « tree ».' },
      { text:'Comment proposes-tu à un ami de jouer avec toi ?', choices:['I am hungry.', 'Can you swim?', 'Do you want to play with me?'], correct:2, hint:'Cherche le verbe « play », qui veut dire jouer.' },
      { text:'Comment dit-on « Je vois trois canards » en anglais ?', choices:['I see three dogs.', 'I see three ducks.', 'I see two ducks.'], correct:1, hint:'Cherche « three » pour trois et « ducks » pour les canards.' }
    ]
  }
];
for (const level of englishLevels) {
  level.drawing = {
    width: level.ground.at(-1)[1], height:500, floor:384, fallDepth:98,
    ground:level.ground, props:[], branches:level.branches,
    patrols:level.patrols.map(([a,b],i)=>[i%2,a,b]),
    stars:Array.from({length:5}, (_,i)=>{
      const [left,right,top]=level.branches[Math.round(i*(level.branches.length-1)/4)];
      return [(left+right)/2,top-36];
    })
  };
}
