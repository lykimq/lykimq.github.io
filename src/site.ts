// Identity and contact links shown in the header, footer and home page.
export const site = {
  name: 'Lý Kim Quyên',
  // role: home page and default page title. description: default meta description, under 160 characters.
  role: 'Research engineer in formal methods',
  description:
    'Research engineer in formal methods at Télécom Paris: model checkers, static analysers and proof tools.',
  // Shown on the home page only, one paragraph per item.
  intro: [
    "I build tools that check programs and models. At Télécom Paris I am a developer and admin of VITAMIN, a model checker for multi-agent systems, and the main developer and admin of its web workbench; I also work on a research platform for multi-agent sheep herding, the Rocq Prover's bot, Software Heritage graph tools and a LoRaWAN garden sensor.",
    "Before that: six years on the Tezos blockchain, as a core developer in the protocol teams of what became Nomadic Labs, from before the 2018 launch, and then of Marigold; static analysis of Kappa models at ENS; and a PhD on verified termination certificates in Rocq Prover. Python, OCaml, Rust and TypeScript day to day.",
    'On my own time I build offline mobile apps (a Bible reader in testing on Google Play and a study app for French naturalisation), OCaml 5 libraries for parallel pipelines and effect-based I/O, small games and tools in OCaml and Rust, and the Claude Code setup I use for review and verification.',
  ],
  // Shown on the blog page and in the RSS feed.
  blogDescription: 'Notes on programming, proofs and the things I build.',
  email: 'lykimq@gmail.com',
  github: 'https://github.com/lykimq',
  linkedin: 'https://www.linkedin.com/in/ly-kim-quyen-38236b94/',
  cvPath: '/cv.pdf',
  // Postal address from https://www.telecom-paris.fr/fr/ecole/bref/acces-contact
  workplace: {
    team: 'ACES team (Autonomous and Critical Embedded Systems)',
    teamUrl: 'https://aces.telecom-paris.fr/',
    lab: 'LTCI, Télécom Paris, Institut Polytechnique de Paris',
    address: ['19, place Marguerite Perey', 'CS 20031', 'F-91123 Palaiseau Cedex', 'France'],
  },
};
