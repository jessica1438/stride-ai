"use client";

import { useEffect, useState } from "react";

const COLORS = ["#4ADE80", "#FB923C", "#3B82F6", "#A855F7", "#EF4444", "#FBBF24"];

interface Particle {
  id: number;
  x: number;
  color: string;
  delay: number;
  size: number;
}

export function Confetti({ show, onDone }: { show: boolean; onDone?: () => void }) {
  const [particles, setParticles] = useState<Particle[]>([]);

  useEffect(() => {
    if (show) {
      const newParticles = Array.from({ length: 30 }, (_, i) => ({
        id: i,
        x: Math.random() * 100,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        delay: Math.random() * 0.5,
        size: 4 + Math.random() * 6,
      }));
      setParticles(newParticles);

      const timer = setTimeout(() => {
        setParticles([]);
        onDone?.();
      }, 2500);

      return () => clearTimeout(timer);
    }
  }, [show, onDone]);

  if (particles.length === 0) return null;

  return (
    <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
      {particles.map((p) => (
        <div
          key={p.id}
          className="absolute top-0"
          style={{
            left: `${p.x}%`,
            width: p.size,
            height: p.size,
            backgroundColor: p.color,
            borderRadius: Math.random() > 0.5 ? "50%" : "2px",
            animation: `confetti-fall ${1.5 + Math.random()}s ease-in ${p.delay}s forwards`,
          }}
        />
      ))}
    </div>
  );
}
