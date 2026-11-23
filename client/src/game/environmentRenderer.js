// Procedural Cosmic Environment & Advanced VFX Engine
// Renders dynamic nebulae, planetary bodies, asteroid belts, shockwaves & floating combat text

export class EnvironmentRenderer {
  constructor(width, height) {
    this.width = width;
    this.height = height;

    // Star layers
    this.stars = [];
    this.initStars();

    // Nebulae clusters
    this.nebulae = [];
    this.initNebulae();

    // Celestial bodies (planets drifting in deep background)
    this.planets = [];
    this.initPlanets();

    // Drifting Asteroids
    this.asteroids = [];
    this.initAsteroids();

    // Floating Combat Text
    this.floatingTexts = [];

    // Screen Shake
    this.shakeIntensity = 0;
    this.shakeDecay = 8.0;
  }

  initStars() {
    this.stars = [];
    // Layer 1: Distant faint dust stars (120 count)
    for (let i = 0; i < 120; i++) {
      this.stars.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        size: Math.random() * 1.5 + 0.5,
        speed: Math.random() * 25 + 15,
        baseAlpha: Math.random() * 0.5 + 0.2,
        twinkleSpeed: Math.random() * 3 + 1,
        color: Math.random() < 0.2 ? '#93c5fd' : (Math.random() < 0.2 ? '#c084fc' : '#ffffff')
      });
    }

    // Layer 2: Medium fast combat stars (40 count)
    for (let i = 0; i < 40; i++) {
      this.stars.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        size: Math.random() * 2.5 + 1.2,
        speed: Math.random() * 70 + 45,
        baseAlpha: Math.random() * 0.6 + 0.4,
        twinkleSpeed: Math.random() * 5 + 2,
        color: Math.random() < 0.3 ? '#67e8f9' : '#ffffff'
      });
    }

    // Layer 3: High-speed hyperspace streaks (15 count)
    for (let i = 0; i < 15; i++) {
      this.stars.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        size: Math.random() * 2 + 1,
        speed: Math.random() * 180 + 120,
        baseAlpha: 0.8,
        isStreak: true,
        streakLength: Math.random() * 18 + 8,
        color: '#00f0ff'
      });
    }
  }

  initNebulae() {
    this.nebulae = [
      {
        x: this.width * 0.25,
        y: this.height * 0.2,
        radius: 220,
        color: '#4338ca', // Deep Indigo
        speed: 8
      },
      {
        x: this.width * 0.8,
        y: this.height * 0.65,
        radius: 260,
        color: '#701a75', // Cosmic Violet/Fuchsia
        speed: 12
      },
      {
        x: this.width * 0.4,
        y: this.height * 1.1,
        radius: 240,
        color: '#0e7490', // Deep Cyan/Teal
        speed: 10
      }
    ];
  }

  initPlanets() {
    this.planets = [
      {
        type: 'gas_giant',
        x: this.width * 0.82,
        y: -120,
        radius: 75,
        speed: 4,
        baseColor: '#0369a1',
        hasRing: true
      },
      {
        type: 'cratered_moon',
        x: this.width * 0.18,
        y: this.height * 0.4,
        radius: 42,
        speed: 3,
        baseColor: '#64748b',
        hasRing: false
      }
    ];
  }

  initAsteroids() {
    this.asteroids = [];
    const count = 7;
    for (let i = 0; i < count; i++) {
      this.asteroids.push(this.createAsteroid(Math.random() * this.height));
    }
  }

  createAsteroid(startY = -60) {
    const size = Math.random() * 24 + 14;
    const vertexCount = Math.floor(Math.random() * 4) + 7;
    const vertices = [];

    for (let v = 0; v < vertexCount; v++) {
      const angle = (Math.PI * 2 / vertexCount) * v;
      const r = size * (0.75 + Math.random() * 0.35);
      vertices.push({ x: Math.cos(angle) * r, y: Math.sin(angle) * r });
    }

    return {
      x: Math.random() * (this.width - 40) + 20,
      y: startY,
      size,
      speed: Math.random() * 35 + 25,
      rotation: Math.random() * Math.PI * 2,
      rotationSpeed: (Math.random() - 0.5) * 1.5,
      vertices,
      color: Math.random() < 0.5 ? '#334155' : '#1e293b',
      craterX: (Math.random() - 0.5) * (size * 0.5),
      craterY: (Math.random() - 0.5) * (size * 0.5),
      craterR: size * 0.25
    };
  }

  triggerScreenShake(intensity = 8) {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
  }

  addFloatingText(text, x, y, color = '#facc15', size = 16) {
    this.floatingTexts.push({
      text,
      x,
      y,
      vx: (Math.random() - 0.5) * 20,
      vy: -55,
      color,
      size,
      alpha: 1.0,
      life: 0.9
    });
  }

  update(dt, speedMultiplier = 1.0) {
    // 1. Stars update
    this.stars.forEach(s => {
      s.y += s.speed * speedMultiplier * dt;
      if (s.y > this.height + 20) {
        s.y = -10;
        s.x = Math.random() * this.width;
      }
    });

    // 2. Nebulae update
    this.nebulae.forEach(n => {
      n.y += n.speed * speedMultiplier * dt;
      if (n.y - n.radius > this.height) {
        n.y = -n.radius;
        n.x = Math.random() * this.width;
      }
    });

    // 3. Planets update
    this.planets.forEach(p => {
      p.y += p.speed * speedMultiplier * dt;
      if (p.y - p.radius > this.height + 200) {
        p.y = -p.radius - 150;
        p.x = Math.random() * (this.width - 100) + 50;
      }
    });

    // 4. Asteroids update
    this.asteroids.forEach(a => {
      a.y += a.speed * speedMultiplier * dt;
      a.rotation += a.rotationSpeed * dt;
      if (a.y - a.size > this.height + 60) {
        Object.assign(a, this.createAsteroid(-60));
      }
    });

    // 5. Floating text update
    const activeTexts = [];
    this.floatingTexts.forEach(ft => {
      ft.x += ft.vx * dt;
      ft.y += ft.vy * dt;
      ft.life -= dt;
      ft.alpha = Math.max(0, ft.life / 0.9);
      if (ft.life > 0) activeTexts.push(ft);
    });
    this.floatingTexts = activeTexts;

    // 6. Shake decay
    if (this.shakeIntensity > 0) {
      this.shakeIntensity = Math.max(0, this.shakeIntensity - this.shakeDecay * dt);
    }
  }

  applyScreenShake(ctx) {
    if (this.shakeIntensity > 0) {
      const ox = (Math.random() - 0.5) * this.shakeIntensity * 2;
      const oy = (Math.random() - 0.5) * this.shakeIntensity * 2;
      ctx.translate(ox, oy);
    }
  }

  renderBackground(ctx, time) {
    // Deep Space Radial Background
    const bgGrad = ctx.createRadialGradient(
      this.width / 2, this.height * 0.4, 50,
      this.width / 2, this.height * 0.5, this.height
    );
    bgGrad.addColorStop(0, '#0c1222');
    bgGrad.addColorStop(0.5, '#070a14');
    bgGrad.addColorStop(1, '#020308');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, this.width, this.height);

    // 1. Nebulae Glow
    this.nebulae.forEach(n => {
      ctx.save();
      const nGrad = ctx.createRadialGradient(n.x, n.y, 10, n.x, n.y, n.radius);
      nGrad.addColorStop(0, n.color);
      nGrad.addColorStop(0.5, 'rgba(15, 23, 42, 0.15)');
      nGrad.addColorStop(1, 'rgba(2, 6, 23, 0)');
      ctx.globalAlpha = 0.22;
      ctx.fillStyle = nGrad;
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // 2. Planets
    this.planets.forEach(p => {
      this.renderPlanet(ctx, p, time);
    });

    // 3. Starfield with Twinkle
    this.stars.forEach(s => {
      ctx.save();
      if (s.isStreak) {
        ctx.strokeStyle = s.color;
        ctx.lineWidth = s.size;
        ctx.globalAlpha = s.baseAlpha;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x, s.y - s.streakLength);
        ctx.stroke();
      } else {
        const twinkle = s.baseAlpha + Math.sin(time * s.twinkleSpeed) * 0.25;
        ctx.fillStyle = s.color;
        ctx.globalAlpha = Math.max(0.1, Math.min(1.0, twinkle));
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    });

    // 4. Asteroids
    this.asteroids.forEach(a => {
      this.renderAsteroid(ctx, a);
    });
  }

  renderPlanet(ctx, p, time) {
    ctx.save();
    ctx.translate(p.x, p.y);

    if (p.type === 'gas_giant') {
      // Atmospheric outer glow
      const glowGrad = ctx.createRadialGradient(0, 0, p.radius * 0.8, 0, 0, p.radius * 1.35);
      glowGrad.addColorStop(0, 'rgba(56, 189, 248, 0.3)');
      glowGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = glowGrad;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius * 1.35, 0, Math.PI * 2);
      ctx.fill();

      // Planet Sphere with Gas Striations
      ctx.beginPath();
      ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
      const planetGrad = ctx.createLinearGradient(-p.radius, -p.radius, p.radius, p.radius);
      planetGrad.addColorStop(0, '#38bdf8');
      planetGrad.addColorStop(0.3, '#0284c7');
      planetGrad.addColorStop(0.6, '#0f172a');
      planetGrad.addColorStop(1, '#020617');
      ctx.fillStyle = planetGrad;
      ctx.fill();

      // Planetary Ring System
      if (p.hasRing) {
        ctx.save();
        ctx.rotate(-0.35);
        ctx.beginPath();
        ctx.ellipse(0, 0, p.radius * 1.8, p.radius * 0.38, 0, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.35)';
        ctx.lineWidth = 14;
        ctx.stroke();

        ctx.strokeStyle = 'rgba(14, 165, 233, 0.5)';
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.restore();
      }
    } else {
      // Cratered Moon
      ctx.beginPath();
      ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
      const moonGrad = ctx.createRadialGradient(-p.radius * 0.3, -p.radius * 0.3, 5, 0, 0, p.radius);
      moonGrad.addColorStop(0, '#94a3b8');
      moonGrad.addColorStop(0.7, '#334155');
      moonGrad.addColorStop(1, '#0f172a');
      ctx.fillStyle = moonGrad;
      ctx.fill();

      // Moon craters
      ctx.fillStyle = 'rgba(15, 23, 42, 0.4)';
      [-12, 10, -5].forEach((cx, idx) => {
        const cy = [-8, 6, 14][idx];
        const cr = [8, 12, 6][idx];
        ctx.beginPath();
        ctx.arc(cx, cy, cr, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    ctx.restore();
  }

  renderAsteroid(ctx, a) {
    ctx.save();
    ctx.translate(a.x, a.y);
    ctx.rotate(a.rotation);

    // Rock Polygon
    ctx.beginPath();
    a.vertices.forEach((v, idx) => {
      if (idx === 0) ctx.moveTo(v.x, v.y);
      else ctx.lineTo(v.x, v.y);
    });
    ctx.closePath();

    const rockGrad = ctx.createLinearGradient(-a.size, -a.size, a.size, a.size);
    rockGrad.addColorStop(0, '#475569');
    rockGrad.addColorStop(0.6, a.color);
    rockGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = rockGrad;
    ctx.fill();

    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Crater pit
    ctx.fillStyle = 'rgba(15, 23, 42, 0.6)';
    ctx.beginPath();
    ctx.arc(a.craterX, a.craterY, a.craterR, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  renderFloatingText(ctx) {
    ctx.save();
    this.floatingTexts.forEach(ft => {
      ctx.font = `bold ${ft.size}px 'Orbitron', monospace`;
      ctx.fillStyle = ft.color;
      ctx.shadowColor = ft.color;
      ctx.shadowBlur = 10;
      ctx.globalAlpha = ft.alpha;
      ctx.textAlign = 'center';
      ctx.fillText(ft.text, ft.x, ft.y);
    });
    ctx.restore();
  }
}
