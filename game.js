/* ========================================================
   GESTURE RUN — script.js
   Sections:
   1. Constants & State
   2. Camera System
   3. Pose Detection
   4. Gesture Recognition
   5. Calibration
   6. Sound System
   7. Game Engine / Physics
   8. Obstacle System
   9. Parallax Background / Rendering
   10. Collision System
   11. UI System
   12. Debug Panel
   13. Boot / Init
   ======================================================== */

// ──────────────────────────────────────────────────────────
// 1. CONSTANTS & STATE
// ──────────────────────────────────────────────────────────
const CANVAS_W = 900;
const CANVAS_H = 500;
const GROUND_Y = 390;
const LANE_COUNT = 3;
const LANE_WIDTH = 120;
const LANE_BASE_X = 160; // center of leftmost lane
const LANE_SPACING = 150;

const GRAVITY = 0.6;
const JUMP_FORCE = -14;
const SLIDE_DURATION = 600; // ms

const state = {
  phase: 'loading',  // loading | calibration | playing | gameover
  score: 0,
  highScore: parseInt(localStorage.getItem('grHighScore') || '0'),
  distance: 0,
  speed: 4,
  frameCount: 0,
  lastTime: 0,
  fps: 0,
  running: false,
  paused: false,
};

const calib = {
  step: 0,
  standingShoulderY: 0,
  standingHipY: 0,
  standingNoseX: 0,
  raiseHandsDone: false,
  squatDone: false,
  slideThreshold: 0,
  jumpThreshold: 0,
};

const player = {
  x: LANE_BASE_X,
  y: GROUND_Y,
  width: 40,
  height: 60,
  velocityY: 0,
  isGrounded: true,
  lane: 1,
  targetX: LANE_BASE_X + LANE_SPACING,
  isSliding: false,
  slideTimer: 0,
  slideHeight: 28,
  normalHeight: 60,
  animFrame: 0,
  animTimer: 0,
  invincible: false,
  invTimer: 0,
};

const obstacles = [];
const particles = [];
let gameLoopId = null;
let poseLoopId = null;

// ──────────────────────────────────────────────────────────
// 2. CAMERA SYSTEM
// ──────────────────────────────────────────────────────────
let videoStream = null;
let calibVideo = null;
let gameVideo  = null;

async function startCamera(videoEl) {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { width: 320, height: 240, facingMode: 'user' },
      audio: false,
    });
    videoEl.srcObject = stream;
    videoStream = stream;
    await new Promise(r => videoEl.onloadedmetadata = r);
    videoEl.play();
    return true;
  } catch (e) {
    console.error('Camera error', e);
    return false;
  }
}

// ──────────────────────────────────────────────────────────
// 3. POSE DETECTION
// ──────────────────────────────────────────────────────────
let detector = null;
let lastPose = null;
let poseConfidence = 0;

async function loadPoseDetector() {
  setLoadStatus('Loading MoveNet model…', 40);
  const model = poseDetection.SupportedModels.MoveNet;
  detector = await poseDetection.createDetector(model, {
    modelType: poseDetection.movenet.modelType.SINGLEPOSE_LIGHTNING,
  });
  setLoadStatus('Model ready!', 80);
}

async function detectPose(videoEl) {
  if (!detector || videoEl.readyState < 2) return null;
  try {
    const poses = await detector.estimatePoses(videoEl);
    if (poses && poses.length > 0) {
      lastPose = poses[0];
      // avg keypoint confidence
      const kps = lastPose.keypoints;
      poseConfidence = kps.reduce((s, k) => s + k.score, 0) / kps.length;
      return lastPose;
    }
  } catch (e) { /* silently fail */ }
  return null;
}

function getKeypoint(pose, name) {
  if (!pose) return null;
  return pose.keypoints.find(k => k.name === name) || null;
}

// ──────────────────────────────────────────────────────────
// 4. GESTURE RECOGNITION
// ──────────────────────────────────────────────────────────
let currentGesture = 'NONE';
let gestureHistory = [];
const GESTURE_SMOOTH = 3;

function detectGesture(pose) {
  if (!pose || !calib.standingShoulderY) return 'NONE';

  const lw  = getKeypoint(pose, 'left_wrist');
  const rw  = getKeypoint(pose, 'right_wrist');
  const ls  = getKeypoint(pose, 'left_shoulder');
  const rs  = getKeypoint(pose, 'right_shoulder');
  const lh  = getKeypoint(pose, 'left_hip');
  const rh  = getKeypoint(pose, 'right_hip');
  const nose= getKeypoint(pose, 'nose');

  if (!lw || !rw || !ls || !rs || !lh || !rh || !nose) return 'NONE';
  if (lw.score < 0.3 || rw.score < 0.3) return 'NONE';

  const shoulderMidX = (ls.x + rs.x) / 2;
  const hipMidY      = (lh.y + rh.y) / 2;

  // JUMP: both wrists above shoulders
  if (lw.y < ls.y && rw.y < rs.y) return 'JUMP';

  // SLIDE: hips significantly lower than standing calibration
  const slideThresh = calib.slideThreshold || (calib.standingHipY * 1.1);
  if (hipMidY > slideThresh) return 'SLIDE';

  // LEFT / RIGHT based on nose vs shoulder center
  const leanThresh = 30;
  if (nose.x < shoulderMidX - leanThresh) return 'LEFT';
  if (nose.x > shoulderMidX + leanThresh) return 'RIGHT';

  return 'NONE';
}

