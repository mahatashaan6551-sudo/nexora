import { Quiz, KnowledgeArticle, InnovationProject, Mission } from './types';

export const INITIAL_QUIZZES: Quiz[] = [
  {
    id: 'q1',
    title: 'Quantum Physics Fundamentals',
    subject: 'Science',
    difficulty: 'Intermediate',
    questions: [
      {
        id: 1,
        question: 'What principle states that position and momentum cannot both be precisely measured simultaneously?',
        options: [
          'Pauli Exclusion Principle',
          'Heisenberg Uncertainty Principle',
          'Conservation of Energy',
          'Bohr Postulate'
        ],
        correctAnswer: 1,
        explanation: 'Werner Heisenberg formulated that certain pairs of physical properties cannot be simultaneously known with high precision.'
      },
      {
        id: 2,
        question: 'Which subatomic particle is responsible for carrying the electromagnetic force?',
        options: ['Gluon', 'Photon', 'Graviton', 'Neutrino'],
        correctAnswer: 1,
        explanation: 'Photons are the gauge bosons responsible for electromagnetic interactions.'
      }
    ]
  },
  {
    id: 'q2',
    title: 'Advanced Calculus & Derivatives',
    subject: 'Mathematics',
    difficulty: 'Advanced',
    questions: [
      {
        id: 1,
        question: 'What is the derivative of e^(2x) with respect to x?',
        options: ['e^(2x)', '2e^(2x)', '2x e^(2x)', 'ln(2) e^(2x)'],
        correctAnswer: 1,
        explanation: 'By the chain rule, d/dx [e^(2x)] = 2 * e^(2x).'
      },
      {
        id: 2,
        question: 'What does the Fundamental Theorem of Calculus connect?',
        options: [
          'Algebra and Geometry',
          'Differentiation and Integration',
          'Probability and Statistics',
          'Limits and Sequences'
        ],
        correctAnswer: 1,
        explanation: 'It links the concept of differentiating a function with the concept of integrating a function.'
      }
    ]
  },
  {
    id: 'q3',
    title: 'Artificial Intelligence & Neural Networks',
    subject: 'Technology',
    difficulty: 'Beginner',
    questions: [
      {
        id: 1,
        question: 'What is the activation function commonly used to introduce non-linearity in deep networks?',
        options: ['Linear', 'ReLU (Rectified Linear Unit)', 'Constant', 'Modulo'],
        correctAnswer: 1,
        explanation: 'ReLU is widely used because it allows models to learn complex non-linear patterns efficiently.'
      },
      {
        id: 2,
        question: 'What is backpropagation used for in neural networks?',
        options: [
          'Generating random data',
          'Calculating gradients to update network weights',
          'Compressing image files',
          'Encrypting user passwords'
        ],
        correctAnswer: 1,
        explanation: 'Backpropagation computes the gradient of the loss function with respect to the weights for optimization.'
      }
    ]
  }
];

export const KNOWLEDGE_ARTICLES: KnowledgeArticle[] = [
  {
    id: 'art-1',
    title: 'The Architecture of Black Holes and Event Horizons',
    category: 'Space',
    summary: 'Explore gravitational singularities, time dilation near light-speed boundaries, and Hawking radiation.',
    content: 'A black hole is a region of spacetime where gravity is so strong that nothing—no particles or even electromagnetic radiation such as light—can escape from it. The theory of general relativity predicts that a sufficiently compact mass can deform spacetime to form a black hole. The boundary of no escape is called the event horizon. While objects can cross the event horizon inward, they can never emerge outward.',
    readTime: '6 min read',
    imageKeyword: 'black hole space astronomy'
  },
  {
    id: 'art-2',
    title: 'CRISPR-Cas9 Gene Editing: Rewriting the Code of Life',
    category: 'Science',
    summary: 'How programmable molecular scissors are revolutionizing medicine, agriculture, and molecular biology.',
    content: 'CRISPR-Cas9 is a revolutionary technology derived from the natural defense systems of bacteria. It allows scientists to alter DNA sequences and modify gene function with extreme precision. Applications include correcting genetic defects, treating chronic diseases, and developing drought-resistant crops.',
    readTime: '5 min read',
    imageKeyword: 'dna science biotech'
  },
  {
    id: 'art-3',
    title: 'The Evolution of Cryptography and Quantum Computing',
    category: 'Technology',
    summary: 'From ancient Caesar ciphers to post-quantum lattice cryptography protecting global data infrastructure.',
    content: 'As computational power scales exponentially, traditional encryption algorithms like RSA face vulnerabilities from quantum Shor’s algorithm. Post-quantum cryptography develops mathematical problems that remain intractable even for quantum computers.',
    readTime: '7 min read',
    imageKeyword: 'cybersecurity quantum code'
  },
  {
    id: 'art-4',
    title: 'Calculus and the Mathematics of Infinite Series',
    category: 'Mathematics',
    summary: 'Understanding infinite sums, convergence tests, and how continuous curves emerge from discrete limits.',
    content: 'Infinite series form the bedrock of mathematical analysis. From Taylor series approximating transcendental functions to Fourier series breaking down complex waveforms into harmonic sinusoids, calculus unlocks the continuous fabric of nature.',
    readTime: '8 min read',
    imageKeyword: 'mathematics geometry equations'
  },
  {
    id: 'art-5',
    title: 'The Industrial Revolution and the Birth of Modern Energy',
    category: 'History',
    summary: 'How steam engines, metallurgy, and mechanized labor transformed human civilization across the globe.',
    content: 'Beginning in Great Britain in the 18th century, the Industrial Revolution transitioned humanity from an agrarian handicraft economy to one dominated by industry, machine manufacturing, and fossil energy sources, reshaping geopolitics forever.',
    readTime: '6 min read',
    imageKeyword: 'history steam engine industrial'
  }
];

