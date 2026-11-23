// Interactive 60fps Warship Preview Canvas for Hangar & Fleet Inspection
import React, { useRef, useEffect } from 'react';
import { drawWarship } from '../game/shipRenderer.js';

export const WarshipPreviewCanvas = ({ ship, width = 280, height = 280, scale = 1.8 }) => {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId;

    const render = () => {
      const time = performance.now() / 1000;
      ctx.clearRect(0, 0, width, height);

      // 1. Holographic Tech Grid Platform
      ctx.save();
      ctx.translate(width / 2, height * 0.78);
      ctx.scale(1, 0.35); // Perspective flattening
      ctx.beginPath();
      ctx.arc(0, 0, 95, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.2)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, 70, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.35)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Rotating blueprint degree markers
      for (let i = 0; i < 8; i++) {
        const ang = (time * 0.3) + (i * Math.PI / 4);
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * 65, Math.sin(ang) * 65);
        ctx.lineTo(Math.cos(ang) * 95, Math.sin(ang) * 95);
        ctx.strokeStyle = 'rgba(0, 240, 255, 0.4)';
        ctx.stroke();
      }
      ctx.restore();

      // 2. Warship Levitation Float & Idle Bank
      const levitateY = Math.sin(time * 2.2) * 6;
      const idleBank = Math.sin(time * 1.5) * 0.08;

      drawWarship(ctx, ship?.id || 'interceptor', {
        x: width / 2,
        y: (height / 2) + levitateY - 10,
        scale,
        bankAngle: idleBank,
        engineThrust: 1.0,
        shieldActive: true,
        shieldAlpha: 0.35,
        time,
        primaryColor: ship?.visuals?.primaryColor || '#00f0ff',
        accentColor: ship?.visuals?.accentColor || '#38bdf8',
        engineColor: ship?.visuals?.engineGlow || '#0284c7'
      });

      animId = requestAnimationFrame(render);
    };

    render();

    return () => {
      if (animId) cancelAnimationFrame(animId);
    };
  }, [ship, width, height, scale]);

  return (
    <div className="relative flex items-center justify-center">
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        className="w-[280px] h-[280px] drop-shadow-[0_0_25px_rgba(0,240,255,0.35)]"
      />
    </div>
  );
};