function smoothGesture(g) {
  gestureHistory.push(g);
  if (gestureHistory.length > GESTURE_SMOOTH) gestureHistory.shift();
  // majority vote
  const counts = {};
  gestureHistory.forEach(x => counts[x] = (counts[x] || 0) + 1);
  return Object.keys(counts).reduce((a, b) => counts[a] > counts[b] ? a : b);
}

function applyGesture(gesture) {
  currentGesture = gesture;

  if (state.phase !== 'playing') return;

  switch (gesture) {
    case 'JUMP':
      if (player.isGrounded) {
        player.velocityY = JUMP_FORCE;
        player.isGrounded = false;
        playSound('jump');
        spawnJumpParticles();
      }
      break;
    case 'SLIDE':
      if (player.isGrounded && !player.isSliding) {
        player.isSliding = true;
        player.slideTimer = SLIDE_DURATION;
        playSound('slide');
      }
      break;
    case 'LEFT':
      if (player.lane > 0) {
        player.lane--;
        player.targetX = LANE_BASE_X + player.lane * LANE_SPACING;
      }
      break;
    case 'RIGHT':
      if (player.lane < LANE_COUNT - 1) {
        player.lane++;
        player.targetX = LANE_BASE_X + player.lane * LANE_SPACING;
      }
      break;
  }
}

// ──────────────────────────────────────────────────────────
// 5. CALIBRATION
// ──────────────────────────────────────────────────────────
let calibCountdownTimer = null;
let calibStepActive = false;

function initCalibrationUI() {
  calibVideo = document.getElementById('calib-video');
  const calibCanvas = document.getElementById('calib-canvas');
  const calibCtx = calibCanvas.getContext('2d');
  calibCanvas.width = 320; calibCanvas.height = 240;

  const btn = document.getElementById('calib-btn');
  btn.addEventListener('click', startCalibrationSequence);

  // draw pose skeleton on calib canvas
  async function calibPoseLoop() {
    if (state.phase !== 'calibration') return;
    const pose = await detectPose(calibVideo);
    calibCtx.clearRect(0, 0, 320, 240);
    if (pose) drawSkeleton(calibCtx, pose, 320, 240);
    requestAnimationFrame(calibPoseLoop);
  }
  startCamera(calibVideo).then(ok => {
    if (ok) calibPoseLoop();
  });
}

async function startCalibrationSequence() {
  const btn = document.getElementById('calib-btn');
  btn.disabled = true;
  calib.step = 1;
  await runCalibStep1();
}

async function runCalibStep1() {
  setCalibStep('Step 1 of 3: Stand normally — hold still!');
  setDot(1, 'active');
  await countdown(3, async () => {
    const pose = await detectPose(calibVideo);
    if (!pose) { setCountdown('No pose detected, retrying…'); setTimeout(runCalibStep1, 1000); return; }
    const ls = getKeypoint(pose, 'left_shoulder');
    const rs = getKeypoint(pose, 'right_shoulder');
    const lh = getKeypoint(pose, 'left_hip');
    const rh = getKeypoint(pose, 'right_hip');
    const nose = getKeypoint(pose, 'nose');
    if (!ls || !rs || !lh || !rh || !nose) { setTimeout(runCalibStep1, 500); return; }

    calib.standingShoulderY = (ls.y + rs.y) / 2;
    calib.standingHipY      = (lh.y + rh.y) / 2;
    calib.standingNoseX     = nose.x;
    calib.slideThreshold    = calib.standingHipY * 1.12;

    setDot(1, 'done');
    setTimeout(runCalibStep2, 400);
  });
}

async function runCalibStep2() {
  calib.step = 2;
  setCalibStep('Step 2 of 3: Raise BOTH hands above your head!');
  setDot(2, 'active');
  await countdown(3, async () => {
    const pose = await detectPose(calibVideo);
    if (!pose) { setTimeout(runCalibStep2, 500); return; }
    const lw = getKeypoint(pose, 'left_wrist');
    const rw = getKeypoint(pose, 'right_wrist');
    const ls = getKeypoint(pose, 'left_shoulder');
    const rs = getKeypoint(pose, 'right_shoulder');
    if (!lw || !rw || !ls || !rs) { setTimeout(runCalibStep2, 500); return; }

    if (lw.y < ls.y && rw.y < rs.y) {
      calib.raiseHandsDone = true;
      calib.jumpThreshold  = ls.y;
      setDot(2, 'done');
      setTimeout(runCalibStep3, 400);
    } else {
      setCountdown('⚠ Raise BOTH hands higher!');
      setTimeout(runCalibStep2, 1000);
    }
  });
}

async function runCalibStep3() {
  calib.step = 3;
  setCalibStep('Step 3 of 3: Squat low — hold it!');
  setDot(3, 'active');
  await countdown(3, async () => {
    const pose = await detectPose(calibVideo);
    if (!pose) { setTimeout(runCalibStep3, 500); return; }
    const lh = getKeypoint(pose, 'left_hip');
    const rh = getKeypoint(pose, 'right_hip');
    if (!lh || !rh) { setTimeout(runCalibStep3, 500); return; }
    const hipY = (lh.y + rh.y) / 2;
    if (hipY > calib.standingHipY * 1.08) {
      calib.squatDone = true;
      calib.slideThreshold = (calib.standingHipY + hipY) / 2;
      setDot(3, 'done');
      setTimeout(startGame, 600);
    } else {
      setCountdown('⚠ Squat lower!');
      setTimeout(runCalibStep3, 1000);
    }
  });
}

