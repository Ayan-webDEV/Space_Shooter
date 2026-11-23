// Procedural Sci-Fi Warship & Enemy Renderer (High-Detail Vector Engine)
// Renders premium, futuristic combat spacecraft with layered armor, glowing conduits,
// animated plasma thrusters, cockpit canopies, and directional weapon mounts.

/**
 * Draw a futuristic warship onto any 2D canvas context.
 * Used for both real-time 60fps in-game rendering and interactive hangar ship previews.
 */
export function drawWarship(ctx, shipType = 'interceptor', options = {}) {
  const {
    x = 0,
    y = 0,
    scale = 1.0,
    bankAngle = 0, // Tilt angle in radians for banking into turns
    engineThrust = 1.0, // Multiplier for engine plume length
    isFiring = false,
    shieldActive = false,
    shieldAlpha = 0.5,
    healthPct = 1.0,
    time = performance.now() / 1000,
    primaryColor = '#00f0ff',
    accentColor = '#38bdf8',
    engineColor = '#0284c7'
  } = options;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(bankAngle);
  ctx.scale(scale, scale);

  // Bank angle lateral perspective compression
  const bankSkew = Math.cos(bankAngle);

  // 1. Deflector Shield Aura (if active or charged)
  if (shieldActive) {
    drawHexShield(ctx, 46, primaryColor, shieldAlpha, time);
  }

  // 2. Animated Plasma Thruster Plumes
  drawEngineExhaust(ctx, shipType, engineColor, engineThrust, time, bankSkew);

  // 3. Render Class-Specific Warship Hull
  switch (shipType) {
    case 'striker':
      drawValkyrieStriker(ctx, primaryColor, accentColor, engineColor, isFiring, time, bankSkew);
      break;
    case 'guardian':
      drawAegisGuardian(ctx, primaryColor, accentColor, engineColor, isFiring, time, bankSkew);
      break;
    case 'support':
      drawChronosSupport(ctx, primaryColor, accentColor, engineColor, isFiring, time, bankSkew);
      break;
    case 'experimental':
      drawQuantumPhantom(ctx, primaryColor, accentColor, engineColor, isFiring, time, bankSkew);
      break;
    case 'interceptor':
    default:
      drawAeroInterceptor(ctx, primaryColor, accentColor, engineColor, isFiring, time, bankSkew);
      break;
  }

  // 4. Muzzle Flash when firing
  if (isFiring) {
    drawMuzzleFlashes(ctx, shipType, primaryColor, time);
  }

  // 5. Critical Damage Smoke & Electric Sparks (if hull < 40%)
  if (healthPct < 0.4) {
    drawDamageEffects(ctx, healthPct, time);
  }

  ctx.restore();
}

