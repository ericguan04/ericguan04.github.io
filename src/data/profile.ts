export type FigureId = 'cryo-rt' | 'natural-vs-designed' | 'liquid-handler'

export interface PosterAsset {
  label: string
  title: string
  venue: string
  imageUrl: string
  pdfUrl: string
}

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
  figureId?: FigureId
  githubUrl?: string
  poster?: PosterAsset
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
  headline:
    'Closing the loop between generative protein modeling and robotic experimentation.',
  intro:
    'I am a computational structural biology researcher at the CUNY Advanced Science Research Center (Keedy Lab) and a Macaulay Honors CS & Math Valedictorian from Hunter College. My work sits at the intersection of protein conformational dynamics, deep learning, and open-source lab automation.',
}

export const RESEARCH_AND_PROJECTS: WorkItem[] = [
  {
    id: 'cryo-to-rt',
    category: 'research',
    eyebrow: 'CUNY ASRC · Keedy Lab',
    title: 'Predicting Room-Temperature Protein Ensembles from Cryo Structures',
    period: '2026 – Present',
    institution: 'CUNY Advanced Science Research Center',
    advisorOrAward: 'Advisor: Daniel Keedy, PhD · NSF RaMP Fellowship',
    summary:
      'Over 90% of PDB structures are collected at cryogenic temperatures (~100 K), artificially freezing out native dynamics. I am developing a machine learning framework to predict room-temperature dynamic ensembles directly from cryogenic crystallographic inputs.',
    details: [
      'Drawing inspiration from cryo-to-RT solvent prediction methods like ColdBrew, I use a high-throughput qFit multiconformer pipeline on paired cryogenic and room-temperature crystal structures.',
      'Early analysis shows crystallographic B-factors capture a promising predictive signal for temperature-dependent conformational shifts, pointing toward a scalable way to generate dynamics-rich training data for generative protein models.',
    ],
    tags: ['Python', 'PyTorch', 'qFit', 'Cryo-to-RT', 'B-Factors', 'HPC / Slurm'],
    figureId: 'cryo-rt',
  },
  {
    id: 'natural-vs-designed',
    category: 'research',
    eyebrow: 'CUNY ASRC · Keedy Lab',
    title: 'Conformational Flexibility & Allostery in Natural vs. De Novo Proteins',
    period: 'Sep 2025 – Present',
    institution: 'CUNY Advanced Science Research Center',
    advisorOrAward: 'Advisor: Daniel Keedy, PhD · Horace W. Goldsmith Grant',
    summary:
      'Quantifying how two decades of experimentally validated de novo designed proteins differ dynamically from structurally matched natural proteins—and why static design pipelines struggle to reproduce native allostery and catalysis.',
    details: [
      'Curated an annotated 2002–2025 dataset of experimentally validated designed proteins and built an automated structural matching pipeline using Foldseek, MMseqs2, and qFit multiconformer modeling on HPC clusters.',
      'Found that while de novo designs exhibit total rotamer flexibility comparable to natural proteins, they diverge significantly in spatial distribution and allosteric network organization—now being quantified with RINFAIRE.',
    ],
    tags: ['Foldseek', 'MMseqs2', 'qFit', 'RINFAIRE', 'Python', 'HPC / Slurm'],
    figureId: 'natural-vs-designed',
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
      'Bridged the validation bottleneck between rapid generative protein design and manual wet-lab testing by automating magnetic-bead nickel affinity (Ni-MAG) purification on a Hamilton Microlab STARlet using open-source, hardware-agnostic PyLabRobot.',
    details: [
      'Built both 8-channel (for parallel parameter fine-tuning) and 96-well parallel (aspirate96/dispense96) protocols covering all four affinity purification stages—equilibration, binding, washing, and elution—with automated plate/lid transfers and magnetic-rack bead separation.',
      'Tuned pipetting flow rates (down to 25 µL/s), mix speeds (50), and magnetic-rack aspiration offsets to prevent Ni-MAG bead pickup on fluorescent mKate targets (p104 & p236), outperforming manual novice purification on SDS-PAGE and hitting ~10⁵ a.u. plate-reader fluorescence.',
      'Contributed open-source bug fixes and pull requests upstream to PyLabRobot.',
    ],
    tags: ['PyLabRobot', 'Hamilton STARlet', 'Ni-MAG IMAC', '96-Well Parallel', 'SDS-PAGE'],
    figureId: 'liquid-handler',
    poster: {
      label: 'MIT MSRP-Bio Symposium (Aug 2025)',
      title: 'High-Throughput Protein Purification with a Liquid Handling Robot',
      venue: 'MIT Summer Research Program in Biology (MSRP-Bio) · Aug 2025',
      imageUrl: './posters/msrp-bio-poster.png',
      pdfUrl: './posters/msrp-bio-poster.pdf',
    },
  },
  {
    id: 'protein-designer',
    category: 'project',
    eyebrow: 'CS Capstone · Web Application',
    title: 'ProteinDesigner',
    period: 'Sep 2025 – May 2026',
    institution: 'Hunter College Computer Science Capstone',
    summary:
      'An end-to-end interactive full-stack web application built around RFdiffusion for target-directed protein motif scaffolding with real-time 3D structural visualization.',
    details: [
      'Pairs deep learning backbone generation with interactive browser-based structural inspection to make computational protein design workflows more streamlined and accessible.',
    ],
    tags: ['RFdiffusion', 'Full-Stack Web', '3D Visualization', 'Python'],
    githubUrl: 'https://github.com/patging/ProteinDesigner',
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
      'Extended the cognitively-based SemaFORR navigation system in ROS2 Humble with a deep-learning social context model—combining OpenPose, LiDAR, trajectory prediction, and F-formation detection—evaluated in 3D Gazebo and HuNavSim environments.',
    details: [
      'Led framework architecture and deep learning integration for socially-aware path planning in ROS2, and later mentored incoming undergraduates on onboarding, debugging, and research design.',
    ],
    tags: ['ROS2 Humble', 'SemaFORR', 'OpenPose & LiDAR', 'Gazebo / HuNavSim', 'Python'],
    githubUrl: 'https://github.com/ericguan04/semaforr_ros2',
    poster: {
      label: 'Hunter College URC (Apr 2025)',
      title: 'Cognitively-Based Social Robot Navigation',
      venue: 'Hunter College Undergraduate Research Conference · Apr 2025',
      imageUrl: './posters/social-semaforr-poster.png',
      pdfUrl: './posters/social-semaforr-poster.pdf',
    },
  },
]

export const TIMELINE: TimelineEntry[] = [
  {
    period: '2025 – Present',
    role: 'Research Assistant & NSF RaMP Fellow',
    org: 'CUNY ASRC · Keedy Lab',
    note: 'Cryo-to-RT ensemble prediction & natural vs. de novo protein dynamics',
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
    title: 'Phi Beta Kappa Society',
    detail: 'Inducted into the nation’s oldest academic honor society (top 10% of arts & sciences graduates).',
  },
  {
    year: '2026',
    title: 'Horace W. Goldsmith Scholar',
    detail: 'Awarded a $4,000 merit-based research and academic grant.',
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
    'Ni-MAG IMAC & SDS-PAGE',
  ],
  languages: ['English (Native)', 'Cantonese (Conversational)', 'Italian (Intermediate)'],
}
