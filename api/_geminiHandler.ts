import { GoogleGenAI } from '@google/genai';

const ALLOWED_ATTACHMENT_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif',
  'application/pdf',
  'text/plain',
]);

const MAX_ATTACHMENTS = 3;
const MAX_BASE64_LENGTH = 8 * 1024 * 1024; // ~6MB raw binary

export interface GeminiAttachmentInput {
  mimeType: string;
  data: string; // raw base64 without data URL prefix
  name?: string;
}

export interface GeminiPersonalizationInput {
  enabled?: boolean;
  learningStyle?: string;
  difficultyLevel?: string;
  interests?: string[];
  learningGoals?: string[];
  recentTopics?: string[];
}

export interface GeminiRequestBody {
  prompt?: string;
  history?: { role: string; text: string }[];
  language?: string;
  depth?: string;
  subject?: string;
  systemInstruction?: string;
  responseMimeType?: string;
  studyMode?: string;
  personalization?: GeminiPersonalizationInput;
  attachments?: GeminiAttachmentInput[];
}

export async function processGeminiRequest(body: GeminiRequestBody): Promise<{
  status: number;
  payload: { text?: string; error?: string };
}> {
  if (!process.env.GEMINI_API_KEY) {
    return {
      status: 500,
      payload: {
        error:
          'GEMINI_API_KEY is not configured on the server. Add it in Settings > Secrets (or Vercel Environment Variables).',
      },
    };
  }

  const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
  const attachments = Array.isArray(body.attachments) ? body.attachments : [];

  if (!prompt && attachments.length === 0) {
    return {
      status: 400,
      payload: { error: 'A prompt or at least one image/document attachment is required.' },
    };
  }

  if (prompt.length > 25000) {
    return {
      status: 400,
      payload: { error: 'Prompt is too long. Please keep requests under 25,000 characters.' },
    };
  }

  if (attachments.length > MAX_ATTACHMENTS) {
    return {
      status: 400,
      payload: { error: `You can attach up to ${MAX_ATTACHMENTS} files per message.` },
    };
  }

  const validatedAttachmentParts: any[] = [];
  for (const att of attachments) {
    if (!att || typeof att.mimeType !== 'string' || typeof att.data !== 'string') {
      return { status: 400, payload: { error: 'Invalid attachment payload.' } };
    }
    const normalizedMime = att.mimeType === 'image/jpg' ? 'image/jpeg' : att.mimeType.toLowerCase();
    if (!ALLOWED_ATTACHMENT_MIMES.has(normalizedMime)) {
      return {
        status: 400,
        payload: {
          error: `Unsupported file type "${att.mimeType}". Supported formats: PNG, JPG, WEBP, GIF, PDF, TXT.`,
        },
      };
    }
    const cleanBase64 = att.data.replace(/^data:[^;]+;base64,/, '').trim();
    if (!cleanBase64) {
      return {
        status: 400,
        payload: { error: 'Attachment payload is empty.' },
      };
    }
    if (cleanBase64.length > MAX_BASE64_LENGTH) {
      return {
        status: 413,
        payload: { error: 'Attachment exceeds the 5MB upload limit.' },
      };
    }
    validatedAttachmentParts.push({
      inlineData: {
        mimeType: normalizedMime,
        data: cleanBase64,
      },
    });
  }

  let sysPrompt =
    typeof body.systemInstruction === 'string' && body.systemInstruction.trim()
      ? body.systemInstruction.trim().slice(0, 4000)
      : `You are NEXORA Tutor, a friendly, patient, and knowledgeable educational assistant. Explain concepts in clear language, provide educational examples, and encourage curiosity and independent thinking. Support subjects including Mathematics, Physics, Chemistry, Biology, Computer Science, and General Knowledge.`;

  if (body.depth === 'Simple') {
    sysPrompt += ` Provide a simple, clear explanation with everyday analogies for beginners.`;
  } else if (body.depth === 'Detailed') {
    sysPrompt += ` Provide a detailed, rigorous educational explanation with step-by-step reasoning and technical examples.`;
  }

  if (typeof body.subject === 'string' && body.subject.trim() && body.subject !== 'General') {
    sysPrompt += ` Current subject focus: ${body.subject.trim().slice(0, 80)}.`;
  }

  if (typeof body.studyMode === 'string' && body.studyMode.trim()) {
    sysPrompt += ` Visual study assistant mode: ${body.studyMode.trim().slice(0, 80)}. If an image or document is unclear or unreadable, clearly state what cannot be read instead of guessing.`;
  }

  if (body.personalization && body.personalization.enabled !== false) {
    const p = body.personalization;
    const styleMap: Record<string, string> = {
      simple: 'Keep explanations approachable and jargon-free.',
      detailed: 'Give thorough, structured, in-depth explanations.',
      'step-by-step': 'Break complex concepts into numbered step-by-step explanations.',
      'examples-first': 'Lead with concrete relatable examples before formal definitions.',
      visual: 'Use spatial analogies, ASCII/structured diagrams, and mental imagery.',
      practice: 'Include a short practice check or exercise at the end to reinforce mastery.',
    };
    if (p.learningStyle && styleMap[p.learningStyle]) {
      sysPrompt += ` Teaching style preference: ${styleMap[p.learningStyle]}`;
    }
    if (p.difficultyLevel) {
      sysPrompt += ` Target difficulty level: ${String(p.difficultyLevel).slice(0, 30)}.`;
    }
    if (Array.isArray(p.interests) && p.interests.length > 0) {
      const safeInterests = p.interests.slice(0, 6).map((x) => String(x).slice(0, 40)).join(', ');
      sysPrompt += ` Learner interests (use relevant analogies when helpful): ${safeInterests}.`;
    }
    if (Array.isArray(p.learningGoals) && p.learningGoals.length > 0) {
      const safeGoals = p.learningGoals.slice(0, 4).map((x) => String(x).slice(0, 60)).join('; ');
      sysPrompt += ` Current learning goals: ${safeGoals}.`;
    }
  }

  if (typeof body.language === 'string' && body.language.trim() && body.language !== 'English') {
    sysPrompt += ` You must respond in ${body.language.trim().slice(0, 40)}.`;
  }

  const currentParts: any[] = [...validatedAttachmentParts];
  if (prompt) {
    currentParts.push({ text: prompt });
  }

  let contents: any;
  if (Array.isArray(body.history) && body.history.length > 0) {
    const formattedHistory = body.history
      .slice(-20)
      .filter((msg) => msg && typeof msg.text === 'string' && msg.text.trim())
      .map((msg) => ({
        role: msg.role === 'user' ? 'user' : 'model',
        parts: [{ text: msg.text.slice(0, 12000) }],
      }));
    formattedHistory.push({ role: 'user', parts: currentParts });
    contents = formattedHistory;
  } else if (validatedAttachmentParts.length > 0) {
    contents = { parts: currentParts };
  } else {
    contents = prompt;
  }

  try {
    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const config: Record<string, any> = {
      systemInstruction: sysPrompt,
    };

    if (body.responseMimeType === 'application/json') {
      config.responseMimeType = 'application/json';
    }

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents,
      config,
    });

    return {
      status: 200,
      payload: { text: response.text || 'No response generated.' },
    };
  } catch (error: any) {
    console.error('Gemini API Error:', error?.message || error);
    const statusCode =
      typeof error?.status === 'number' && error.status >= 400 && error.status < 600
        ? error.status
        : 500;
    return {
      status: statusCode,
      payload: {
        error:
          error?.message ||
          'AI generation failed. Please verify your GEMINI_API_KEY in Settings > Secrets.',
      },
    };
  }
}
