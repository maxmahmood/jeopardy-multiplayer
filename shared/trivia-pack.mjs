// Verified, universal, globally accessible Jeopardy trivia pack + CSV importer

export const DEFAULT_PACK = {
  id: 'universal-2026',
  title: 'Universal 2026: Tech, Culture, Science & World',
  single: [
    {
      title: 'AI & FUTURE TECH',
      clues: [
        {
          value: 200,
          clue: 'This 2-letter acronym stands for the technology powering chatbots, image generators, and autonomous coding agents.',
          accepted_phrasing: ['What is'],
          answer: 'AI',
          aliases: ['artificial intelligence', 'a.i.'],
          choices: ['AI', 'VR', 'IoT', '5G'],
          is_daily_double: false,
        },
        {
          value: 400,
          clue: 'Named after an architecture introduced in a 2017 Google paper, this neural network uses "self-attention" to process text.',
          accepted_phrasing: ['What is', 'What are'],
          answer: 'Transformer',
          aliases: ['a transformer', 'transformers', 'transformer model'],
          choices: ['Transformer', 'Perceptron', 'Blockchain', 'Compiler'],
          is_daily_double: false,
        },
        {
          value: 600,
          clue: 'This Taiwanese semiconductor giant manufactures the majority of the world\'s most advanced smartphone and AI chips.',
          accepted_phrasing: ['What is', 'Who is'],
          answer: 'TSMC',
          aliases: ['taiwan semiconductor', 'taiwan semiconductor manufacturing company'],
          choices: ['TSMC', 'Intel', 'Samsung', 'ASML'],
          is_daily_double: false,
        },
        {
          value: 800,
          clue: 'In computing, this 3-letter unit of memory sits directly beside AI accelerators in stacked layers for ultra-fast bandwidth.',
          accepted_phrasing: ['What is'],
          answer: 'HBM',
          aliases: ['high bandwidth memory'],
          choices: ['HBM', 'SSD', 'BIOS', 'SATA'],
          is_daily_double: false,
        },
        {
          value: 1000,
          clue: 'This Dutch company holds a near-monopoly on the extreme ultraviolet lithography machines needed for sub-5nm chips.',
          accepted_phrasing: ['What is', 'Who is'],
          answer: 'ASML',
          aliases: ['asml holding'],
          choices: ['ASML', 'TSMC', 'ARM', 'Nikon'],
          is_daily_double: false,
        },
      ],
    },
    {
      title: 'SCIENCE & COSMOS',
      clues: [
        {
          value: 200,
          clue: 'Known as the "Red Planet", its rusty color comes from iron oxide dust covering its surface.',
          accepted_phrasing: ['What is'],
          answer: 'Mars',
          aliases: ['planet mars'],
          choices: ['Mars', 'Venus', 'Mercury', 'Jupiter'],
          is_daily_double: false,
        },
        {
          value: 400,
          clue: 'These cellular structures are famously nicknamed the "powerhouse of the cell" because they generate ATP.',
          accepted_phrasing: ['What are', 'What is'],
          answer: 'Mitochondria',
          aliases: ['mitochondrion', 'the mitochondria'],
          choices: ['Mitochondria', 'Ribosomes', 'Chromosomes', 'Chloroplasts'],
          is_daily_double: false,
        },
        {
          value: 600,
          clue: 'Launched on Christmas Day 2021, this infrared space telescope orbits the Sun-Earth L2 point a million miles away.',
          accepted_phrasing: ['What is'],
          answer: 'James Webb Space Telescope',
          aliases: ['jwst', 'james webb', 'webb telescope'],
          choices: ['James Webb Space Telescope', 'Hubble', 'Chandra', 'Voyager 1'],
          is_daily_double: false,
        },
        {
          value: 800,
          clue: 'This CRISPR-associated enzyme acts like molecular scissors to cut DNA at a targeted sequence.',
          accepted_phrasing: ['What is'],
          answer: 'Cas9',
          aliases: ['cas-9', 'cas 9'],
          choices: ['Cas9', 'RNA Polymerase', 'Insulin', 'Hemoglobin'],
          is_daily_double: true,
        },
        {
          value: 1000,
          clue: 'At roughly 1,000 kilometers per hour, this boundary around a black hole marks the point beyond which not even light can escape.',
          accepted_phrasing: ['What is'],
          answer: 'Event horizon',
          aliases: ['the event horizon'],
          choices: ['Event horizon', 'Singularity', 'Oort cloud', 'Roche limit'],
          is_daily_double: false,
        },
      ],
    },
    {
      title: 'WORLD CITIES',
      clues: [
        {
          value: 200,
          clue: 'The Shibuya Scramble Crossing in this Asian capital sees up to 3,000 pedestrians cross at once during peak hours.',
          accepted_phrasing: ['What is'],
          answer: 'Tokyo',
          aliases: ['tokyo japan'],
          choices: ['Tokyo', 'Seoul', 'Bangkok', 'Taipei'],
          is_daily_double: false,
        },
        {
          value: 400,
          clue: 'This Turkish metropolis is famously the largest city in the world that straddles both Europe and Asia.',
          accepted_phrasing: ['What is'],
          answer: 'Istanbul',
          aliases: ['constantinople'],
          choices: ['Istanbul', 'Ankara', 'Athens', 'Cairo'],
          is_daily_double: false,
        },
        {
          value: 600,
          clue: 'Home to five boroughs including Queens and Brooklyn, its nickname "The Big Apple" was popularized by jazz musicians.',
          accepted_phrasing: ['What is'],
          answer: 'New York City',
          aliases: ['new york', 'nyc'],
          choices: ['New York City', 'Chicago', 'Boston', 'Toronto'],
          is_daily_double: false,
        },
        {
          value: 800,
          clue: 'Sitting on the Buriganga River, this bustling South Asian capital is known globally as the "Rickshaw Capital of the World".',
          accepted_phrasing: ['What is'],
          answer: 'Dhaka',
          aliases: ['dacca'],
          choices: ['Dhaka', 'Kolkata', 'Mumbai', 'Kathmandu'],
          is_daily_double: false,
        },
        {
          value: 1000,
          clue: 'This island city-state at the tip of the Malay Peninsula is home to Changi Airport\'s iconic indoor Jewel waterfall.',
          accepted_phrasing: ['What is'],
          answer: 'Singapore',
          aliases: ['republic of singapore'],
          choices: ['Singapore', 'Hong Kong', 'Kuala Lumpur', 'Doha'],
          is_daily_double: false,
        },
      ],
    },
    {
      title: 'INTERNET & POP CULTURE',
      clues: [
        {
          value: 200,
          clue: 'Originally created by Josh Wardle as a gift for his partner, this daily 5-letter word game was bought by The New York Times.',
          accepted_phrasing: ['What is'],
          answer: 'Wordle',
          aliases: [],
          choices: ['Wordle', 'Connections', 'Scrabble', 'Tetris'],
          is_daily_double: false,
        },
        {
          value: 400,
          clue: 'This South Korean survival drama became Netflix\'s most-watched series of all time with its giant Red Light, Green Light doll.',
          accepted_phrasing: ['What is'],
          answer: 'Squid Game',
          aliases: [],
          choices: ['Squid Game', 'Parasite', 'All of Us Are Dead', 'Alice in Borderland'],
          is_daily_double: false,
        },
        {
          value: 600,
          clue: 'In 2005, "Me at the zoo" became the very first video ever uploaded to this platform.',
          accepted_phrasing: ['What is'],
          answer: 'YouTube',
          aliases: ['youtube.com'],
          choices: ['YouTube', 'Vimeo', 'Twitch', 'TikTok'],
          is_daily_double: false,
        },
        {
          value: 800,
          clue: 'This fictional Wakandan metal absorbs kinetic energy and forms Captain America\'s shield.',
          accepted_phrasing: ['What is'],
          answer: 'Vibranium',
          aliases: [],
          choices: ['Vibranium', 'Adamantium', 'Mithril', 'Beskar'],
          is_daily_double: false,
        },
        {
          value: 1000,
          clue: 'This 1987 Rick Astley song became one of the internet\'s longest-running bait-and-switch pranks.',
          accepted_phrasing: ['What is'],
          answer: 'Never Gonna Give You Up',
          aliases: ['rickroll'],
          choices: ['Never Gonna Give You Up', 'Take On Me', 'Africa', 'Careless Whisper'],
          is_daily_double: false,
        },
      ],
    },
    {
      title: 'GAMING LEGENDS',
      clues: [
        {
          value: 200,
          clue: 'Created by Markus "Notch" Persson, this blocky sandbox title is the best-selling video game in history.',
          accepted_phrasing: ['What is'],
          answer: 'Minecraft',
          aliases: [],
          choices: ['Minecraft', 'Roblox', 'Terraria', 'GTA V'],
          is_daily_double: false,
        },
        {
          value: 400,
          clue: 'In this classic 1980 arcade game, Blinky, Pinky, Inky, and Clyde relentlessly chase a yellow circle through a maze.',
          accepted_phrasing: ['What is'],
          answer: 'Pac-Man',
          aliases: ['pacman'],
          choices: ['Pac-Man', 'Galaga', 'Donkey Kong', 'Space Invaders'],
          is_daily_double: false,
        },
        {
          value: 600,
          clue: 'Up, Up, Down, Down, Left, Right, Left, Right, B, A is the iconic cheat sequence named after this Japanese publisher.',
          accepted_phrasing: ['What is'],
          answer: 'Konami',
          aliases: ['konami code', 'the konami code'],
          choices: ['Konami', 'Capcom', 'Nintendo', 'Sega'],
          is_daily_double: false,
        },
        {
          value: 800,
          clue: 'This 1984 Soviet puzzle game by Alexey Pajitnov uses seven four-block shapes called tetrominoes.',
          accepted_phrasing: ['What is'],
          answer: 'Tetris',
          aliases: [],
          choices: ['Tetris', 'Columns', 'Puyo Puyo', 'Arkanoid'],
          is_daily_double: false,
        },
        {
          value: 1000,
          clue: 'FromSoftware\'s 2022 open-world Game of the Year winner was co-built with worldbuilding by author George R. R. Martin.',
          accepted_phrasing: ['What is'],
          answer: 'Elden Ring',
          aliases: [],
          choices: ['Elden Ring', 'Dark Souls III', 'Sekiro', 'Bloodborne'],
          is_daily_double: false,
        },
      ],
    },
    {
      title: 'FOOD & EVERYDAY GENIUS',
      clues: [
        {
          value: 200,
          clue: 'This Italian coffee dessert\'s name literally translates to "pick me up" in English.',
          accepted_phrasing: ['What is'],
          answer: 'Tiramisu',
          aliases: [],
          choices: ['Tiramisu', 'Affogato', 'Cannoli', 'Panna Cotta'],
          is_daily_double: false,
        },
        {
          value: 400,
          clue: 'This golden spice, harvested from the stigmas of Crocus sativus flowers, is the most expensive spice in the world by weight.',
          accepted_phrasing: ['What is'],
          answer: 'Saffron',
          aliases: [],
          choices: ['Saffron', 'Cardamom', 'Vanilla', 'Turmeric'],
          is_daily_double: false,
        },
        {
          value: 600,
          clue: 'The tiny dimples on this sports ball create a thin turbulent boundary layer that cuts aerodynamic drag in half.',
          accepted_phrasing: ['What is'],
          answer: 'Golf ball',
          aliases: ['a golf ball'],
          choices: ['Golf ball', 'Tennis ball', 'Baseball', 'Cricket ball'],
          is_daily_double: false,
        },
        {
          value: 800,
          clue: 'Invented in 1941 by Swiss engineer George de Mestral after inspecting burdock burrs stuck to his dog, this fastener uses hooks and loops.',
          accepted_phrasing: ['What is'],
          answer: 'Velcro',
          aliases: [],
          choices: ['Velcro', 'Zipper', 'Duct Tape', 'Kevlar'],
          is_daily_double: false,
        },
        {
          value: 1000,
          clue: 'This chemical reaction between amino acids and reducing sugars gives seared steak, toasted bread, and roasted coffee their rich brown flavor.',
          accepted_phrasing: ['What is'],
          answer: 'Maillard reaction',
          aliases: ['the maillard reaction', 'maillard'],
          choices: ['Maillard reaction', 'Caramelization', 'Fermentation', 'Emulsification'],
          is_daily_double: false,
        },
      ],
    },
  ],
  double: [
    {
      title: 'CREATORS & INVENTORS',
      clues: [
        {
          value: 400,
          clue: 'This British computer scientist invented the World Wide Web in 1989 while working at CERN.',
          accepted_phrasing: ['Who is'],
          answer: 'Tim Berners-Lee',
          aliases: ['berners-lee', 'sir tim berners-lee'],
          choices: ['Tim Berners-Lee', 'Alan Turing', 'Vint Cerf', 'Linus Torvalds'],
          is_daily_double: false,
        },
        {
          value: 800,
          clue: 'In 1843, this mathematician wrote the first published algorithm intended for Charles Babbage\'s Analytical Engine.',
          accepted_phrasing: ['Who is'],
          answer: 'Ada Lovelace',
          aliases: ['lovelace'],
          choices: ['Ada Lovelace', 'Grace Hopper', 'Katherine Johnson', 'Marie Curie'],
          is_daily_double: false,
        },
        {
          value: 1200,
          clue: 'This Finnish software engineer created both the Linux kernel and the Git version control system.',
          accepted_phrasing: ['Who is'],
          answer: 'Linus Torvalds',
          aliases: ['torvalds'],
          choices: ['Linus Torvalds', 'Guido van Rossum', 'Dennis Ritchie', 'Ken Thompson'],
          is_daily_double: false,
        },
        {
          value: 1600,
          clue: 'This Hollywood actress co-invented frequency-hopping spread spectrum technology during WWII, laying groundwork for Wi-Fi and Bluetooth.',
          accepted_phrasing: ['Who is'],
          answer: 'Hedy Lamarr',
          aliases: ['lamarr'],
          choices: ['Hedy Lamarr', 'Audrey Hepburn', 'Grace Kelly', 'Rosalind Franklin'],
          is_daily_double: true,
        },
        {
          value: 2000,
          clue: 'This American engineer founded information theory in 1948 and coined the binary term "bit".',
          accepted_phrasing: ['Who is'],
          answer: 'Claude Shannon',
          aliases: ['shannon'],
          choices: ['Claude Shannon', 'John von Neumann', 'Norbert Wiener', 'Richard Feynman'],
          is_daily_double: false,
        },
      ],
    },
    {
      title: 'HISTORY TWISTS',
      clues: [
        {
          value: 400,
          clue: 'Cleopatra lived closer in time to the invention of this pocket Apple smartphone than to the building of the Great Pyramid of Giza.',
          accepted_phrasing: ['What is'],
          answer: 'iPhone',
          aliases: ['the iphone'],
          choices: ['iPhone', 'Printing Press', 'Steam Engine', 'Telegraph'],
          is_daily_double: false,
        },
        {
          value: 800,
          clue: 'Founded in 1096, this English university is actually older than the Aztec Empire.',
          accepted_phrasing: ['What is'],
          answer: 'Oxford',
          aliases: ['university of oxford', 'oxford university'],
          choices: ['Oxford', 'Cambridge', 'Harvard', 'Sorbonne'],
          is_daily_double: false,
        },
        {
          value: 1200,
          clue: 'In 1932, Australia famously deployed soldiers with machine guns in a losing "war" against these large flightless birds.',
          accepted_phrasing: ['What are', 'What is'],
          answer: 'Emus',
          aliases: ['emu', 'the emu'],
          choices: ['Emus', 'Ostriches', 'Cassowaries', 'Kangaroos'],
          is_daily_double: false,
        },
        {
          value: 1600,
          clue: 'This ancient Greek analog computer recovered from a shipwreck in 1901 predicted eclipses and Olympic cycles with bronze gears.',
          accepted_phrasing: ['What is'],
          answer: 'Antikythera mechanism',
          aliases: ['the antikythera mechanism', 'antikythera'],
          choices: ['Antikythera mechanism', 'Astrolabe', 'Rosetta Stone', 'Archimedes Screw'],
          is_daily_double: false,
        },
        {
          value: 2000,
          clue: 'Before adopting paper currency globally, this Chinese dynasty was the first government in history to issue official paper money around 1024 CE.',
          accepted_phrasing: ['What is'],
          answer: 'Song dynasty',
          aliases: ['the song dynasty', 'song'],
          choices: ['Song dynasty', 'Tang dynasty', 'Ming dynasty', 'Han dynasty'],
          is_daily_double: false,
        },
      ],
    },
    {
      title: 'MIND & PSYCHOLOGY',
      clues: [
        {
          value: 400,
          clue: 'This neurotransmitter is closely tied to motivation, reward anticipation, and novelty seeking in the human brain.',
          accepted_phrasing: ['What is'],
          answer: 'Dopamine',
          aliases: [],
          choices: ['Dopamine', 'Melatonin', 'Cortisol', 'Adrenaline'],
          is_daily_double: false,
        },
        {
          value: 800,
          clue: 'Named after a 1999 study, this cognitive bias causes beginners to overestimate their competence while experts underestimate theirs.',
          accepted_phrasing: ['What is'],
          answer: 'Dunning-Kruger effect',
          aliases: ['dunning kruger', 'the dunning-kruger effect'],
          choices: ['Dunning-Kruger effect', 'Placebo effect', 'Halo effect', 'Bystander effect'],
          is_daily_double: false,
        },
        {
          value: 1200,
          clue: 'Psychologist Mihaly Csikszentmihalyi coined this 4-letter term for total, energized absorption in a challenging task.',
          accepted_phrasing: ['What is'],
          answer: 'Flow',
          aliases: ['flow state'],
          choices: ['Flow', 'Grit', 'Mindfulness', 'Focus'],
          is_daily_double: false,
        },
        {
          value: 1600,
          clue: 'This psychological phenomenon explains why unfinished tasks stay louder in your memory than completed ones.',
          accepted_phrasing: ['What is'],
          answer: 'Zeigarnik effect',
          aliases: ['the zeigarnik effect', 'zeigarnik'],
          choices: ['Zeigarnik effect', 'Stroop effect', 'Pavlovian response', 'Confirmation bias'],
          is_daily_double: true,
        },
        {
          value: 2000,
          clue: 'This brain region tucked behind the forehead governs executive function, impulse control, and long-term planning.',
          accepted_phrasing: ['What is'],
          answer: 'Prefrontal cortex',
          aliases: ['the prefrontal cortex', 'pfc'],
          choices: ['Prefrontal cortex', 'Amygdala', 'Cerebellum', 'Hippocampus'],
          is_daily_double: false,
        },
      ],
    },
    {
      title: 'CINEMA & SOUND',
      clues: [
        {
          value: 400,
          clue: 'This German film composer scored Interstellar, Inception, Dune, and The Lion King.',
          accepted_phrasing: ['Who is'],
          answer: 'Hans Zimmer',
          aliases: ['zimmer'],
          choices: ['Hans Zimmer', 'John Williams', 'Ludwig Goransson', 'Ennio Morricone'],
          is_daily_double: false,
        },
        {
          value: 800,
          clue: 'In 2020, Bong Joon-ho\'s dark thriller became the first non-English language film to win the Academy Award for Best Picture.',
          accepted_phrasing: ['What is'],
          answer: 'Parasite',
          aliases: [],
          choices: ['Parasite', 'Roma', 'Minari', 'Drive My Car'],
          is_daily_double: false,
        },
        {
          value: 1200,
          clue: 'Named after a legendary sound artist, this craft involves recording everyday footsteps and rustling cloth in sync with film.',
          accepted_phrasing: ['What is'],
          answer: 'Foley',
          aliases: ['foley art', 'foley sound'],
          choices: ['Foley', 'ADR', 'Dolby Atmos', 'Sampling'],
          is_daily_double: false,
        },
        {
          value: 1600,
          clue: 'This Japanese animation studio co-founded by Hayao Miyazaki created Spirited Away and My Neighbor Totoro.',
          accepted_phrasing: ['What is'],
          answer: 'Studio Ghibli',
          aliases: ['ghibli'],
          choices: ['Studio Ghibli', 'Toei Animation', 'Kyoto Animation', 'MAPPA'],
          is_daily_double: false,
        },
        {
          value: 2000,
          clue: 'This famous 1951 stock sound effect of a dramatic scream has been hidden as an inside joke in over 400 movies including Star Wars.',
          accepted_phrasing: ['What is'],
          answer: 'Wilhelm scream',
          aliases: ['the wilhelm scream'],
          choices: ['Wilhelm scream', 'THX Deep Note', 'Shepard tone', 'Doppler effect'],
          is_daily_double: false,
        },
      ],
    },
    {
      title: 'ECONOMICS & MONEY',
      clues: [
        {
          value: 400,
          clue: 'Often called the "eighth wonder of the world", this type of interest earns returns on both your principal and prior interest.',
          accepted_phrasing: ['What is'],
          answer: 'Compound interest',
          aliases: ['compounding'],
          choices: ['Compound interest', 'Simple interest', 'Inflation', 'Arbitrage'],
          is_daily_double: false,
        },
        {
          value: 800,
          clue: 'This 3-letter fund type tracks a basket of stocks like the S&P 500 and trades on an exchange just like a single share.',
          accepted_phrasing: ['What is'],
          answer: 'ETF',
          aliases: ['exchange traded fund', 'exchange-traded fund'],
          choices: ['ETF', 'IPO', 'APR', 'GDP'],
          is_daily_double: false,
        },
        {
          value: 1200,
          clue: 'This Dutch 1637 craze over rare flower bulbs is widely cited as one of history\'s earliest speculative asset bubbles.',
          accepted_phrasing: ['What is'],
          answer: 'Tulip mania',
          aliases: ['tulip bubble', 'tulips'],
          choices: ['Tulip mania', 'South Sea Bubble', 'Dot-com Bubble', 'Gold Rush'],
          is_daily_double: false,
        },
        {
          value: 1600,
          clue: 'This economic term describes the loss of potential gain from the next best alternative you give up when making a choice.',
          accepted_phrasing: ['What is'],
          answer: 'Opportunity cost',
          aliases: [],
          choices: ['Opportunity cost', 'Sunk cost', 'Marginal utility', 'Liquidity'],
          is_daily_double: false,
        },
        {
          value: 2000,
          clue: 'Used by central banks, this 2-word metric measures the average change over time in prices paid by urban consumers for goods and services.',
          accepted_phrasing: ['What is'],
          answer: 'Consumer Price Index',
          aliases: ['cpi'],
          choices: ['Consumer Price Index', 'Gross Domestic Product', 'Purchasing Power Parity', 'Gini Coefficient'],
          is_daily_double: false,
        },
      ],
    },
    {
      title: 'EARTH & WEATHER',
      clues: [
        {
          value: 400,
          clue: 'This Spanish phrase meaning "Little Boy" names the periodic warming of the central and eastern equatorial Pacific Ocean.',
          accepted_phrasing: ['What is'],
          answer: 'El Nino',
          aliases: ['el niño'],
          choices: ['El Nino', 'La Nina', 'Monsoon', 'Jet Stream'],
          is_daily_double: false,
        },
        {
          value: 800,
          clue: 'Stretching roughly 2,300 km off Queensland, Australia, this is the largest living structure on Earth visible from space.',
          accepted_phrasing: ['What is'],
          answer: 'Great Barrier Reef',
          aliases: ['the great barrier reef'],
          choices: ['Great Barrier Reef', 'Amazon Rainforest', 'Mariana Trench', 'Sahara'],
          is_daily_double: false,
        },
        {
          value: 1200,
          clue: 'These high-altitude fast-flowing ribbons of air steer storms across North America and help eastbound flights arrive faster.',
          accepted_phrasing: ['What are', 'What is'],
          answer: 'Jet streams',
          aliases: ['jet stream', 'the jet stream'],
          choices: ['Jet streams', 'Trade winds', 'Atmospheric rivers', 'Cyclones'],
          is_daily_double: false,
        },
        {
          value: 1600,
          clue: 'Located between Bangladesh and India, this UNESCO mangrove forest is the largest tidal halophytic mangrove region on Earth.',
          accepted_phrasing: ['What is', 'What are'],
          answer: 'Sundarbans',
          aliases: ['the sundarbans', 'sundarban'],
          choices: ['Sundarbans', 'Everglades', 'Mekong Delta', 'Pantanal'],
          is_daily_double: false,
        },
        {
          value: 2000,
          clue: 'Named after a 19th-century French scientist, this apparent force deflects hurricanes counterclockwise in the Northern Hemisphere.',
          accepted_phrasing: ['What is'],
          answer: 'Coriolis effect',
          aliases: ['coriolis force', 'the coriolis effect'],
          choices: ['Coriolis effect', 'Doppler effect', 'Greenhouse effect', 'Bernoulli principle'],
          is_daily_double: false,
        },
      ],
    },
  ],
  final: {
    category: 'LANDMARKS OF HUMAN COMMUNICATION',
    clue: 'Carved in 196 BCE in three scripts—hieroglyphs, Demotic, and Ancient Greek—this granodiorite stele unlocked the reading of Ancient Egyptian.',
    accepted_phrasing: ['What is'],
    answer: 'Rosetta Stone',
    aliases: ['the rosetta stone'],
    choices: ['Rosetta Stone', 'Dead Sea Scrolls', 'Code of Hammurabi', 'Behistun Inscription'],
  },
};

