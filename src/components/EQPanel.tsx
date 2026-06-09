import React from 'react';
import { SlidersHorizontal, Volume2, Shield } from 'lucide-react';

interface EQPanelProps {
  eqBass: number;
  setEqBass: (v: number) => void;
  eqMid: number;
  setEqMid: (v: number) => void;
  eqTreble: number;
  setEqTreble: (v: number) => void;
  noiseReduction: number;
  setNoiseReduction: (v: number) => void;
  compressor: number;
  setCompressor: (v: number) => void;
  volVoice: number;
  setVolVoice: (v: number) => void;
  volMusic: number;
  setVolMusic: (v: number) => void;
  volSfx: number;
  setVolSfx: (v: number) => void;
}

export const EQPanel: React.FC<EQPanelProps> = ({
  eqBass,
  setEqBass,
  eqMid,
  setEqMid,
  eqTreble,
  setEqTreble,
  noiseReduction,
  setNoiseReduction,
  compressor,
  setCompressor,
  volVoice,
  setVolVoice,
  volMusic,
  setVolMusic,
  volSfx,
  setVolSfx
}) => {
  return (
    <div className="bg-[#050505] border border-[#222] p-5 mt-4">
      <div className="flex items-center gap-2 text-[10px] font-bold text-white mb-4 uppercase tracking-[0.16em]">
        <SlidersHorizontal className="w-4 h-4 text-white" />
        <span>Equalização de Áudio Geral (Processamento em Tempo Real)</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
        {/* Equalizer bands */}
        <div className="bg-[#0d0d0d] p-3 border border-[#222]">
          <div className="flex justify-between text-[10px] uppercase tracking-wider text-zinc-400 mb-1">
            <span>Graves (Bass)</span>
            <span className="font-mono text-white">{eqBass > 0 ? `+${eqBass}` : eqBass} dB</span>
          </div>
          <input
            type="range"
            min="-10"
            max="10"
            value={eqBass}
            onChange={(e) => setEqBass(parseInt(e.target.value))}
            className="w-full accent-white cursor-pointer bg-[#222] h-[2px] appearance-none"
          />
        </div>

        <div className="bg-[#0d0d0d] p-3 border border-[#222]">
          <div className="flex justify-between text-[10px] uppercase tracking-wider text-zinc-400 mb-1">
            <span>Médios (Mids)</span>
            <span className="font-mono text-white">{eqMid > 0 ? `+${eqMid}` : eqMid} dB</span>
          </div>
          <input
            type="range"
            min="-10"
            max="10"
            value={eqMid}
            onChange={(e) => setEqMid(parseInt(e.target.value))}
            className="w-full accent-white cursor-pointer bg-[#222] h-[2px] appearance-none"
          />
        </div>

        <div className="bg-[#0d0d0d] p-3 border border-[#222]">
          <div className="flex justify-between text-[10px] uppercase tracking-wider text-zinc-400 mb-1">
            <span>Agudos (Treble)</span>
            <span className="font-mono text-white">{eqTreble > 0 ? `+${eqTreble}` : eqTreble} dB</span>
          </div>
          <input
            type="range"
            min="-10"
            max="10"
            value={eqTreble}
            onChange={(e) => setEqTreble(parseInt(e.target.value))}
            className="w-full accent-white cursor-pointer bg-[#222] h-[2px] appearance-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-[#1a1a1a] pt-4 mb-4">
        <div>
          <div className="flex justify-between text-[10px] uppercase tracking-wider text-zinc-400 mb-1">
            <span>Redução de Ruído</span>
            <span className="font-mono text-white">{noiseReduction}%</span>
          </div>
          <input
            type="range"
            min="0"
            max="100"
            value={noiseReduction}
            onChange={(e) => setNoiseReduction(parseInt(e.target.value))}
            className="w-full accent-white cursor-pointer bg-[#222] h-[2px] appearance-none"
          />
        </div>

        <div>
          <div className="flex justify-between text-[10px] uppercase tracking-wider text-zinc-400 mb-1">
            <span>Compressor (Voz)</span>
            <span className="font-mono text-white">{compressor}%</span>
          </div>
          <input
            type="range"
            min="0"
            max="100"
            value={compressor}
            onChange={(e) => setCompressor(parseInt(e.target.value))}
            className="w-full accent-white cursor-pointer bg-[#222] h-[2px] appearance-none"
          />
        </div>
      </div>

      <div className="border-t border-[#1a1a1a] pt-4">
        <div className="flex items-center gap-1.5 text-[10px] font-bold text-zinc-400 mb-2 uppercase tracking-wider">
          <Volume2 className="w-3.5 h-3.5 text-white" />
          <span>Filtro de Amortecimento de Volumes Dinâmicos</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-[#0d0d0d] p-2.5 border border-[#222]">
            <div className="flex justify-between text-[9px] uppercase tracking-wider text-zinc-500 mb-1">
              <span>Voz e Narração</span>
              <span className="font-mono font-bold text-white">{volVoice}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="150"
              value={volVoice}
              onChange={(e) => setVolVoice(parseInt(e.target.value))}
              className="w-full accent-white cursor-pointer bg-[#222] h-[2px] appearance-none"
            />
          </div>

          <div className="bg-[#0d0d0d] p-2.5 border border-[#222]">
            <div className="flex justify-between text-[9px] uppercase tracking-wider text-zinc-500 mb-1">
              <span>Trilha Sonora</span>
              <span className="font-mono font-bold text-white">{volMusic}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              value={volMusic}
              onChange={(e) => setVolMusic(parseInt(e.target.value))}
              className="w-full accent-white cursor-pointer bg-[#222] h-[2px] appearance-none"
            />
          </div>

          <div className="bg-[#0d0d0d] p-2.5 border border-[#222]">
            <div className="flex justify-between text-[9px] uppercase tracking-wider text-zinc-500 mb-1">
              <span>Efeitos Ambientais</span>
              <span className="font-mono font-bold text-white">{volSfx}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              value={volSfx}
              onChange={(e) => setVolSfx(parseInt(e.target.value))}
              className="w-full accent-white cursor-pointer bg-[#222] h-[2px] appearance-none"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
export default EQPanel;
