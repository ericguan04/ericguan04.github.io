export interface WorkItem {
  id: string
  category: 'research' | 'project'
  eyebrow: string
  title: string
  period: string
  institution: string
  advisorOrAward?: string
  summary: string
  details: string[]
  tags: string[]
  featured?: boolean
  poster?: string
}

export interface TimelineEntry {
  period: string
  role: string
  org: string
  note: string
}

export interface HonorItem {
  year: string
  title: string
  detail: string
}

export const PROFILE = {
  name: 'Eric Guan',
  location: 'New York, NY',
  status: 'NSF RaMP Fellow · CUNY ASRC',
  email: 'ericguan04@gmail.com',
  github: 'https://github.com/ericguan04',
  linkedin: 'https://linkedin.com/in/ericguan04',
  cvUrl: './Eric_Guan_CV.pdf',
  headline: 'Closing the loop between generative protein modeling and robotic experimentation.',
  intro:
    'I am a computational structural biology researcher at the CUNY Advanced Science Research Center (Keedy Lab) and a Macaulay Honors CS & Math Valedictorian from Hunter College. My work sits at the intersection of protein conformational dynamics, deep learning, and open-source lab automation.',
}

export const RESEARCH_AND_PROJECTS: WorkItem[] = [
  {
    id: 'protein-dynamics',
    category: 'research',
    eyebrow: 'CUNY ASRC · Keedy Lab',
    title: 'Protein Conformational Dynamics & Cryo-to-RT Ensemble Prediction',
    period: 'Sep 2025 – Present',
    institution: 'CUNY Advanced Science Research Center',
    advisorOrAward: 'Advisor: Daniel Keedy, PhD · NSF RaMP & Goldsmith Grant',
    summary:
      'Investigating how de novo designed proteins differ dynamically from natural enzymes—and building machine learning models to recover room-temperature protein ensembles from cryogenic crystal structures.',
    details: [
      'Curated a 2002–2025 dataset of experimentally validated de novo designed proteins and built an HPC pipeline (Foldseek, MMseqs2, qFit) to compare their multiconformer electron-density models against structurally matched natural proteins.',
      'Found that designed proteins match natural ones in total rotamer flexibility, yet diverge sharply in the spatial distribution and allosteric network organization of flexible residues (modeled with RINFAIRE).',
      'Developing a scalable ML framework to predict room-temperature conformational ensembles from cryo-cooled (~100 K) crystallographic structures, leveraging B-factor signals across paired cryo/RT datasets.',
    ],
    tags: ['Python', 'PyTorch', 'qFit', 'RINFAIRE', 'Foldseek', 'HPC / Slurm'],
    featured: true,
  },
  {
    id: 'lab-automation',
    category: 'research',
    eyebrow: 'MIT · Ovchinnikov Lab',
    title: 'Automated High-Throughput Protein Purification with Liquid-Handling Robots',
    period: 'Jun – Aug 2025',
    institution: 'Massachusetts Institute of Technology (MSRP-Bio)',
    advisorOrAward: 'Advisors: Sergey Ovchinnikov, PhD & Marielle Russo',
    summary:
      'Bridged the throughput gap between rapid generative protein design and manual wet-lab validation by building open-source robotic purification protocols.',
    details: [
      'Developed an automated, high-throughput IMAC purification pipeline on a Hamilton Microlab STARlet using PyLabRobot, a hardware-agnostic open-source Python framework.',
      'Designed an 8-channel parallel parameter sweep across 96-well plates to tune aspiration flow rates, tip positioning, and mixing speeds—eliminating bead shearing and matching manual yields and purity on SDS-PAGE and A280.',
      'Contributed open-source bug fixes and pull requests upstream to PyLabRobot and practiced core wet-lab protein expression, lysis, IMAC, and SDS-PAGE characterization.',
    ],
    tags: ['PyLabRobot', 'Hamilton STARlet', 'Python', 'IMAC', 'SDS-PAGE'],
    featured: true,
    poster: 'Presented at the MIT MSRP-Bio Symposium (Aug 2025)',
  },
  {
    id: 'protein-designer',
    category: 'project',
    eyebrow: 'CS Capstone · Web Tool',
    title: 'ProteinDesigner',
    period: 'Sep 2025 – May 2026',
    institution: 'Hunter College Computer Science Capstone',
    summary:
      'An end-to-end interactive web application built around RFdiffusion for target-directed protein motif scaffolding with live 3D structural visualization.',
    details: [
      'Streamlines generative backbone design by pairing RFdiffusion scaffolding workflows with real-time browser-based structural inspection, making computational protein design workflows more intuitive and accessible.',
    ],
    tags: ['RFdiffusion', 'Full-Stack Web', '3D Visualization', 'Python'],
  },
  {
    id: 'social-robotics',
    category: 'research',
    eyebrow: 'Hunter College · TIER Lab',
    title: 'Cognitively-Based Social Robot Navigation',
    period: 'Jan 2024 – Aug 2026',
    institution: 'Hunter College TIER Lab',
    advisorOrAward: 'Advisor: Raj Korpan, PhD · Researcher & Mentor',
    summary:
      'Designed a cognitive ROS2 framework using deep learning so autonomous robots can reason about social and environmental context during real-time human-robot interaction.',
    details: [
      'Led system architecture and deep learning integration for socially-aware path planning in ROS2, then transitioned into mentoring incoming undergraduates on onboarding, debugging, and research design.',
    ],
    tags: ['ROS2', 'Deep Learning', 'C++', 'Python', 'HRI'],
    poster: 'Presented at Hunter College Undergraduate Research Conference (Apr 2025)',
  },
  {
    id: 'train-data',
    category: 'project',
    eyebrow: 'Civic Data · 1st Place',
    title: 'TrainData: Mapping NYC Transit Equity',
    period: 'Sep 2024 – Jan 2026',
    institution: 'Macaulay Honors & MTA Datathon',
    advisorOrAward: '1st Place Overall · Presented to Hunter President & MTA OpenData',
    summary:
      'Processed over 100 million rows of MTA Subway Origin-Destination records to map commuter patterns for 25,000+ CUNY students and champion Fair Fares transit access.',
    details: [
      'Transformed raw large-scale transit data into clear geospatial equity insights that sparked a campus-wide awareness campaign for the Fair Fares reduced-fare program.',
    ],
    tags: ['Python', 'Data Visualization', '100M+ Rows', 'Civic Equity'],
  },
]