function countdown(secs, onDone) {
  return new Promise(resolve => {
    let remaining = secs;
    setCountdown(`Hold still… ${remaining}`);
    const tick = setInterval(() => {
      remaining--;
      if (remaining > 0) setCountdown(`Hold still… ${remaining}`);
      else {
        clearInterval(tick);
        setCountdown('✓ Captured!');
        onDone();
        resolve();
      }
    }, 1000);
  });
}

function setCalibStep(text) { document.getElementById('calib-step-text').textContent = text; }
function setCountdown(text) { document.getElementById('calib-countdown').textContent = text; }
function setDot(n, cls) {
  const d = document.getElementById(`dot-${n}`);
  d.className = 'calib-dot ' + cls;
}

// ──────────────────────────────────────────────────────────
// 6. SOUND SYSTEM
// ──────────────────────────────────────────────────────────
const AudioCtx = window.AudioContext || window.webkitAudioContext;
let audioCtx = null;
let bgGainNode = null;

function initAudio() {
  audioCtx = new AudioCtx();
  bgGainNode = audioCtx.createGain();
  bgGainNode.gain.value = 0.18;
  bgGainNode.connect(audioCtx.destination);
  playBGM();
}

function resumeAudio() {
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
}

function playSound(type) {
  if (!audioCtx) return;
  const ctx = audioCtx;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.connect(gain); gain.connect(ctx.destination);

  switch (type) {
    case 'jump':
      osc.type = 'sine';
      osc.frequency.setValueAtTime(300, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(600, ctx.currentTime + 0.15);
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);
      osc.start(); osc.stop(ctx.currentTime + 0.2);
      break;
    case 'slide':
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(200, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(80, ctx.currentTime + 0.18);
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);
      osc.start(); osc.stop(ctx.currentTime + 0.22);
      break;
    case 'collision':
      osc.type = 'square';
      osc.frequency.setValueAtTime(120, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(40, ctx.currentTime + 0.4);
      gain.gain.setValueAtTime(0.5, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
      osc.start(); osc.stop(ctx.currentTime + 0.5);
      break;
    case 'gameover':
      [220, 180, 140, 100].forEach((f, i) => {
        const o2 = ctx.createOscillator();
        const g2 = ctx.createGain();
        o2.connect(g2); g2.connect(ctx.destination);
        o2.type = 'sawtooth';
        o2.frequency.value = f;
        g2.gain.setValueAtTime(0.3, ctx.currentTime + i * 0.15);
        g2.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.15 + 0.18);
        o2.start(ctx.currentTime + i * 0.15);
        o2.stop(ctx.currentTime + i * 0.15 + 0.2);
      });
      return;
    case 'score':
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1);
      osc.start(); osc.stop(ctx.currentTime + 0.1);
      break;
  }
}

function playBGM() {
  if (!audioCtx) return;
  const notes = [130.81, 146.83, 164.81, 174.61, 196.00, 220.00, 246.94, 261.63];
  let noteIdx = 0;
  const playNote = () => {
    if (!state.running && state.phase !== 'playing') return;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain); gain.connect(bgGainNode);
    osc.type = 'triangle';
    osc.frequency.value = notes[noteIdx % notes.length];
    gain.gain.setValueAtTime(0.7, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.3);
    osc.start(); osc.stop(audioCtx.currentTime + 0.35);
    noteIdx++;
    setTimeout(playNote, 300 + Math.random() * 200);
  };
  playNote();
}

// ──────────────────────────────────────────────────────────
// 7. GAME ENGINE / PHYSICS
// ──────────────────────────────────────────────────────────
function startGame() {
  document.getElementById('calibration-screen').classList.add('hidden');
  document.getElementById('game-screen').classList.remove('hidden');

  state.phase = 'playing';
  state.running = true;
  state.score = 0;
  state.distance = 0;
  state.speed = 4;
  state.frameCount = 0;
  state.lastTime = performance.now();

  resetPlayer();
  obstacles.length = 0;
  particles.length = 0;
  parallax.layers.forEach(l => l.x = 0);

  if (!audioCtx) initAudio();
  else { resumeAudio(); playBGM(); }

  startPoseLoop();
  requestAnimationFrame(gameLoop);
}

function resetPlayer() {
  player.lane = 1;
  player.x = LANE_BASE_X + LANE_SPACING;
  player.targetX = player.x;
  player.y = GROUND_Y;
  player.velocityY = 0;
  player.isGrounded = true;
  player.isSliding = false;
  player.slideTimer = 0;
  player.animFrame = 0;
  player.invincible = false;
  player.invTimer = 0;
}

function updatePlayer(dt) {
  // Smooth lane movement
  const dx = player.targetX - player.x;
  player.x += dx * Math.min(0.18 * dt / 16, 1);

  // Gravity & jump
  if (!player.isGrounded) {
    player.velocityY += GRAVITY * (dt / 16);
    player.y += player.velocityY * (dt / 16);
    if (player.y >= GROUND_Y) {
      player.y = GROUND_Y;
      player.velocityY = 0;
      player.isGrounded = true;
    }
  }

  // Slide timer
  if (player.isSliding) {
    player.slideTimer -= dt;
    if (player.slideTimer <= 0) {
      player.isSliding = false;
      player.slideTimer = 0;
    }
  }

  // Height interpolation for slide
  const targetH = player.isSliding ? player.slideHeight : player.normalHeight;
  player.height += (targetH - player.height) * 0.2;

  // Invincibility frames
  if (player.invincible) {
    player.invTimer -= dt;
    if (player.invTimer <= 0) player.invincible = false;
  }

  // Animate legs
  player.animTimer += dt;
  if (player.animTimer > 100) { player.animFrame = (player.animFrame + 1) % 4; player.animTimer = 0; }
}

