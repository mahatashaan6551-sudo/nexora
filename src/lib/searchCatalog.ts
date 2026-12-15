export interface UniverseTopicItem {
  id: string;
  title: string;
  category: 'Science' | 'Space' | 'Technology' | 'History' | 'World';
  subcategoryId: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  summary: string;
  content: string;
  verifiedFacts: string[];
  readTime: string;
}

export const AI_TUTOR_SUBJECTS = [
  'General',
  'Mathematics',
  'Physics',
  'Chemistry',
  'Biology',
  'Computer Science',
] as const;

export const AI_TUTOR_PROMPTS: { prompt: string; subject: string; summary: string }[] = [
  {
    prompt: 'Explain how photosynthesis works in plants',
    subject: 'Biology',
    summary: 'Light reactions, chlorophyll, Calvin cycle, and cellular energy conversion in plants.',
  },
  {
    prompt: 'What is the Pythagorean theorem and how is it used?',
    subject: 'Mathematics',
    summary: 'Right-triangle geometry relation a² + b² = c² with real-world distance examples.',
  },
  {
    prompt: 'How do artificial neural networks process data?',
    subject: 'Computer Science',
    summary: 'Input layers, weights, activation functions, and gradient-based learning.',
  },
  {
    prompt: "Explain Newton's laws of motion with everyday examples",
    subject: 'Physics',
    summary: 'Inertia, F = ma, and action-reaction forces explained with intuitive motion scenarios.',
  },
  {
    prompt: 'What causes chemical bonds between atoms?',
    subject: 'Chemistry',
    summary: 'Valence electrons, ionic vs covalent bonding, and molecular stability.',
  },
];

export const AI_QUIZ_SUBJECTS = [
  'Physics',
  'Chemistry',
  'Biology',
  'Mathematics',
  'Computer Science',
  'General Knowledge',
] as const;

export const CODE_ACADEMY_LESSONS: {
  id: string;
  language: 'Python' | 'JavaScript' | 'HTML/CSS';
  title: string;
  description: string;
  code: string;
}[] = [
  {
    id: 'code-python',
    language: 'Python',
    title: 'Python Functions & Recursion Lesson',
    description: 'Learn Python function definitions, base cases, recursion, and formatted string output.',
    code: `# Python Beginner Lesson: Functions and Loops
def calculate_factorial(n):
    if n == 0:
        return 1
    return n * calculate_factorial(n - 1)

result = calculate_factorial(5)
print(f"Factorial of 5 is: {result}")`,
  },
  {
    id: 'code-js',
    language: 'JavaScript',
    title: 'JavaScript Async Functions & Promises',
    description: 'Practice asynchronous JavaScript functions, Promises, and structured system objects.',
    code: `// JavaScript Async Lesson
async function fetchSystemData() {
    return { status: "Online", uptime: "99.9%" };
}
fetchSystemData().then(console.log);`,
  },
  {
    id: 'code-html',
    language: 'HTML/CSS',
    title: 'HTML & CSS Glassmorphism UI Card',
    description: 'Build translucent dark-mode UI cards using CSS backdrop styling and rounded containers.',
    code: `<!-- HTML & CSS Glass Card -->
<div style="background: rgba(255,255,255,0.1); padding: 20px; border-radius: 16px;">
  <h2 style="color: white;">NEXORA Card</h2>
</div>`,
  },
];

export const ROBOTICS_MODULES = [
  {
    id: 'robo-1',
    title: 'Robotics Fundamentals',
    desc: 'Kinematics, degrees of freedom, and actuator mechanics.',
  },
  {
    id: 'robo-2',
    title: 'Sensors & Microcontrollers',
    desc: 'Arduino, ESP32, LiDAR, ultrasonic rangefinders, and IMUs.',
  },
  {
    id: 'robo-3',
    title: 'Electronics Safety & Power',
    desc: 'Current limiting, voltage regulation, battery management, and fusing.',
  },
];

