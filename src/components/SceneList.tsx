import React from 'react';
import { Scene } from '../types';
import { RefreshCw, Play, AlertCircle, CheckCircle, Image as ImageIcon } from 'lucide-react';

interface SceneListProps {
  scenes: Scene[];
  activeIndex: number;
  isGenerating: boolean;
  onPreviewScene: (index: number) => void;
  onRegenerateImage: (index: number) => void;
  onUpdateScene?: (index: number, updatedFields: Partial<Scene>) => void;
}

export const SceneList: React.FC<SceneListProps> = ({
  scenes,
  activeIndex,
  isGenerating,
  onPreviewScene,
  onRegenerateImage,
  onUpdateScene
}) => {
  if (scenes.length === 0) return null;

  return (
    <div className="mt-6 p-5 bg-[#050505] border border-[#222]">
      <div className="flex items-center justify-between border-b border-[#222] pb-3 mb-4">
        <div className="flex items-center gap-2 text-[10px] font-bold text-white uppercase tracking-[0.16em]">
          <ImageIcon className="w-4 h-4 text-white" />
          <span>Storyboards Planejados ({scenes.length} Cenas)</span>
        </div>
        <span className="text-[9px] text-zinc-500 font-mono tracking-wide uppercase">Editar e Reconfigurar</span>
      </div>

      <div className="space-y-3.5 max-h-[420px] overflow-y-auto pr-1">
        {scenes.map((scene, i) => {
          const isActive = activeIndex === i;
          
          return (
            <div
              key={i}
              onClick={() => !isGenerating && onPreviewScene(i)}
              className={`p-3.5 border transition-all cursor-pointer flex gap-3.5 flex-col md:flex-row ${
                isActive
                  ? 'bg-white/5 border-white/30 text-white shadow-xl'
                  : 'bg-[#0d0d0d] border-[#222] hover:border-zinc-700 hover:bg-[#121212] opacity-85 hover:opacity-100'
              }`}
            >
              {/* Image thumbnail placeholder or image */}
              <div className="w-24 aspect-video overflow-hidden bg-black border border-[#222] shrink-0 relative flex items-center justify-center self-start">
                {scene.imageUrl ? (
                  <img
                    src={scene.imageUrl}
                    alt={`Cena ${i + 1}`}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      (e.target as HTMLElement).style.display = 'none';
                    }}
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center text-[10px] text-zinc-650 gap-1 p-1">
                    <span className="w-3.5 h-3.5 border-2 border-zinc-700 border-t-transparent rounded-full animate-spin"></span>
                  </div>
                )}
                <div className="absolute top-1 left-1 px-1.5 py-0.5 rounded-none text-[8px] font-bold bg-black/85 text-white border border-white/10 font-mono">
                  #{i + 1}
                </div>
              </div>

              {/* Text metadata / Inline editing */}
              <div className="flex-1 min-w-0 flex flex-col justify-between gap-2" onClick={(e) => e.stopPropagation()}>
                <div className="space-y-2">
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[8px] text-zinc-500 uppercase font-mono tracking-wider">Transcrição / Narração (Português):</span>
                    <input
                      type="text"
                      value={scene.text}
                      onChange={(e) => onUpdateScene?.(i, { text: e.target.value })}
                      placeholder="Transcrição da cena..."
                      className="text-xs font-normal bg-black/60 border border-[#222] focus:border-zinc-500 hover:border-zinc-800 px-2 py-1 text-zinc-200 rounded-none w-full font-sans focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[8px] text-zinc-500 uppercase font-mono tracking-wider">Prompt Visual (Imagem - Inglês):</span>
                    <input
                      type="text"
                      value={scene.visualPrompt}
                      onChange={(e) => onUpdateScene?.(i, { visualPrompt: e.target.value })}
                      placeholder="Prompt de ilustração (Inglês)..."
                      className="text-[10px] bg-black/60 border border-[#222] focus:border-zinc-500 hover:border-zinc-800 px-2 py-1 text-zinc-300 font-mono rounded-none w-full focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between mt-1 pt-1 border-t border-white/5">
                  <span className="text-[9px] text-zinc-400 font-mono tracking-wide uppercase">
                    trans: {scene.transitionType} · zoom: {scene.kenBurnsMode === 0 ? 'In' : scene.kenBurnsMode === 1 ? 'Out' : scene.kenBurnsMode === 2 ? 'L' : 'R'}
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => onRegenerateImage(i)}
                      disabled={isGenerating}
                      title="Gerar nova imagem para esta cena usando as descrições editadas"
                      className="p-1 px-2.5 bg-[#151515] hover:bg-white border border-[#222] hover:text-black hover:border-white text-zinc-400 text-[10px] font-bold transition-all disabled:opacity-35 disabled:pointer-events-none flex items-center gap-1.5"
                    >
                      <RefreshCw className="w-2.5 h-2.5" />
                      <span>Gerar Imagem</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
export default SceneList;
