import { useEffect, useState } from 'react';
import { Play, Pause, RotateCcw, Clock, Coffee, Sparkles } from 'lucide-react';

type TimerMode = 'focus' | 'shortBreak' | 'longBreak';

interface PomodoroTimerProps {
  compact?: boolean;
}

export function PomodoroTimer({ compact = false }: PomodoroTimerProps) {
  const [mode, setMode] = useState<TimerMode>('focus');
  const [timeLeft, setTimeLeft] = useState<number>(25 * 60);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [completedPomodoros, setCompletedPomodoros] = useState<number>(() => {
    try {
      const saved = window.localStorage.getItem('dilse-pomodoro-count');
      return saved ? parseInt(saved, 10) : 0;
    } catch {
      return 0;
    }
  });

  const durations: Record<TimerMode, number> = {
    focus: 25 * 60,
    shortBreak: 5 * 60,
    longBreak: 15 * 60,
  };

  useEffect(() => {
    let timer: NodeJS.Timeout | null = null;
    if (isRunning && timeLeft > 0) {
      timer = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (timeLeft === 0 && isRunning) {
      setIsRunning(false);
      if (mode === 'focus') {
        const updated = completedPomodoros + 1;
        setCompletedPomodoros(updated);
        try {
          window.localStorage.setItem('dilse-pomodoro-count', updated.toString());
        } catch {}
      }
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [isRunning, timeLeft, mode, completedPomodoros]);

  const handleSwitchMode = (newMode: TimerMode) => {
    setMode(newMode);
    setIsRunning(false);
    setTimeLeft(durations[newMode]);
  };

  const handleTogglePlay = () => {
    setIsRunning(!isRunning);
  };

  const handleReset = () => {
    setIsRunning(false);
    setTimeLeft(durations[mode]);
  };

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const formattedTime = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

  const progressPercent = ((durations[mode] - timeLeft) / durations[mode]) * 100;

  return (
    <div className={`bg-white border border-[#DCE1DA] p-4 md:p-5 shadow-sm space-y-4 ${compact ? 'max-w-md mx-auto' : ''}`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-[#0D3B26]" aria-hidden="true" />
          <h3 className="font-display text-sm font-semibold text-[#0D3B26]">
            Pomodoro Study Timer
          </h3>
        </div>
        <span className="font-mono text-xs text-[#A67B1B] bg-[#F2F4F0] px-2 py-0.5 rounded">
          {completedPomodoros} completed today
        </span>
      </div>

      {/* Mode Switcher */}
      <div className="grid grid-cols-3 gap-1 bg-[#F2F4F0] p-1">
        <button
          type="button"
          onClick={() => handleSwitchMode('focus')}
          className={`py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
            mode === 'focus' ? 'bg-[#0D3B26] text-white shadow-xs' : 'text-[#4A5952] hover:text-[#111614]'
          }`}
        >
          Focus (25m)
        </button>
        <button
          type="button"
          onClick={() => handleSwitchMode('shortBreak')}
          className={`py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
            mode === 'shortBreak' ? 'bg-[#0D3B26] text-white shadow-xs' : 'text-[#4A5952] hover:text-[#111614]'
          }`}
        >
          Short Break (5m)
        </button>
        <button
          type="button"
          onClick={() => handleSwitchMode('longBreak')}
          className={`py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
            mode === 'longBreak' ? 'bg-[#0D3B26] text-white shadow-xs' : 'text-[#4A5952] hover:text-[#111614]'
          }`}
        >
          Long Break (15m)
        </button>
      </div>

      {/* Timer Display & Progress Bar */}
      <div className="text-center py-4 space-y-3 bg-[#FAFAF7] border border-[#DCE1DA]">
        <p className="font-mono text-4xl md:text-5xl font-bold text-[#0D3B26] tracking-tight tabular-nums">
          {formattedTime}
        </p>
        <div className="w-3/4 mx-auto h-1.5 bg-[#DCE1DA] overflow-hidden">
          <div className="h-full bg-[#C99A2E] transition-all duration-1000" style={{ width: `${progressPercent}%` }} />
        </div>
        <p className="text-xs text-[#4A5952] capitalize">
          {mode === 'focus' ? 'Focused study interval' : mode === 'shortBreak' ? 'Quick rest & stretch' : 'Extended break'}
        </p>
      </div>

      {/* Controls */}
      <div className="flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={handleTogglePlay}
          className={`flex-1 py-2.5 px-4 text-xs font-semibold text-white flex items-center justify-center gap-2 transition-colors cursor-pointer ${
            isRunning ? 'bg-[#C99A2E] hover:bg-[#A67B1B]' : 'bg-[#0D3B26] hover:bg-[#082618]'
          }`}
        >
          {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          {isRunning ? 'Pause Timer' : 'Start Focus'}
        </button>
        <button
          type="button"
          onClick={handleReset}
          title="Reset timer"
          className="p-2.5 border border-[#DCE1DA] text-[#4A5952] hover:text-[#111614] hover:bg-[#F2F4F0] transition-colors cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