// =============================================================================
// SHIP CLASS 1: AERO INTERCEPTOR (Balanced Fighter)
// Sleek forward-swept delta with dual canards, stealth intakes & twin wingtip cannons
// =============================================================================
function drawAeroInterceptor(ctx, primary, accent, engine, isFiring, time, bankSkew) {
  // Wing Underlayer / Kinetic Radiators
  ctx.save();
  ctx.fillStyle = '#0f172a';
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -32);
  ctx.lineTo(34 * bankSkew, 24);
  ctx.lineTo(22 * bankSkew, 28);
  ctx.lineTo(0, 18);
  ctx.lineTo(-22 * bankSkew, 28);
  ctx.lineTo(-34 * bankSkew, 24);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Forward Canard Blades
  ctx.save();
  ctx.fillStyle = '#1e293b';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, -22);
  ctx.lineTo(16 * bankSkew, -12);
  ctx.lineTo(6 * bankSkew, -6);
  ctx.lineTo(0, -10);
  ctx.lineTo(-6 * bankSkew, -6);
  ctx.lineTo(-16 * bankSkew, -12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Main Delta Wings & Weapon Pods
  ctx.save();
  const grad = ctx.createLinearGradient(-30, 0, 30, 0);
  grad.addColorStop(0, '#0f172a');
  grad.addColorStop(0.3, '#1e293b');
  grad.addColorStop(0.5, '#334155');
  grad.addColorStop(0.7, '#1e293b');
  grad.addColorStop(1, '#0f172a');

  ctx.fillStyle = grad;
  ctx.strokeStyle = primary;
  ctx.lineWidth = 2;
  ctx.shadowColor = primary;
  ctx.shadowBlur = 8;

  ctx.beginPath();
  ctx.moveTo(0, -36); // Needle Nose
  ctx.lineTo(12 * bankSkew, -18); // Nose flare
  ctx.lineTo(32 * bankSkew, 16); // Wingtip Leading edge
  ctx.lineTo(34 * bankSkew, 28); // Wingtip Cannon pod
  ctx.lineTo(24 * bankSkew, 26);
  ctx.lineTo(14 * bankSkew, 32); // Engine housing outer
  ctx.lineTo(8 * bankSkew, 24);
  ctx.lineTo(0, 26); // Center notch
  ctx.lineTo(-8 * bankSkew, 24);
  ctx.lineTo(-14 * bankSkew, 32);
  ctx.lineTo(-24 * bankSkew, 26);
  ctx.lineTo(-34 * bankSkew, 28);
  ctx.lineTo(-32 * bankSkew, 16);
  ctx.lineTo(-12 * bankSkew, -18);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Glowing Cybernetic Energy Conduits on Wings
  ctx.save();
  ctx.strokeStyle = primary;
  ctx.lineWidth = 1.5;
  ctx.shadowColor = primary;
  ctx.shadowBlur = 6;
  ctx.beginPath();
  // Right wing conduit
  ctx.moveTo(6 * bankSkew, -10);
  ctx.lineTo(18 * bankSkew, 4);
  ctx.lineTo(28 * bankSkew, 18);
  // Left wing conduit
  ctx.moveTo(-6 * bankSkew, -10);
  ctx.lineTo(-18 * bankSkew, 4);
  ctx.lineTo(-28 * bankSkew, 18);
  ctx.stroke();
  ctx.restore();

  // Twin Wingtip Heavy Cannon Barrels
  ctx.save();
  ctx.fillStyle = '#475569';
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1;
  // Right cannon
  ctx.fillRect((31 * bankSkew) - 2, 2, 4, 26);
  // Left cannon
  ctx.fillRect((-31 * bankSkew) - 2, 2, 4, 26);
  ctx.restore();

  // Central Armored Fuselage / Spine Ridge
  ctx.save();
  ctx.fillStyle = '#1e293b';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0, -32);
  ctx.lineTo(6 * bankSkew, -14);
  ctx.lineTo(6 * bankSkew, 14);
  ctx.lineTo(0, 20);
  ctx.lineTo(-6 * bankSkew, 14);
  ctx.lineTo(-6 * bankSkew, -14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // High-Tech Holographic Cockpit Canopy
  drawCockpit(ctx, 0, -8, 6 * bankSkew, 16, primary, '#ffffff');
}

