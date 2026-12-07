import React, { useEffect, useState } from 'react';

interface ConfettiBurstProps {
  trigger: number;
}

const COLORS = ['#6366f1', '#f59e0b', '#10b981', '#ec4899', '#3b82f6', '#8b5cf6'];

export const ConfettiBurst: React.FC<ConfettiBurstProps> = ({ trigger }) => {
  const [particles, setParticles] = useState<
    Array<{ id: number; left: number; delay: number; color: string; size: number; rotate: number }>
  >([]);

  useEffect(() => {
    if (trigger <= 0) return;
    const batch = Array.from({ length: 32 }, (_, i) => ({
      id: Date.now() + i,
      left: 10 + Math.random() * 80,
      delay: Math.random() * 0.25,
      color: COLORS[i % COLORS.length],
      size: 6 + Math.floor(Math.random() * 6),
      rotate: Math.floor(Math.random() * 360),
    }));
    setParticles(batch);
    const timer = setTimeout(() => setParticles([]), 2200);
    return () => clearTimeout(timer);
  }, [trigger]);

  if (particles.length === 0) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-50 overflow-hidden"
    >
      {particles.map((p) => (
        <span
          key={p.id}
          style={{
            left: `${p.left}%`,
            top: '-16px',
            width: `${p.size}px`,
            height: `${p.size * 1.4}px`,
            backgroundColor: p.color,
            transform: `rotate(${p.rotate}deg)`,
            animation: `confetti-fall 1.9s cubic-bezier(0.25, 0.46, 0.45, 0.94) ${p.delay}s forwards`,
          }}
          className="absolute rounded-xs opacity-90"
        />
      ))}
      <style>{`
        @keyframes confetti-fall {
          0% { transform: translateY(0) rotate(0deg); opacity: 1; }
          100% { transform: translateY(100vh) rotate(540deg); opacity: 0; }
        }
      `}</style>
    </div>
  );
};
