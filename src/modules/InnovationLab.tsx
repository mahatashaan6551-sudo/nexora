import React, { useState, useEffect } from 'react';
import { ActivityPayload, NavigationIntent } from '../types';
import { CODE_ACADEMY_LESSONS, ROBOTICS_MODULES, AI_ACADEMY_MODULES } from '../lib/searchCatalog';
import { getApiUrl } from '../lib/api';
import {
  Code,
  Terminal,
  Sparkles,
  Cpu,
  Bot,
  Wrench,
  CheckCircle2,
  Copy,
  Check,
  ArrowRight,
  Loader2,
  Sliders,
  Zap,
  ShieldAlert,
  Send,
} from 'lucide-react';

interface InnovationLabProps {
  recordActivity: (payload: ActivityPayload) => void;
  navigationIntent?: NavigationIntent | null;
  onConsumeIntent?: () => void;
}

interface RoboticsModuleDetail {
  id: string;
  title: string;
  desc: string;
  formulaLabel: string;
  concepts: string[];
  wiringNote: string;
  sketchTitle: string;
  sketchCode: string;
}

const ROBOTICS_DETAILS: Record<string, RoboticsModuleDetail> = {
  'robo-1': {
    id: 'robo-1',
    title: 'Robotics Fundamentals',
    desc: 'Kinematics, degrees of freedom, and actuator mechanics.',
    formulaLabel: 'Torque Out = Motor Torque × Gear Ratio · PWM (50 Hz) = 1000 µs (0°) to 2000 µs (180°)',
    concepts: [
      'Degrees of Freedom (DOF): Number of independent joint motions (e.g., a 6-DOF arm positions X, Y, Z plus pitch, yaw, roll).',
      'Forward vs Inverse Kinematics: Forward computes end-effector position from joint angles; inverse solves joint angles from target coordinates.',
      'Servo PWM Control: Standard hobby servos read a 50 Hz (20 ms period) pulse from 1.0 ms (0°) to 1.5 ms (90°) to 2.0 ms (180°).',
    ],
    wiringNote: 'Signal pin -> Arduino D9 (PWM) · Power -> External 5V–6V supply (share GND with microcontroller).',
    sketchTitle: 'Arduino Servo Sweep & Angle Controller',
    sketchCode: `#include <Servo.h>

Servo armServo;
const int SERVO_PIN = 9;

void setup() {
  armServo.attach(SERVO_PIN, 1000, 2000); // 1ms to 2ms pulse
}

void loop() {
  armServo.write(0);    // 1000 us
  delay(800);
  armServo.write(90);   // 1500 us neutral
  delay(800);
  armServo.write(180);  // 2000 us
  delay(800);
}`,
  },
  'robo-2': {
    id: 'robo-2',
    title: 'Sensors & Microcontrollers',
    desc: 'Arduino, ESP32, LiDAR, ultrasonic rangefinders, and IMUs.',
    formulaLabel: 'Distance (cm) = (Echo Time µs × 0.0343 cm/µs) / 2',
    concepts: [
      'Logic Levels: Classic Arduino Uno uses 5V GPIO while ESP32/Raspberry Pi Pico use 3.3V GPIO — always level-shift 5V sensor outputs before ESP32 pins.',
      'Ultrasonic Time-of-Flight (HC-SR04): Emits a 40 kHz acoustic burst and measures round-trip echo duration in microseconds.',
      'IMU & LiDAR Fusion: Combining accelerometer + gyroscope (MPU6050) with LiDAR scans stabilizes odometry and SLAM.',
    ],
    wiringNote: 'HC-SR04 TRIG -> Pin 9, ECHO -> Pin 10, VCC -> 5V, GND -> GND (use voltage divider on ECHO for 3.3V MCUs).',
    sketchTitle: 'HC-SR04 Ultrasonic Distance Sensor Sketch',
    sketchCode: `const int TRIG_PIN = 9;
const int ECHO_PIN = 10;

void setup() {
  Serial.begin(115200);
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
}

void loop() {
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);

  long duration = pulseIn(ECHO_PIN, HIGH, 30000);
  float distanceCm = (duration * 0.0343) / 2.0;
  Serial.print("Distance (cm): ");
  Serial.println(distanceCm);
  delay(150);
}`,
  },
  'robo-3': {
    id: 'robo-3',
    title: 'Electronics Safety & Power',
    desc: 'Current limiting, voltage regulation, battery management, and fusing.',
    formulaLabel: 'R = (V_supply − V_forward) / I_target · Power P = I² × R',
    concepts: [
      'Current Limiting: LEDs and GPIO pins require series resistors so current stays safely below 20 mA (Arduino) or 12 mA (ESP32 recommended).',
      'Voltage Regulation: Buck converters (LM2596) step 12V down to 5V at 85–92% efficiency; linear regulators (7805) waste excess voltage as heat.',
      'Battery & Inductive Protection: Never discharge LiPo cells below 3.2V/cell, always add an inline fuse near the battery, and place flyback diodes across DC motors/relays.',
    ],
    wiringNote: 'Add a 100–470 µF decoupling capacitor across motor power rails and keep high-current motor ground paths separate from sensitive sensor grounds.',
    sketchTitle: 'ESP32 Battery Voltage Safety Monitor (MicroPython)',
    sketchCode: `from machine import ADC, Pin
import time

# 10k + 10k voltage divider scales 2S LiPo/5V safely under 3.3V ADC limit
adc = ADC(Pin(34))
adc.atten(ADC.ATTN_11DB)
DIVIDER_RATIO = 2.0
LOW_BATTERY_V = 3.4

while True:
    raw = adc.read()
    pin_v = (raw / 4095.0) * 3.3
    pack_v = pin_v * DIVIDER_RATIO
    print("Voltage:", round(pack_v, 2), "V")
    if pack_v < LOW_BATTERY_V:
        print("ALERT: Low battery cutoff recommended!")
    time.sleep(1)`,
  },
};