// =============================================================================
// SHIP CLASS 2: VALKYRIE STRIKER (Heavy Burst DPS)
// Forward-raked predatory wings, dual heavy railguns, crimson stealth plating
// =============================================================================
function drawValkyrieStriker(ctx, primary, accent, engine, isFiring, time, bankSkew) {
  // Heavy Swept Wing Base
  ctx.save();
  ctx.fillStyle = '#18181b';
  ctx.strokeStyle = '#27272a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.lineTo(36 * bankSkew, -4);
  ctx.lineTo(38 * bankSkew, 28);
  ctx.lineTo(20 * bankSkew, 20);
  ctx.lineTo(0, 24);
  ctx.lineTo(-20 * bankSkew, 20);
  ctx.lineTo(-38 * bankSkew, 28);
  ctx.lineTo(-36 * bankSkew, -4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Forward Prow / Railgun Mounts
  ctx.save();
  ctx.fillStyle = '#27272a';
  ctx.strokeStyle = primary;
  ctx.lineWidth = 1.5;
  ctx.shadowColor = primary;
  ctx.shadowBlur = 10;

  // Dual Massive Forward Railguns protruding past the nose
  ctx.fillStyle = '#3f3f46';
  ctx.fillRect((14 * bankSkew) - 2, -38, 4, 46);
  ctx.fillRect((-14 * bankSkew) - 2, -38, 4, 46);

  // Main Aggressive Hull
  ctx.beginPath();
  ctx.moveTo(0, -30);
  ctx.lineTo(16 * bankSkew, -16);
  ctx.lineTo(34 * bankSkew, 2);
  ctx.lineTo(32 * bankSkew, 26);
  ctx.lineTo(16 * bankSkew, 22);
  ctx.lineTo(8 * bankSkew, 28);
  ctx.lineTo(0, 22);
  ctx.lineTo(-8 * bankSkew, 28);
  ctx.lineTo(-16 * bankSkew, 22);
  ctx.lineTo(-32 * bankSkew, 26);
  ctx.lineTo(-34 * bankSkew, 2);
  ctx.lineTo(-16 * bankSkew, -16);
  ctx.closePath();

  const grad = ctx.createLinearGradient(-35, 0, 35, 0);
  grad.addColorStop(0, '#7f1d1d');
  grad.addColorStop(0.5, '#dc2626');
  grad.addColorStop(1, '#7f1d1d');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Railgun Glowing Accents
  ctx.save();
  ctx.fillStyle = primary;
  ctx.shadowColor = primary;
  ctx.shadowBlur = 8;
  ctx.fillRect((14 * bankSkew) - 1, -36, 2, 20);
  ctx.fillRect((-14 * bankSkew) - 1, -36, 2, 20);
  ctx.restore();

  // Reinforced Titanium Cockpit Shield
  drawCockpit(ctx, 0, -4, 5 * bankSkew, 14, '#f87171', '#ffffff');
}

// =============================================================================
// SHIP CLASS 3: AEGIS GUARDIAN (Armored Tank)
// Heavy triangular fortress hull, blast shields, triple heavy engine array
// =============================================================================
function drawAegisGuardian(ctx, primary, accent, engine, isFiring, time, bankSkew) {
  // Heavy Armored Bastion Hull
  ctx.save();
  ctx.fillStyle = '#064e3b';
  ctx.strokeStyle = primary;
  ctx.lineWidth = 2.5;
  ctx.shadowColor = primary;
  ctx.shadowBlur = 12;

  ctx.beginPath();
  ctx.moveTo(0, -32); // Broad armored nose
  ctx.lineTo(18 * bankSkew, -14);
  ctx.lineTo(36 * bankSkew, 10); // Heavy shoulder
  ctx.lineTo(32 * bankSkew, 28); // Rear armored flank
  ctx.lineTo(18 * bankSkew, 24);
  ctx.lineTo(10 * bankSkew, 30);
  ctx.lineTo(0, 24);
  ctx.lineTo(-10 * bankSkew, 30);
  ctx.lineTo(-18 * bankSkew, 24);
  ctx.lineTo(-32 * bankSkew, 28);
  ctx.lineTo(-36 * bankSkew, 10);
  ctx.lineTo(-18 * bankSkew, -14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Layered Blast Plates
  ctx.save();
  ctx.fillStyle = '#0f766e';
  ctx.strokeStyle = '#14b8a6';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.lineTo(14 * bankSkew, 2);
  ctx.lineTo(8 * bankSkew, 18);
  ctx.lineTo(0, 14);
  ctx.lineTo(-8 * bankSkew, 18);
  ctx.lineTo(-14 * bankSkew, 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Deflector Emitter Bulbs on Flanks
  ctx.save();
  ctx.fillStyle = primary;
  ctx.shadowColor = primary;
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.arc(28 * bankSkew, 14, 4, 0, Math.PI * 2);
  ctx.arc(-28 * bankSkew, 14, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Heavy Armored Slit Visor Cockpit
  drawCockpit(ctx, 0, -2, 6 * bankSkew, 10, '#34d399', '#ffffff');
}

// =============================================================================
// SHIP CLASS 4: CHRONOS SUPPORT CRAFT (Tactical Utility)
// Catamaran twin-boom frame with central rotating Chrono Singularity Core
// =============================================================================
function drawChronosSupport(ctx, primary, accent, engine, isFiring, time, bankSkew) {
  // Twin Booms (Left & Right Fuselages)
  ctx.save();
  ctx.fillStyle = '#3b0764';
  ctx.strokeStyle = primary;
  ctx.lineWidth = 1.8;
  ctx.shadowColor = primary;
  ctx.shadowBlur = 10;

  // Right Boom
  ctx.beginPath();
  ctx.moveTo(20 * bankSkew, -30);
  ctx.lineTo(26 * bankSkew, -16);
  ctx.lineTo(28 * bankSkew, 26);
  ctx.lineTo(18 * bankSkew, 28);
  ctx.lineTo(14 * bankSkew, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Left Boom
  ctx.beginPath();
  ctx.moveTo(-20 * bankSkew, -30);
  ctx.lineTo(-26 * bankSkew, -16);
  ctx.lineTo(-28 * bankSkew, 26);
  ctx.lineTo(-18 * bankSkew, 28);
  ctx.lineTo(-14 * bankSkew, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Connecting Armored Wing Arch
  ctx.save();
  ctx.fillStyle = '#1e1b4b';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-16 * bankSkew, -2);
  ctx.lineTo(16 * bankSkew, -2);
  ctx.lineTo(20 * bankSkew, 14);
  ctx.lineTo(-20 * bankSkew, 14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Pulsing Chrono Singularity Core in Center
  ctx.save();
  const corePulse = Math.sin(time * 6) * 2;
  const coreGrad = ctx.createRadialGradient(0, 4, 1, 0, 4, 12 + corePulse);
  coreGrad.addColorStop(0, '#ffffff');
  coreGrad.addColorStop(0.4, '#c084fc');
  coreGrad.addColorStop(0.8, '#7e22ce');
  coreGrad.addColorStop(1, 'rgba(126, 34, 206, 0)');

  ctx.fillStyle = coreGrad;
  ctx.shadowColor = '#c084fc';
  ctx.shadowBlur = 15;
  ctx.beginPath();
  ctx.arc(0, 4, 12 + corePulse, 0, Math.PI * 2);
  ctx.fill();

  // Rotating Nanite Energy Ring around Core
  ctx.strokeStyle = '#e9d5ff';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(0, 4, 14, 5, time * 2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

// =============================================================================
// SHIP CLASS 5: QUANTUM PHANTOM X-1 (Milestone Prototype)
// Stealth forward prongs, dark antimatter hull, pulsing golden tachyon conduits
// =============================================================================
function drawQuantumPhantom(ctx, primary, accent, engine, isFiring, time, bankSkew) {
  // Stealth Carbon Composite Prow with Split Forward Prongs
  ctx.save();
  ctx.fillStyle = '#1c1917';
  ctx.strokeStyle = primary;
  ctx.lineWidth = 2;
  ctx.shadowColor = primary;
  ctx.shadowBlur = 14;

  ctx.beginPath();
  ctx.moveTo(0, -14); // Central notch
  ctx.lineTo(10 * bankSkew, -38); // Right forward spear prong
  ctx.lineTo(14 * bankSkew, -16);
  ctx.lineTo(36 * bankSkew, 12); // Swept razor wing
  ctx.lineTo(34 * bankSkew, 28);
  ctx.lineTo(20 * bankSkew, 22);
  ctx.lineTo(8 * bankSkew, 28);
  ctx.lineTo(0, 20); // Central engine
  ctx.lineTo(-8 * bankSkew, 28);
  ctx.lineTo(-20 * bankSkew, 22);
  ctx.lineTo(-34 * bankSkew, 28);
  ctx.lineTo(-36 * bankSkew, 12);
  ctx.lineTo(-14 * bankSkew, -16);
  ctx.lineTo(-10 * bankSkew, -38); // Left forward spear prong
  ctx.closePath();

  const darkGrad = ctx.createLinearGradient(-35, 0, 35, 0);
  darkGrad.addColorStop(0, '#0c0a09');
  darkGrad.addColorStop(0.5, '#292524');
  darkGrad.addColorStop(1, '#0c0a09');
  ctx.fillStyle = darkGrad;
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Golden Antimatter Circuit Web
  ctx.save();
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 1.5;
  ctx.shadowColor = '#fbbf24';
  ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.moveTo(9 * bankSkew, -34);
  ctx.lineTo(10 * bankSkew, -10);
  ctx.lineTo(26 * bankSkew, 12);
  ctx.moveTo(-9 * bankSkew, -34);
  ctx.lineTo(-10 * bankSkew, -10);
  ctx.lineTo(-26 * bankSkew, 12);
  ctx.stroke();
  ctx.restore();

  // Central Quantum Reactor Sphere
  ctx.save();
  const qPulse = Math.sin(time * 8) * 1.5;
  ctx.fillStyle = '#fef08a';
  ctx.shadowColor = '#f59e0b';
  ctx.shadowBlur = 18;
  ctx.beginPath();
  ctx.arc(0, 2, 7 + qPulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Prismatic Cockpit Visor
  drawCockpit(ctx, 0, -4, 4 * bankSkew, 10, '#fef08a', '#ffffff');
}

// =============================================================================
// SHARED PROCEDURAL COMPONENTS
// =============================================================================

/** Cockpit Canopy with metallic frame and glass shine */
function drawCockpit(ctx, cx, cy, rx, ry, glowColor, tintColor) {
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, cy, Math.abs(rx) || 4, ry, 0, 0, Math.PI * 2);
  const cGrad = ctx.createLinearGradient(cx - rx, cy - ry, cx + rx, cy + ry);
  cGrad.addColorStop(0, tintColor);
  cGrad.addColorStop(0.4, glowColor);
  cGrad.addColorStop(1, '#0f172a');
  ctx.fillStyle = cGrad;
  ctx.shadowColor = glowColor;
  ctx.shadowBlur = 10;
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Specular Reflection Glare
  ctx.beginPath();
  ctx.ellipse(cx - (rx * 0.3), cy - (ry * 0.3), Math.max(1, Math.abs(rx) * 0.4), ry * 0.3, -0.4, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.fill();
  ctx.restore();
}

/** Animated Plasma Thrusters with inner white-hot core & fluctuating flame length */
function drawEngineExhaust(ctx, shipType, engineColor, thrustMultiplier, time, bankSkew) {
  ctx.save();
  const jitter = Math.sin(time * 30) * 4;
  const flameLen = (28 + jitter) * Math.max(0.6, thrustMultiplier);

  // Engine exhaust coordinate pairs according to ship type
  let nozzles = [
    { x: -11 * bankSkew, y: 26 },
    { x: 11 * bankSkew, y: 26 }
  ];

  if (shipType === 'guardian') {
    nozzles = [
      { x: -14 * bankSkew, y: 26 },
      { x: 0, y: 28 },
      { x: 14 * bankSkew, y: 26 }
    ];
  } else if (shipType === 'chronos') {
    nozzles = [
      { x: -22 * bankSkew, y: 26 },
      { x: 22 * bankSkew, y: 26 }
    ];
  }

  nozzles.forEach(nz => {
    // Outer Plasma Halo
    ctx.beginPath();
    ctx.moveTo(nz.x - 4, nz.y);
    ctx.quadraticCurveTo(nz.x, nz.y + flameLen, nz.x, nz.y + flameLen);
    ctx.quadraticCurveTo(nz.x, nz.y + flameLen, nz.x + 4, nz.y);
    ctx.closePath();

    const outerGrad = ctx.createLinearGradient(nz.x, nz.y, nz.x, nz.y + flameLen);
    outerGrad.addColorStop(0, engineColor);
    outerGrad.addColorStop(0.7, engineColor);
    outerGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = outerGrad;
    ctx.shadowColor = engineColor;
    ctx.shadowBlur = 16;
    ctx.fill();

    // Inner White-Hot Combustion Needle
    ctx.beginPath();
    ctx.moveTo(nz.x - 2, nz.y);
    ctx.lineTo(nz.x, nz.y + (flameLen * 0.55));
    ctx.lineTo(nz.x + 2, nz.y);
    ctx.closePath();
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  });

  ctx.restore();
}

/** Hexagonal Forcefield Bubble */
function drawHexShield(ctx, radius, color, alpha, time) {
  ctx.save();
  ctx.globalAlpha = Math.min(1.0, alpha);

  // Outer Bubble Glow
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.shadowColor = color;
  ctx.shadowBlur = 16;
  ctx.stroke();

  // Subtle interior forcefield tint
  const shieldGrad = ctx.createRadialGradient(0, 0, radius * 0.4, 0, 0, radius);
  shieldGrad.addColorStop(0, 'rgba(0, 240, 255, 0)');
  shieldGrad.addColorStop(0.8, 'rgba(0, 240, 255, 0.08)');
  shieldGrad.addColorStop(1, 'rgba(0, 240, 255, 0.25)');
  ctx.fillStyle = shieldGrad;
  ctx.fill();

  // Rotating hexagonal energy lattice segments
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
  ctx.lineWidth = 1;
  const segments = 6;
  const angleStep = (Math.PI * 2) / segments;
  const rot = time * 0.8;

  ctx.beginPath();
  for (let i = 0; i < segments; i++) {
    const a1 = rot + i * angleStep;
    const a2 = rot + (i + 1) * angleStep;
    const x1 = Math.cos(a1) * (radius - 2);
    const y1 = Math.sin(a1) * (radius - 2);
    const x2 = Math.cos(a2) * (radius - 2);
    const y2 = Math.sin(a2) * (radius - 2);
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
  }
  ctx.stroke();
  ctx.restore();
}

/** Dynamic Cannon Muzzle Flares */
function drawMuzzleFlashes(ctx, shipType, primaryColor, time) {
  ctx.save();
  const flashSize = 7 + Math.random() * 4;

  const muzzles = [
    { x: -31, y: 0 },
    { x: 31, y: 0 }
  ];

  muzzles.forEach(m => {
    ctx.beginPath();
    ctx.arc(m.x, m.y, flashSize, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = primaryColor;
    ctx.shadowBlur = 18;
    ctx.fill();

    // Cross star spikes
    ctx.strokeStyle = primaryColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(m.x - (flashSize * 1.8), m.y);
    ctx.lineTo(m.x + (flashSize * 1.8), m.y);
    ctx.moveTo(m.x, m.y - (flashSize * 1.8));
    ctx.lineTo(m.x, m.y + (flashSize * 1.8));
    ctx.stroke();
  });
  ctx.restore();
}

/** Critical Smoke & Spark Effects when Hull is low */
function drawDamageEffects(ctx, healthPct, time) {
  ctx.save();
  // Smoke puff simulation
  const puff = Math.sin(time * 12);
  ctx.beginPath();
  ctx.arc(-8 + puff * 3, 10 + puff * 4, 8 + Math.abs(puff) * 4, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(71, 85, 105, 0.4)';
  ctx.fill();

  // Electric arc sparks
  if (Math.random() < 0.4) {
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-10, 4);
    ctx.lineTo(-14 + Math.random() * 8, -2 + Math.random() * 10);
    ctx.stroke();
  }
  ctx.restore();
}

// =============================================================================
// ENEMY PROCEDURAL SPACECRAFT RENDERERS
// 5 distinct high-tech combat silhouettes with animations
// =============================================================================

export function drawEnemyShip(ctx, enemy, time) {
  const { type, x, y, width, height, color, hp, maxHp } = enemy;

  ctx.save();
  ctx.translate(x, y);

  switch (type) {
    case 'scout':
      drawScoutDrone(ctx, width, height, color, time);
      break;
    case 'interceptor':
      drawInterceptorFighter(ctx, width, height, color, time);
      break;
    case 'armored_cruiser':
      drawArmoredCruiser(ctx, width, height, color, time);
      break;
    case 'gunship':
      drawAssaultGunship(ctx, width, height, color, time);
      break;
    case 'elite':
      drawEliteCruiser(ctx, width, height, color, time);
      break;
    default:
      drawScoutDrone(ctx, width, height, color, time);
      break;
  }

  // Health Bar for damaged hostiles
  if (hp < maxHp) {
    const barW = Math.max(28, width * 0.7);
    const pct = Math.max(0, hp / maxHp);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
    ctx.fillRect(-barW / 2, -(height / 2) - 10, barW, 4);

    const hpGrad = ctx.createLinearGradient(-barW / 2, 0, barW / 2, 0);
    hpGrad.addColorStop(0, '#ef4444');
    hpGrad.addColorStop(1, '#f97316');
    ctx.fillStyle = hpGrad;
    ctx.fillRect(-barW / 2, -(height / 2) - 10, barW * pct, 4);

    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 0.5;
    ctx.strokeRect(-barW / 2, -(height / 2) - 10, barW, 4);
  }

  ctx.restore();
}

/** Scout Drone: Arrowhead dart with glowing eye scanner */
function drawScoutDrone(ctx, w, h, color, time) {
  // Thruster
  ctx.fillStyle = '#38bdf8';
  ctx.shadowColor = '#38bdf8';
  ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.moveTo(-5, -h / 2);
  ctx.lineTo(0, -(h / 2) - (8 + Math.sin(time * 25) * 3));
  ctx.lineTo(5, -h / 2);
  ctx.closePath();
  ctx.fill();

  // Knife-edge dart hull
  ctx.beginPath();
  ctx.moveTo(0, h / 2); // Downward nose
  ctx.lineTo(w / 2, -(h / 3));
  ctx.lineTo(w / 4, -h / 2);
  ctx.lineTo(0, -(h / 3));
  ctx.lineTo(-w / 4, -h / 2);
  ctx.lineTo(-w / 2, -(h / 3));
  ctx.closePath();

  ctx.fillStyle = '#0f172a';
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.8;
  ctx.shadowColor = color;
  ctx.shadowBlur = 8;
  ctx.fill();
  ctx.stroke();

  // Scanning Optical Lens
  const eyeShift = Math.sin(time * 6) * 3;
  ctx.beginPath();
  ctx.arc(eyeShift, 2, 3, 0, Math.PI * 2);
  ctx.fillStyle = '#38bdf8';
  ctx.shadowColor = '#38bdf8';
  ctx.shadowBlur = 10;
  ctx.fill();
}

/** Interceptor: Aggressive forward-swept crimson attack fighter */
function drawInterceptorFighter(ctx, w, h, color, time) {
  // Dual red engine plumes
  ctx.fillStyle = '#f43f5e';
  ctx.shadowColor = '#f43f5e';
  ctx.shadowBlur = 10;
  [-w / 3, w / 3].forEach(tx => {
    ctx.beginPath();
    ctx.moveTo(tx - 3, -h / 2);
    ctx.lineTo(tx, -(h / 2) - (10 + Math.sin(time * 20) * 4));
    ctx.lineTo(tx + 3, -h / 2);
    ctx.closePath();
    ctx.fill();
  });

  // Sharp Predator Wings
  ctx.beginPath();
  ctx.moveTo(0, h / 2 + 4);
  ctx.lineTo(w / 2, -(h / 4));
  ctx.lineTo(w / 2 - 4, -h / 2);
  ctx.lineTo(0, -(h / 4));
  ctx.lineTo(-(w / 2 - 4), -h / 2);
  ctx.lineTo(-w / 2, -(h / 4));
  ctx.closePath();

  ctx.fillStyle = '#1c1917';
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.shadowColor = color;
  ctx.shadowBlur = 10;
  ctx.fill();
  ctx.stroke();

  // Dual Laser Barrels
  ctx.fillStyle = '#71717a';
  ctx.fillRect((w / 2) - 3, -4, 3, 14);
  ctx.fillRect(-(w / 2), -4, 3, 14);

  // Red Cockpit Slit
  ctx.fillStyle = '#f43f5e';
  ctx.fillRect(-3, -2, 6, 8);
}

/** Armored Cruiser: Heavy industrial gunboat with segmented blast plates */
function drawArmoredCruiser(ctx, w, h, color, time) {
  // Triple Heavy Engine Glow
  ctx.fillStyle = '#eab308';
  ctx.shadowColor = '#eab308';
  ctx.shadowBlur = 12;
  [-w / 4, 0, w / 4].forEach(tx => {
    ctx.beginPath();
    ctx.moveTo(tx - 4, -h / 2);
    ctx.lineTo(tx, -(h / 2) - 10);
    ctx.lineTo(tx + 4, -h / 2);
    ctx.fill();
  });

  // Massive Blocky Armored Hull
  ctx.beginPath();
  ctx.moveTo(0, h / 2);
  ctx.lineTo(w / 3, h / 4);
  ctx.lineTo(w / 2, -h / 4);
  ctx.lineTo(w / 2 - 4, -h / 2);
  ctx.lineTo(-(w / 2 - 4), -h / 2);
  ctx.lineTo(-w / 2, -h / 4);
  ctx.lineTo(-w / 3, h / 4);
  ctx.closePath();

  ctx.fillStyle = '#1e293b';
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.shadowColor = color;
  ctx.shadowBlur = 10;
  ctx.fill();
  ctx.stroke();

  // Heavy Blast Plate Lines
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-w / 3, 0);
  ctx.lineTo(w / 3, 0);
  ctx.moveTo(-w / 4, -h / 4);
  ctx.lineTo(w / 4, -h / 4);
  ctx.stroke();

  // Glowing Turret Nodes
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(-10, 4, 3.5, 0, Math.PI * 2);
  ctx.arc(10, 4, 3.5, 0, Math.PI * 2);
  ctx.fill();
}

/** Assault Gunship: Twin-boom catamaran with visible missile bays */
function drawAssaultGunship(ctx, w, h, color, time) {
  // Dual Boom Chassis
  ctx.fillStyle = '#2e1065';
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.shadowColor = color;
  ctx.shadowBlur = 10;

  // Right Boom
  ctx.beginPath();
  ctx.roundRect(w / 6, -h / 2, w / 3, h, 6);
  ctx.fill();
  ctx.stroke();

  // Left Boom
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w / 3, h, 6);
  ctx.fill();
  ctx.stroke();

  // Connecting Wing Bridge
  ctx.fillStyle = '#581c87';
  ctx.fillRect(-w / 4, -h / 6, w / 2, h / 3);

  // Central Pulsing Violet Plasma Core
  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, Math.PI * 2);
  ctx.fillStyle = '#c084fc';
  ctx.shadowColor = '#c084fc';
  ctx.shadowBlur = 14;
  ctx.fill();
}

/** Elite Cruiser: Imposing flagship with rotating energy barrier */
function drawEliteCruiser(ctx, w, h, color, time) {
  // Rotating Energy Ring around Cruiser
  ctx.save();
  ctx.strokeStyle = 'rgba(236, 72, 153, 0.6)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(0, 0, w * 0.7, h * 0.35, time * 3, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Main Swept Diamond Hull
  ctx.beginPath();
  ctx.moveTo(0, h / 2 + 6);
  ctx.lineTo(w / 2, 0);
  ctx.lineTo(w / 3, -h / 2);
  ctx.lineTo(-w / 3, -h / 2);
  ctx.lineTo(-w / 2, 0);
  ctx.closePath();

  ctx.fillStyle = '#1e1b4b';
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.shadowColor = color;
  ctx.shadowBlur = 14;
  ctx.fill();
  ctx.stroke();

  // Singularity Power Core
  ctx.beginPath();
  ctx.arc(0, 0, 9 + Math.sin(time * 8) * 2, 0, Math.PI * 2);
  ctx.fillStyle = '#f472b6';
  ctx.shadowColor = '#f472b6';
  ctx.shadowBlur = 18;
  ctx.fill();
}
