import React, { useEffect, useRef } from 'react';
import { LogEntry } from '../types';
import { Terminal, ShieldCheck, PlayCircle, Minimize2 } from 'lucide-react';

interface LogConsoleProps {
  logs: LogEntry[];
  onClear: () => void;
}

export const LogConsole: React.FC<LogConsoleProps> = ({ logs, onClear }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [logs]);

  return (
    <div className="mt-4 bg-[#050505] border border-[#222] p-4 flex flex-col h-44">
      <div className="flex items-center justify-between border-b border-[#222] pb-2 mb-2">
        <div className="flex items-center gap-2 text-[10px] font-bold text-zinc-400 uppercase tracking-[0.16em] font-mono">
          <Terminal className="w-3.5 h-3.5 text-white" />
          <span>Console de Monitoramento</span>
        </div>
        <button
          onClick={onClear}
          className="text-[9px] text-zinc-500 hover:text-white font-mono transition-colors px-2 py-0.5 border border-[#222] bg-zinc-950 hover:bg-[#121212]"
        >
          Limpar
        </button>
      </div>

      <div
        ref={containerRef}
        className="flex-1 overflow-y-auto font-mono text-[10px] leading-relaxed space-y-1.5 pr-1"
      >
        {logs.length === 0 ? (
          <div className="text-zinc-600 text-center py-8 font-light uppercase tracking-wider text-[9px]">
            Nenhuma atividade registrada no momento.
          </div>
        ) : (
          logs.map((log) => {
            const colors = {
              info: 'text-zinc-400',
              ok: 'text-white font-medium',
              warn: 'text-amber-500 font-medium',
              err: 'text-rose-500 font-bold'
            };

            const prefix = {
              info: '·',
              ok: '✓',
              warn: '!',
              err: '✕'
            };

            return (
              <div key={log.id} className={`${colors[log.type]} transition-all flex items-start gap-1`}>
                <span className="text-zinc-600 shrink-0 select-none">[{log.time}]</span>
                <span className="shrink-0 select-none font-bold">{prefix[log.type]}</span>
                <span className="break-all whitespace-pre-wrap">{log.text}</span>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
export default LogConsole;
