import { useEffect, useRef } from "react";

export default function CadenceNetwork({ opacity = 1 }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let animationId = null;
    let lastTime = performance.now();
    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    let nodes = [];
    let edges = [];
    let pulses = [];
    let ripples = [];

    const buildGraph = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Evenly distributed jittered grid so top, middle, and bottom have equal density
      const isMobile = width < 768;
      const cols = isMobile ? 5 : 9;
      const rows = isMobile ? 6 : 6;
      const cellW = width / cols;
      const cellH = height / rows;
      const maxDist = isMobile ? 175 : 230;

      nodes = [];
      let idx = 0;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const baseX = (c + 0.15 + Math.random() * 0.7) * cellW;
          const baseY = (r + 0.15 + Math.random() * 0.7) * cellH;
          nodes.push({
            id: idx++,
            baseX,
            baseY,
            x: baseX,
            y: baseY,
            vx: (Math.random() - 0.5) * 9,
            vy: (Math.random() - 0.5) * 9,
            radius: 1.9 + Math.random() * 1.2,
            blink: 0,
            neighbors: [],
          });
        }
      }

      edges = [];
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const dx = nodes[i].baseX - nodes[j].baseX;
          const dy = nodes[i].baseY - nodes[j].baseY;
          const dist = Math.hypot(dx, dy);
          if (dist < maxDist) {
            edges.push({ a: i, b: j, dist });
            nodes[i].neighbors.push(j);
            nodes[j].neighbors.push(i);
          }
        }
      }

      pulses = [];
      ripples = [];
    };

    const spawnPulse = (fromIdx = null) => {
      const validNodes = nodes.filter((n) => n.neighbors.length > 0);
      if (validNodes.length === 0) return;

      const origin =
        fromIdx !== null && nodes[fromIdx]
          ? nodes[fromIdx]
          : validNodes[Math.floor(Math.random() * validNodes.length)];

      if (origin.neighbors.length === 0) return;
      const targetIdx =
        origin.neighbors[Math.floor(Math.random() * origin.neighbors.length)];

      pulses.push({
        from: origin.id,
        to: targetIdx,
        t: 0,
        durationMs: 1000 + Math.random() * 1000, // 1.0s to 2.0s per transmission
      });
    };

    const renderFrame = (now) => {
      const dtMs = Math.min(now - lastTime, 50);
      const dtSec = dtMs / 1000;
      lastTime = now;

      ctx.clearRect(0, 0, width, height);

      const scrollY = window.scrollY || 0;
      const spanY = height + 40;

      // Update node positions with smooth slow parallax
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        if (!prefersReducedMotion) {
          n.baseX += n.vx * dtSec;
          n.baseY += n.vy * dtSec;
          if (n.baseX < -20) n.baseX = width + 20;
          if (n.baseX > width + 20) n.baseX = -20;
          if (n.baseY < -20) n.baseY = height + 20;
          if (n.baseY > height + 20) n.baseY = -20;
        }
        n.x = n.baseX;
        const parallaxFactor = 0.16 + (i % 3) * 0.06;
        n.y =
          ((((n.baseY - scrollY * parallaxFactor + 20) % spanY) + spanY) %
            spanY) -
          20;

        if (n.blink > 0) {
          n.blink = Math.max(0, n.blink - 1.4 * dtSec);
        }
      }

      // Draw edges evenly across the whole viewport
      for (let i = 0; i < edges.length; i++) {
        const e = edges[i];
        const a = nodes[e.a];
        const b = nodes[e.b];
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        if (dist > 250) continue;

        const alpha = (1 - dist / 250) * 0.2;
        ctx.strokeStyle = `rgba(148, 163, 184, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }

      // Maintain steady pulse population
      if (!prefersReducedMotion) {
        const desiredPulses = 9;
        if (pulses.length < desiredPulses && Math.random() < 3.5 * dtSec) {
          spawnPulse();
        }
      }

      // Update & draw travelling pulses
      for (let i = pulses.length - 1; i >= 0; i--) {
        const p = pulses[i];
        p.t += dtMs / p.durationMs;

        const fromNode = nodes[p.from];
        const toNode = nodes[p.to];

        if (Math.hypot(fromNode.x - toNode.x, fromNode.y - toNode.y) > 280) {
          pulses.splice(i, 1);
          continue;
        }

        if (p.t >= 1) {
          toNode.blink = 1.0;
          ripples.push({
            x: toNode.x,
            y: toNode.y,
            radius: toNode.radius + 2,
            alpha: 0.85,
          });
          pulses.splice(i, 1);

          if (Math.random() < 0.55 && pulses.length < 13) {
            spawnPulse(toNode.id);
          }
          continue;
        }

        const px = fromNode.x + (toNode.x - fromNode.x) * p.t;
        const py = fromNode.y + (toNode.y - fromNode.y) * p.t;

        ctx.strokeStyle = "rgba(245, 158, 11, 0.36)";
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(fromNode.x, fromNode.y);
        ctx.lineTo(px, py);
        ctx.stroke();

        ctx.fillStyle = "#fbbf24";
        ctx.beginPath();
        ctx.arc(px, py, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw landing ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i];
        r.radius += 34 * dtSec;
        r.alpha -= 1.15 * dtSec;
        if (r.alpha <= 0) {
          ripples.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = `rgba(245, 158, 11, ${r.alpha.toFixed(3)})`;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Draw nodes
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        if (n.blink > 0.02) {
          ctx.fillStyle = `rgba(245, 158, 11, ${(n.blink * 0.4).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(n.x, n.y, n.radius + 7 * n.blink, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = `rgba(254, 243, 199, ${(0.5 + n.blink * 0.5).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(n.x, n.y, n.radius + 1.4 * n.blink, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = "rgba(148, 163, 184, 0.48)";
          ctx.beginPath();
          ctx.arc(n.x, n.y, n.radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (!prefersReducedMotion) {
        animationId = window.requestAnimationFrame(renderFrame);
      }
    };

    buildGraph();
    lastTime = performance.now();
    renderFrame(lastTime);

    window.addEventListener("resize", buildGraph);

    return () => {
      if (animationId) window.cancelAnimationFrame(animationId);
      window.removeEventListener("resize", buildGraph);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="cad-network-canvas"
      style={{ opacity }}
      aria-hidden="true"
    />
  );
}