export function getDailyDropClues(dateStr = new Date().toISOString().slice(0, 10)) {
  // Deterministic seeded pick of 6 clues across Single & Double Jeopardy for today's Daily Drop
  let hash = 2166136261;
  for (let i = 0; i < dateStr.length; i++) {
    hash ^= dateStr.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const rand = () => {
    hash += 0x6d2b79f5;
    let t = Math.imul(hash ^ (hash >>> 15), 1 | hash);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const pool = [];
  for (const roundKey of ['single', 'double']) {
    for (const cat of DEFAULT_PACK[roundKey]) {
      for (const c of cat.clues) {
        pool.push({ ...c, category: cat.title });
      }
    }
  }
  // Fisher-Yates shuffle with deterministic seed
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const values = [200, 400, 600, 800, 1000, 1200];
  return {
    date: dateStr,
    clues: pool.slice(0, 6).map((c, idx) => ({ ...c, value: values[idx] })),
  };
}

/**
 * Parse a simple CSV custom pack for Host Pro:
 * Columns: round,category,value,clue,phrasing,answer,aliases,daily_double
 */
export function parseCustomPackCSV(csvText, title = 'Custom Host Pro Pack') {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#'));

  if (lines.length < 2) {
    throw new Error('CSV must include a header row and at least one clue row.');
  }

  const splitCSVRow = (row) => {
    const cells = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < row.length; i++) {
      const ch = row[i];
      if (ch === '"') {
        if (inQuotes && row[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        cells.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    cells.push(cur.trim());
    return cells;
  };

  const header = splitCSVRow(lines[0]).map((h) => h.toLowerCase());
  const idx = (name) => header.indexOf(name);
  const reqCols = ['round', 'category', 'value', 'clue', 'phrasing', 'answer'];
  for (const col of reqCols) {
    if (idx(col) === -1) {
      throw new Error(`Missing required CSV column: "${col}"`);
    }
  }

  const singleMap = new Map();
  const doubleMap = new Map();
  let finalClue = DEFAULT_PACK.final;

  for (let i = 1; i < lines.length; i++) {
    const cells = splitCSVRow(lines[i]);
    const round = (cells[idx('round')] || 'single').toLowerCase();
    const category = (cells[idx('category')] || 'GENERAL').toUpperCase();
    const value = Number(cells[idx('value')]) || 200;
    const clue = cells[idx('clue')] || '';
    const phrasingRaw = cells[idx('phrasing')] || 'What is';
    const answer = cells[idx('answer')] || '';
    const aliasesRaw = idx('aliases') >= 0 ? cells[idx('aliases')] || '' : '';
    const ddRaw = idx('daily_double') >= 0 ? (cells[idx('daily_double')] || '').toLowerCase() : 'false';

    if (!clue || !answer) continue;

    const item = {
      value,
      clue,
      accepted_phrasing: phrasingRaw.split('|').map((s) => s.trim()).filter(Boolean),
      answer,
      aliases: aliasesRaw ? aliasesRaw.split('|').map((s) => s.trim()).filter(Boolean) : [],
      choices: null,
      is_daily_double: ddRaw === 'true' || ddRaw === '1' || ddRaw === 'yes',
    };

    if (round === 'final') {
      finalClue = { category, ...item };
    } else {
      const targetMap = round === 'double' ? doubleMap : singleMap;
      if (!targetMap.has(category)) targetMap.set(category, []);
      targetMap.get(category).push(item);
    }
  }

  const mapToCategories = (map, fallback) => {
    if (map.size === 0) return fallback;
    return Array.from(map.entries()).map(([catTitle, clues]) => ({
      title: catTitle,
      clues: clues.sort((a, b) => a.value - b.value),
    }));
  };

  return {
    id: `custom-${Date.now()}`,
    title,
    single: mapToCategories(singleMap, DEFAULT_PACK.single),
    double: mapToCategories(doubleMap, DEFAULT_PACK.double),
    final: finalClue,
  };
}