function updateGame(dt) {
  if (!state.running) return;

  // Score & distance
  state.score += dt * 0.02 * (state.speed / 4);
  state.distance += state.speed * dt * 0.001;

  // Speed ramp
  state.speed = Math.min(4 + state.score * 0.0005, 14);

  // Score milestone sounds
  if (Math.floor(state.score) % 100 === 0 && Math.floor(state.score) > 0) {
    if (state.frameCount % 6 === 0) playSound('score');
  }

  updatePlayer(dt);
  updateObstacles(dt);
  updateParticles(dt);
  updateParallax(dt);
}

function gameLoop(timestamp) {
  if (!state.running) return;
  const dt = Math.min(timestamp - state.lastTime, 50);
  state.lastTime = timestamp;
  state.frameCount++;

  // FPS
  if (state.frameCount % 30 === 0) {
    state.fps = Math.round(1000 / dt);
    document.getElementById('ai-fps').textContent = state.fps;
    document.getElementById('dbg-fps').textContent = `FPS: ${state.fps}`;
  }

  updateGame(dt);
  renderAll();
  updateHUD();

  gameLoopId = requestAnimationFrame(gameLoop);
}

// ──────────────────────────────────────────────────────────
// 8. OBSTACLE SYSTEM
// ──────────────────────────────────────────────────────────
const OBSTACLE_TYPES = [
  {
    id: 'spikes',
    color: '#DC2626',
    glowColor: 'rgba(220,38,38,0.35)',
    w: 44, h: 30,
    groundLevel: true,
    reqGesture: 'JUMP',
    label: '▲ JUMP',
  },
  {
    id: 'barrier',
    color: '#F97316',
    glowColor: 'rgba(249,115,22,0.35)',
    w: 20, h: 70,
    groundLevel: true,
    reqGesture: 'JUMP',
    label: '⬛ JUMP',
  },
  {
    id: 'drone',
    color: '#0284C7',
    glowColor: 'rgba(2,132,199,0.35)',
    w: 40, h: 28,
    groundLevel: false,
    altitude: 100,
    reqGesture: 'SLIDE',
    label: '⬡ SLIDE',
  },
];

let nextObstacleIn = 1800;
let obstacleTimer = 0;

function spawnObstacle() {
  const type = OBSTACLE_TYPES[Math.floor(Math.random() * OBSTACLE_TYPES.length)];
  const lane = Math.floor(Math.random() * LANE_COUNT);
  const laneX = LANE_BASE_X + lane * LANE_SPACING;
  const y = type.groundLevel
    ? GROUND_Y + player.normalHeight - type.h
    : GROUND_Y - (type.altitude || 90);

  obstacles.push({
    x: CANVAS_W + 20,
    y,
    w: type.w,
    h: type.h,
    type,
    lane,
    centerX: laneX,
    active: true,
  });
}

function updateObstacles(dt) {
  obstacleTimer += dt;
  if (obstacleTimer >= nextObstacleIn) {
    obstacleTimer = 0;
    nextObstacleIn = 1000 + Math.random() * 1200 - (state.speed - 4) * 60;
    nextObstacleIn = Math.max(nextObstacleIn, 600);
    spawnObstacle();
  }

  for (let i = obstacles.length - 1; i >= 0; i--) {
    const ob = obstacles[i];
    ob.x -= state.speed * (dt / 16);
    if (ob.x + ob.w < 0) { obstacles.splice(i, 1); continue; }

    if (!player.invincible && !ob.hit && checkCollision(player, ob)) {
      ob.hit = true;
      triggerGameOver();
      return;
    }
  }
}

// ──────────────────────────────────────────────────────────
// 9. PARALLAX BACKGROUND & RENDERING
// ──────────────────────────────────────────────────────────
const gameCanvas = document.getElementById('game-canvas');
const ctx = gameCanvas.getContext('2d');

const parallax = {
  layers: [
    { speed: 0.2, elements: [] },   // sky gradient (static)
    { speed: 0.4, elements: [], x: 0 },   // mountains
    { speed: 0.7, elements: [], x: 0 },   // trees
    { speed: 1.0, elements: [], x: 0 },   // ground details
  ],
};

function initParallax() {
  // Mountains
  parallax.layers[1].elements = Array.from({ length: 6 }, (_, i) => ({
    x: i * 200,
    peakX: 80 + Math.random() * 60,
    h: 80 + Math.random() * 80,
    w: 180 + Math.random() * 60,
    color: `hsl(30, 22%, ${68 + i % 3 * 5}%)`,  // warm taupe hills
  }));

  // Trees
  parallax.layers[2].elements = Array.from({ length: 12 }, (_, i) => ({
    x: i * 90 + Math.random() * 40,
    h: 40 + Math.random() * 40,
    w: 22 + Math.random() * 12,
  }));

  // Ground stars / details
  parallax.layers[3].elements = Array.from({ length: 30 }, (_, i) => ({
    x: i * 35 + Math.random() * 20,
    size: 1 + Math.random() * 2,
  }));
}

