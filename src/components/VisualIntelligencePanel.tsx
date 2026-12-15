import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityPayload,
  LearningPersonalization,
  Note,
} from '../types';
import { getApiUrl } from '../lib/api';
import {
  AlertCircle,
  BookmarkPlus,
  Camera,
  CheckCircle2,
  FileText,
  Image as ImageIcon,
  Loader2,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';

interface VisualIntelligencePanelProps {
  language: 'English' | 'Hindi' | 'Bengali';
  learningPrefs: LearningPersonalization;
  recordActivity: (payload: ActivityPayload) => void;
}

type StudyVisualMode =
  | 'General Analysis'
  | 'Physics Diagram'
  | 'Chemistry Structure'
  | 'Biology Diagram'
  | 'Math Graph & Steps'
  | 'Document / Notes Summary';

interface AttachedDocument {
  id: string;
  name: string;
  mimeType: string;
  data: string; // pure base64 (without data: prefix)
  previewUrl?: string;
  sizeBytes: number;
}

interface VisualTurn {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
}

const ALLOWED_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'application/pdf',
  'text/plain',
]);

const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5MB

const VISUAL_MODES: StudyVisualMode[] = [
  'General Analysis',
  'Physics Diagram',
  'Chemistry Structure',
  'Biology Diagram',
  'Math Graph & Steps',
  'Document / Notes Summary',
];