const STANDARD_RESISTORS = [
  10, 22, 33, 47, 68, 100, 150, 220, 270, 330, 390, 470, 560, 680, 820, 1000, 1500, 2200, 3300,
  4700, 10000,
];

function getNearestStandardResistor(ohms: number): number {
  if (ohms <= 0) return 10;
  return STANDARD_RESISTORS.reduce((best, curr) =>
    Math.abs(curr - ohms) < Math.abs(best - ohms) ? curr : best
  );
}

export function InnovationLab({ recordActivity, navigationIntent, onConsumeIntent }: InnovationLabProps) {
  const [subTab, setSubTab] = useState<'code' | 'robotics' | 'ai' | 'projects' | 'challenges'>('code');

  // Code Academy state
  const [selectedLanguage, setSelectedLanguage] = useState<'Python' | 'JavaScript' | 'HTML/CSS'>('Python');
  const [codeSnippet, setCodeSnippet] = useState<string>(`# Python Beginner Lesson: Functions and Loops
def calculate_factorial(n):
    if n == 0:
        return 1
    return n * calculate_factorial(n - 1)

result = calculate_factorial(5)
print(f"Factorial of 5 is: {result}")`);
  const [codeExplanation, setCodeExplanation] = useState<string | null>(null);
  const [explainingCode, setExplainingCode] = useState(false);

  // Robotics Academy state
  const [selectedRoboticsId, setSelectedRoboticsId] = useState<string>('robo-1');
  const [completedRobotics, setCompletedRobotics] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('nexora_robotics_completed');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [roboticsQuestion, setRoboticsQuestion] = useState('');
  const [roboticsAiReply, setRoboticsAiReply] = useState<string | null>(null);
  const [roboticsLoading, setRoboticsLoading] = useState(false);
  const [copiedSketch, setCopiedSketch] = useState(false);

  // Robotics Interactive Simulators / Calculators
  const [servoAngle, setServoAngle] = useState(90);
  const [motorTorque, setMotorTorque] = useState(2.5);
  const [gearRatio, setGearRatio] = useState(4);
  const [echoPulseUs, setEchoPulseUs] = useState(1450);
  const [supplyVoltage, setSupplyVoltage] = useState(5.0);
  const [forwardVoltage, setForwardVoltage] = useState(2.0);
  const [targetCurrentMa, setTargetCurrentMa] = useState(15);

  // AI Academy interactive state
  const [selectedAiModuleId, setSelectedAiModuleId] = useState<string>('ai-1');
  const [aiLessonReply, setAiLessonReply] = useState<string | null>(null);
  const [aiLessonLoading, setAiLessonLoading] = useState(false);

  // Project Builder state
  const [brainstormIdea, setBrainstormIdea] = useState('');
  const [aiProjectPlan, setAiProjectPlan] = useState<string | null>(null);
  const [brainstorming, setBrainstorming] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem('nexora_robotics_completed', JSON.stringify(completedRobotics));
    } catch {}
  }, [completedRobotics]);

  useEffect(() => {
    if (navigationIntent?.tab === 'lab') {
      if (navigationIntent.labSubTab) {
        setSubTab(navigationIntent.labSubTab);
      }
      if (navigationIntent.labLanguage) {
        setSelectedLanguage(navigationIntent.labLanguage);
        const found = CODE_ACADEMY_LESSONS.find((l) => l.language === navigationIntent.labLanguage);
        if (found) setCodeSnippet(found.code);
      }
      if (navigationIntent.roboticsModuleId && ROBOTICS_DETAILS[navigationIntent.roboticsModuleId]) {
        setSubTab('robotics');
        setSelectedRoboticsId(navigationIntent.roboticsModuleId);
        setRoboticsAiReply(null);
      }
      if (navigationIntent.projectIdea) {
        setBrainstormIdea(navigationIntent.projectIdea);
      }
      onConsumeIntent?.();
    }
  }, [navigationIntent, onConsumeIntent]);

  // Challenges state persisted locally to prevent re-claiming on refresh
  const [challenges, setChallenges] = useState<
    { id: string; title: string; category: string; xp: number; completed: boolean }[]
  >(() => {
    try {
      const saved = localStorage.getItem('nexora_lab_challenges');
      if (saved) return JSON.parse(saved);
    } catch {}
    return [
      { id: 'c1', title: 'Smart Plant Watering Bot', category: 'Robotics & IoT', xp: 100, completed: false },
      { id: 'c2', title: 'Sentiment Analysis Python Script', category: 'AI & NLP', xp: 120, completed: false },
      { id: 'c3', title: 'Responsive CSS Glassmorphism Dashboard', category: 'Frontend', xp: 80, completed: false },
    ];
  });

  useEffect(() => {
    try {
      localStorage.setItem('nexora_lab_challenges', JSON.stringify(challenges));
    } catch {}
  }, [challenges]);

  const handleExplainCode = async () => {
    if (!codeSnippet.trim() || explainingCode) return;
    setExplainingCode(true);
    setCodeExplanation(null);

    try {
      const res = await fetch(getApiUrl('/api/gemini'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: `Explain this ${selectedLanguage} code step by step for a student:\n\n${codeSnippet}`,
          systemInstruction:
            'You are an expert programming tutor. Explain code clearly with bullet points and examples.',
          speedMode: 'fast',
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setCodeExplanation(data.text);
      recordActivity({
        type: 'coding_practice',
        title: `Code Academy (${selectedLanguage} Analysis)`,
        module: 'Innovation Lab',
        xpAmount: 15,
      });
    } catch (err: any) {
      setCodeExplanation(`⚠️ Error: ${err.message || 'Failed to explain code.'}`);
    } finally {
      setExplainingCode(false);
    }
  };

  const activeRobotics = ROBOTICS_DETAILS[selectedRoboticsId] || ROBOTICS_DETAILS['robo-1'];

  const handleAskRoboticsMentor = async (customQ?: string) => {
    if (roboticsLoading) return;
    const question =
      (customQ ?? roboticsQuestion).trim() ||
      `Explain "${activeRobotics.title}" (${activeRobotics.desc}) and walk through the ${activeRobotics.sketchTitle} wiring and code step by step.`;

    setRoboticsLoading(true);
    setRoboticsAiReply(null);
    if (customQ === undefined && roboticsQuestion.trim()) {
      setRoboticsQuestion('');
    }

    try {
      const res = await fetch(getApiUrl('/api/gemini'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: `Robotics Module: ${activeRobotics.title}\nStarter Code:\n${activeRobotics.sketchCode}\n\nQuestion: ${question}`,
          systemInstruction:
            'You are NEXORA Robotics Engineer Mentor. Give accurate, practical electronics, wiring, safety, and microcontroller guidance for students.',
          speedMode: 'fast',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setRoboticsAiReply(data.text);
      recordActivity({
        type: 'innovation_project',
        title: `Robotics Mentor: ${activeRobotics.title}`,
        module: 'Innovation Lab',
        xpAmount: 15,
        dedupKey: `robotics-ai:${activeRobotics.id}:${new Date().toISOString().slice(0, 10)}`,
      });
    } catch (err: any) {
      setRoboticsAiReply(`⚠️ Error: ${err.message || 'Failed to reach Robotics Mentor.'}`);
    } finally {
      setRoboticsLoading(false);
    }
  };

  const handleCompleteRoboticsModule = (modId: string, title: string) => {
    if (completedRobotics.includes(modId)) return;
    setCompletedRobotics((prev) => [...prev, modId]);
    recordActivity({
      type: 'innovation_project',
      title: `Completed Robotics Lab: ${title}`,
      module: 'Innovation Lab',
      xpAmount: 25,
      dedupKey: `robotics-module:${modId}`,
    });
  };

  const handleCopySketch = async () => {
    try {
      await navigator.clipboard.writeText(activeRobotics.sketchCode);
      setCopiedSketch(true);
      setTimeout(() => setCopiedSketch(false), 1800);
    } catch {}
  };

  const handleAskAiLesson = async (modTitle: string, modDesc: string) => {
    if (aiLessonLoading) return;
    setAiLessonLoading(true);
    setAiLessonReply(null);
    try {
      const res = await fetch(getApiUrl('/api/gemini'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: `Teach "${modTitle}" (${modDesc}) clearly with a concrete real-world example and 2 quick takeaway checks.`,
          systemInstruction: 'You are NEXORA AI Engineering Tutor. Be clear, accurate, and practical.',
          speedMode: 'fast',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setAiLessonReply(data.text);
      recordActivity({
        type: 'coding_practice',
        title: `AI Academy Lesson: ${modTitle}`,
        module: 'Innovation Lab',
        xpAmount: 15,
        dedupKey: `ai-academy:${modTitle}:${new Date().toISOString().slice(0, 10)}`,
      });
    } catch (err: any) {
      setAiLessonReply(`⚠️ Error: ${err.message || 'Failed to load AI Academy lesson.'}`);
    } finally {
      setAiLessonLoading(false);
    }
  };

  const handleBrainstormProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!brainstormIdea.trim() || brainstorming) return;
    setBrainstorming(true);
    setAiProjectPlan(null);

    try {
      const res = await fetch(getApiUrl('/api/gemini'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: `Create a step-by-step project blueprint for this innovation idea: "${brainstormIdea}". Include materials, learning objectives, and implementation phases.`,
          systemInstruction: 'You are an expert engineering mentor and project architect.',
          speedMode: 'balanced',
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setAiProjectPlan(data.text);
      recordActivity({
        type: 'innovation_project',
        title: `Project Blueprint: ${brainstormIdea.slice(0, 42)}`,
        module: 'Innovation Lab',
        xpAmount: 30,
      });
    } catch (err: any) {
      setAiProjectPlan(`⚠️ Error: ${err.message || 'Brainstorming failed.'}`);
    } finally {
      setBrainstorming(false);
    }
  };

  const completeChallenge = (id: string, xp: number) => {
    setChallenges(
      challenges.map((c) => {
        if (c.id === id && !c.completed) {
          recordActivity({
            type: 'innovation_challenge',
            title: `Completed Challenge: ${c.title}`,
            module: 'Innovation Lab',
            xpAmount: xp,
            dedupKey: `lab-challenge:${c.id}`,
          });
          return { ...c, completed: true };
        }
        return c;
      })
    );
  };

  // Derived calculator values
  const servoPulseUs = Math.round(1000 + (servoAngle / 180) * 1000);
  const servoDutyPct = ((servoPulseUs / 20000) * 100).toFixed(1);
  const outputTorqueKgCm = (motorTorque * gearRatio).toFixed(1);

  const ultrasonicCm = Number(((echoPulseUs * 0.0343) / 2).toFixed(1));
  const ultrasonicInches = (ultrasonicCm / 2.54).toFixed(1);
  const ultrasonicZone =
    ultrasonicCm < 15 ? 'Stop — Obstacle Close' : ultrasonicCm < 50 ? 'Caution — Slow Down' : 'Clear Path';

  const voltageDrop = Math.max(0, supplyVoltage - forwardVoltage);
  const currentAmps = Math.max(0.001, targetCurrentMa / 1000);
  const exactResistorOhms = Math.round(voltageDrop / currentAmps);
  const standardResistorOhms = getNearestStandardResistor(exactResistorOhms);
  const actualCurrentMa = standardResistorOhms > 0 ? (voltageDrop / standardResistorOhms) * 1000 : 0;
  const resistorPowerMw = Math.round(Math.pow(actualCurrentMa / 1000, 2) * standardResistorOhms * 1000);

  const roboticsIcons: Record<string, typeof Cpu> = {
    'robo-1': Cpu,
    'robo-2': Terminal,
    'robo-3': Wrench,
  };

  const activeAiModule = AI_ACADEMY_MODULES.find((m) => m.id === selectedAiModuleId) || AI_ACADEMY_MODULES[0];

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-slate-900/60 border border-white/10 rounded-2xl p-6 backdrop-blur-xl">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-500 via-indigo-600 to-cyan-500 flex items-center justify-center text-white shadow-lg">
            <Code className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Innovation Lab</h1>
            <p className="text-sm text-slate-400">
              Code Academy, Robotics, AI Engineering, Project Builder & Challenges.
            </p>
          </div>
        </div>

        {/* Sub-Tabs */}
        <div className="flex items-center gap-1 bg-slate-950 border border-white/10 rounded-xl p-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setSubTab('code')}
            className={`px-3.5 py-2 text-xs font-medium rounded-lg transition ${
              subTab === 'code' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Code Academy
          </button>
          <button
            type="button"
            onClick={() => setSubTab('robotics')}
            className={`px-3.5 py-2 text-xs font-medium rounded-lg transition ${
              subTab === 'robotics' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Robotics
          </button>
          <button
            type="button"
            onClick={() => setSubTab('ai')}
            className={`px-3.5 py-2 text-xs font-medium rounded-lg transition ${
              subTab === 'ai' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            AI Academy
          </button>
          <button
            type="button"
            onClick={() => setSubTab('projects')}
            className={`px-3.5 py-2 text-xs font-medium rounded-lg transition ${
              subTab === 'projects' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Project Builder
          </button>
          <button
            type="button"
            onClick={() => setSubTab('challenges')}
            className={`px-3.5 py-2 text-xs font-medium rounded-lg transition ${
              subTab === 'challenges' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Challenges
          </button>
        </div>
      </div>

      {/* MODULE 1: CODE ACADEMY */}
      {subTab === 'code' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-slate-900/60 border border-white/10 rounded-3xl p-8 backdrop-blur-xl space-y-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">Interactive Code Studio</h2>
              <div className="flex items-center gap-1 bg-slate-950 border border-white/10 rounded-xl p-1">
                {(['Python', 'JavaScript', 'HTML/CSS'] as const).map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => {
                      setSelectedLanguage(lang);
                      if (lang === 'Python')
                        setCodeSnippet(
                          `# Python Beginner Lesson\ndef greet(name):\n    return f"Hello, {name}!"\n\nprint(greet("Scholar"))`
                        );
                      if (lang === 'JavaScript')
                        setCodeSnippet(
                          `// JavaScript Async Lesson\nasync function fetchSystemData() {\n    return { status: "Online", uptime: "99.9%" };\n}\nfetchSystemData().then(console.log);`
                        );
                      if (lang === 'HTML/CSS')
                        setCodeSnippet(
                          `<!-- HTML & CSS Glass Card -->\n<div style="background: rgba(255,255,255,0.1); padding: 20px; border-radius: 16px;">\n  <h2 style="color: white;">NEXORA Card</h2>\n</div>`
                        );
                    }}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg transition ${
                      selectedLanguage === lang ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {lang}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <textarea
                value={codeSnippet}
                onChange={(e) => setCodeSnippet(e.target.value)}
                rows={10}
                className="w-full bg-slate-950 border border-white/15 rounded-2xl p-4 font-mono text-xs text-cyan-300 leading-relaxed focus:outline-none focus:border-blue-500 shadow-inner"
              />
            </div>

            <button
              type="button"
              onClick={handleExplainCode}
              disabled={explainingCode}
              className="w-full py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold rounded-xl text-xs hover:from-blue-500 hover:to-indigo-500 transition shadow-lg shadow-blue-600/30 flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {explainingCode ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>Explain Code with Gemini AI (+15 XP)</span>
            </button>
          </div>

          <div className="bg-slate-900/60 border border-white/10 rounded-3xl p-8 backdrop-blur-xl space-y-6 shadow-xl flex flex-col justify-between">
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-white">AI Code Breakdown</h2>
              <div className="bg-slate-950 border border-white/10 rounded-2xl p-6 min-h-[250px] max-h-[400px] overflow-y-auto text-xs text-slate-200 leading-relaxed font-mono whitespace-pre-wrap">
                {codeExplanation ||
                  'Click "Explain Code with Gemini AI" to analyze and understand how this code works.'}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODULE 2: INTERACTIVE ROBOTICS ACADEMY */}
      {subTab === 'robotics' && (
        <div className="space-y-8">
          {/* Selectable Robotics Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {ROBOTICS_MODULES.map((item) => {
              const Icon = roboticsIcons[item.id] || Cpu;
              const isSelected = selectedRoboticsId === item.id;
              const isDone = completedRobotics.includes(item.id);

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedRoboticsId(item.id);
                    setRoboticsAiReply(null);
                  }}
                  className={`text-left rounded-3xl p-7 backdrop-blur-xl space-y-4 shadow-xl transition border cursor-pointer flex flex-col justify-between ${
                    isSelected
                      ? 'bg-blue-950/40 border-blue-500/60 ring-1 ring-blue-500/40'
                      : 'bg-slate-900/60 border-white/10 hover:border-blue-500/35 hover:bg-slate-900/80'
                  }`}
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="w-12 h-12 rounded-2xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400">
                        <Icon className="w-6 h-6" />
                      </div>
                      {isDone ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-[11px] font-mono">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Practiced
                        </span>
                      ) : isSelected ? (
                        <span className="px-2.5 py-1 rounded-full bg-blue-500/15 border border-blue-500/30 text-blue-300 text-[11px] font-mono">
                          Active Lab
                        </span>
                      ) : null}
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-white">{item.title}</h3>
                      <p className="text-sm text-slate-400 leading-relaxed mt-1.5">{item.desc}</p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs font-semibold text-blue-400">
                    <span>{isSelected ? 'Viewing Workbench Below' : 'Open Robotics Lab'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Interactive Workbench for Selected Module */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Left: Concepts, Wiring & Interactive Simulator */}
            <div className="bg-slate-900/60 border border-white/10 rounded-3xl p-6 sm:p-8 backdrop-blur-xl space-y-6 shadow-xl">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span className="text-xs font-mono uppercase tracking-wider text-blue-400">
                    Interactive Robotics Workbench
                  </span>
                  <h2 className="text-2xl font-bold text-white mt-1">{activeRobotics.title}</h2>
                </div>
                <button
                  type="button"
                  onClick={() => handleCompleteRoboticsModule(activeRobotics.id, activeRobotics.title)}
                  disabled={completedRobotics.includes(activeRobotics.id)}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition ${
                    completedRobotics.includes(activeRobotics.id)
                      ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                      : 'bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/25'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {completedRobotics.includes(activeRobotics.id)
                      ? 'Lab Practiced'
                      : 'Mark Practiced (+25 XP)'}
                  </span>
                </button>
              </div>

              <div className="p-3.5 rounded-xl bg-blue-950/30 border border-blue-500/20 text-xs font-mono text-cyan-300">
                {activeRobotics.formulaLabel}
              </div>

              <div className="space-y-2.5">
                {activeRobotics.concepts.map((concept, i) => (
                  <div
                    key={i}
                    className="p-3.5 rounded-xl bg-slate-950/90 border border-white/5 text-xs text-slate-300 leading-relaxed flex items-start gap-2.5"
                  >
                    <Zap className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                    <span>{concept}</span>
                  </div>
                ))}
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950 border border-white/10 text-xs text-slate-300">
                <span className="font-semibold text-white">Wiring Note: </span>
                {activeRobotics.wiringNote}
              </div>

              {/* Module-Specific Live Hardware Calculator */}
              <div className="p-5 rounded-2xl bg-slate-950/90 border border-blue-500/25 space-y-4">
                <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-blue-400">
                  <Sliders className="w-4 h-4" />
                  <span>
                    {activeRobotics.id === 'robo-1' && 'Servo PWM & Gear Torque Simulator'}
                    {activeRobotics.id === 'robo-2' && 'HC-SR04 Ultrasonic Echo Calculator'}
                    {activeRobotics.id === 'robo-3' && 'LED / GPIO Current-Limiting Resistor Calculator'}
                  </span>
                </div>

                {activeRobotics.id === 'robo-1' && (
                  <div className="space-y-4">
                    <div>
                      <div className="flex justify-between text-xs text-slate-300 mb-1">
                        <span>Target Servo Angle</span>
                        <span className="font-mono text-cyan-300">{servoAngle}°</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={180}
                        value={servoAngle}
                        onChange={(e) => setServoAngle(Number(e.target.value))}
                        className="w-full accent-blue-500"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <label className="block text-xs text-slate-400">
                        Motor Torque (kg·cm)
                        <input
                          type="number"
                          min={0.1}
                          max={50}
                          step={0.5}
                          value={motorTorque}
                          onChange={(e) => setMotorTorque(Math.max(0.1, Number(e.target.value) || 0.1))}
                          className="mt-1 w-full bg-slate-900 border border-white/15 rounded-lg px-3 py-1.5 text-xs text-white"
                        />
                      </label>
                      <label className="block text-xs text-slate-400">
                        Gear Ratio (:1)
                        <input
                          type="number"
                          min={1}
                          max={100}
                          step={1}
                          value={gearRatio}
                          onChange={(e) => setGearRatio(Math.max(1, Number(e.target.value) || 1))}
                          className="mt-1 w-full bg-slate-900 border border-white/15 rounded-lg px-3 py-1.5 text-xs text-white"
                        />
                      </label>
                    </div>

                    <div className="grid grid-cols-3 gap-3 pt-1">
                      <div className="p-3 rounded-xl bg-slate-900 border border-white/10">
                        <p className="text-[11px] text-slate-400">PWM Pulse</p>
                        <p className="text-sm font-bold font-mono text-white">{servoPulseUs} µs</p>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-900 border border-white/10">
                        <p className="text-[11px] text-slate-400">50Hz Duty</p>
                        <p className="text-sm font-bold font-mono text-blue-400">{servoDutyPct}%</p>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-900 border border-white/10">
                        <p className="text-[11px] text-slate-400">Output Torque</p>
                        <p className="text-sm font-bold font-mono text-emerald-400">
                          {outputTorqueKgCm} kg·cm
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {activeRobotics.id === 'robo-2' && (
                  <div className="space-y-4">
                    <div>
                      <div className="flex justify-between text-xs text-slate-300 mb-1">
                        <span>Measured Echo Pulse Duration</span>
                        <span className="font-mono text-cyan-300">{echoPulseUs} µs</span>
                      </div>
                      <input
                        type="range"
                        min={150}
                        max={23200}
                        step={50}
                        value={echoPulseUs}
                        onChange={(e) => setEchoPulseUs(Number(e.target.value))}
                        className="w-full accent-blue-500"
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                      <div className="p-3 rounded-xl bg-slate-900 border border-white/10">
                        <p className="text-[11px] text-slate-400">Distance (cm)</p>
                        <p className="text-sm font-bold font-mono text-white">{ultrasonicCm} cm</p>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-900 border border-white/10">
                        <p className="text-[11px] text-slate-400">Distance (in)</p>
                        <p className="text-sm font-bold font-mono text-blue-400">{ultrasonicInches} in</p>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-900 border border-white/10">
                        <p className="text-[11px] text-slate-400">Rover Status</p>
                        <p
                          className={`text-xs font-bold font-mono mt-0.5 ${
                            ultrasonicCm < 15
                              ? 'text-rose-400'
                              : ultrasonicCm < 50
                              ? 'text-amber-400'
                              : 'text-emerald-400'
                          }`}
                        >
                          {ultrasonicZone}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {activeRobotics.id === 'robo-3' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-3 gap-3">
                      <label className="block text-xs text-slate-400">
                        Supply (V)
                        <input
                          type="number"
                          min={3}
                          max={24}
                          step={0.1}
                          value={supplyVoltage}
                          onChange={(e) => setSupplyVoltage(Math.max(0.5, Number(e.target.value) || 5))}
                          className="mt-1 w-full bg-slate-900 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white"
                        />
                      </label>
                      <label className="block text-xs text-slate-400">
                        LED Vf (V)
                        <input
                          type="number"
                          min={1.2}
                          max={4.0}
                          step={0.1}
                          value={forwardVoltage}
                          onChange={(e) => setForwardVoltage(Math.max(0, Number(e.target.value) || 2))}
                          className="mt-1 w-full bg-slate-900 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white"
                        />
                      </label>
                      <label className="block text-xs text-slate-400">
                        Current (mA)
                        <input
                          type="number"
                          min={1}
                          max={50}
                          step={1}
                          value={targetCurrentMa}
                          onChange={(e) => setTargetCurrentMa(Math.max(1, Number(e.target.value) || 10))}
                          className="mt-1 w-full bg-slate-900 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white"
                        />
                      </label>
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                      <div className="p-3 rounded-xl bg-slate-900 border border-white/10">
                        <p className="text-[11px] text-slate-400">Exact Resistor</p>
                        <p className="text-sm font-bold font-mono text-white">{exactResistorOhms} Ω</p>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-900 border border-white/10">
                        <p className="text-[11px] text-slate-400">Standard Value</p>
                        <p className="text-sm font-bold font-mono text-blue-400">{standardResistorOhms} Ω</p>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-900 border border-white/10">
                        <p className="text-[11px] text-slate-400">Power Heat</p>
                        <p className="text-sm font-bold font-mono text-emerald-400">{resistorPowerMw} mW</p>
                      </div>
                    </div>

                    {(targetCurrentMa > 20 || resistorPowerMw > 250) && (
                      <div className="flex items-center gap-2 text-xs text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-xl px-3 py-2">
                        <ShieldAlert className="w-4 h-4 shrink-0" />
                        <span>
                          Warning:{' '}
                          {targetCurrentMa > 20
                            ? 'Exceeds standard 20 mA microcontroller GPIO pin rating.'
                            : 'Use a 1/2W resistor rated above 250 mW.'}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Right: Microcontroller Sketch + Gemini Robotics Mentor */}
            <div className="bg-slate-900/60 border border-white/10 rounded-3xl p-6 sm:p-8 backdrop-blur-xl space-y-5 shadow-xl flex flex-col justify-between">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-white">{activeRobotics.sketchTitle}</h3>
                  <button
                    type="button"
                    onClick={handleCopySketch}
                    className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-slate-300 flex items-center gap-1.5 transition"
                  >
                    {copiedSketch ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-400">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Sketch</span>
                      </>
                    )}
                  </button>
                </div>

                <pre className="bg-slate-950 border border-white/10 rounded-2xl p-4 font-mono text-xs text-cyan-300 overflow-x-auto leading-relaxed max-h-60">
                  {activeRobotics.sketchCode}
                </pre>

                <div className="pt-2 space-y-3">
                  <button
                    type="button"
                    onClick={() => handleAskRoboticsMentor()}
                    disabled={roboticsLoading}
                    className="w-full py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold rounded-xl text-xs hover:from-blue-500 hover:to-indigo-500 transition shadow-lg shadow-blue-600/25 flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {roboticsLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Bot className="w-4 h-4" />
                    )}
                    <span>Explain This Robotics Lab & Code with AI (+15 XP)</span>
                  </button>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (roboticsQuestion.trim()) {
                        void handleAskRoboticsMentor(roboticsQuestion);
                        setRoboticsQuestion('');
                      }
                    }}
                    className="flex items-center gap-2"
                  >
                    <input
                      type="text"
                      value={roboticsQuestion}
                      onChange={(e) => setRoboticsQuestion(e.target.value)}
                      placeholder="Ask about wiring, pins, motors, or sensors..."
                      className="flex-1 bg-slate-950 border border-white/15 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                    />
                    <button
                      type="submit"
                      disabled={roboticsLoading || !roboticsQuestion.trim()}
                      className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-xl transition flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <span>Ask</span>
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </form>
                </div>
              </div>

              {roboticsAiReply && (
                <div className="bg-slate-950 border border-blue-500/30 rounded-2xl p-5 max-h-64 overflow-y-auto text-xs text-slate-200 leading-relaxed whitespace-pre-wrap">
                  {roboticsAiReply}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODULE 3: AI ACADEMY */}
      {subTab === 'ai' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {AI_ACADEMY_MODULES.map((item, idx) => {
              const isSelected = selectedAiModuleId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedAiModuleId(item.id);
                    void handleAskAiLesson(item.title, item.desc);
                  }}
                  className={`text-left rounded-2xl p-6 backdrop-blur-xl space-y-3 shadow-xl transition border cursor-pointer ${
                    isSelected
                      ? 'bg-cyan-950/30 border-cyan-500/50'
                      : 'bg-slate-900/60 border-white/10 hover:border-cyan-500/35'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono text-cyan-400">Module 0{idx + 1}</span>
                    <Sparkles className="w-4 h-4 text-cyan-400" />
                  </div>
                  <h3 className="text-lg font-bold text-white">{item.title}</h3>
                  <p className="text-xs text-slate-300 leading-relaxed">{item.desc}</p>
                  <div className="pt-2 text-[11px] font-semibold text-cyan-400 flex items-center gap-1">
                    <span>Explore Lesson with AI (+15 XP)</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </button>
              );
            })}
          </div>

          {(aiLessonLoading || aiLessonReply) && (
            <div className="bg-slate-900/60 border border-cyan-500/30 rounded-3xl p-6 sm:p-8 backdrop-blur-xl space-y-4 shadow-xl">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-white">AI Academy Guide: {activeAiModule.title}</h3>
                {aiLessonLoading && <Loader2 className="w-5 h-5 animate-spin text-cyan-400" />}
              </div>
              <div className="bg-slate-950 border border-white/10 rounded-2xl p-5 text-xs text-slate-200 leading-relaxed whitespace-pre-wrap max-h-96 overflow-y-auto">
                {aiLessonLoading ? 'Generating lesson guide...' : aiLessonReply}
              </div>
            </div>
          )}
        </div>
      )}

      {/* MODULE 4: PROJECT BUILDER */}
      {subTab === 'projects' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-slate-900/60 border border-white/10 rounded-3xl p-8 backdrop-blur-xl space-y-6 shadow-xl">
            <h2 className="text-lg font-bold text-white">AI Project Brainstormer</h2>
            <form onSubmit={handleBrainstormProject} className="space-y-4">
              <div>
                <label className="block text-xs font-mono uppercase text-slate-400 mb-1.5">
                  What do you want to build?
                </label>
                <input
                  type="text"
                  required
                  value={brainstormIdea}
                  onChange={(e) => setBrainstormIdea(e.target.value)}
                  placeholder="e.g. Smart greenhouse monitor with Arduino and Python dashboard"
                  className="w-full bg-slate-950 border border-white/15 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-blue-500"
                />
              </div>

              <button
                type="submit"
                disabled={brainstorming}
                className="w-full py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold rounded-xl text-xs hover:from-blue-500 hover:to-indigo-500 transition shadow-lg shadow-blue-600/30 flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {brainstorming ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                <span>Generate AI Project Blueprint (+30 XP)</span>
              </button>
            </form>
          </div>

          <div className="bg-slate-900/60 border border-white/10 rounded-3xl p-8 backdrop-blur-xl space-y-6 shadow-xl">
            <h2 className="text-lg font-bold text-white">Project Blueprint</h2>
            <div className="bg-slate-950 border border-white/10 rounded-2xl p-6 min-h-[250px] max-h-[400px] overflow-y-auto text-xs text-slate-200 leading-relaxed font-sans whitespace-pre-wrap">
              {aiProjectPlan ||
                'Enter your innovation idea on the left and generate a complete step-by-step project plan.'}
            </div>
          </div>
        </div>
      )}

      {/* MODULE 5: INNOVATION CHALLENGES */}
      {subTab === 'challenges' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white">Weekly Innovation Challenges</h2>
            <span className="text-xs font-mono text-blue-400">
              {challenges.filter((c) => c.completed).length} / {challenges.length} Completed
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {challenges.map((c) => (
              <div
                key={c.id}
                className={`bg-slate-900/60 border rounded-2xl p-6 space-y-6 shadow-xl transition ${
                  c.completed ? 'border-emerald-500/30 bg-emerald-950/10' : 'border-white/10'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-blue-400">{c.category}</span>
                    <span className="text-amber-400 font-bold">+{c.xp} XP</span>
                  </div>
                  <h3 className="text-lg font-bold text-white">{c.title}</h3>
                </div>

                <button
                  type="button"
                  onClick={() => completeChallenge(c.id, c.xp)}
                  disabled={c.completed}
                  className={`w-full py-3 rounded-xl text-xs font-semibold transition flex items-center justify-center gap-2 ${
                    c.completed
                      ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                      : 'bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/30'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{c.completed ? 'Completed' : 'Complete Challenge'}</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
