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
  stream?: boolean;
  speedMode?: 'fast' | 'balanced';
  personalization?: GeminiPersonalizationInput;
  attachments?: GeminiAttachmentInput[];
}

function getAiClient(): GoogleGenAI {
  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function buildValidatedInputs(body: GeminiRequestBody): {
  error?: { status: number; message: string };
  sysPrompt?: string;
  input?: any;
  thinkingLevel?: 'minimal' | 'low';
  isJson?: boolean;
} {
  if (!process.env.GEMINI_API_KEY) {
    return {
      error: {
        status: 500,
        message:
          'GEMINI_API_KEY is not configured on the server. Add it in Settings > Secrets (or Vercel Environment Variables).',
      },
    };
  }

  const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
  const attachments = Array.isArray(body.attachments) ? body.attachments : [];

  if (!prompt && attachments.length === 0) {
    return {
      error: {
        status: 400,
        message: 'A prompt or at least one image/document attachment is required.',
      },
    };
  }

  if (prompt.length > 25000) {
    return {
      error: {
        status: 400,
        message: 'Prompt is too long. Please keep requests under 25,000 characters.',
      },
    };
  }

  if (attachments.length > MAX_ATTACHMENTS) {
    return {
      error: {
        status: 400,
        message: `You can attach up to ${MAX_ATTACHMENTS} files per message.`,
      },
    };
  }

  const attachmentBlocks: any[] = [];
  for (const att of attachments) {
    if (!att || typeof att.mimeType !== 'string' || typeof att.data !== 'string') {
      return { error: { status: 400, message: 'Invalid attachment payload.' } };
    }
    const normalizedMime = att.mimeType === 'image/jpg' ? 'image/jpeg' : att.mimeType.toLowerCase();
    if (!ALLOWED_ATTACHMENT_MIMES.has(normalizedMime)) {
      return {
        error: {
          status: 400,
          message: `Unsupported file type "${att.mimeType}". Supported formats: PNG, JPG, WEBP, GIF, PDF, TXT.`,
        },
      };
    }
    const cleanBase64 = att.data.replace(/^data:[^;]+;base64,/, '').trim();
    if (!cleanBase64) {
      return { error: { status: 400, message: 'Attachment payload is empty.' } };
    }
    if (cleanBase64.length > MAX_BASE64_LENGTH) {
      return { error: { status: 413, message: 'Attachment exceeds the 5MB upload limit.' } };
    }

    if (normalizedMime.startsWith('image/')) {
      attachmentBlocks.push({
        type: 'image',
        mime_type: normalizedMime,
        data: cleanBase64,
      });
    } else {
      attachmentBlocks.push({
        type: 'document',
        mime_type: normalizedMime,
        data: cleanBase64,
      });
    }
  }

  let sysPrompt =
    typeof body.systemInstruction === 'string' && body.systemInstruction.trim()
      ? body.systemInstruction.trim().slice(0, 4000)
      : `You are NEXORA Tutor, a clear, accurate, and supportive educational assistant. Verify facts, formulas, and logic carefully before answering, structure explanations cleanly, and be honest if something is uncertain or unreadable.`;

  if (body.depth === 'Simple') {
    sysPrompt += ` Give a crisp, beginner-friendly explanation with a relatable example and avoid unnecessary filler.`;
  } else if (body.depth === 'Detailed') {
    sysPrompt += ` Provide a thorough, accurate, step-by-step explanation with verified formulas or examples.`;
  }

  if (typeof body.subject === 'string' && body.subject.trim() && body.subject !== 'General') {
    sysPrompt += ` Subject focus: ${body.subject.trim().slice(0, 80)}.`;
  }

  if (typeof body.studyMode === 'string' && body.studyMode.trim()) {
    sysPrompt += ` Visual study mode: ${body.studyMode.trim().slice(0, 80)}. If handwriting or diagram details are blurry or illegible, state that clearly instead of guessing.`;
  }

  if (body.personalization && body.personalization.enabled !== false) {
    const p = body.personalization;
    const styleMap: Record<string, string> = {
      simple: 'Keep explanations approachable and jargon-free.',
      detailed: 'Give thorough, structured, in-depth explanations.',
      'step-by-step': 'Break concepts into numbered step-by-step explanations.',
      'examples-first': 'Lead with concrete relatable examples before formal definitions.',
      visual: 'Use spatial analogies, structured diagrams, and mental imagery.',
      practice: 'Include one short practice check at the end to reinforce mastery.',
    };
    if (p.learningStyle && styleMap[p.learningStyle]) {
      sysPrompt += ` Teaching style: ${styleMap[p.learningStyle]}`;
    }
    if (p.difficultyLevel) {
      sysPrompt += ` Target level: ${String(p.difficultyLevel).slice(0, 30)}.`;
    }
    if (Array.isArray(p.interests) && p.interests.length > 0) {
      const safeInterests = p.interests.slice(0, 6).map((x) => String(x).slice(0, 40)).join(', ');
      sysPrompt += ` Learner interests (for helpful analogies): ${safeInterests}.`;
    }
    if (Array.isArray(p.learningGoals) && p.learningGoals.length > 0) {
      const safeGoals = p.learningGoals.slice(0, 4).map((x) => String(x).slice(0, 60)).join('; ');
      sysPrompt += ` Learning goals: ${safeGoals}.`;
    }
  }

  if (typeof body.language === 'string' && body.language.trim() && body.language !== 'English') {
    sysPrompt += ` Respond in ${body.language.trim().slice(0, 40)}.`;
  }

  const currentContent: any[] = [...attachmentBlocks];
  if (prompt) {
    currentContent.push({ type: 'text', text: prompt });
  }

  let input: any;
  if (Array.isArray(body.history) && body.history.length > 0) {
    const historyTurns: any[] = body.history
      .slice(-12)
      .filter((msg) => msg && typeof msg.text === 'string' && msg.text.trim())
      .map((msg) => ({
        type: msg.role === 'user' ? 'user_input' : 'model_output',
        content: [{ type: 'text', text: msg.text.slice(0, 6000) }],
      }));
    historyTurns.push({ type: 'user_input', content: currentContent });
    input = historyTurns;
  } else if (attachmentBlocks.length > 0) {
    input = currentContent;
  } else {
    input = prompt;
  }

  const isJson = body.responseMimeType === 'application/json';
  // Use "minimal" for instant chat/voice/simple responses, and "low" for verified reasoning in Detailed, JSON, and Visual & Document AI
  const needsVerifiedReasoning =
    body.speedMode === 'balanced' ||
    body.depth === 'Detailed' ||
    isJson ||
    attachmentBlocks.length > 0;
  const thinkingLevel: 'minimal' | 'low' = needsVerifiedReasoning ? 'low' : 'minimal';

  return { sysPrompt, input, thinkingLevel, isJson };
}

export async function processGeminiRequest(body: GeminiRequestBody): Promise<{
  status: number;
  payload: { text?: string; error?: string };
}> {
  const prepared = buildValidatedInputs(body);
  if (prepared.error) {
    return { status: prepared.error.status, payload: { error: prepared.error.message } };
  }

  try {
    const ai = getAiClient();
    const requestPayload: Record<string, any> = {
      model: 'gemini-3.5-flash-lite',
      input: prepared.input,
      system_instruction: prepared.sysPrompt,
      generation_config: {
        thinking_level: prepared.thinkingLevel,
      },
      store: false,
    };

    if (prepared.isJson) {
      requestPayload.response_format = {
        type: 'text',
        mime_type: 'application/json',
      };
    }

    const interaction = await ai.interactions.create(requestPayload as any);
    return {
      status: 200,
      payload: { text: interaction.output_text || 'No response generated.' },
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

export async function streamGeminiResponse(
  body: GeminiRequestBody,
  res: any
): Promise<void> {
  const prepared = buildValidatedInputs(body);
  if (prepared.error) {
    res.status(prepared.error.status).json({ error: prepared.error.message });
    return;
  }

  res.status(200);
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  try {
    const ai = getAiClient();
    const requestPayload: Record<string, any> = {
      model: 'gemini-3.5-flash-lite',
      input: prepared.input,
      system_instruction: prepared.sysPrompt,
      generation_config: {
        thinking_level: prepared.thinkingLevel,
      },
      stream: true,
      store: false,
    };

    if (prepared.isJson) {
      requestPayload.response_format = {
        type: 'text',
        mime_type: 'application/json',
      };
    }

    const stream: any = await ai.interactions.create(requestPayload as any);
    for await (const event of stream) {
      if (event.event_type === 'step.delta' && event.delta?.type === 'text' && event.delta.text) {
        res.write(`data: ${JSON.stringify({ delta: event.delta.text })}\n\n`);
      }
    }
    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (error: any) {
    console.error('Gemini Stream Error:', error?.message || error);
    res.write(
      `data: ${JSON.stringify({
        error: error?.message || 'AI streaming failed. Please verify GEMINI_API_KEY.',
      })}\n\n`
    );
    res.end();
  }
}