export function VisualIntelligencePanel({
  language,
  learningPrefs,
  recordActivity,
}: VisualIntelligencePanelProps) {
  const [visualMode, setVisualMode] = useState<StudyVisualMode>('General Analysis');
  const [attachments, setAttachments] = useState<AttachedDocument[]>([]);
  const [question, setQuestion] = useState('');
  const [turns, setTurns] = useState<VisualTurn[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedNoteId, setSavedNoteId] = useState<string | null>(null);

  // Camera state (activated ONLY on user tap)
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCameraStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  };

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const readFileAsAttachment = (file: File) => {
    setErrorMsg(null);
    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      setErrorMsg(
        `Unsupported file format (${file.type || file.name}). Supported: PNG, JPG, WEBP, GIF, PDF, or TXT.`
      );
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setErrorMsg(`File "${file.name}" exceeds the 5MB limit. Please choose a smaller file.`);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      if (!base64) {
        setErrorMsg('Could not read file contents.');
        return;
      }

      const item: AttachedDocument = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: file.name,
        mimeType: file.type,
        data: base64,
        previewUrl: file.type.startsWith('image/') ? result : undefined,
        sizeBytes: file.size,
      };
      setAttachments((prev) => [...prev, item].slice(-3));
    };
    reader.onerror = () => {
      setErrorMsg('Failed to read the selected file.');
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    files.forEach(readFileAsAttachment);
    e.target.value = '';
  };

  const handleOpenCamera = async () => {
    setCameraError(null);
    setErrorMsg(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Live camera preview is unavailable here. Use "Capture via Device Camera" below instead.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOpen(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 40);
    } catch {
      setCameraError('Camera permission denied or no camera available. You can upload an image or use the mobile camera button.');
    }
  };

  const handleCapturePhoto = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
    const base64 = dataUrl.split(',')[1];

    const captured: AttachedDocument = {
      id: `cam-${Date.now()}`,
      name: `Camera Capture ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.jpg`,
      mimeType: 'image/jpeg',
      data: base64,
      previewUrl: dataUrl,
      sizeBytes: Math.round((base64.length * 3) / 4),
    };

    setAttachments((prev) => [...prev, captured].slice(-3));
    stopCameraStream();
  };

  const handleAnalyze = async (e?: React.FormEvent, overridePrompt?: string) => {
    if (e) e.preventDefault();
    if (loading) return;

    const promptText =
      overridePrompt ||
      question.trim() ||
      `Analyze the attached study material using ${visualMode} focus. Break down key concepts, equations, or diagrams clearly.`;

    if (attachments.length === 0 && !question.trim()) {
      setErrorMsg('Upload an image/document or ask a follow-up question first.');
      return;
    }

    setErrorMsg(null);
    const userTurn: VisualTurn = {
      id: Date.now().toString(),
      role: 'user',
      text: promptText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const nextTurns = [...turns, userTurn];
    setTurns(nextTurns);
    if (!overridePrompt) setQuestion('');
    setLoading(true);

    try {
      const res = await fetch(getApiUrl('/api/gemini'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: `Focus Mode: ${visualMode}\nStudent Request: ${promptText}\nNote: If any part of an image or handwriting is blurry or unreadable, honestly mention what cannot be read instead of guessing.`,
          history: turns.slice(-6).map((t) => ({ role: t.role, text: t.text })),
          language,
          subject: visualMode,
          studyMode: visualMode,
          depth: learningPrefs.learningStyle === 'detailed' ? 'Detailed' : 'Simple',
          personalization: learningPrefs.enabled
            ? {
                learningStyle: learningPrefs.learningStyle,
                difficultyLevel: learningPrefs.difficultyLevel,
                learningGoals: learningPrefs.learningGoals,
              }
            : undefined,
          attachments: attachments.map((a) => ({
            mimeType: a.mimeType,
            data: a.data,
            name: a.name,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Visual AI analysis failed.');
      }

      const aiTurn: VisualTurn = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        text: data.text,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setTurns([...nextTurns, aiTurn]);
      recordActivity({
        type: 'ai_tutor_session',
        title: `Visual AI (${visualMode}): ${attachments[0]?.name || 'Visual Study'}`,
        module: 'AI Tutor',
        xpAmount: 20,
      });
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to analyze the uploaded file.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveAsStudyNote = (turn: VisualTurn) => {
    try {
      const existingRaw = localStorage.getItem('nexora_notes');
      const existing: Note[] = existingRaw ? JSON.parse(existingRaw) : [];
      const docName = attachments[0]?.name || visualMode;
      const newNote: Note = {
        id: `vis-note-${Date.now()}`,
        title: `Visual Summary: ${docName}`.slice(0, 80),
        subject: visualMode.includes('Physics') || visualMode.includes('Chem') || visualMode.includes('Bio')
          ? 'Science'
          : visualMode.includes('Math')
          ? 'Mathematics'
          : 'Study Notes',
        content: turn.text,
        updatedAt: new Date().toISOString().split('T')[0],
        tags: ['Visual AI', visualMode],
      };
      localStorage.setItem('nexora_notes', JSON.stringify([newNote, ...existing]));
      recordActivity({
        type: 'study_note_created',
        title: `Saved Visual Summary: ${newNote.title}`,
        module: 'Study Hub',
        xpAmount: 20,
        dedupKey: `visual-note:${turn.id}`,
      });
      setSavedNoteId(turn.id);
      setTimeout(() => setSavedNoteId(null), 3000);
    } catch {
      setErrorMsg('Failed to save note to browser storage.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Study Image Mode & Privacy Bar */}
      <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-mono uppercase text-slate-400">
            Study Image & Document Assistant Mode
          </p>
          <span className="text-[11px] font-mono text-slate-400">
            Supports PNG, JPG, WEBP, GIF, PDF, TXT (Max 5MB, up to 3 files)
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {VISUAL_MODES.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setVisualMode(m)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition ${
                visualMode === m
                  ? 'bg-gradient-to-r from-blue-600 to-violet-600 border-blue-500 text-white shadow'
                  : 'bg-slate-950 border-white/10 text-slate-300 hover:text-white'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {/* Upload & Camera Controls */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <label className="cursor-pointer p-4 rounded-2xl bg-slate-900/70 hover:bg-slate-900 border border-dashed border-blue-500/40 hover:border-blue-400 flex items-center gap-3 transition">
          <div className="w-10 h-10 rounded-xl bg-blue-600/20 text-blue-400 flex items-center justify-center shrink-0">
            <Upload className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-bold text-white">Upload Image or PDF</p>
            <p className="text-[11px] text-slate-400">Notes, diagrams, or study sheets</p>
          </div>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif,application/pdf,text/plain"
            multiple
            onChange={handleFileChange}
            className="hidden"
          />
        </label>

        <button
          type="button"
          onClick={cameraOpen ? stopCameraStream : handleOpenCamera}
          className="p-4 rounded-2xl bg-slate-900/70 hover:bg-slate-900 border border-white/15 hover:border-violet-500/50 flex items-center gap-3 text-left transition"
        >
          <div className="w-10 h-10 rounded-xl bg-violet-600/20 text-violet-400 flex items-center justify-center shrink-0">
            <Camera className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-bold text-white">
              {cameraOpen ? 'Close Live Camera' : 'Open Live Camera'}
            </p>
            <p className="text-[11px] text-slate-400">Preview & snap homework live</p>
          </div>
        </button>

        {/* Native Android/Mobile Camera Fallback */}
        <label className="cursor-pointer p-4 rounded-2xl bg-slate-900/70 hover:bg-slate-900 border border-white/15 hover:border-cyan-500/50 flex items-center gap-3 transition">
          <div className="w-10 h-10 rounded-xl bg-cyan-600/20 text-cyan-400 flex items-center justify-center shrink-0">
            <ImageIcon className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-bold text-white">Mobile Camera Snap</p>
            <p className="text-[11px] text-slate-400">Native Android photo capture</p>
          </div>
          <input
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleFileChange}
            className="hidden"
          />
        </label>
      </div>

      {/* Live Camera Preview */}
      {cameraOpen && (
        <div className="bg-slate-950 border border-violet-500/40 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-300">
            <span className="font-mono text-violet-300">Camera Active — Frame your page or diagram</span>
            <button
              type="button"
              onClick={stopCameraStream}
              className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300"
            >
              Cancel
            </button>
          </div>
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="w-full max-h-[340px] rounded-xl bg-black object-contain"
          />
          <button
            type="button"
            onClick={handleCapturePhoto}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-500 hover:to-blue-500 text-white text-xs font-bold flex items-center justify-center gap-2"
          >
            <Camera className="w-4 h-4" />
            <span>Capture Study Photo</span>
          </button>
        </div>
      )}

      {(cameraError || errorMsg) && (
        <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg || cameraError}</span>
        </div>
      )}

      {/* Attached Preview Chips */}
      {attachments.length > 0 && (
        <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-mono uppercase text-slate-300">
              Ready for Analysis ({attachments.length}/3)
            </p>
            <button
              type="button"
              onClick={() => handleAnalyze(undefined, `Analyze and explain the attached ${visualMode} material clearly.`)}
              disabled={loading}
              className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-1.5 transition disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Analyze Now</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {attachments.map((att) => (
              <div
                key={att.id}
                className="relative p-2.5 rounded-xl bg-slate-950 border border-white/10 flex items-center gap-3"
              >
                {att.previewUrl ? (
                  <img
                    src={att.previewUrl}
                    alt={att.name}
                    className="w-14 h-14 rounded-lg object-cover border border-white/10 shrink-0"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-lg bg-blue-600/15 border border-blue-500/30 flex items-center justify-center text-blue-400 shrink-0">
                    <FileText className="w-6 h-6" />
                  </div>
                )}
                <div className="min-w-0 flex-1 pr-5">
                  <p className="text-xs font-semibold text-white truncate">{att.name}</p>
                  <p className="text-[11px] font-mono text-slate-400">
                    {Math.max(1, Math.round(att.sizeBytes / 1024))} KB
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAttachments((prev) => prev.filter((a) => a.id !== att.id))}
                  aria-label={`Remove ${att.name}`}
                  className="absolute top-2 right-2 p-1 rounded-md bg-white/5 hover:bg-rose-500/20 text-slate-400 hover:text-rose-300"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Multi-turn Visual Q&A Thread */}
      <div className="bg-slate-900/40 border border-white/10 rounded-2xl p-5 min-h-[260px] max-h-[460px] overflow-y-auto space-y-4">
        {turns.length === 0 ? (
          <div className="py-12 text-center space-y-2">
            <Sparkles className="w-9 h-9 text-blue-400 mx-auto opacity-80" />
            <p className="text-sm font-semibold text-white">
              Visual & Document Intelligence Ready
            </p>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              Upload a textbook photo, physics diagram, chemistry reaction, handwritten notes, or PDF and ask follow-up questions.
            </p>
          </div>
        ) : (
          turns.map((turn) => (
            <div
              key={turn.id}
              className={`p-4 rounded-2xl border space-y-2 ${
                turn.role === 'user'
                  ? 'bg-blue-600/15 border-blue-500/30 ml-6'
                  : 'bg-slate-950/95 border-white/10 mr-6'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-slate-400">
                <span>{turn.role === 'user' ? 'You' : `NEXORA Visual AI · ${visualMode}`}</span>
                <span>{turn.timestamp}</span>
              </div>
              <div className="text-sm text-slate-100 whitespace-pre-wrap leading-relaxed">
                {turn.text}
              </div>

              {turn.role === 'assistant' && (
                <div className="pt-2 flex flex-wrap items-center gap-2 border-t border-white/5">
                  <button
                    type="button"
                    onClick={() => handleSaveAsStudyNote(turn)}
                    className="px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center gap-1.5 transition"
                  >
                    {savedNoteId === turn.id ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Saved to Study Hub Notes</span>
                      </>
                    ) : (
                      <>
                        <BookmarkPlus className="w-3.5 h-3.5" />
                        <span>Save as Study Note</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleAnalyze(
                        undefined,
                        'Summarize this visual analysis into 4 bullet-point revision takeaways.'
                      )
                    }
                    className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 text-xs font-medium flex items-center gap-1.5 transition"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Bullet Summary</span>
                  </button>
                </div>
              )}
            </div>
          ))
        )}

        {loading && (
          <div className="p-4 rounded-2xl bg-slate-950/90 border border-white/10 flex items-center gap-3 text-xs text-slate-300">
            <Loader2 className="w-4 h-4 animate-spin text-blue-400" />
            <span>Inspecting your file with Gemini Vision ({visualMode})...</span>
          </div>
        )}
      </div>

      {/* Follow-up Question Input */}
      <form onSubmit={(e) => handleAnalyze(e)} className="flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask about this image or document (e.g. Explain step 2 or summarize page 1)..."
          className="flex-1 bg-slate-900 border border-white/15 rounded-2xl px-4 py-3.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
        />
        <button
          type="submit"
          disabled={loading || (attachments.length === 0 && !question.trim())}
          className="px-6 py-3.5 rounded-2xl bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-50 whitespace-nowrap"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          <span>Analyze & Ask</span>
        </button>
      </form>

      {/* Privacy Safeguard */}
      <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-white/10 text-xs text-slate-400 flex items-start gap-2.5">
        <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
        <span>
          Upload privacy: Images, camera snapshots, and documents are transmitted securely only when you click Analyze, used solely for your study explanation, and are not permanently stored on NEXORA servers.
        </span>
      </div>
    </div>
  );
}