export const INNOVATION_PROJECTS: InnovationProject[] = [
  {
    id: 'proj-1',
    title: 'Autonomous Line-Following Robot with Arduino',
    category: 'Robotics',
    difficulty: 'Beginner',
    description: 'Build a sensory navigation robot using infrared reflectance sensors, DC motors, and microcontroller logic.',
    codeSnippet: `// Arduino Line Follower Control Loop
const int leftSensor = A0;
const int rightSensor = A1;
const int motorLeft = 5;
const int motorRight = 6;

void setup() {
  pinMode(leftSensor, INPUT);
  pinMode(rightSensor, INPUT);
  pinMode(motorLeft, OUTPUT);
  pinMode(motorRight, OUTPUT);
}

void loop() {
  int leftVal = digitalRead(leftSensor);
  int rightVal = digitalRead(rightSensor);
  
  if (leftVal == LOW && rightVal == LOW) {
    // Move Forward
    analogWrite(motorLeft, 200);
    analogWrite(motorRight, 200);
  } else if (leftVal == HIGH && rightVal == LOW) {
    // Correct Left
    analogWrite(motorLeft, 100);
    analogWrite(motorRight, 220);
  } else {
    // Correct Right
    analogWrite(motorLeft, 220);
    analogWrite(motorRight, 100);
  }
}`,
    steps: [
      'Assemble chassis and attach dual DC motors with motor driver shield.',
      'Calibrate infrared reflectance sensors above the black track.',
      'Upload the control algorithm to the microcontroller.',
      'Test curve responsiveness and fine-tune motor PWM speeds.'
    ]
  },
  {
    id: 'proj-2',
    title: 'Neural Network Image Classifier in Python',
    category: 'AI Education',
    difficulty: 'Intermediate',
    description: 'Train a convolutional neural network using PyTorch to recognize handwritten digits with 98% accuracy.',
    codeSnippet: `import torch
import torch.nn as nn
import torch.optim as optim

class SimpleCNN(nn.Module):
    def __init__(self):
        super(SimpleCNN, self).__init__()
        self.conv1 = nn.Conv2d(1, 16, kernel_size=3, stride=1, padding=1)
        self.fc = nn.Linear(16 * 28 * 28, 10)

    def forward(self, x):
        x = torch.relu(self.conv1(x))
        x = x.view(x.size(0), -1)
        return self.fc(x)

model = SimpleCNN()
print("Neural Network Initialized Successfully!")`,
    steps: [
      'Install PyTorch and torchvision dependencies.',
      'Load and normalize the MNIST training dataset.',
      'Define convolutional layers and activation functions.',
      'Run training epochs using cross-entropy loss and Adam optimizer.'
    ]
  },
  {
    id: 'proj-3',
    title: 'Interactive Web Dashboard with React & TypeScript',
    category: 'Programming',
    difficulty: 'Beginner',
    description: 'Build a responsive real-time analytics dashboard with modular state management and modern styling.',
    codeSnippet: `import React, { useState } from 'react';

export default function AnalyticsCard() {
  const [metric, setMetric] = useState(1420);
  
  return (
    <div className="p-6 bg-slate-900 border border-slate-800 rounded-xl text-white">
      <h3 className="text-sm text-slate-400">Active System Load</h3>
      <p className="text-3xl font-bold mt-2">{metric} req/s</p>
      <button 
        onClick={() => setMetric(m => m + 50)}
        className="mt-4 px-4 py-2 bg-blue-600 rounded-lg text-xs font-semibold hover:bg-blue-500 transition"
      >
        Simulate Load Burst
      </button>
    </div>
  );
}`,
    steps: [
      'Initialize Vite React TypeScript template.',
      'Configure Tailwind CSS styling rules.',
      'Build reusable modular components with React Hooks.',
      'Deploy application to cloud hosting.'
    ]
  }
];

export const INITIAL_MISSIONS: Mission[] = [
  {
    id: 'm1',
    title: 'First Knowledge Quest',
    description: 'Ask the NEXORA AI Tutor your first complex educational question.',
    xpReward: 50,
    completed: false,
    category: 'daily',
    icon: 'Sparkles'
  },
  {
    id: 'm2',
    title: 'Quiz Master Initiate',
    description: 'Complete any interactive subject quiz with a score above 80%.',
    xpReward: 100,
    completed: false,
    category: 'daily',
    icon: 'Brain'
  },
  {
    id: 'm3',
    title: 'Scholar Note Creator',
    description: 'Create and save 3 detailed study notes in your Study Hub.',
    xpReward: 150,
    completed: false,
    category: 'weekly',
    icon: 'BookOpen'
  },
  {
    id: 'm4',
    title: 'Code Alchemist',
    description: 'Explore the Innovation Lab and run a programming tutorial snippet.',
    xpReward: 120,
    completed: false,
    category: 'achievement',
    icon: 'Code'
  }
];
