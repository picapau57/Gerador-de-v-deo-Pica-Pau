import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Sparkles,
  Play,
  Square,
  Volume2,
  RefreshCw,
  Layout,
  Paintbrush,
  User,
  Music,
  Tv,
  Smartphone,
  CheckCircle2,
  Sliders,
  Settings2,
  Clock,
  Mic,
  Video,
  Download,
  Flame,
  VolumeX,
  Compass,
  AlertTriangle,
  FileText
} from 'lucide-react';

import { LogEntry, Scene, THEMES, INSTALLED_STYLES, FormatType } from './types';
import {
  createProceduralSfx,
  startProceduralMusic,
  createVoiceEQChain,
  SfxController,
  MusicController
} from './utils/audio';

import LogConsole from './components/LogConsole';
import EQPanel from './components/EQPanel';
import AIPanel from './components/AIPanel';
import SceneList from './components/SceneList';

export default function App() {
  // --- CORE STATE ---
  const [story, setStory] = useState<string>('');
  const [format, setFormat] = useState<FormatType>('16:9');
  const [selectedTheme, setSelectedTheme] = useState<string>('forest');
  const [selectedStyle, setSelectedStyle] = useState<string>('cinematic');
  const [voiceName, setVoiceName] = useState<string>('');
  const [emotion, setEmotion] = useState<string>('normal');
  const [sfx, setSfx] = useState<string>('auto');
  const [music, setMusic] = useState<string>('ambient');
  
  // Timings
  const [minDuration, setMinDuration] = useState<number>(0);
  const [pauseBetweenScenes, setPauseBetweenScenes] = useState<number>(0.3);
  const [transitionDuration, setTransitionDuration] = useState<number>(0.7);
  const [transitionType, setTransitionType] = useState<string>('auto');
  const [seed, setSeed] = useState<number>(42);
  const [karaoke, setKaraoke] = useState<boolean>(true);
  const [subtitleStyle, setSubtitleStyle] = useState<string>('compact-bottom');

  // Equalizer & mixing state
  const [eqBass, setEqBass] = useState<number>(3);
  const [eqMid, setEqMid] = useState<number>(0);
  const [eqTreble, setEqTreble] = useState<number>(2);
  const [noiseReduction, setNoiseReduction] = useState<number>(30);
  const [compressor, setCompressor] = useState<number>(40);
  const [volVoice, setVolVoice] = useState<number>(100);
  const [volMusic, setVolMusic] = useState<number>(25);
  const [volSfx, setVolSfx] = useState<number>(35);

  // System Feeds and Logs
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [progress, setProgress] = useState<number>(0);
  const [statusBar, setStatusBar] = useState<string>('Pronto! ✨');
  
  // Generated data state
  const [scenes, setScenes] = useState<Scene[]>([]);
  const [assetsGenerated, setAssetsGenerated] = useState<boolean>(false);
  const [originalStoryForAssets, setOriginalStoryForAssets] = useState<string>('');
  
  // Compilation states
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [activeSceneIndex, setActiveSceneIndex] = useState<number>(-1);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recTime, setRecTime] = useState<string>('🔴 00:00');
  const [audioMeterLevel, setAudioMeterLevel] = useState<number>(0);
  const [audioStatus, setAudioStatus] = useState<string>('Preparando...');
  
  // Modals & Panels
  const [showWizard, setShowWizard] = useState<boolean>(false);
  const [showDownloads, setShowDownloads] = useState<boolean>(false);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [recordingMode, setRecordingMode] = useState<'microphone' | 'music-only'>('microphone');

  // AI Assistant states
  const [aiAction, setAiAction] = useState<string>('expand');
  const [aiStatus, setAiStatus] = useState<string>('Selecione uma ação e clique em Aplicar');
  const [aiProcessing, setAiProcessing] = useState<boolean>(false);

  // Tested voices
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [testVoiceStatus, setTestVoiceStatus] = useState<string>('Teste antes de gerar');

  // --- REFS ---
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationFrameIdRef = useRef<number | null>(null);
  const activeSpeechUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  
  // Media capture and context references
  const audioCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const currentMusicCtrlRef = useRef<MusicController | null>(null);
  const currentSfxCtrlRef = useRef<SfxController | null>(null);
  const videoRecorderRef = useRef<MediaRecorder | null>(null);
  const audioRecorderRef = useRef<MediaRecorder | null>(null);
  const audioMonitorIntervalRef = useRef<any>(null);
  const recTimeIntervalRef = useRef<any>(null);

  // --- LOG HELPER ---
  const addLog = (text: string, type: 'info' | 'ok' | 'warn' | 'err' = 'info') => {
    const entry: LogEntry = {
      id: Math.random().toString(),
      time: new Date().toLocaleTimeString(),
      text,
      type
    };
    setLogs((prev) => [...prev, entry]);
    console.log(`[PicaPau] [${type.toUpperCase()}] ${text}`);
  };

  const handleClearLogs = () => {
    setLogs([]);
  };

  // --- INITIAL LOAD & VOICES ---
  useEffect(() => {
    const loadVoices = () => {
      const v = window.speechSynthesis.getVoices();
      setVoices(v);
    };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;

    // Load default story
    setStory(
      `Era uma vez um pica-pau chamado Zé que vivia nas profundezas da floresta amazônica, entre árvores centenárias.\n\n` +
      `Todos os dias, ao amanhecer, Zé acordava com o canto dos pássaros e saía em busca de frutas tropicais coloridas.\n\n` +
      `Certa manhã, encontrou um mapa do tesouro perdido do lendário tucano-rei escondido numa árvore antiga!\n\n` +
      `Chamou seus amigos — a arara Luna e o macaco Beto — e juntos partiram numa jornada cheia de mistérios.\n\n` +
      `Atravessaram cachoeiras, escalaram montanhas e enfrentaram tempestades, mas nada os detinha.\n\n` +
      `No final, descobriram que o verdadeiro tesouro eram as aventuras vividas e os laços eternos criados.`
    );

    // Initial canvas setup
    drawIdlePlaceholder();

    return () => {
      stopAllRunnings();
    };
  }, []);

  // Redraw canvas if template parameters change
  useEffect(() => {
    drawIdlePlaceholder();
  }, [format, selectedTheme]);

  // Clean elements if story code diverges from assets
  useEffect(() => {
    if (assetsGenerated && story !== originalStoryForAssets) {
      addLog('O roteiro foi alterado. Será necessário redividir/gerar imagens para sincronizar.', 'warn');
    }
  }, [story]);

  // --- DRAW IDLE ---
  const drawIdlePlaceholder = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = format === '16:9' ? 1280 : 720;
    const height = format === '16:9' ? 720 : 1280;
    canvas.width = width;
    canvas.height = height;

    ctx.fillStyle = '#0a0f1d';
    ctx.fillRect(0, 0, width, height);

    // Grid lines accent
    ctx.strokeStyle = 'rgba(124, 58, 237, 0.1)';
    ctx.lineWidth = 1;
    const gridSpacing = 40;
    for (let x = 0; x < width; x += gridSpacing) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y < height; y += gridSpacing) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // Radial ambient gradient
    const grad = ctx.createRadialGradient(width / 2, height / 2, 50, width / 2, height / 2, width / 2);
    grad.addColorStop(0, 'rgba(124, 58, 237, 0.15)');
    grad.addColorStop(1, 'transparent');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Decorative Text
    ctx.font = `bold ${format === '9:16' ? 24 : 32}px "Space Grotesk", sans-serif`;
    ctx.fillStyle = '#feca57';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🪶 PICA-PAU 15.0 Studio', width / 2, height / 2 - 30);

    ctx.font = `${format === '9:16' ? 14 : 16}px "Inter", sans-serif`;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.fillText('Pronto para planejar ou gravar o seu vídeo inteligente!', width / 2, height / 2 + 15);

    ctx.font = `bold ${format === '9:16' ? 12 : 14}px "JetBrains Mono", monospace`;
    ctx.fillStyle = 'rgba(124, 58, 237, 0.8)';
    const th = THEMES[selectedTheme] || THEMES.forest;
    ctx.fillText(`${th.icon} TEMA: ${th.name.toUpperCase()} · DIMENSÕES: ${width}x${height}`, width / 2, height / 2 + 55);
  };

  // --- SUBTITLES HELPER WRAP ---
  const wrapText = (ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] => {
    const words = text.split(/\s+/);
    const lines: string[] = [];
    let currentLine = '';

    for (const word of words) {
      const testLine = currentLine ? currentLine + ' ' + word : word;
      const metrics = ctx.measureText(testLine);
      if (metrics.width > maxW) {
        if (currentLine) lines.push(currentLine);
        currentLine = word;
      } else {
        currentLine = testLine;
      }
    }
    if (currentLine) lines.push(currentLine);
    return lines;
  };

  // --- CANVAS FRAME DRAWING ENGINE ---
  const drawActiveSceneFrame = (
    ctx: CanvasRenderingContext2D,
    W: number,
    H: number,
    scene: Scene | undefined,
    sceneIndex: number,
    totalScenes: number,
    sceneProgress: number,
    totalProgress: number,
    highlightedWordCount: null | number
  ) => {
    if (!ctx) return;

    // 1. Draw Scene Image (with Ken Burns effect)
    if (scene && scene.imgLoaded && scene.img) {
      const img = scene.img;
      const kbMode = scene.kenBurnsMode;
      let scale = 1.15;
      let panX = 0;
      let panY = 0;
      const maxPan = W * 0.08;

      if (kbMode === 0) {
        // Zoom In
        scale = 1.0 + 0.22 * sceneProgress;
      } else if (kbMode === 1) {
        // Zoom Out
        scale = 1.22 - 0.22 * sceneProgress;
      } else if (kbMode === 2) {
        // Pan Left
        scale = 1.15;
        panX = -maxPan + (maxPan * 2 * sceneProgress);
      } else {
        // Pan Right
        scale = 1.15;
        panX = maxPan - (maxPan * 2 * sceneProgress);
      }

      const imgRatio = img.width / img.height;
      const canvasRatio = W / H;
      let drawW = W;
      let drawH = H;

      if (imgRatio > canvasRatio) {
        drawH = H;
        drawW = H * imgRatio;
      } else {
        drawW = W;
        drawH = W / imgRatio;
      }

      ctx.save();
      // Center and scale
      ctx.translate(W / 2 + panX, H / 2 + panY);
      ctx.scale(scale, scale);
      ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();

      // Atmospheric gradient shading
      const shadowGrad = ctx.createLinearGradient(0, 0, 0, H);
      shadowGrad.addColorStop(0, 'rgba(0, 0, 0, 0.25)');
      shadowGrad.addColorStop(0.5, 'rgba(0, 0, 0, 0.05)');
      shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0.65)');
      ctx.fillStyle = shadowGrad;
      ctx.fillRect(0, 0, W, H);
    } else {
      // Background gradient solid fallback
      const grad = ctx.createLinearGradient(0, 0, W, H);
      grad.addColorStop(0, '#0f172a');
      grad.addColorStop(1, '#1e1b4b');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.font = 'bold 120px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const th = THEMES[selectedTheme] || THEMES.forest;
      ctx.fillText(th.icon, W / 2, H / 2);
    }

    // 2. Render Subtitles Accordance with selectedStyle
    if (scene && scene.text) {
      const isMobileRatio = format === '9:16';
      const finalFontSize = isMobileRatio ? 22 : 28;
      const maxW = isMobileRatio ? W - 40 : W - 180;

      ctx.save();
      ctx.font = `bold ${finalFontSize}px "Space Grotesk", sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineJoin = 'round';
      ctx.miterLimit = 2;

      let displayText = scene.text;
      
      if (subtitleStyle === 'typewriter') {
        const charLen = Math.floor(sceneProgress * scene.text.length);
        displayText = scene.text.substring(0, charLen);
      } else if (highlightedWordCount !== null && (subtitleStyle === 'word-highlight' || subtitleStyle === 'compact-bottom' || subtitleStyle === 'compact-center')) {
        displayText = scene.text.split(/\s+/).slice(0, highlightedWordCount).join(' ');
      }

      const lines = wrapText(ctx, displayText, maxW);
      const lineHeight = Math.floor(finalFontSize * 1.35);
      const textBlockHeight = lines.length * lineHeight + 16;

      if (subtitleStyle === 'bubble') {
        const bx = W / 2;
        const by = H * 0.7;
        const bw = Math.min(maxW + 30, W - 24);
        const bh = textBlockHeight + 12;

        // Draw bubble card
        ctx.fillStyle = 'rgba(255,255,255,0.94)';
        ctx.beginPath();
        ctx.roundRect(bx - bw / 2, by - bh / 2, bw, bh, 14);
        ctx.fill();

        // Little anchor beak
        ctx.beginPath();
        ctx.moveTo(bx - 10, by + bh / 2);
        ctx.lineTo(bx + 10, by + bh / 2);
        ctx.lineTo(bx, by + bh / 2 + 14);
        ctx.fill();

        ctx.fillStyle = '#0f172a';
        lines.forEach((line, index) => {
          ctx.fillText(line, bx, by - bh / 2 + 20 + index * lineHeight);
        });
      } else if (subtitleStyle === 'minimal') {
        const by = H - 50;
        ctx.lineWidth = 4;
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.95)';
        ctx.fillStyle = '#ffffff';

        lines.forEach((line, index) => {
          const y = by - (lines.length - 1 - index) * lineHeight;
          ctx.strokeText(line, W / 2, y);
          ctx.fillText(line, W / 2, y);
        });
      } else if (subtitleStyle === 'word-highlight') {
        const by = H - 55;
        // Textbox background container
        ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
        ctx.beginPath();
        ctx.roundRect(W / 2 - maxW / 2 - 12, by - textBlockHeight + 6, maxW + 24, textBlockHeight, 10);
        ctx.fill();

        const wordsArray = scene.text.split(/\s+/);
        const activeWordIndex = Math.min(wordsArray.length - 1, (highlightedWordCount || 1) - 1);
        const activeWord = wordsArray[activeWordIndex] || '';

        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(0,0,0,0.85)';
        ctx.fillStyle = '#ffffff';

        // Render standard lines
        lines.forEach((line, index) => {
          const y = by - (lines.length - 1 - index) * lineHeight;
          ctx.strokeText(line, W / 2, y);
          ctx.fillText(line, W / 2, y);
        });

        // Highlights single active word beautifully
        if (activeWord && lines.length > 0) {
          const lastLine = lines[lines.length - 1];
          const lastLineWords = lastLine.split(/\s+/);
          if (lastLineWords.includes(activeWord)) {
            // Highlighting yellow overlay text word placement
            ctx.fillStyle = '#feca57';
            ctx.fillText(activeWord, W / 2 + (ctx.measureText(lastLine).width / 4), by);
          }
        }
      } else {
        // Compact default box or full banners
        const isFull = subtitleStyle === 'full';
        const by = subtitleStyle === 'compact-center' ? H / 2 + textBlockHeight / 2 : H - 50;

        if (!isFull) {
          ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
          ctx.beginPath();
          ctx.roundRect(W / 2 - maxW / 2 - 10, by - textBlockHeight + 6, maxW + 20, textBlockHeight, 10);
          ctx.fill();
        } else {
          ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
          ctx.fillRect(0, by - textBlockHeight - 12, W, textBlockHeight + 24);
        }

        ctx.lineWidth = 4;
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.95)';
        ctx.fillStyle = '#ffffff';

        lines.forEach((line, index) => {
          const y = by - (lines.length - 1 - index) * lineHeight;
          ctx.strokeText(line, W / 2, y);
          ctx.fillText(line, W / 2, y);
        });
      }
      ctx.restore();
    }

    // 3. Render Studio Overlay Graphics & Watermark
    ctx.save();
    const isVertical = format === '9:16';
    const padding = isVertical ? 15 : 24;

    ctx.font = `bold ${isVertical ? 11 : 14}px "JetBrains Mono", monospace`;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';

    // Top indicator
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#000000';
    ctx.fillStyle = '#feca57';
    const statusText = `CENA NARRADA: ${sceneIndex + 1}/${totalScenes}`;
    ctx.strokeText(statusText, padding, padding);
    ctx.fillText(statusText, padding, padding);

    // Watermark tag right
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.strokeText('🪶 PICA-PAU 15.0', W - padding, padding);
    ctx.fillText('🪶 PICA-PAU 15.0', W - padding, padding);

    // Dynamic horizontal line feedback bar at bottom
    ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.fillRect(padding, H - 12, W - padding * 2, 4);

    ctx.fillStyle = '#feca57';
    ctx.fillRect(padding, H - 12, (W - padding * 2) * totalProgress, 4);
    ctx.restore();
  };

  // --- TRANSITION RENDERS ---
  const applyFadeTransition = (
    ctx: CanvasRenderingContext2D,
    W: number,
    H: number,
    currentScene: Scene,
    nextScene: Scene,
    progress: number,
    sceneIdx: number,
    totalScenes: number,
    totalProgress: number
  ) => {
    drawActiveSceneFrame(ctx, W, H, currentScene, sceneIdx, totalScenes, 1.0, totalProgress, null);
    ctx.save();
    ctx.globalAlpha = progress;
    drawActiveSceneFrame(ctx, W, H, nextScene, sceneIdx + 1, totalScenes, 0.0, totalProgress, null);
    ctx.restore();
  };

  const applySlideTransition = (
    ctx: CanvasRenderingContext2D,
    W: number,
    H: number,
    currentScene: Scene,
    nextScene: Scene,
    progress: number,
    sceneIdx: number,
    totalScenes: number,
    totalProgress: number
  ) => {
    const shiftX = W * progress;

    ctx.save();
    ctx.fillStyle = '#0a0f1d';
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.translate(-shiftX, 0);
    drawActiveSceneFrame(ctx, W, H, currentScene, sceneIdx, totalScenes, 1.0, totalProgress, null);
    ctx.restore();

    ctx.save();
    ctx.translate(W - shiftX, 0);
    drawActiveSceneFrame(ctx, W, H, nextScene, sceneIdx + 1, totalScenes, 0.0, totalProgress, null);
    ctx.restore();
    ctx.restore();
  };

  const applyWipeTransition = (
    ctx: CanvasRenderingContext2D,
    W: number,
    H: number,
    currentScene: Scene,
    nextScene: Scene,
    progress: number,
    sceneIdx: number,
    totalScenes: number,
    totalProgress: number
  ) => {
    ctx.save();
    ctx.fillStyle = '#0a0f1d';
    ctx.fillRect(0, 0, W, H);

    // Draw next scene first as base background
    drawActiveSceneFrame(ctx, W, H, nextScene, sceneIdx + 1, totalScenes, 0.0, totalProgress, null);

    // Draw current on top but clipped
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W - W * progress, H);
    ctx.clip();
    drawActiveSceneFrame(ctx, W, H, currentScene, sceneIdx, totalScenes, 1.0, totalProgress, null);
    ctx.restore();
    ctx.restore();
  };

  const applyZoomTransition = (
    ctx: CanvasRenderingContext2D,
    W: number,
    H: number,
    currentScene: Scene,
    nextScene: Scene,
    progress: number,
    sceneIdx: number,
    totalScenes: number,
    totalProgress: number
  ) => {
    ctx.save();
    ctx.fillStyle = '#0a0f1d';
    ctx.fillRect(0, 0, W, H);

    // Render current fully
    drawActiveSceneFrame(ctx, W, H, currentScene, sceneIdx, totalScenes, 1.0, totalProgress, null);

    // Overlay zooming next scene
    if (progress > 0.01) {
      ctx.save();
      ctx.globalAlpha = progress;
      ctx.translate(W / 2, H / 2);
      ctx.scale(progress, progress);
      ctx.translate(-W / 2, -H / 2);
      drawActiveSceneFrame(ctx, W, H, nextScene, sceneIdx + 1, totalScenes, 0.0, totalProgress, null);
      ctx.restore();
    }
    ctx.restore();
  };

  // --- INDIVIDUAL PREVIEW ---
  const handlePreviewScene = (index: number) => {
    setActiveSceneIndex(index);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    drawActiveSceneFrame(
      ctx,
      canvas.width,
      canvas.height,
      scenes[index],
      index,
      scenes.length,
      0.0, // frame progress start
      (index) / scenes.length, // general ratio fallback
      null
    );
    addLog(`Carregado storyboard ${index + 1} para visualização estática no estúdio.`, 'info');
  };

  // --- SCRIPT PARSING ---
  const performFallbackTextScenes = (rawStoryText: string): string[] => {
    let rawScenes = rawStoryText.split(/\n\n+/).map(x => x.trim()).filter(Boolean);
    if (rawScenes.length < 3) {
      // Split on punctuation if too contiguous
      const sentenceParts = rawStoryText.split(/(?<=[.!?])\s+/).filter(Boolean);
      const acc: string[] = [];
      let temp = '';
      for (const part of sentenceParts) {
        if ((temp + ' ' + part).length > 210 && temp) {
          acc.push(temp);
          temp = part;
        } else {
          temp = temp ? temp + ' ' + part : part;
        }
      }
      if (temp) acc.push(temp);
      rawScenes = acc;
    }
    return rawScenes.slice(0, 12); // Limit to max 12 scenes
  };

  // --- GENERATE ALL SCENE VISUALS (Pollinations API) ---
  const generateStoryboardAssets = async (textScenesList: string[], forceRebuild: boolean): Promise<boolean> => {
    setProgress(5);
    setStatusBar('🤖 Sincronizando roteiro com IA...');

    let parsedScenesToCreate: { text: string; visualPrompt: string }[] = [];

    // Double option: try server-side semantic breakdown first, with fallback parsing
    try {
      addLog('Consultando Gemini para criar storyboards detalhados...', 'info');
      const response = await fetch('/api/ai/scenes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          story: story,
          theme: selectedTheme,
          style: selectedStyle
        })
      });

      if (!response.ok) {
        throw new Error(`Servidor respondeu com código ${response.status}`);
      }

      const resData = await response.json();
      if (resData && Array.isArray(resData.scenes) && resData.scenes.length > 0) {
        parsedScenesToCreate = resData.scenes;
        addLog(`Gemini criou com sucesso ${parsedScenesToCreate.length} storyboards altamente expressivos.`, 'ok');
      } else {
        throw new Error('Retorno vazio ou inesperado do servidor.');
      }
    } catch (err: any) {
      addLog(`Erro na IA do Gemini: ${err.message}. Ativando gerência local.`, 'warn');
      // Fallback parsing locally
      parsedScenesToCreate = textScenesList.map((txt) => {
        const themePrompt = THEMES[selectedTheme]?.keyword || '';
        const stylePrompt = INSTALLED_STYLES[selectedStyle]?.prompt || '';
        const visualSubject = txt.length > 90 ? txt.substring(0, 90) : txt;
        return {
          text: txt,
          visualPrompt: `${visualSubject}, ${themePrompt}, ${stylePrompt}, vertical composition, masterpiece, realistic light`
        };
      });
    }

    setProgress(20);
    setStatusBar('🎨 Renderizando imagens do storyboard...');

    const initializedScenes: Scene[] = parsedScenesToCreate.map((item, idx) => ({
      text: item.text,
      visualPrompt: item.visualPrompt,
      img: null,
      imgLoaded: false,
      wordsCount: item.text.split(/\s+/).length,
      error: false,
      kenBurnsMode: Math.floor(Math.random() * 4),
      transitionType: transitionType === 'auto'
        ? ['fade', 'slide', 'wipe', 'zoom'][Math.floor(Math.random() * 4)]
        : transitionType
    }));

    setScenes(initializedScenes);

    // Queue worker processes to download and buffer image assets concurrently (max 4 concurrent)
    let completedCount = 0;
    const total = initializedScenes.length;

    const fetchImagePayload = async (index: number): Promise<void> => {
      const sceneItem = initializedScenes[index];
      const widthD = format === '9:16' ? 720 : 1280;
      const heightD = format === '9:16' ? 1280 : 720;
      const verticalFlag = format === '9:16' ? ', vertical orientation, portrait' : '';
      
      const seedFinal = seed + index;
      const cbParam = `&cb=${Date.now()}_${index}`;
      
      // We list multiple potential URLs to try, utilizing the exact rich visualPrompt from Gemini
      const imageUrlsToTry = [
        `https://image.pollinations.ai/prompt/${encodeURIComponent(
          `${sceneItem.visualPrompt}${verticalFlag}`
        )}?width=${widthD}&height=${heightD}&seed=${seedFinal}&nologo=true`,
        `https://image.pollinations.ai/prompt/${encodeURIComponent(
          `${sceneItem.visualPrompt}`
        )}?width=${widthD}&height=${heightD}&seed=${seedFinal}&nologo=true`,
        `https://image.pollinations.ai/prompt/${encodeURIComponent(
          `${sceneItem.visualPrompt}${verticalFlag}, high definition details`
        )}?width=${widthD}&height=${heightD}&seed=${seedFinal}&nologo=true&enhance=true`
      ];

      let loadedImg: HTMLImageElement | null = null;
      let finalUrl = imageUrlsToTry[0];
      let didSucceed = false;

      for (const urlTarget of imageUrlsToTry) {
        const proxiedTargetUrl = `/api/ai/image-proxy?url=${encodeURIComponent(urlTarget)}`;
        for (let attempt = 1; attempt <= 2; attempt++) {
          // Attempt Tier 1: Direct client-side download utilizing user's clean IP (circumvents shared server 402/billing blocks)
          try {
            loadedImg = await new Promise<HTMLImageElement>((resolve, reject) => {
              const img = new Image();
              img.crossOrigin = 'anonymous';
              
              const timer = setTimeout(() => {
                img.src = '';
                reject(new Error('Direct client-side load timed out'));
              }, 12000); // 12 seconds limits direct check to fail-fast and hit fallback under network issues

              img.onload = () => {
                clearTimeout(timer);
                resolve(img);
              };
              img.onerror = () => {
                clearTimeout(timer);
                reject(new Error('Direct client-side failed (probably adblock or filter)'));
              };
              img.src = urlTarget;
            });
            didSucceed = true;
            finalUrl = urlTarget;
            break; // succeed! Exit attempt loop
          } catch (directErr) {
            console.warn(`[Storyboard] Quadro #${index + 1} tentativa direta rápida falhou:`, directErr);
          }

          // Attempt Tier 2: Fallback to Server Proxy (bypasses browser adblock blocklists & provides theme-Unsplash recovery)
          try {
            loadedImg = await new Promise<HTMLImageElement>((resolve, reject) => {
              const img = new Image();
              img.crossOrigin = 'anonymous';
              
              // 25 second timeout for safer, robust proxy-backed image generation
              const timer = setTimeout(() => {
                img.src = '';
                reject(new Error('Timeout de imagem excedido no proxy'));
              }, 25000);

              img.onload = () => {
                clearTimeout(timer);
                resolve(img);
              };
              img.onerror = () => {
                clearTimeout(timer);
                reject(new Error('Erro de CORS ou rede no proxy'));
              };
              img.src = proxiedTargetUrl;
            });
            didSucceed = true;
            finalUrl = proxiedTargetUrl;
            break; // succeed! Exit attempt loop
          } catch (e) {
            console.warn(`[Storyboard] Quadro #${index + 1} tentativa via proxy ${attempt} falhou:`, e);
            if (attempt < 2) {
              await new Promise((r) => setTimeout(r, 600));
            }
          }
        }
        if (didSucceed) break; // exit fallback URLs loop
      }

      sceneItem.imageUrl = finalUrl;

      // Update state immediately with the imageUrl assigned so thumbnails can render immediately
      setScenes((prev) => {
        const copy = [...prev];
        if (copy[index]) {
          copy[index] = { ...copy[index], imageUrl: finalUrl };
        }
        return copy;
      });

      if (didSucceed && loadedImg) {
        sceneItem.img = loadedImg;
        sceneItem.imgLoaded = true;
        addLog(`Storyboard #${index + 1} sintetizado com sucesso.`, 'ok');
      } else {
        sceneItem.error = true;
        addLog(`Erro ao baixar quadro #${index + 1}. Usando fallback de gradiente geométrico.`, 'warn');
      }

      completedCount++;
      setScenes((prev) => {
        const copy = [...prev];
        if (copy[index]) {
          copy[index] = { 
            ...copy[index], 
            img: sceneItem.img, 
            imgLoaded: sceneItem.imgLoaded, 
            error: sceneItem.error 
          };
        }
        return copy;
      });
      setProgress(Math.floor(20 + (completedCount / total) * 30));
    };

    const promiseList: Promise<void>[] = [];
    for (let i = 0; i < total; i++) {
      promiseList.push(fetchImagePayload(i));
    }

    await Promise.all(promiseList);

    setAssetsGenerated(true);
    setOriginalStoryForAssets(story);
    setProgress(50);
    setStatusBar('✅ Storyboards criados!');
    addLog('Todos os quadros visuais foram catalogados e amortecidos com sucesso.', 'ok');
    return true;
  };

  // --- SPECIFIC IMAGE REGENERATE ---
  const handleRegenerateSingleImage = async (index: number) => {
    if (scenes.length === 0) return;
    addLog(`Regenerando imagem da cena #${index + 1} com nova seed ramificada...`, 'info');
    
    const newSeed = Math.floor(Math.random() * 8999) + 1000;
    const targetScene = {...scenes[index]};
    targetScene.imgLoaded = false;
    
    // Update structural array immediately to render spinners
    const listCopy = [...scenes];
    listCopy[index] = targetScene;
    setScenes(listCopy);

    const widthD = format === '9:16' ? 720 : 1280;
    const heightD = format === '9:16' ? 1280 : 720;
    const verticalFlag = format === '9:16' ? ', vertical orientation, portrait' : '';
    const cbParam = `&cb=${Date.now()}_regen`;

    const imageUrlsToTry = [
      `https://image.pollinations.ai/prompt/${encodeURIComponent(
        `${targetScene.visualPrompt}${verticalFlag}`
      )}?width=${widthD}&height=${heightD}&seed=${newSeed}&nologo=true`,
      `https://image.pollinations.ai/prompt/${encodeURIComponent(
        `${targetScene.visualPrompt}`
      )}?width=${widthD}&height=${heightD}&seed=${newSeed}&nologo=true`,
      `https://image.pollinations.ai/prompt/${encodeURIComponent(
        `${targetScene.visualPrompt}${verticalFlag}, high definition details`
      )}?width=${widthD}&height=${heightD}&seed=${newSeed}&nologo=true&enhance=true`
    ];

    let loadedImg: HTMLImageElement | null = null;
    let finalUrl = imageUrlsToTry[0];
    let didSucceed = false;

    for (const urlTarget of imageUrlsToTry) {
      const proxiedTargetUrl = `/api/ai/image-proxy?url=${encodeURIComponent(urlTarget)}`;
      for (let attempt = 1; attempt <= 2; attempt++) {
        // Attempt Tier 1: Direct client-side download utilizing user's clean IP (circumvents shared server 402/billing blocks)
        try {
          loadedImg = await new Promise<HTMLImageElement>((resolve, reject) => {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            
            const timer = setTimeout(() => {
              img.src = '';
              reject(new Error('Direct single-image load timed out'));
            }, 12000); // 12 seconds limits direct check to fail-fast and hit fallback

            img.onload = () => {
              clearTimeout(timer);
              resolve(img);
            };
            img.onerror = () => {
              clearTimeout(timer);
              reject(new Error('Direct client failed on prompt'));
            };
            img.src = urlTarget;
          });
          didSucceed = true;
          finalUrl = urlTarget;
          break; // succeed! Exit attempt loop
        } catch (directErr) {
          console.warn(`[Storyboard] Quadro único direct load failed (adblock/network/402), fallback via proxy...`, directErr);
        }

        // Attempt Tier 2: Fallback to Server Proxy (bypasses browser adblock blocklists & provides theme-Unsplash recovery)
        try {
          loadedImg = await new Promise<HTMLImageElement>((resolve, reject) => {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            
            // 25 second timeout for robust generation
            const timer = setTimeout(() => {
              img.src = '';
              reject(new Error('Timeout de imagem excedido'));
            }, 25000);

            img.onload = () => {
              clearTimeout(timer);
              resolve(img);
            };
            img.onerror = () => {
              clearTimeout(timer);
              reject(new Error('Erro de rede'));
            };
            img.src = proxiedTargetUrl;
          });
          didSucceed = true;
          finalUrl = proxiedTargetUrl;
          break;
        } catch (e) {
          console.warn(`[Storyboard] Splicing attempt ${attempt} on ${urlTarget} failed:`, e);
          if (attempt < 2) {
            await new Promise((r) => setTimeout(r, 600));
          }
        }
      }
      if (didSucceed) break;
    }

    if (didSucceed && loadedImg) {
      targetScene.img = loadedImg;
      targetScene.imageUrl = finalUrl;
      targetScene.imgLoaded = true;
      addLog(`Cena #${index + 1} atualizada com sucesso.`, 'ok');
    } else {
      targetScene.error = true;
      addLog(`Falha ao regenerar imagem da cena #${index + 1}.`, 'err');
    }
    
    const nextList = [...scenes];
    nextList[index] = targetScene;
    setScenes(nextList);

      // immediately redraw on viewport if previewing it
      if (activeSceneIndex === index) {
        const canvas = canvasRef.current;
        if (canvas) {
          const ctx = canvas.getContext('2d');
          if (ctx) {
            drawActiveSceneFrame(
              ctx,
              canvas.width,
              canvas.height,
              targetScene,
              index,
              scenes.length,
              0.0,
              index / scenes.length,
              null
            );
          }
        }
      }
  };

  const handleUpdateScene = (index: number, updatedFields: Partial<Scene>) => {
    setScenes((prev) => {
      const copy = [...prev];
      if (copy[index]) {
        copy[index] = { ...copy[index], ...updatedFields };
        if (updatedFields.text !== undefined) {
          copy[index].wordsCount = updatedFields.text.split(/\s+/).length;
        }
      }
      return copy;
    });

    // Re-render in viewport if it is the currently active previewed scene
    if (activeSceneIndex === index) {
      setTimeout(() => {
        const canvas = canvasRef.current;
        if (canvas) {
          const ctx = canvas.getContext('2d');
          if (ctx) {
            setScenes((currentScenes) => {
              drawActiveSceneFrame(
                ctx,
                canvas.width,
                canvas.height,
                currentScenes[index],
                index,
                currentScenes.length,
                0.0,
                index / currentScenes.length,
                null
              );
              return currentScenes;
            });
          }
        }
      }, 50);
    }
  };

  // --- VOICE TESTS ---
  const handleTestVoiceSelection = () => {
    window.speechSynthesis.cancel();
    const voicesList = window.speechSynthesis.getVoices();
    const chosenVoice = voicesList.find((v) => v.name === voiceName) || voicesList.find((v) => v.lang.toLowerCase().startsWith('pt')) || voicesList[0];

    if (!chosenVoice) {
      setTestVoiceStatus('❌ Nenhuma voz vocalizável no navegador.');
      return;
    }

    const tUtterance = new SpeechSynthesisUtterance('Olá! Este é um teste da voz do Pica-Pau.');
    tUtterance.voice = chosenVoice;
    tUtterance.rate = emotion === 'whisper' ? 0.8 : emotion === 'dramatic' ? 0.75 : emotion === 'happy' ? 1.2 : 1.0;
    tUtterance.pitch = emotion === 'happy' ? 1.3 : emotion === 'whisper' ? 0.82 : 1.0;

    tUtterance.onstart = () => {
      setTestVoiceStatus(`🔊 Ouvindo: ${chosenVoice.name}...`);
    };
    tUtterance.onend = () => {
      setTestVoiceStatus('✅ OK! Funciona perfeitamente.');
    };
    tUtterance.onerror = () => {
      setTestVoiceStatus('❌ Erro de vocalização.');
    };

    window.speechSynthesis.speak(tUtterance);
  };

  const handleStopTestVoice = () => {
    window.speechSynthesis.cancel();
    setTestVoiceStatus('⏹️ Teste interrompido.');
  };

  // --- AUDIO MONITOR ---
  const startLocalAudioMonitoring = (stream: MediaStream) => {
    if (!stream || stream.getAudioTracks().length === 0) return;
    
    try {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const source = audioContext.createMediaStreamSource(stream);
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);

      const array = new Uint8Array(analyser.frequencyBinCount);
      
      audioMonitorIntervalRef.current = setInterval(() => {
        analyser.getByteFrequencyData(array);
        let sum = 0;
        for (let i = 0; i < array.length; i++) {
          sum += array[i];
        }
        const level = Math.min(100, Math.floor((sum / array.length) * 1.5));
        setAudioMeterLevel(level);

        if (level > 25) {
          setAudioStatus('✅ Captação Excelente');
        } else if (level > 6) {
          setAudioStatus('🟡 Captação Baixa - Aumente Som');
        } else {
          setAudioStatus('❌ Silêncio Detectado');
        }
      }, 150);

      const closeFunc = () => {
        clearInterval(audioMonitorIntervalRef.current);
        try {
          audioContext.close();
        } catch (e) {}
      };

      return closeFunc;
    } catch (e) {
      console.warn('Erro ao configurar monitoramento de áudio local:', e);
      return () => {};
    }
  };

  // --- MICROPHONE WIZARD TRIGGER ---
  const triggerAudioHarvestFromMic = async () => {
    setAudioStatus('Solicitando permissões...');
    addLog('Ouvindo canal de captação estéreo do microfone...', 'info');
    
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }
      });
      
      streamRef.current = stream;
      addLog(`Conectado à fonte física: ${stream.getAudioTracks()[0].label}`, 'ok');
      
      // Starts drawing indicator bar
      const closeMonitor = startLocalAudioMonitoring(stream);
      
      return { stream, mode: 'microphone', closeMonitor };
    } catch (e: any) {
      addLog(`Falha no microfone [${e.message}]. Chaveando para modo de trilha interna.`, 'warn');
      return { stream: null, mode: 'music-only', closeMonitor: () => {} };
    }
  };

  // --- CLEANUPS ---
  const stopAllRunnings = () => {
    window.speechSynthesis.cancel();
    if (animationFrameIdRef.current) {
      cancelAnimationFrame(animationFrameIdRef.current);
      animationFrameIdRef.current = null;
    }

    if (currentMusicCtrlRef.current) {
      currentMusicCtrlRef.current.stop();
      currentMusicCtrlRef.current = null;
    }

    if (currentSfxCtrlRef.current) {
      currentSfxCtrlRef.current.stop();
      currentSfxCtrlRef.current = null;
    }

    if (audioMonitorIntervalRef.current) {
      clearInterval(audioMonitorIntervalRef.current);
    }

    if (recTimeIntervalRef.current) {
      clearInterval(recTimeIntervalRef.current);
    }

    if (videoRecorderRef.current && videoRecorderRef.current.state !== 'inactive') {
      try { videoRecorderRef.current.stop(); } catch (e) {}
    }

    if (audioRecorderRef.current && audioRecorderRef.current.state !== 'inactive') {
      try { audioRecorderRef.current.stop(); } catch (e) {}
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    if (audioCtxRef.current) {
      try {
        audioCtxRef.current.close();
      } catch (e) {}
      audioCtxRef.current = null;
    }
  };

  // --- RUN GENERATION ALL PASSTHROUGH ---
  const handleWizardAcceptStream = async (selectedMode: 'microphone' | 'music-only') => {
    setShowWizard(false);
    setRecordingMode(selectedMode);
    await startFullRecordingPass(selectedMode);
  };

  const handleStartCompilingSession = async () => {
    const rawText = story.trim();
    if (!rawText) {
      alert('Por favor, digite o roteiro ou história inicial no painel esquerdo!');
      return;
    }

    setIsGenerating(true);
    setProgress(2);
    setStatusBar('🚀 Iniciando estúdio...');
    addLog('Preparando compilação do estúdio cinematográfico.', 'info');

    try {
      const storyParts = performFallbackTextScenes(rawText);
      
      // Determine if visual storyboard generation is needed
      let assetOk = true;
      if (!assetsGenerated || story !== originalStoryForAssets) {
        assetOk = await generateStoryboardAssets(storyParts, true);
      } else {
        addLog('Reutilizando as imagens e prompts já calculados.', 'ok');
        setProgress(50);
      }

      if (!assetOk) {
        throw new Error('Falha catastrófica ao catalogar os storyboards.');
      }

      // Storyboard and caching completed! Show recording overlay prompt
      setShowWizard(true);
    } catch (e: any) {
      addLog(`Falha no processo: ${e.message}`, 'err');
      setStatusBar(`❌ Erro: ${e.message}`);
      setIsGenerating(false);
    }
  };

  // --- CORE RECORDING TIMELINE PIPELINE ---
  const startFullRecordingPass = async (mode: 'microphone' | 'music-only') => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let micStream: MediaStream | null = null;
    let micTrackCloser = () => {};

    // 1. Initializing Web Audio nodes for procedural sound playing
    const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    audioCtxRef.current = audioCtx;
    if (audioCtx.state === 'suspended') {
      await audioCtx.resume();
    }

    const recStreamDestNode = audioCtx.createMediaStreamDestination();

    if (mode === 'microphone') {
      const res = await triggerAudioHarvestFromMic();
      micStream = res.stream;
      micTrackCloser = res.closeMonitor;
      if (micStream) {
        const micSourceNode = audioCtx.createMediaStreamSource(micStream);
        micSourceNode.connect(recStreamDestNode);
        micSourceNode.connect(audioCtx.destination);
      } else {
        mode = 'music-only';
        setRecordingMode('music-only');
      }
    }

    addLog(`Duração mínima selecionada: ${minDuration} segundos.`, 'info');

    // Pre-cache voice narrator files
    const scenesCount = scenes.length;
    addLog("Sintetizando narrações de estúdio profissionais em alta definição...", "info");
    setStatusBar("🎙️ Sintetizando vozes...");
    const voiceBuffers: (AudioBuffer | null)[] = [];

    for (let i = 0; i < scenesCount; i++) {
      setProgress(Math.floor(52 + (i / scenesCount) * 12));
      const txt = scenes[i].text;
      if (txt && mode !== 'music-only') {
        try {
          const url = `/api/ai/tts?text=${encodeURIComponent(txt)}&lang=pt`;
          const response = await fetch(url);
          if (!response.ok) {
            throw new Error(`Google TTS status ${response.status}`);
          }
          const arrayBuffer = await response.arrayBuffer();
          const buf = await audioCtx.decodeAudioData(arrayBuffer);
          voiceBuffers.push(buf);
          addLog(`Narração da cena #${i + 1} codificada com sucesso (${buf.duration.toFixed(1)}s).`, "ok");
        } catch (err: any) {
          console.error("Local TTS decoding failed:", err);
          addLog(`Aviso: falha ao gerar voz de estúdio para cena #${i + 1}.`, "warn");
          voiceBuffers.push(null);
        }
      } else {
        voiceBuffers.push(null);
      }
    }

    // Calculate visual scene periods using precise audio buffers
    const activeTimings = scenes.map((s, index) => {
      const vBuf = voiceBuffers[index];
      const speakPeriodSec = vBuf ? vBuf.duration : 5.0;
      return {
        estimatedDurationMs: speakPeriodSec * 1000,
        pauseMs: index < scenesCount - 1 ? pauseBetweenScenes * 1000 : 0
      };
    });

    const sumCalculatedMs = activeTimings.reduce((acc, current, idx) => {
      return acc + current.estimatedDurationMs + current.pauseMs;
    }, 0);

    // Distribute padding time proportionally across all scenes to prevent silence deserts at the end
    let paddingMsPerScene = 0;
    const targetMinMs = minDuration * 1000;
    if (sumCalculatedMs < targetMinMs) {
      const totalPaddingMs = targetMinMs - sumCalculatedMs;
      paddingMsPerScene = totalPaddingMs / scenesCount;
      addLog(`Adicionando +${(paddingMsPerScene / 1000).toFixed(1)}s de exibição para cada cena para atingir a duração mínima exigida de ${minDuration}s uniformemente.`, 'info');
    }

    const calculatedTotalEstSec = Math.max(minDuration, sumCalculatedMs / 1000);
    addLog(`Duração definitiva corrigida do vídeo: ${calculatedTotalEstSec.toFixed(1)}s`, 'info');

    // Connect procedural mixers
    const finalAudioDestination = audioCtx.destination;
    
    const sfxGainBus = audioCtx.createGain();
    sfxGainBus.gain.setValueAtTime(volSfx / 100, audioCtx.currentTime);
    sfxGainBus.connect(finalAudioDestination);
    sfxGainBus.connect(recStreamDestNode);

    const musicGainBus = audioCtx.createGain();
    musicGainBus.gain.setValueAtTime(volMusic / 100, audioCtx.currentTime);
    musicGainBus.connect(finalAudioDestination);
    musicGainBus.connect(recStreamDestNode);

    // Dynamic Sfx & Track selection
    let calculatedSfxType = sfx;
    if (calculatedSfxType === 'auto') {
      calculatedSfxType = THEMES[selectedTheme]?.sfx || 'wind';
    }

    const sfxHandler = createProceduralSfx(audioCtx, sfxGainBus, calculatedSfxType);
    const musicHandler = startProceduralMusic(audioCtx, musicGainBus, music);

    currentSfxCtrlRef.current = sfxHandler;
    currentMusicCtrlRef.current = musicHandler;

    // 2. Setup Canvas capture streams and Video recorder
    const canvasStream = canvas.captureStream(30);
    const videoMimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
      ? 'video/webm;codecs=vp9'
      : 'video/webm';
    
    // Combine canvas video track with mixed audio track in a single stream
    const combinedStream = new MediaStream();
    canvasStream.getVideoTracks().forEach((track) => combinedStream.addTrack(track));
    recStreamDestNode.stream.getAudioTracks().forEach((track) => combinedStream.addTrack(track));

    const videoRecorder = new MediaRecorder(combinedStream, {
      mimeType: videoMimeType,
      videoBitsPerSecond: 6000000 // 6mbps high visual fidelity
    });

    const videoChunks: Blob[] = [];
    videoRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) videoChunks.push(e.data);
    };

    videoRecorderRef.current = videoRecorder;

    // 3. Setup Audio-only recorder to download audio separately
    let audioRecorder: MediaRecorder | null = null;
    const audioChunks: Blob[] = [];

    const audioMimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
      ? 'audio/webm;codecs=opus'
      : 'audio/webm';
    
    audioRecorder = new MediaRecorder(recStreamDestNode.stream, { mimeType: audioMimeType });
    audioRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) audioChunks.push(e.data);
    };
    audioRecorderRef.current = audioRecorder;

    // 4. Starts writing stream bundles
    videoRecorder.start(1000);
    audioRecorder.start(1000);

    const recordingStartTimeMs = performance.now();
    setIsRecording(true);

    // Setup active clock indicator
    recTimeIntervalRef.current = setInterval(() => {
      const passedSec = Math.floor((performance.now() - recordingStartTimeMs) / 1000);
      const min = Math.floor(passedSec / 60);
      const sec = passedSec % 60;
      setRecTime(`🔴 ${min.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`);
    }, 1000);

    addLog(`Gravando trilha mestre unificada (Vídeo + Música + SFX + Estúdio de Voz)...`, 'info');

    // Core Animation loop with chronological recitations
    for (let index = 0; index < scenesCount; index++) {
      setActiveSceneIndex(index);
      const scene = scenes[index];
      const sceneTiming = activeTimings[index];
      
      const valSceneDurationMs = sceneTiming.estimatedDurationMs + paddingMsPerScene;
      const valPauseMs = sceneTiming.pauseMs;
      const transDurationMs = transitionDuration * 1000;

      const sceneStartTimeMs = performance.now();
      let speechConcluded = false;

      // TTS Trigger Portuguese narration unless standard music-only selected
      const currentVoiceBuf = voiceBuffers[index];
      if (currentVoiceBuf && mode !== 'music-only') {
        addLog(`Reproduzindo voz profissional digital: "${scene.text}" (${index + 1}/${scenesCount})`, 'info');
        
        const sourceNode = audioCtx.createBufferSource();
        sourceNode.buffer = currentVoiceBuf;

        // Equalization nodes (Warming vocal EQs based on sliders)
        const bassFilter = audioCtx.createBiquadFilter();
        bassFilter.type = "lowshelf";
        bassFilter.frequency.setValueAtTime(150, audioCtx.currentTime);
        bassFilter.gain.setValueAtTime(eqBass, audioCtx.currentTime);

        const midFilter = audioCtx.createBiquadFilter();
        midFilter.type = "peaking";
        midFilter.frequency.setValueAtTime(1000, audioCtx.currentTime);
        midFilter.gain.setValueAtTime(eqMid, audioCtx.currentTime);

        const trebleFilter = audioCtx.createBiquadFilter();
        trebleFilter.type = "highshelf";
        trebleFilter.frequency.setValueAtTime(4000, audioCtx.currentTime);
        trebleFilter.gain.setValueAtTime(eqTreble, audioCtx.currentTime);

        const voiceGainNode = audioCtx.createGain();
        voiceGainNode.gain.setValueAtTime(volVoice / 100, audioCtx.currentTime);

        // Chain connection
        sourceNode.connect(bassFilter);
        bassFilter.connect(midFilter);
        midFilter.connect(trebleFilter);
        trebleFilter.connect(voiceGainNode);

        voiceGainNode.connect(audioCtx.destination);
        voiceGainNode.connect(recStreamDestNode);

        sourceNode.onended = () => {
          speechConcluded = true;
          addLog(`Narração da cena #${index + 1} finalizada com sucesso.`, 'ok');
        };

        sourceNode.start(0);
      } else {
        speechConcluded = true; // immediately passed for music-only or error fallback
      }

      // Realtime scene frame interpolation loop
      await new Promise<void>((resolveScene) => {
        const drawLoopFrame = () => {
          const nowMs = performance.now();
          const sceneElapsedMs = nowMs - sceneStartTimeMs;
          const totalElapsedMs = nowMs - recordingStartTimeMs;

          const totalProgressBarRatio = Math.min(1.0, totalElapsedMs / (calculatedTotalEstSec * 1000));
          const currentProgressRatio = Math.min(1.0, sceneElapsedMs / valSceneDurationMs);

          // Compute highlighted words for karaoke
          let activeWordCountObj: null | number = null;
          if (karaoke && sceneElapsedMs < valSceneDurationMs && mode !== 'music-only') {
            const wordInterpolationRatio = Math.min(1.0, sceneElapsedMs / valSceneDurationMs);
            activeWordCountObj = Math.max(1, Math.ceil(wordInterpolationRatio * scene.wordsCount));
          }

          // Check if transition window is active
          const isTransitionWindow =
            index < scenesCount - 1 &&
            sceneElapsedMs > valSceneDurationMs - transDurationMs &&
            transDurationMs > 0;

          if (isTransitionWindow) {
            // Draw blend trans
            const transProgress = Math.min(1.0, (sceneElapsedMs - (valSceneDurationMs - transDurationMs)) / transDurationMs);
            const nextSceneObj = scenes[index + 1];
            
            const wipeType = scene.transitionType || 'fade';
            if (wipeType === 'slide') {
              applySlideTransition(ctx, canvas.width, canvas.height, scene, nextSceneObj, transProgress, index, scenesCount, totalProgressBarRatio);
            } else if (wipeType === 'wipe') {
              applyWipeTransition(ctx, canvas.width, canvas.height, scene, nextSceneObj, transProgress, index, scenesCount, totalProgressBarRatio);
            } else if (wipeType === 'zoom') {
              applyZoomTransition(ctx, canvas.width, canvas.height, scene, nextSceneObj, transProgress, index, scenesCount, totalProgressBarRatio);
            } else {
              applyFadeTransition(ctx, canvas.width, canvas.height, scene, nextSceneObj, transProgress, index, scenesCount, totalProgressBarRatio);
            }
          } else {
            // draw standard frame
            drawActiveSceneFrame(
              ctx,
              canvas.width,
              canvas.height,
              scene,
              index,
              scenesCount,
              currentProgressRatio,
              totalProgressBarRatio,
              activeWordCountObj
            );
          }

          // Thread monitor progress state
          setProgress(Math.floor(65 + totalProgressBarRatio * 32));

          // Exit condition: Speak end reached, AND Minimum frame display elapsed
          const minDelayElapsed = sceneElapsedMs >= valSceneDurationMs;
          const isAudioFinished = mode === 'music-only' ? true : speechConcluded;

          if (minDelayElapsed && isAudioFinished) {
            resolveScene();
            return;
          }

          // Crash prevention watchdog if speech hangs
          if (sceneElapsedMs > valSceneDurationMs + 8000) {
            addLog('Watchdog: Timeout de áudio ultrapassado localmente.', 'warn');
            resolveScene();
            return;
          }

          animationFrameIdRef.current = requestAnimationFrame(drawLoopFrame);
        };

        animationFrameIdRef.current = requestAnimationFrame(drawLoopFrame);
      });

      // Cleanup frame loop reference
      if (animationFrameIdRef.current) {
        cancelAnimationFrame(animationFrameIdRef.current);
        animationFrameIdRef.current = null;
      }

      // Add inter-scene pause gap while keeping the canvas stream live and active at 30fps
      if (index < scenesCount - 1 && valPauseMs > 0) {
        const pauseStartTimeMs = performance.now();
        await new Promise<void>((resolvePause) => {
          const drawPauseFrame = () => {
            const now = performance.now();
            const elapsed = now - pauseStartTimeMs;
            
            // Render the next scene frozen at its active resting start (progress = 0)
            const totalElapsedMs = now - recordingStartTimeMs;
            const totalProgressBarRatio = Math.min(1.0, totalElapsedMs / (calculatedTotalEstSec * 1000));
            const nextSceneObj = scenes[index + 1];

            drawActiveSceneFrame(
              ctx,
              canvas.width,
              canvas.height,
              nextSceneObj,
              index + 1,
              scenesCount,
              0.0,
              totalProgressBarRatio,
              null
            );

            setProgress(Math.floor(65 + totalProgressBarRatio * 32));

            if (elapsed >= valPauseMs) {
              resolvePause();
              return;
            }
            animationFrameIdRef.current = requestAnimationFrame(drawPauseFrame);
          };
          animationFrameIdRef.current = requestAnimationFrame(drawPauseFrame);
        });

        if (animationFrameIdRef.current) {
          cancelAnimationFrame(animationFrameIdRef.current);
          animationFrameIdRef.current = null;
        }
      }
    }

    // Add a professional 1.0 second "outro/cooling tail" to make sure audio and video are perfectly written and recorded together
    addLog('Renderizando reverb e transição final de áudio (1.0s)...', 'info');
    const outroStartTimeMs = performance.now();
    await new Promise<void>((resolveOutro) => {
      const drawOutroFrame = () => {
        const now = performance.now();
        const elapsed = now - outroStartTimeMs;

        // Render the last scene in its fully resting completed state (progress = 1.0)
        drawActiveSceneFrame(
          ctx,
          canvas.width,
          canvas.height,
          scenes[scenesCount - 1],
          scenesCount - 1,
          scenesCount,
          1.0,
          1.0,
          null
        );

        if (elapsed >= 1000) {
          resolveOutro();
          return;
        }
        animationFrameIdRef.current = requestAnimationFrame(drawOutroFrame);
      };
      animationFrameIdRef.current = requestAnimationFrame(drawOutroFrame);
    });

    if (animationFrameIdRef.current) {
      cancelAnimationFrame(animationFrameIdRef.current);
      animationFrameIdRef.current = null;
    }

    // 6. Compilation completed! Shutdown recording sources
    addLog('Linha final da jornada concluída. Fechando gravadores...', 'info');
    setStatusBar('Finalizando mídia...');

    if (recTimeIntervalRef.current) {
      clearInterval(recTimeIntervalRef.current);
    }

    // Stop and wrap recorders IN PARALLEL to prevent timing differences/lags at finalization
    const stopPromises: Promise<void>[] = [];

    stopPromises.push(new Promise<void>((resolveStop) => {
      videoRecorder.onstop = () => {
        resolveStop();
      };
      try { videoRecorder.stop(); } catch (e) { resolveStop(); }
    }));

    if (audioRecorder) {
      stopPromises.push(new Promise<void>((resolveStopAudio) => {
        audioRecorder!.onstop = () => {
          resolveStopAudio();
        };
        try { audioRecorder!.stop(); } catch (e) { resolveStopAudio(); }
      }));
    }

    await Promise.all(stopPromises);
    const finalAudioBlob = audioRecorder ? new Blob(audioChunks, { type: 'audio/webm' }) : null;

    const finalVideoBlob = new Blob(videoChunks, { type: 'video/webm' });

    // Clear track synths strictly after recorders have stopped to ensure full audio coverage
    if (sfxHandler) sfxHandler.stop();
    if (musicHandler) musicHandler.stop();
    micTrackCloser();

    // Clean device tracks
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    await audioCtx.close();

    // 7. Establish final download links
    const vUrl = URL.createObjectURL(finalVideoBlob);
    setVideoUrl(vUrl);

    if (finalAudioBlob && finalAudioBlob.size > 200) {
      const aUrl = URL.createObjectURL(finalAudioBlob);
      setAudioUrl(aUrl);
    } else {
      setAudioUrl(null);
    }

    // Reset states
    setIsRecording(false);
    setIsGenerating(false);
    setProgress(100);
    setStatusBar('Vídeo gravado!');
    setShowDownloads(true);
    addLog(`Vídeo compilado com sucesso! Tamanho do arquivo final: ${(finalVideoBlob.size / 1024 / 1024).toFixed(2)} MB.`, 'ok');

    // Redraw final placeholder screen
    drawIdlePlaceholder();
  };

  // --- SCRIPT IA WRITING ASSISTANT PROCESSOR ---
  const handleApplyScriptAIEnhancement = async () => {
    const rawStoryVal = story.trim();
    if (!rawStoryVal) {
      alert('Por favor, escreva um roteiro ou ideia básica para que a IA possa trabalhar!');
      return;
    }

    setAiProcessing(true);
    setAiStatus('⏳ Processando com Gemini Flash...');
    addLog(`Solicitando a ação "${aiAction}" para o roteiro...`, 'info');

    try {
      const reqPayload = {
        story: rawStoryVal,
        action: aiAction
      };

      const response = await fetch('/api/ai/script', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reqPayload)
      });

      if (!response.ok) {
        throw new Error(`HTTP Erro: ${response.status}`);
      }

      const resData = await response.json();
      if (resData && resData.result) {
        setStory(resData.result);
        setAiStatus(`✅ Reformatação de roteiro concluída com sucesso!`);
        addLog('O roteiro foi atualizado de acordo com o retorno da IA.', 'ok');
      } else {
        throw new Error('Retorno vazio do assistente.');
      }
    } catch (e: any) {
      setAiStatus(`❌ Falha: ${e.message}`);
      addLog(`Erro ao atualizar roteiro com IA: ${e.message}`, 'err');
    } finally {
      setAiProcessing(false);
    }
  };

  // --- DOWNLOAD TRIGGERS ---
  const triggerDownloadAction = (fileUrl: string | null, type: 'video' | 'audio') => {
    if (!fileUrl) return;
    const a = document.createElement('a');
    a.href = fileUrl;
    
    const dFormat = format === '9:16' ? '-shorts' : '-horizontal';
    const stamp = Date.now();
    a.download = type === 'video' 
      ? `pica-pau-video${dFormat}-${stamp}.webm` 
      : `pica-pau-audio${dFormat}-${stamp}.webm`;
    
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    addLog(`Download do arquivo de ${type === 'video' ? 'vídeo' : 'áudio'} iniciado.`, 'ok');
  };

  return (
    <div className="min-h-screen bg-[#050505] text-[#d4d4d8] flex flex-col font-sans relative overflow-x-hidden select-none">
      
      {/* Background ambient light */}
      <div className="absolute top-0 left-1/4 w-[450px] h-[450px] bg-zinc-800/5 rounded-full blur-[140px] pointer-events-none"></div>

      {/* HEADER SECTION */}
      <header className="h-16 border-b border-[#1a1a1a] bg-[#0a0a0a] flex items-center sticky top-0 z-50">
        <div className="w-full max-w-7xl mx-auto px-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-serif italic text-white tracking-widest uppercase flex items-center gap-2">
              Pica-Pau.AI <span className="font-sans not-italic text-[10px] bg-zinc-900 px-2 py-0.5 border border-zinc-800 text-zinc-450 uppercase tracking-widest font-bold">15.0</span>
            </h1>
          </div>

          <div className="flex items-center gap-3 bg-[#111] px-3.5 py-1.5 border border-[#222] rounded-full">
            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></span>
            <span className="text-[10px] font-medium text-white uppercase tracking-widest font-mono">Editor Ativo</span>
          </div>
        </div>
      </header>

      {/* MAIN LAYOUT */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-6 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 relative z-10">
        
        {/* LEFT FORM CONTROL SIDE - Column size: 7 */}
        <section className="lg:col-span-7 space-y-6">
          
          <div className="bg-[#0a0a0a] border border-[#1a1a1a] p-6 lg:p-8">
            <div className="flex items-center justify-between border-b border-[#1a1a1a] pb-3 mb-4">
              <div className="flex items-center gap-2 text-[10px] font-bold text-white uppercase tracking-[0.16em]">
                <FileText className="w-4 h-4 text-white" />
                <span>Roteiro / Narrativa Principal</span>
              </div>
              <span className="text-[9px] text-zinc-500 font-mono uppercase tracking-widest">max 12 cenas</span>
            </div>

            <textarea
              value={story}
              onChange={(e) => setStory(e.target.value)}
              placeholder="Digite sua narração ou texto livre aqui para começar... DICA: Pule linhas duplas para forçar a divisão manual das cenas (Storyboards)."
              className="w-full min-h-[140px] bg-[#0d0d0d] border border-[#222] p-5 text-sm font-light text-[#d4d4d8] leading-relaxed placeholder-zinc-700 focus:outline-none focus:border-white/20 transition-colors resize-y outline-none"
            />

            {/* AI SYSTEM COMPONENT CLIENT */}
            <AIPanel
              aiAction={aiAction}
              setAiAction={setAiAction}
              aiStatus={aiStatus}
              isProcessing={aiProcessing}
              onApplyAI={handleApplyScriptAIEnhancement}
            />
          </div>

          {/* PARAMETERS SELECTION ACCORDION */}
          <div className="bg-[#0a0a0a] border border-[#1a1a1a] p-6 lg:p-8 space-y-6">
            <div className="flex items-center gap-2 text-[10px] font-bold text-white uppercase tracking-[0.16em] border-b border-[#1a1a1a] pb-3">
              <Settings2 className="w-4 h-4" />
              <span>Diretrizes de Produção do Estúdio</span>
            </div>

            {/* Format selecting buttons */}
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-2">📐 Proporção de Tela / Formato</label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setFormat('16:9')}
                  className={`flex items-center justify-center gap-2 p-3 font-bold text-xs uppercase tracking-wider transition-all outline-none duration-250 ${
                    format === '16:9'
                      ? 'bg-white text-black border border-white shadow-2xl'
                      : 'bg-[#0d0d0d] border border-[#222] hover:border-[#444] text-zinc-400 opacity-65 hover:opacity-100'
                  }`}
                >
                  <Tv className="w-4 h-4" />
                  <span>16:9 YouTube</span>
                </button>

                <button
                  type="button"
                  onClick={() => setFormat('9:16')}
                  className={`flex items-center justify-center gap-2 p-3 font-bold text-xs uppercase tracking-wider transition-all outline-none duration-250 ${
                    format === '9:16'
                      ? 'bg-white text-black border border-white shadow-2xl'
                      : 'bg-[#0d0d0d] border border-[#222] hover:border-[#444] text-zinc-400 opacity-65 hover:opacity-100'
                  }`}
                >
                  <Smartphone className="w-4 h-4" />
                  <span>9:16 Shorts</span>
                </button>
              </div>
            </div>

            {/* Themes and Styles select lists */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-2">🎨 Tema Cenográfico</label>
                <select
                  value={selectedTheme}
                  onChange={(e) => setSelectedTheme(e.target.value)}
                  className="w-full h-10 px-3 border border-[#222] bg-[#0d0d0d] text-[#d4d4d8] text-xs focus:outline-none focus:border-white/20 outline-none transition-all cursor-pointer"
                >
                  {Object.entries(THEMES).map(([key, item]) => (
                    <option key={key} value={key} className="bg-[#0c0c0c] text-zinc-200">
                      {item.icon} {item.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-2">🖼️ Estilo de Arte</label>
                <select
                  value={selectedStyle}
                  onChange={(e) => setSelectedStyle(e.target.value)}
                  className="w-full h-10 px-3 border border-[#222] bg-[#0d0d0d] text-[#d4d4d8] text-xs focus:outline-none focus:border-white/20 outline-none transition-all cursor-pointer"
                >
                  {Object.entries(INSTALLED_STYLES).map(([key, item]) => (
                    <option key={key} value={key} className="bg-[#0c0c0c] text-zinc-200">
                      {item.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Voices and Emotion levels */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-2">🎙️ Voz Narradora (TTS)</label>
                <select
                  value={voiceName}
                  onChange={(e) => setVoiceName(e.target.value)}
                  className="w-full h-10 px-3 border border-[#222] bg-[#0d0d0d] text-[#d4d4d8] text-xs focus:outline-none focus:border-white/20 outline-none transition-all font-sans cursor-pointer"
                >
                  <option value="" className="bg-[#0c0c0c]">-- Padrão de Voz --</option>
                  {voices.map((v, idx) => (
                    <option key={idx} value={v.name} className="bg-[#0c0c0c] text-zinc-200">
                      {v.name} ({v.lang})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-2">🎭 Emoção / Modulação</label>
                <select
                  value={emotion}
                  onChange={(e) => setEmotion(e.target.value)}
                  className="w-full h-10 px-3 border border-[#222] bg-[#0d0d0d] text-[#d4d4d8] text-xs focus:outline-none focus:border-white/20 outline-none transition-all cursor-pointer"
                >
                  <option value="normal" className="bg-[#0c0c0c]">😐 Entonação Amigável Padrão</option>
                  <option value="whisper" className="bg-[#0c0c0c]">🤫 Sussurrado e ASMR</option>
                  <option value="dramatic" className="bg-[#0c0c0c]">🎭 Cinematográfico Dramático</option>
                  <option value="happy" className="bg-[#0c0c0c]">😊 Alegre e Empreendedor</option>
                </select>
              </div>
            </div>

            {/* Soundtrack options */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-2">🎵 Trilha Musical Sintética</label>
                <select
                  value={music}
                  onChange={(e) => setMusic(e.target.value)}
                  className="w-full h-10 px-3 border border-[#222] bg-[#0d0d0d] text-[#d4d4d8] text-xs focus:outline-none focus:border-white/20 outline-none transition-all cursor-pointer"
                >
                  <option value="ambient" className="bg-[#0c0c0c]">🌿 Ambient Relaxante Zen</option>
                  <option value="epic" className="bg-[#0c0c0c]">⚔️ Épico e Aventurado</option>
                  <option value="calm" className="bg-[#0c0c0c]">🧘 Harmonia Serena</option>
                  <option value="off" className="bg-[#0c0c0c]">🔇 Sem Trilha (Silencioso)</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-2">🔊 Efeitos Ambientais</label>
                <select
                  value={sfx}
                  onChange={(e) => setSfx(e.target.value)}
                  className="w-full h-10 px-3 border border-[#222] bg-[#0d0d0d] text-[#d4d4d8] text-xs focus:outline-none focus:border-white/20 outline-none transition-all cursor-pointer"
                >
                  <option value="auto" className="bg-[#0c0c0c]">🧠 Sincronizar com o Tema</option>
                  <option value="birds" className="bg-[#0c0c0c]">🐦 Canto de Pássaros</option>
                  <option value="wind" className="bg-[#0c0c0c]">💨 Brisa de Vento</option>
                  <option value="rain" className="bg-[#0c0c0c]">🌧️ Chuva Despejada</option>
                  <option value="water" className="bg-[#0c0c0c]">💧 Ondas e Cachoeira</option>
                  <option value="fire" className="bg-[#0c0c0c]">🔥 Estalos de Fogueira</option>
                  <option value="off" className="bg-[#0c0c0c]">🔇 Sem Efeitos Sonoros</option>
                </select>
              </div>
            </div>

            {/* EQ PANEL EMBED */}
            <EQPanel
              eqBass={eqBass}
              setEqBass={setEqBass}
              eqMid={eqMid}
              setEqMid={setEqMid}
              eqTreble={eqTreble}
              setEqTreble={setEqTreble}
              noiseReduction={noiseReduction}
              setNoiseReduction={setNoiseReduction}
              compressor={compressor}
              setCompressor={setCompressor}
              volVoice={volVoice}
              setVolVoice={setVolVoice}
              volMusic={volMusic}
              setVolMusic={setVolMusic}
              volSfx={volSfx}
              setVolSfx={setVolSfx}
            />

            {/* Text layouts styling selectors */}
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-2">📏 Estilo de Legenda</label>
              <select
                value={subtitleStyle}
                onChange={(e) => setSubtitleStyle(e.target.value)}
                className="w-full h-10 px-3 border border-[#222] bg-[#0d0d0d] text-[#d4d4d8] text-xs focus:outline-none focus:border-white/20 outline-none transition-all cursor-pointer"
              >
                <option value="compact-bottom" className="bg-[#0c0c0c]">📏 Caixa Compacta Inferior (Recomendado)</option>
                <option value="compact-center" className="bg-[#0c0c0c]">📏 Caixa Central Compacta</option>
                <option value="word-highlight" className="bg-[#0c0c0c]">✨ Karaoke Realçado com Tarja Slate</option>
                <option value="typewriter" className="bg-[#0c0c0c]">⌨️ Máquina de Escrever Dinâmica</option>
                <option value="bubble" className="bg-[#0c0c0c]">💬 Balão de Diálogo de Quadrinhos (HQ)</option>
                <option value="minimal" className="bg-[#0c0c0c]">◽ Minimalista (Apenas texto em alta margem)</option>
                <option value="full" className="bg-[#0c0c0c]">📋 Painel Cheio Translúcido</option>
              </select>
            </div>

            {/* Timings configurations sliders */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 border-t border-[#1a1a1a] pt-4">
              <div>
                <label className="block text-[9px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5">Duração mínima (s)</label>
                <input
                  type="number"
                  min="0"
                  max="300"
                  value={minDuration}
                  onChange={(e) => setMinDuration(Math.max(0, parseInt(e.target.value) || 0))}
                  className="w-full h-10 px-3 border border-[#222] bg-[#0d0d0d] text-xs focus:outline-none text-[#d4d4d8] outline-none font-mono"
                />
              </div>

              <div>
                <label className="block text-[9px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5">Intervalo Cenas (s)</label>
                <input
                  type="number"
                  min="0"
                  max="10"
                  step="0.5"
                  value={pauseBetweenScenes}
                  onChange={(e) => setPauseBetweenScenes(Math.max(0, parseFloat(e.target.value) || 0))}
                  className="w-full h-10 px-3 border border-[#222] bg-[#0d0d0d] text-xs focus:outline-none text-[#d4d4d8] outline-none font-mono"
                />
              </div>

              <div>
                <label className="block text-[9px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5">Efeito Transição (s)</label>
                <input
                  type="number"
                  min="0.2"
                  max="3"
                  step="0.1"
                  value={transitionDuration}
                  onChange={(e) => setTransitionDuration(Math.max(0.1, parseFloat(e.target.value) || 0.2))}
                  className="w-full h-10 px-3 border border-[#222] bg-[#0d0d0d] text-xs focus:outline-none text-[#d4d4d8] outline-none font-mono"
                />
              </div>
            </div>

            {/* transitions selection and seed */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-2">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-2">🎬 Efeito de Corte / Transição</label>
                <select
                  value={transitionType}
                  onChange={(e) => setTransitionType(e.target.value)}
                  className="w-full h-10 px-3 border border-[#222] bg-[#0d0d0d] text-[#d4d4d8] text-xs focus:outline-none focus:border-white/20 outline-none transition-all cursor-pointer"
                >
                  <option value="auto" className="bg-[#0c0c0c]">🎲 Transições Sorteados Aleatórios</option>
                  <option value="fade" className="bg-[#0c0c0c]">🌫️ Fade (Esmaecimento Suave)</option>
                  <option value="slide" className="bg-[#0c0c0c]">➡️ Slide (Empurrão Lateral)</option>
                  <option value="wipe" className="bg-[#0c0c0c]">🧽 Wipe (Varredura de Limpeza)</option>
                  <option value="zoom" className="bg-[#0c0c0c]">🔍 Zoom (Ampliação de Escala)</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-2">Seed da Galeria</label>
                <input
                  type="number"
                  min="1"
                  max="999999"
                  value={seed}
                  onChange={(e) => setSeed(Math.max(1, parseInt(e.target.value) || 12))}
                  className="w-full h-10 px-3 border border-[#222] bg-[#0d0d0d] text-xs focus:outline-none text-[#d4d4d8] outline-none font-mono"
                />
              </div>
            </div>

            {/* karaoke check inline */}
            <label className="flex items-center gap-2 select-none cursor-pointer p-0.5 mt-2">
              <input
                type="checkbox"
                checked={karaoke}
                onChange={(e) => setKaraoke(e.target.checked)}
                className="w-4 h-4 border border-[#222] bg-[#0d0d0d] accent-white cursor-pointer"
              />
              <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                🎯 Karaoke Dinâmico (Destaca a palavra correspondente na tela ao recitar)
              </span>
            </label>

            {/* VOICE COMPONENT TEST PANELS */}
            <div className="p-4 bg-[#0d0d0d] border border-[#222] flex flex-col md:flex-row items-center justify-between gap-3">
              <div className="flex-1">
                <span className="font-mono text-[9px] text-zinc-500 uppercase block mb-1">Vocalizador de Canal</span>
                <span className="text-xs font-bold text-white uppercase tracking-wider">{testVoiceStatus}</span>
              </div>
              <div className="flex gap-2 w-full md:w-auto">
                <button
                  onClick={handleTestVoiceSelection}
                  className="flex-1 md:flex-none h-9 px-4 bg-white text-black hover:bg-zinc-200 font-bold text-[10px] uppercase tracking-wider transition-colors cursor-pointer"
                >
                  🔊 Testar Voz
                </button>
                <button
                  onClick={handleStopTestVoice}
                  className="flex-1 md:flex-none h-9 px-4 bg-transparent border border-[#222] hover:bg-white/5 text-zinc-400 font-bold text-[10px] uppercase tracking-wider transition-colors cursor-pointer"
                >
                  Parar
                </button>
              </div>
            </div>

            {/* ACTION TRIGGERS IN FORM */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t border-[#1a1a1a]">
              <button
                type="button"
                onClick={handleStartCompilingSession}
                disabled={isGenerating}
                className="h-14 bg-white text-black hover:bg-zinc-200 font-bold text-xs uppercase tracking-widest transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
              >
                <Sparkles className="w-5 h-5 fill-current" />
                <span>Gerar Vídeo & Áudio</span>
              </button>

              <button
                type="button"
                onClick={() => generateStoryboardAssets(performFallbackTextScenes(story.trim()), true)}
                disabled={isGenerating}
                className="h-14 bg-transparent border border-[#222] hover:bg-white/5 text-white font-bold text-[#f4f4f5] text-xs uppercase tracking-widest transition-colors disabled:opacity-40 flex items-center justify-center gap-2 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Apenas Storyboards</span>
              </button>
            </div>

            {/* GLOBAL FEED INTEGRATED BAR */}
            <div className="mt-3">
              <div className="flex items-center justify-between text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-450 mb-1.5">
                <span>{statusBar}</span>
                <span className="text-white">{progress}%</span>
              </div>
              <div className="w-full bg-black h-1 overflow-hidden border border-[#222]">
                <motion.div
                  className="h-full bg-white"
                  initial={{ width: '0%' }}
                  animate={{ width: `${progress}%` }}
                  transition={{ ease: 'easeOut', duration: 0.2 }}
                />
              </div>
            </div>

            {/* LOG PANEL WRAPPED */}
            <LogConsole logs={logs} onClear={handleClearLogs} />
          </div>

        </section>

        {/* RIGHT DISPLAY VIEWPORT SIDE - Column size: 5 */}
        <section className="lg:col-span-5 space-y-4">
          
          <div className="bg-[#0a0a0a] border border-[#1a1a1a] p-6 lg:p-8 sticky top-24">
            <div className="flex items-center justify-between mb-4 border-b border-[#1a1a1a] pb-3">
              <div className="flex items-center gap-2 text-[10px] font-bold text-white uppercase tracking-[0.16em]">
                <Video className="w-4 h-4 text-white" />
                <span>Estúdio de Monitoração Ativa</span>
              </div>
              <div className="bg-[#111] border border-[#222] px-3 py-1 font-mono text-[9px] text-zinc-400 uppercase tracking-widest">
                {format === '16:9' ? '📺 Horizontal 16:9' : '📱 Vertical 9:16'}
              </div>
            </div>

            {/* CANVAS INTERACTIVE WRAP */}
            <div className="relative aspect-video w-full overflow-hidden bg-black border border-[#222] flex items-center justify-center shadow-2xl">
              <canvas
                ref={canvasRef}
                className="w-full h-full object-contain bg-black shadow-inner"
              />
            </div>

            {/* CONCURRENT GEN PROGRESS PREVIEW */}
            <SceneList
              scenes={scenes}
              activeIndex={activeSceneIndex}
              isGenerating={isGenerating}
              onPreviewScene={handlePreviewScene}
              onRegenerateImage={handleRegenerateSingleImage}
              onUpdateScene={handleUpdateScene}
            />

            {/* CHIPS SPECIFICATIONS */}
            <div className="flex flex-wrap gap-2 mt-4 text-[9px] font-mono uppercase tracking-wider text-zinc-500">
              <span className="bg-[#111] border border-[#222] px-2.5 py-1">✨ Gemini AI Prompted</span>
              <span className="bg-[#111] border border-[#222] px-2.5 py-1">🎛️ EQ Mixer Ativo</span>
              <span className="bg-[#111] border border-[#222] px-2.5 py-1">🎨 12 Estilos</span>
              <span className="bg-[#111] border border-[#222] px-2.5 py-1">📐 Legendas Compactas</span>
            </div>

            {/* DOWNLOAD PANEL CARD */}
            <AnimatePresence>
              {showDownloads && (
                <motion.div
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -15 }}
                  className="mt-6 p-5 bg-[#0d0d0d] border border-[#222] space-y-4"
                >
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-white" />
                    <div>
                      <h4 className="text-xs font-bold text-white uppercase tracking-[0.16em]">Sessão Concluída!</h4>
                      <p className="text-[10px] text-zinc-400 leading-normal">Os quadros e trilhas estéreo foram sintetizados em tempo de execução no navegador.</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="bg-[#050505] p-3 border border-[#222] flex flex-col items-center justify-center">
                      <span className="text-[9px] font-bold text-zinc-500 block mb-2.5 uppercase tracking-wider">Vídeo Final (.WebM)</span>
                      <button
                        onClick={() => triggerDownloadAction(videoUrl, 'video')}
                        disabled={!videoUrl}
                        className="w-full h-10 bg-white hover:bg-zinc-200 text-black font-bold text-xs uppercase tracking-widest flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Download className="w-4 h-4" />
                        <span>Baixar Vídeo</span>
                      </button>
                    </div>

                    <div className="bg-[#050505] p-3 border border-[#222] flex flex-col items-center justify-center">
                      <span className="text-[9px] font-bold text-zinc-500 block mb-2.5 uppercase tracking-wider">Trilha Gravada</span>
                      <button
                        onClick={() => triggerDownloadAction(audioUrl, 'audio')}
                        disabled={!audioUrl}
                        className="w-full h-10 bg-transparent border border-[#222] hover:bg-white/5 text-[#f4f4f5] font-bold text-xs uppercase tracking-widest flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-20 disabled:pointer-events-none"
                      >
                        <Download className="w-4 h-4" />
                        <span>Baixar Áudio</span>
                      </button>
                    </div>
                  </div>

                  <div className="bg-[#050505] p-4 border border-[#222] text-[9.5px] leading-relaxed text-zinc-400 font-mono">
                    <span className="text-[9px] font-bold text-white block mb-1 uppercase tracking-wider">🎬 Guia do CapCut / Premiere:</span>
                    <ol className="space-y-1 list-decimal list-inside">
                      <li>Importe o vídeo e o áudio gerados para sua timeline.</li>
                      <li>Sincronize no instante inicial do áudio.</li>
                      <li>Exporte em FullHD (1080p, 60fps) para suas redes sociais.</li>
                    </ol>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

          </div>

        </section>

      </main>

      {/* FIXED REC INDICATOR */}
      <AnimatePresence>
        {isRecording && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 15 }}
            className="fixed bottom-6 right-6 z-50 bg-[#0d0d0d] border border-[#222] text-white p-5 shadow-2xl flex flex-col gap-3 max-w-[280px]"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 bg-white rounded-full animate-pulse"></span>
                <span className="text-[10px] font-bold uppercase tracking-wider font-mono">Renderização Ativa</span>
              </div>
              <span className="text-[10px] font-mono font-bold bg-[#111] border border-[#222] px-2 py-0.5">{recTime}</span>
            </div>

            <div className="space-y-1.5">
              <div className="w-full bg-black h-4 overflow-hidden border border-[#222] flex items-center relative pr-2 pl-2">
                <motion.div
                  className="h-full bg-white absolute left-0"
                  animate={{ width: `${audioMeterLevel}%` }}
                  transition={{ duration: 0.1 }}
                />
                <span className="text-[8px] font-mono font-bold text-white relative z-10 mx-auto select-none">
                  NÍVEL DE CAPTAÇÃO: {audioMeterLevel}%
                </span>
              </div>
              <span className="text-[9px] font-mono text-zinc-500 block text-center leading-normal uppercase">
                {audioStatus}
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* CAPTURE WIZARD OVERLAY MODAL */}
      <AnimatePresence>
        {showWizard && (
          <div className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-[#0a0a0a] border border-[#222] max-w-lg w-full p-6 space-y-6"
            >
              <div className="text-center space-y-2">
                <div className="w-12 h-12 bg-[#111] border border-[#222] text-white rounded-full flex items-center justify-center mx-auto">
                  <Mic className="w-5 h-5 text-white animate-pulse" />
                </div>
                <h3 className="text-sm font-bold text-white uppercase tracking-[0.16em]">Preparo para Gravação de Áudio</h3>
                <p className="text-[11px] text-zinc-400">Escolha abaixo o método de captura no navegador para seu projeto:</p>
              </div>

              <div className="space-y-3">
                <div className="p-4 bg-red-950/20 border-l border-red-500 text-zinc-350 text-xs leading-relaxed space-y-1">
                  <div className="font-bold flex items-center gap-1.5 text-red-400 uppercase text-[9px] tracking-wider">
                    <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
                    <span>Importante: Captura Inteligente</span>
                  </div>
                  <p>O som do Pica-Pau roda direto no navegador. Para gravar a narração e o áudio mixado, o aplicativo capturará via microfone. Certifique-se de <strong>aumentar o som de suas caixas acústicas</strong>!</p>
                </div>

                <div className="p-3 bg-[#0d0d0d] border border-[#222] text-[10px] leading-relaxed text-zinc-400 font-mono uppercase tracking-wide">
                  <strong>Requisitos:</strong>
                  <ul className="list-disc list-inside mt-1 space-y-1 text-zinc-500">
                    <li>Permitir microfone na caixa de diálogo.</li>
                    <li>Sugerimos silêncio durante o processo.</li>
                  </ul>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => handleWizardAcceptStream('microphone')}
                  className="h-12 bg-white text-black hover:bg-zinc-200 font-bold text-xs uppercase tracking-widest flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Mic className="w-4 h-4" />
                  <span>Gravar Microfone</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleWizardAcceptStream('music-only')}
                  className="h-12 bg-transparent border border-[#222] hover:bg-white/5 text-[#d4d4d8] font-bold text-xs uppercase tracking-widest flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Music className="w-4 h-4" />
                  <span>Apenas Mixagem</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
