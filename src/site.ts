// Identity and contact links shown in the header, footer and home page.
export const site = {
  name: 'Lý Kim Quyên',
  // role: home page and default page title. description: default meta description, under 160 characters.
  role: 'Research engineer in formal methods',
  description:
    'Research engineer in formal methods at Télécom Paris: model checkers, static analysers and proof tools.',
  // Shown on the home page only, one paragraph per item.
  intro: [
    "I build tools that check programs and models. At Télécom Paris I am the main developer of VITAMIN, a model checker for multi-agent systems, and its web workbench; I also work on a research platform for multi-agent sheep herding, the Rocq Prover's bot, Software Heritage graph tools and a LoRaWAN garden sensor.",
    "Before that: six years on the Tezos blockchain, first as a core developer from before its 2018 launch, at what became Nomadic Labs, then in Marigold's protocol team; static analysis of Kappa models at ENS; and a PhD on verified termination certificates in Coq. Python, OCaml, Rust and TypeScript day to day.",
  ],
  // Shown on the blog page and in the RSS feed.
  blogDescription: 'Notes on programming, proofs and the things I build.',
  email: 'lykimq@gmail.com',
  github: 'https://github.com/lykimq',
  linkedin: 'https://www.linkedin.com/in/ly-kimquyen-38236b94',
  cvPath: '/cv.pdf',
  // Postal address from https://www.telecom-paris.fr/fr/ecole/bref/acces-contact
  workplace: {
    team: 'ACES team (Autonomous and Critical Embedded Systems)',
    teamUrl: 'https://aces.telecom-paris.fr/',
    lab: 'LTCI, Télécom Paris, Institut Polytechnique de Paris',
    address: ['19, place Marguerite Perey', 'CS 20031', 'F-91123 Palaiseau Cedex', 'France'],
  },
};