function updateParallax(dt) {
  for (let i = 1; i < parallax.layers.length; i++) {
    parallax.layers[i].x -= parallax.layers[i].speed * state.speed * (dt / 16);
  }
}

function drawBackground() {
  // Sky gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  skyGrad.addColorStop(0, '#FDF8F3');
  skyGrad.addColorStop(0.55, '#FAF3EA');
  skyGrad.addColorStop(1, '#F5EDE0');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // Stars
  ctx.fillStyle = 'rgba(249,115,22,0.18)';
  for (let s of starField) {
    ctx.globalAlpha = 0.12 + s.b * 0.22;
    ctx.fillRect(s.x, s.y, s.size, s.size);
  }
  ctx.globalAlpha = 1;

  // Mountains
  const mLayer = parallax.layers[1];
  const mOff = ((mLayer.x % (CANVAS_W + 200)) + CANVAS_W + 200) % (CANVAS_W + 200);
  for (let i = -1; i < 3; i++) {
    for (const m of mLayer.elements) {
      const mx = m.x + mOff + i * (CANVAS_W + 200) - CANVAS_W;
      if (mx > CANVAS_W + 200 || mx + m.w < -50) continue;
      ctx.beginPath();
      ctx.moveTo(mx, GROUND_Y - 20);
      ctx.lineTo(mx + m.peakX, GROUND_Y - 20 - m.h);
      ctx.lineTo(mx + m.w, GROUND_Y - 20);
      ctx.closePath();
      ctx.fillStyle = m.color || '#E8DDD0';
      ctx.fill();
    }
  }

  // Ground
  const groundGrad = ctx.createLinearGradient(0, GROUND_Y + player.normalHeight, 0, CANVAS_H);
  groundGrad.addColorStop(0, '#D4C4B0');
  groundGrad.addColorStop(1, '#C4B09A');
  ctx.fillStyle = groundGrad;
  ctx.fillRect(0, GROUND_Y + player.normalHeight, CANVAS_W, CANVAS_H - GROUND_Y - player.normalHeight);

  // Ground line (neon)
  ctx.strokeStyle = '#F97316';
  ctx.lineWidth = 1.5;
  ctx.shadowColor = 'rgba(249,115,22,.4)';
  ctx.shadowBlur = 6;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y + player.normalHeight);
  ctx.lineTo(CANVAS_W, GROUND_Y + player.normalHeight);
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Trees
  const tLayer = parallax.layers[2];
  const tOff = ((tLayer.x % (CANVAS_W + 200)) + CANVAS_W + 200) % (CANVAS_W + 200);
  ctx.fillStyle = '#0f1c30';
  for (let i = -1; i < 3; i++) {
    for (const t of tLayer.elements) {
      const tx = t.x + tOff + i * (CANVAS_W + 200) - CANVAS_W;
      if (tx > CANVAS_W + 100 || tx + t.w < -20) continue;
      // trunk
      ctx.fillStyle = '#8B6B52';
      ctx.fillRect(tx + t.w / 2 - 3, GROUND_Y + player.normalHeight - 20, 6, 20);
      // foliage triangle
      ctx.beginPath();
      ctx.moveTo(tx + t.w / 2, GROUND_Y + player.normalHeight - 20 - t.h);
      ctx.lineTo(tx, GROUND_Y + player.normalHeight - 20);
      ctx.lineTo(tx + t.w, GROUND_Y + player.normalHeight - 20);
      ctx.closePath();
      ctx.fillStyle = '#7A9E7E';
      ctx.fill();
    }
  }

  // Lane lines
  for (let l = 0; l < LANE_COUNT; l++) {
    const lx = LANE_BASE_X + l * LANE_SPACING;
    ctx.strokeStyle = 'rgba(249,115,22,0.12)';
    ctx.lineWidth = 1;
    ctx.setLineDash([10, 20]);
    ctx.beginPath();
    ctx.moveTo(lx, GROUND_Y - 20);
    ctx.lineTo(lx, GROUND_Y + player.normalHeight);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

// Static starfield
const starField = Array.from({ length: 80 }, () => ({
  x: Math.random() * CANVAS_W,
  y: Math.random() * (GROUND_Y - 20),
  size: Math.random() < 0.3 ? 2 : 1,
  b: Math.random(),
}));

function drawPlayer() {
  const px = player.x - player.width / 2;
  const py = player.y;
  const pw = player.width;
  const ph = player.height;

  // Invincibility flicker
  if (player.invincible && Math.floor(Date.now() / 80) % 2 === 0) return;

  ctx.save();
  ctx.translate(px + pw / 2, py + ph);

  if (player.isSliding) {
    // Sliding pose
    ctx.translate(0, -ph / 2);
    // body
    ctx.fillStyle = '#F97316';
    ctx.shadowColor = 'rgba(249,115,22,.5)';
    ctx.shadowBlur = 12;
    ctx.fillRect(-pw / 2, -ph / 2, pw, ph);
    // visor
    ctx.fillStyle = '#7A3B10';
    ctx.fillRect(-pw / 2 + 5, -ph / 2 + 5, pw - 10, ph * 0.35);
    ctx.shadowBlur = 0;
  } else {
    ctx.translate(0, 0);
    const legOffset = [0, 6, 0, -6][player.animFrame];

    // shadow
    ctx.fillStyle = 'rgba(196,91,18,0.15)';
    ctx.ellipse(0, 2, pw * 0.4, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // legs
    ctx.fillStyle = '#C2590C';
    ctx.shadowColor = 'rgba(249,115,22,.4)'; ctx.shadowBlur = 4;
    ctx.fillRect(-pw / 2 + 2, -20, pw / 2 - 3, 20 + legOffset);
    ctx.fillRect(2, -20, pw / 2 - 3, 20 - legOffset);

    // body
    ctx.fillStyle = '#F97316';
    ctx.shadowBlur = 10;
    ctx.fillRect(-pw / 2, -ph + 20, pw, ph - 20);

    // visor helmet
    ctx.fillStyle = '#5C2E00';
    ctx.shadowBlur = 0;
    ctx.fillRect(-pw / 2 + 4, -ph + 22, pw - 8, (ph - 20) * 0.45);

    // visor glow
    ctx.fillStyle = 'rgba(255,200,100,0.55)';
    ctx.fillRect(-pw / 2 + 6, -ph + 24, pw - 12, (ph - 20) * 0.38);

    // arms
    ctx.fillStyle = '#EA6C0A';
    const armSwing = Math.sin(player.animFrame * Math.PI / 2) * 8;
    ctx.fillRect(-pw / 2 - 6, -ph + 28 + armSwing, 7, 18);
    ctx.fillRect(pw / 2 - 1, -ph + 28 - armSwing, 7, 18);
  }
  ctx.restore();
}

function drawObstacles() {
  for (const ob of obstacles) {
    const { x, y, w, h, type } = ob;
    ctx.save();
    ctx.shadowColor = type.glowColor;
    ctx.shadowBlur = 18;

    if (type.id === 'spikes') {
      // Draw spikes
      ctx.fillStyle = type.color;
      const numSpikes = Math.floor(w / 11);
      for (let i = 0; i < numSpikes; i++) {
        ctx.beginPath();
        ctx.moveTo(x + i * 11, y + h);
        ctx.lineTo(x + i * 11 + 5.5, y);
        ctx.lineTo(x + i * 11 + 11, y + h);
        ctx.closePath();
        ctx.fill();
      }
      // base
      ctx.fillStyle = '#C2590C';
      ctx.fillRect(x, y + h - 5, w, 5);
    } else if (type.id === 'barrier') {
      ctx.fillStyle = type.color;
      ctx.fillRect(x, y, w, h);
      // stripes
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      for (let s = 0; s < h; s += 14) ctx.fillRect(x, y + s, w, 7);
      // top warning light
      ctx.fillStyle = '#fff';
      ctx.shadowColor = '#ff9c00';
      ctx.shadowBlur = 20;
      ctx.beginPath();
      ctx.arc(x + w / 2, y + 5, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (type.id === 'drone') {
      // drone body
      ctx.fillStyle = type.color;
      ctx.fillRect(x + w * 0.2, y + h * 0.25, w * 0.6, h * 0.5);
      // propellers
      ctx.fillStyle = 'rgba(2,132,199,0.45)';
      const propSpin = (Date.now() / 80) % (Math.PI * 2);
      [-1, 1].forEach(side => {
        ctx.save();
        ctx.translate(x + (side === -1 ? w * 0.2 : w * 0.8), y + h * 0.25);
        ctx.rotate(propSpin * side);
        ctx.fillRect(-12, -2, 24, 4);
        ctx.restore();
      });
      // center light
      ctx.fillStyle = '#F97316';
      ctx.shadowColor = 'rgba(249,115,22,.6)';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(x + w / 2, y + h / 2, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // gesture hint label
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.font = '500 11px DM Mono, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(type.label, x + w / 2, y - 6);
    ctx.restore();
  }
}

function drawParticles() {
  for (const p of particles) {
    ctx.save();
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = p.color;
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function renderAll() {
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  drawBackground();
  drawObstacles();
  drawPlayer();
  drawParticles();
}

// ──────────────────────────────────────────────────────────
// PARTICLES
// ──────────────────────────────────────────────────────────
function spawnJumpParticles() {
  for (let i = 0; i < 10; i++) {
    particles.push({
      x: player.x + (Math.random() - 0.5) * 30,
      y: player.y + player.height,
      vx: (Math.random() - 0.5) * 3,
      vy: Math.random() * -3,
      alpha: 1,
      size: 2 + Math.random() * 3,
      color: '#F97316',
    });
  }
}

function spawnCollisionParticles(cx, cy) {
  for (let i = 0; i < 20; i++) {
    const angle = (Math.PI * 2 * i) / 20;
    particles.push({
      x: cx, y: cy,
      vx: Math.cos(angle) * (2 + Math.random() * 4),
      vy: Math.sin(angle) * (2 + Math.random() * 4),
      alpha: 1,
      size: 2 + Math.random() * 4,
      color: ['#F97316', '#C2590C', '#FFF3E8'][Math.floor(Math.random() * 3)],
    });
  }
}

function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx * (dt / 16);
    p.y += p.vy * (dt / 16);
    p.vy += 0.1 * (dt / 16);
    p.alpha -= 0.025 * (dt / 16);
    if (p.alpha <= 0) particles.splice(i, 1);
  }
}

// ──────────────────────────────────────────────────────────
// 10. COLLISION SYSTEM
// ──────────────────────────────────────────────────────────
function checkCollision(p, ob) {
  const px = p.x - p.width / 2;
  const py = p.y;
  const pw = p.width - 8;
  const ph = p.height - 4;

  return (
    px + pw > ob.x + 4 &&
    px < ob.x + ob.w - 4 &&
    py + ph > ob.y + 4 &&
    py < ob.y + ob.h - 4
  );
}

function triggerGameOver() {
  state.running = false;
  state.phase = 'gameover';

  const finalScore = Math.floor(state.score);
  const isNewBest  = finalScore > state.highScore;
  if (isNewBest) {
    state.highScore = finalScore;
    localStorage.setItem('grHighScore', state.highScore);
  }

  // ── ARIA PLATFORM INTEGRATION ─────────────────────────
  // Estimate session seconds from distance / speed
  const sessionSecs = Math.max(1, Math.round(state.distance / Math.max(state.speed * 0.001, 0.001)));
  const kcal        = Math.max(1, Math.round(6 * 70 * sessionSecs / 3600));
  const dodgeCount  = Math.floor(state.frameCount / 120); // rough dodge count
  const level       = Math.max(1, Math.floor(1 + (state.speed - 4) / 1.2));

  try {
    window.parent.postMessage({
      type:        'ARIA_GAME_SCORE',
      score:       finalScore,
      bestScore:   state.highScore,
      kcal,
      sessionSecs,
      dodgeCount,
      level,
      isNewBest,
    }, '*');
  } catch(e) {}
  // ──────────────────────────────────────────────────────

  spawnCollisionParticles(player.x, player.y + player.height / 2);
  playSound('collision');
  setTimeout(() => playSound('gameover'), 300);

  setTimeout(() => showGameOver(finalScore, state.highScore), 600);
}

// ──────────────────────────────────────────────────────────
// 11. UI SYSTEM
// ──────────────────────────────────────────────────────────
function updateHUD() {
  document.getElementById('hud-score').textContent = Math.floor(state.score);
  document.getElementById('hud-best').textContent = state.highScore;
  document.getElementById('hud-dist').textContent = Math.floor(state.distance) + 'm';
  document.getElementById('gesture-indicator').textContent = currentGesture || '—';

  document.getElementById('ai-gesture').textContent = currentGesture;
  document.getElementById('ai-conf').textContent = (poseConfidence * 100).toFixed(0) + '%';
}

function showGameOver(score, best) {
  document.getElementById('go-score').textContent = score;
  document.getElementById('go-best').textContent = best;
  document.getElementById('gameover-overlay').classList.remove('hidden');
}

function hideGameOver() {
  document.getElementById('gameover-overlay').classList.add('hidden');
}

function restartGame() {
  hideGameOver();
  startGame();
}

// ──────────────────────────────────────────────────────────
// 12. DEBUG PANEL
// ──────────────────────────────────────────────────────────
let debugVisible = false;
function toggleDebug() {
  debugVisible = !debugVisible;
  const panel = document.getElementById('debug-panel');
  panel.classList.toggle('visible', debugVisible);
}

function updateDebug(pose) {
  if (!debugVisible) return;
  const lw = getKeypoint(pose, 'left_wrist');
  const rw = getKeypoint(pose, 'right_wrist');
  const ls = getKeypoint(pose, 'left_shoulder');
  const lh = getKeypoint(pose, 'left_hip');
  const nose = getKeypoint(pose, 'nose');

  document.getElementById('dbg-wrist-l').textContent = lw ? `L.Wrist: (${lw.x.toFixed(0)},${lw.y.toFixed(0)})` : 'L.Wrist: —';
  document.getElementById('dbg-wrist-r').textContent = rw ? `R.Wrist: (${rw.x.toFixed(0)},${rw.y.toFixed(0)})` : 'R.Wrist: —';
  document.getElementById('dbg-shoulder').textContent = ls ? `Shoulder H: ${ls.y.toFixed(0)}` : 'Shoulder H: —';
  document.getElementById('dbg-hip').textContent = lh ? `Hip H: ${lh.y.toFixed(0)}` : 'Hip H: —';
  document.getElementById('dbg-nose').textContent = nose ? `Nose X: ${nose.x.toFixed(0)}` : 'Nose X: —';
  document.getElementById('dbg-gesture').textContent = `Gesture: ${currentGesture}`;
}

// ──────────────────────────────────────────────────────────
// POSE SKELETON RENDERER (used in both calibration & AI panel)
// ──────────────────────────────────────────────────────────
const SKELETON_CONNECTIONS = [
  ['left_shoulder','right_shoulder'],
  ['left_shoulder','left_elbow'], ['left_elbow','left_wrist'],
  ['right_shoulder','right_elbow'], ['right_elbow','right_wrist'],
  ['left_shoulder','left_hip'], ['right_shoulder','right_hip'],
  ['left_hip','right_hip'],
  ['left_hip','left_knee'], ['right_hip','right_knee'],
  ['left_knee','left_ankle'], ['right_knee','right_ankle'],
  ['left_shoulder','nose'], ['right_shoulder','nose'],
];

function drawSkeleton(targetCtx, pose, w, h) {
  if (!pose) return;
  const kps = pose.keypoints;
  const map = {};
  kps.forEach(k => map[k.name] = k);

  // Scale from video coords (320x240) to canvas coords
  const scaleX = w / 320;
  const scaleY = h / 240;

  // Mirror for front-facing camera
  const sx = kp => (320 - kp.x) * scaleX;
  const sy = kp => kp.y * scaleY;

  targetCtx.save();
  targetCtx.strokeStyle = '#F97316';
  targetCtx.lineWidth = 1.5;
  targetCtx.shadowColor = 'rgba(249,115,22,.5)';
  targetCtx.shadowBlur = 5;

  for (const [a, b] of SKELETON_CONNECTIONS) {
    const ka = map[a], kb = map[b];
    if (!ka || !kb || ka.score < 0.3 || kb.score < 0.3) continue;
    targetCtx.beginPath();
    targetCtx.moveTo(sx(ka), sy(ka));
    targetCtx.lineTo(sx(kb), sy(kb));
    targetCtx.stroke();
  }

  targetCtx.fillStyle = '#F97316';
  targetCtx.shadowColor = 'rgba(249,115,22,.6)';
  for (const kp of kps) {
    if (kp.score < 0.3) continue;
    targetCtx.beginPath();
    targetCtx.arc(sx(kp), sy(kp), 3, 0, Math.PI * 2);
    targetCtx.fill();
  }
  targetCtx.restore();
}

// ──────────────────────────────────────────────────────────
// POSE LOOP FOR GAME (async, separate from game loop)
// ──────────────────────────────────────────────────────────
const poseCanvas = document.getElementById('pose-canvas');
const poseCtx = poseCanvas.getContext('2d');
poseCanvas.width = 160;
poseCanvas.height = 120;

function startPoseLoop() {
  gameVideo = document.getElementById('game-video');
  // Reuse stream from calibration if possible
  if (videoStream) {
    gameVideo.srcObject = videoStream;
    gameVideo.play();
  }

  async function poseLoop() {
    if (state.phase === 'gameover' || state.phase === 'loading') return;

    const pose = await detectPose(gameVideo);
    if (pose) {
      const rawGesture = detectGesture(pose);
      const smoothed   = smoothGesture(rawGesture);
      applyGesture(smoothed);

      // Draw skeleton on AI panel
      poseCtx.clearRect(0, 0, 160, 120);
      drawSkeleton(poseCtx, pose, 160, 120);

      updateDebug(pose);
    }

    requestAnimationFrame(poseLoop);
  }

  poseLoop();
}

// ──────────────────────────────────────────────────────────
// 13. BOOT / INIT
// ──────────────────────────────────────────────────────────
function setLoadStatus(text, pct) {
  document.getElementById('loading-status').textContent = text;
  document.getElementById('loading-bar').style.width = pct + '%';
}

async function boot() {
  setLoadStatus('Initializing TensorFlow.js…', 10);
  await tf.ready();

  setLoadStatus('Loading pose model…', 30);
  await loadPoseDetector();

  setLoadStatus('Setting up camera…', 70);
  // Camera setup happens in calibration

  setLoadStatus('Ready!', 100);
  await sleep(500);

  // Switch to calibration
  document.getElementById('loading-screen').classList.add('hidden');
  document.getElementById('calibration-screen').classList.remove('hidden');
  state.phase = 'calibration';
  initCalibrationUI();

  // Input handlers (always active)
  document.addEventListener('keydown', e => {
    if (e.key === 'r' || e.key === 'R') {
      if (state.phase === 'gameover') restartGame();
    }
    if (e.key === '`') toggleDebug();
    // Keyboard fallback controls
    if (state.phase === 'playing') {
      if (e.key === 'ArrowUp' || e.key === ' ') applyGesture('JUMP');
      if (e.key === 'ArrowDown') applyGesture('SLIDE');
      if (e.key === 'ArrowLeft') applyGesture('LEFT');
      if (e.key === 'ArrowRight') applyGesture('RIGHT');
    }
  });

  document.getElementById('go-restart-btn').addEventListener('click', restartGame);
  document.getElementById('debug-toggle').addEventListener('click', toggleDebug);

  // Resume audio context on interaction
  document.addEventListener('click', resumeAudio, { once: true });

  // Init parallax
  initParallax();
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

// Start everything
boot().catch(err => {
  console.error('Boot error:', err);
  document.getElementById('loading-status').textContent = 'Error: ' + err.message;
});

// ── ARIA PLATFORM — live score broadcast every 5 s ────────
setInterval(() => {
  if (state.phase === 'playing' && state.running) {
    try {
      const approxSecs = Math.max(1, Math.round(state.distance / Math.max(state.speed * 0.001, 0.001)));
      window.parent.postMessage({
        type:        'ARIA_GAME_LIVE',
        score:       Math.floor(state.score),
        sessionSecs: approxSecs,
        level:       Math.max(1, Math.floor(1 + (state.speed - 4) / 1.2)),
        combo:       1,
      }, '*');
    } catch(e) {}
  }
}, 5000);

// ── ARIA PLATFORM — receive difficulty setting from parent ─
window.addEventListener('message', e => {
  if (!e.data || e.data.type !== 'ARIA_SET_DIFFICULTY') return;
  const d = e.data.difficulty;
  if (state.phase !== 'playing') return;
  if (d === 'easy')   { state.speed = Math.min(state.speed, 4);  nextObstacleIn = Math.max(nextObstacleIn, 1600); }
  if (d === 'medium') { state.speed = Math.max(state.speed, 5);  nextObstacleIn = Math.min(nextObstacleIn, 1200); }
  if (d === 'hard')   { state.speed = Math.max(state.speed, 8);  nextObstacleIn = Math.min(nextObstacleIn, 700);  }
});
