import React from 'react';
import { Sparkles, Settings2 } from 'lucide-react';

interface AIPanelProps {
  aiAction: string;
  setAiAction: (v: string) => void;
  aiStatus: string;
  isProcessing: boolean;
  onApplyAI: () => void;
}

export const AIPanel: React.FC<AIPanelProps> = ({
  aiAction,
  setAiAction,
  aiStatus,
  isProcessing,
  onApplyAI
}) => {
  return (
    <div className="bg-[#050505] border border-[#222] p-4 mt-4">
      <div className="flex items-center gap-2 text-[10px] font-bold text-zinc-400 mb-2.5 uppercase tracking-[0.16em]">
        <Sparkles className="w-3.5 h-3.5 text-white animate-pulse" />
        <span>Assistente de Roteiro Integrado com Gemini AI</span>
      </div>
      
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="flex-1">
          <select
            value={aiAction}
            onChange={(e) => setAiAction(e.target.value)}
            disabled={isProcessing}
            className="w-full h-10 px-3 border border-[#222] bg-[#0d0d0d] text-[#d4d4d8] text-xs focus:outline-none focus:border-white/20 outline-none transition-all cursor-pointer"
          >
            <option value="expand" className="bg-[#0c0c0c]">✍️ Expandir texto original com detalhes imersivos</option>
            <option value="summarize" className="bg-[#0c0c0c]">📝 Resumir texto original objetivamente</option>
            <option value="dramatic" className="bg-[#0c0c0c]">🎭 Tornar roteiro altamente dramático</option>
            <option value="funny" className="bg-[#0c0c0c]">😂 Adicionar toque humorístico e engraçado</option>
            <option value="kids" className="bg-[#0c0c0c]">👶 Adaptar para linguagem infantil e lúdica</option>
            <option value="youtube" className="bg-[#0c0c0c]">📺 Formato Dinâmico (YouTube Shorts / TikTok)</option>
          </select>
        </div>
        
        <button
          onClick={onApplyAI}
          disabled={isProcessing}
          className="h-10 px-5 shrink-0 bg-white text-black hover:bg-zinc-200 font-bold text-xs uppercase tracking-widest transition-colors active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-1.5"
        >
          {isProcessing ? (
            <>
              <span className="w-3.5 h-3.5 border-2 border-black border-t-transparent rounded-full animate-spin"></span>
              <span>Sintetizando...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-3.5 h-3.5 fill-current" />
              <span>Aplicar Gemini</span>
            </>
          )}
        </button>
      </div>

      <div className="mt-2 text-[10px] text-zinc-500 font-mono flex items-center gap-1.5">
        <span className="inline-block w-1.5 h-1.5 rounded-full bg-zinc-600 animate-pulse"></span>
        <span>{aiStatus}</span>
      </div>
    </div>
  );
};
export default AIPanel;