export const TIMELINE: TimelineEntry[] = [
  {
    period: '2025 – Present',
    role: 'Research Assistant & NSF RaMP Fellow',
    org: 'CUNY ASRC · Keedy Lab',
    note: 'Cryo-to-RT protein dynamics modeling & multiconformer structural pipelines',
  },
  {
    period: 'Summer 2025',
    role: 'Research Intern (MSRP-Bio)',
    org: 'MIT · Ovchinnikov Lab',
    note: 'Open-source robotic protein purification & PyLabRobot contributions',
  },
  {
    period: '2024 – 2026',
    role: 'Research Assistant & Mentor',
    org: 'Hunter College · TIER Lab',
    note: 'Socially-aware autonomous robot navigation in ROS2 with Dr. Raj Korpan',
  },
  {
    period: 'Summer 2024',
    role: 'Data Science Fellow',
    org: 'Microsoft Research NYC',
    note: '1 of 12 fellows; ML & statistical replication in R with Dr. Jake Hofman',
  },
  {
    period: '2023 – 2026',
    role: 'Undergraduate Teaching Assistant',
    org: 'Hunter College CS Department',
    note: 'Machine Learning (1 sem.) & Intro to CS (5 sem.) in Python & C++',
  },
  {
    period: '2022 – 2026',
    role: 'B.A. Computer Science, Math Minor',
    org: 'Macaulay Honors at Hunter College',
    note: '4.0 GPA · Valedictorian · Summa Cum Laude · Departmental Honors',
  },
]

export const HONORS: HonorItem[] = [
  {
    year: '2026–27',
    title: 'NSF RaMP Fellowship',
    detail: 'NSF-funded post-baccalaureate research fellowship at CCNY (Award #2216654).',
  },
  {
    year: '2026',
    title: 'Hunter College Valedictorian',
    detail: 'Highest institutional academic honor across the graduating class (4.0/4.0 GPA).',
  },
  {
    year: '2026',
    title: 'Phi Beta Kappa & Horace W. Goldsmith Scholar',
    detail: 'Top 10% national honor society induction and $4,000 merit research grant.',
  },
  {
    year: '2022–26',
    title: 'Macaulay Honors College Scholarship',
    detail: 'Four-year full-tuition merit scholarship across CUNY Macaulay Honors.',
  },
]

export const TOOLKIT = {
  computational: [
    'Python',
    'PyTorch',
    'C++',
    'R',
    'Bash',
    'Scikit-Learn',
    'Biopython',
    'ROS2',
    'Linux / Slurm',
  ],
  structuralAndLab: [
    'qFit',
    'RINFAIRE',
    'Foldseek / MMseqs2',
    'RFdiffusion',
    'PyMOL',
    'Phenix & Coot',
    'PyLabRobot',
    'IMAC & SDS-PAGE',
  ],
  languages: ['English (Native)', 'Cantonese (Conversational)', 'Italian (Intermediate)'],
}