export const AI_ACADEMY_MODULES = [
  {
    id: 'ai-1',
    title: 'Machine Learning Basics',
    desc: 'Supervised vs unsupervised learning, regression, and decision trees.',
  },
  {
    id: 'ai-2',
    title: 'Neural Networks & Deep Learning',
    desc: 'Perceptrons, multi-layer networks, backpropagation, and activation functions.',
  },
  {
    id: 'ai-3',
    title: 'Computer Vision',
    desc: 'Convolutional neural networks, object detection, and image segmentation.',
  },
  {
    id: 'ai-4',
    title: 'Natural Language Processing',
    desc: 'Tokenization, embeddings, transformer models, and sentiment analysis.',
  },
  {
    id: 'ai-5',
    title: 'Responsible AI & Ethics',
    desc: 'Bias mitigation, model transparency, privacy preservation, and safety alignment.',
  },
];

export const UNIVERSE_TOPICS: UniverseTopicItem[] = [
  {
    id: 'sci-1',
    title: 'Quantum Entanglement & Superposition',
    category: 'Science',
    subcategoryId: 'Physics',
    difficulty: 'Advanced',
    summary:
      'Phenomena where particles become interconnected such that the state of one instantly dictates the state of another regardless of distance.',
    content:
      'Quantum entanglement is a physical phenomenon that occurs when a group of particles interact in ways such that the quantum state of each particle cannot be described independently of the state of the others, even when the particles are separated by a large distance.',
    verifiedFacts: [
      'Demonstrated repeatedly in Bell inequality violation experiments.',
      'Forms the foundational principle for quantum cryptography and quantum computing qubits.',
    ],
    readTime: '6 min read',
  },
  {
    id: 'sci-2',
    title: 'Catalytic Converters & Chemical Kinetics',
    category: 'Science',
    subcategoryId: 'Chemistry',
    difficulty: 'Intermediate',
    summary:
      'The study of reaction rates and molecular catalysts that speed up chemical transformations without being consumed.',
    content:
      'Chemical kinetics investigates how different experimental conditions influence the speed of a chemical reaction and yields information about the reaction’s mechanism and transition states.',
    verifiedFacts: [
      'Catalysts lower activation energy barriers.',
      'Enzymes act as biological catalysts accelerating biochemical reactions by factors of millions.',
    ],
    readTime: '5 min read',
  },
  {
    id: 'sci-3',
    title: 'CRISPR-Cas9 Gene Editing Mechanism',
    category: 'Science',
    subcategoryId: 'Biology',
    difficulty: 'Intermediate',
    summary:
      'Prokaryotic immune defense adapted into a programmable molecular scissor for precise DNA editing.',
    content:
      'CRISPR-Cas9 technology is based on a simplified version of the bacterial defense system. By guiding the Cas9 endonuclease with engineered RNA sequences, researchers can target and cut specific genomic locations.',
    verifiedFacts: [
      'Derived naturally from Streptococcus pyogenes defense mechanisms.',
      'Revolutionized functional genomics and gene therapy.',
    ],
    readTime: '7 min read',
  },
  {
    id: 'sci-4',
    title: 'Riemann Hypothesis & Prime Number Distribution',
    category: 'Science',
    subcategoryId: 'Mathematics',
    difficulty: 'Advanced',
    summary:
      'The famous conjecture that the non-trivial zeros of the Riemann zeta function all have real part 1/2.',
    content:
      'Proposed by Bernhard Riemann in 1859, the hypothesis has profound implications for number theory and the distribution of prime numbers across the integer number line.',
    verifiedFacts: [
      'Checked numerically for the first 10 trillion zeros without a counterexample.',
      'One of the seven Millennium Prize Problems designated by the Clay Mathematics Institute.',
    ],
    readTime: '8 min read',
  },
  {
    id: 'space-1',
    title: 'Event Horizons & Supermassive Black Holes',
    category: 'Space',
    subcategoryId: 'Black holes',
    difficulty: 'Advanced',
    summary:
      'Regions of spacetime where gravitational pull is so intense that nothing, not even light, escapes.',
    content:
      'At the center of most large galaxies lies a supermassive black hole containing millions or billions of solar masses. The boundary from which no escape is possible is the event horizon.',
    verifiedFacts: [
      'First imaged directly by the Event Horizon Telescope collaboration in M87* and Sagittarius A*.',
      'Accompanied by intense accretion disks and relativistic particle jets.',
    ],
    readTime: '7 min read',
  },
  {
    id: 'space-2',
    title: 'Exoplanets and Habitable Zones',
    category: 'Space',
    subcategoryId: 'Planets',
    difficulty: 'Beginner',
    summary:
      'Planets orbiting stars outside our solar system, particularly those residing in liquid-water zones.',
    content:
      'Thousands of exoplanets have been discovered using the transit method (Kepler and TESS space telescopes) and radial velocity measurements.',
    verifiedFacts: [
      'Over 5,500 confirmed exoplanets discovered to date.',
      'Atmospheric spectroscopy allows detection of water vapor and methane.',
    ],
    readTime: '5 min read',
  },
  {
    id: 'tech-1',
    title: 'Large Language Models & Transformer Architectures',
    category: 'Technology',
    subcategoryId: 'Artificial intelligence',
    difficulty: 'Advanced',
    summary:
      'Deep neural networks leveraging self-attention mechanisms to process sequential data and generate language.',
    content:
      'Introduced in 2017 by Google researchers ("Attention Is All You Need"), transformer architectures replace recurrent loops with parallelized attention matrices, enabling immense scale.',
    verifiedFacts: [
      'Foundation for modern AI chatbots, code generation assistants, and multimodal reasoning models.',
      'Scaled to hundreds of billions of parameters.',
    ],
    readTime: '7 min read',
  },
  {
    id: 'tech-2',
    title: 'Autonomous Robotics and Simultaneous Localization and Mapping (SLAM)',
    category: 'Technology',
    subcategoryId: 'Robotics',
    difficulty: 'Intermediate',
    summary:
      'Algorithms enabling autonomous robots to construct maps of unknown environments while tracking their own location.',
    content:
      'SLAM combines LiDAR, inertial measurement units (IMUs), and computer vision to calculate real-time spatial positioning without external GPS.',
    verifiedFacts: [
      'Critical for autonomous vehicles, drones, and warehouse logistics robots.',
      'Utilizes Kalman filtering and graph optimization.',
    ],
    readTime: '6 min read',
  },
  {
    id: 'hist-1',
    title: 'The Library of Alexandria and Hellenistic Science',
    category: 'History',
    subcategoryId: 'Ancient civilizations',
    difficulty: 'Beginner',
    summary:
      'The legendary center of scholarship in the ancient Mediterranean world that preserved ancient knowledge.',
    content:
      'Founded in Egypt under the Ptolemaic Kingdom, the Library of Alexandria attracted top scholars, mathematicians like Euclid and Archimedes, and astronomers like Eratosthenes.',
    verifiedFacts: [
      'Contained hundreds of thousands of papyrus scrolls.',
      'Center of advanced mathematical, astronomical, and anatomical study.',
    ],
    readTime: '5 min read',
  },
  {
    id: 'world-1',
    title: 'Tectonic Plate Boundaries and Seismic Activity',
    category: 'World',
    subcategoryId: 'Environment',
    difficulty: 'Beginner',
    summary:
      'The dynamic movement of Earth’s lithospheric plates causing earthquakes, mountain building, and volcanism.',
    content:
      'Plate tectonics explains continental drift through divergent, convergent, and transform plate boundaries driven by mantle convection currents.',
    verifiedFacts: [
      'The Ring of Fire around the Pacific Ocean accounts for the vast majority of global earthquakes.',
      'Himalayan mountain range formed by the collision of the Indian and Eurasian plates.',
    ],
    readTime: '6 min read',
  },
];
