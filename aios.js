/* ══════════════════════════════════════════
   ARIA — AI FITNESS OS  |  aios.js
   No emojis. Clean, professional, animated.
══════════════════════════════════════════ */

// ══════════════════════════════════════════
// BOOT
// ══════════════════════════════════════════
const BOOT_STEPS = [
  [10,  'Initializing neural core…'],
  [25,  'Loading fitness knowledge base…'],
  [42,  'Connecting pose detection…'],
  [58,  'Restoring user memory…'],
  [74,  'Calibrating personal coach…'],
  [90,  'Almost ready…'],
  [100, 'ARIA online.'],
];

async function boot() {
  const bar    = document.getElementById('boot-bar');
  const status = document.getElementById('boot-status');
  for (const [pct, msg] of BOOT_STEPS) {
    await sleep(240 + Math.random() * 180);
    bar.style.width = pct + '%';
    status.textContent = msg;
  }
  await sleep(400);
  const bs = document.getElementById('boot-screen');
  bs.style.transition = 'opacity .6s ease';
  bs.style.opacity = '0';
  await sleep(600);
  bs.classList.add('hidden');
  document.getElementById('app').classList.remove('hidden');
  initClock(); initGreeting(); initInputHandlers(); updateVitalChips();
  initSidebar(); initSidebarStats(); renderHistory();
}

function initClock() {
  const tick = () => {
    const el = document.getElementById('tb-time');
    if (el) el.textContent = new Date().toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit',hour12:true});
  };
  tick(); setInterval(tick, 30000);
}

function initGreeting() {
  const h = new Date().getHours();
  const el = document.getElementById('greet-word');
  if (el) el.textContent = h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening';
}

// ══════════════════════════════════════════
// MEMORY
// ══════════════════════════════════════════
const MEM_KEY = 'aria_v3';
function loadMem() { try { return JSON.parse(localStorage.getItem(MEM_KEY)||'{}'); } catch { return {}; } }
function saveMem(d) { try { localStorage.setItem(MEM_KEY, JSON.stringify({...loadMem(),...d})); } catch {} }

const memory = {
  user:    { name:'Arjun', weight:72, goal:'Build Muscle' },
  today:   { calories:1840, protein:92, carbs:210, fat:58, steps:7450, burnedCal:840, activeMin:68, meals:[], activities:[] },
  history: { calories:[1620,1940,1780,2100,1650,2200,1840], steps:[5200,7400,6800,8100,6200,9400,7450], streak:7 },
  cart:    [],
  ...loadMem(),
};

function updateVitalChips() {
  setTimeout(updateRightPanel, 100);
  const s = document.getElementById('v-steps');
  const c = document.getElementById('v-cals');
  const k = document.getElementById('v-streak');
  if (s) s.textContent = memory.today.steps.toLocaleString();
  if (c) c.textContent = memory.today.calories.toLocaleString();
  if (k) k.textContent = memory.history.streak;
  // Sync sidebar mini-stats
  initSidebarStats();
}

// ══════════════════════════════════════════
// CHAT UI HELPERS
// ══════════════════════════════════════════
let welcomeHidden = false;

function hideWelcome() {
  if (welcomeHidden) return; welcomeHidden = true;
  const ws = document.getElementById('welcome');
  if (!ws) return;
  // Immediately disable all module-card buttons so no ghost clicks fire during fade-out
  ws.querySelectorAll('.module-card').forEach(btn => {
    btn.disabled = true;
    btn.style.pointerEvents = 'none';
  });
  ws.style.transition = 'opacity .3s ease, transform .3s ease';
  ws.style.opacity = '0'; ws.style.transform = 'translateY(-10px)';
  setTimeout(() => ws.classList.add('hidden'), 300);
}

function appendUserMsg(text) {
  const msgs = document.getElementById('messages');
  const d = document.createElement('div');
  d.className = 'msg-user'; d.textContent = text; msgs.appendChild(d); scrollChat();
}

function appendAiMsg(md, extraHtml='') {
  const msgs = document.getElementById('messages');
  const wrap = document.createElement('div'); wrap.className = 'msg-ai';
  const av   = document.createElement('div'); av.className = 'msg-ai-av'; av.textContent = 'A';
  const body = document.createElement('div'); body.className = 'msg-ai-body';
  body.innerHTML = renderMd(md) + extraHtml;
  wrap.appendChild(av); wrap.appendChild(body); msgs.appendChild(wrap);
  scrollChat(); return body;
}

function appendThinking() {
  const msgs = document.getElementById('messages');
  const id   = 'th-' + Date.now();
  const wrap = document.createElement('div'); wrap.className = 'msg-ai'; wrap.id = id;
  const av   = document.createElement('div'); av.className = 'msg-ai-av'; av.textContent = 'A';
  const body = document.createElement('div'); body.className = 'msg-ai-body';
  body.innerHTML = '<div class="typing-indicator"><div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div></div>';
  wrap.appendChild(av); wrap.appendChild(body); msgs.appendChild(wrap); scrollChat(); return id;
}

function removeThinking(id) { const el = document.getElementById(id); if(el) el.remove(); }

function scrollChat() {
  const a = document.getElementById('chat-area');
  setTimeout(() => { if(a) a.scrollTop = a.scrollHeight; }, 50);
}

function renderMd(text) {
  return '<p>' + text
    .replace(/\*\*(.*?)\*\*/g,'<strong>$1</strong>')
    .replace(/\*(.*?)\*/g,'<em>$1</em>')
    .replace(/\n\n/g,'</p><p>').replace(/\n/g,'<br/>')
    + '</p>';
}

function appendActions(actions) {
  const msgs    = document.getElementById('messages');
  const bodies  = msgs.querySelectorAll('.msg-ai-body');
  const target  = bodies.length ? bodies[bodies.length-1] : null;
  const wrap    = document.createElement('div'); wrap.className = 'msg-actions';
  actions.forEach((a, i) => {
    const btn = document.createElement('button');
    btn.className = 'msg-action-btn' + (a.primary ? ' primary' : '');
    btn.style.animationDelay = `${i * 0.06}s`;
    btn.textContent = a.label;
    btn.onclick = () => { wrap.remove(); a.fn ? a.fn() : handleTypedMessage(a.msg); };
    wrap.appendChild(btn);
  });
  if (target) target.appendChild(wrap);
  else msgs.appendChild(wrap);
  scrollChat();
}

function askChoice(question, choices) {
  hideWelcome();
  const body = appendAiMsg(question);
  const choiceWrap = document.createElement('div'); choiceWrap.className = 'flow-choices';
  choices.forEach((c, i) => {
    const btn = document.createElement('button'); btn.className = 'flow-choice';
    btn.style.animationDelay = `${i * 0.07}s`;
    btn.textContent = c.label;
    btn.onclick = () => {
      choiceWrap.querySelectorAll('.flow-choice').forEach(b => b.disabled = true);
      btn.classList.add('active');
      appendUserMsg(c.label);
      c.fn();
    };
    choiceWrap.appendChild(btn);
  });
  body.appendChild(choiceWrap);
  scrollChat();
}

function askInput(question, placeholder, onSubmit) {
  hideWelcome();
  const body = appendAiMsg(question);
  const row  = document.createElement('div'); row.className = 'flow-input-row';
  const inp  = document.createElement('input'); inp.type='text'; inp.className='flow-input'; inp.placeholder=placeholder;
  const btn  = document.createElement('button'); btn.className='flow-submit'; btn.textContent='Submit';
  const submit = () => {
    const val = inp.value.trim(); if(!val) return;
    inp.disabled = true; btn.disabled = true;
    appendUserMsg(val);
    onSubmit(val);
  };
  btn.onclick = submit;
  inp.addEventListener('keydown', e => { if(e.key==='Enter') submit(); });
  row.appendChild(inp); row.appendChild(btn); body.appendChild(row);
  setTimeout(() => inp.focus(), 100);
  scrollChat();
}

function showToast(msg) {
  const existing = document.querySelector('.toast'); if(existing) existing.remove();
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => { t.style.transition='opacity .3s'; t.style.opacity='0'; setTimeout(()=>t.remove(),300); }, 2800);
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

// ══════════════════════════════════════════
// INTENT ROUTER
// ══════════════════════════════════════════
const INTENTS = [
  { id:'game',      re:/game|play|runner|gesture|fitness challenge/i },
  { id:'nutrition', re:/^i (ate|had|drank|consumed)\b|\d+(g|kg|ml|cup|bowl|piece|roti|slice).*\b(eat|food|meal|calorie)|track.*food|log.*food|log.*meal|open.*food|food.*track|food.*log|nutrition/i },
  { id:'food_log',  re:/^i (ate|had|drank|consumed)\b|\b(ate|eaten|just had|had for (breakfast|lunch|dinner|snack))\b/i },
  { id:'activity',  re:/^i (ran|walked|jogged|cycled|swam|did|went for|just finished)\b|\b(ran|jogged|cycled|swam)\b|track.*activity|log.*activity|log.*workout|track.*workout|open.*activity|activity.*track|track.*exercise/i },
  { id:'education', re:/show.*workout.*video|workout video|exercise video|learn|watch.*video/i },
  { id:'consult',   re:/book.*appointment|talk.*to.*(doctor|expert)|connect.*expert|consult.*(expert|doctor|trainer|coach|nutritionist)|speak.*to.*(expert|doctor|trainer)|see.*expert|find.*expert/i },
  { id:'shop',      re:/^(buy|order|purchase)\b|\bwhere.*buy\b|shop|shopping|open.*shop|go.*shop|gear|supplement|store/i },
  { id:'stats',     re:/my stats|show.*stats|how.*doing today|today.*progress|my progress|open.*stats|check.*stats/i },
  { id:'tip',       re:/^(give me a tip|motivate me|inspire me)$/i },
  { id:'badges',    re:/badge|achievement|my streak|my rewards/i },
  { id:'bmi',       re:/bmi|body mass index|calculate.*bmi/i },
  { id:'greeting',  re:/^(hi|hello|hey|good\s*(morning|afternoon|evening))\b/i },
  { id:'fitness_qa', re:/.+/ },  // catch-all → goes to fitness Q&A engine
];

function parseIntent(text) {
  for (const {id, re} of INTENTS) if (re.test(text)) return id;
  return 'general';
}

// ══════════════════════════════════════════
// MESSAGE HANDLER
// ══════════════════════════════════════════
async function handleTypedMessage(text, photo=null) {
  hideWelcome();
  appendUserMsg(text);
  const tid = appendThinking();
  // Vary delay by message length — feels more natural
  const delay = Math.min(1800, 400 + text.length * 18 + Math.random() * 300);
  await sleep(delay);
  removeThinking(tid);

  if (photo) { handleFoodPhoto(photo); return; }

  const intent = parseIntent(text);
  switch(intent) {
    case 'game':      launchGame(); break;
    case 'nutrition': startNutritionFlow(); break;
    case 'activity':  startActivityFlow(); break;
    case 'education': startEducationFlow(); break;
    case 'consult':   startConsultationFlow(); break;
    case 'shop':      startShopFlow(); break;
    case 'stats':     showStats(); break;
    case 'bmi':       startBmiFlow(); break;
    case 'tip':       showTip(); break;
    case 'badges':    startBadgesFlow(); break;
    case 'greeting':
      appendAiMsg(`Welcome back! You are on a **${memory.history.streak}-day streak**. What would you like to do today?`);
      appendActions([
        {label:'Start Game',      fn: launchGame},
        {label:'Log Food',        fn: startNutritionFlow},
        {label:'Track Activity',  fn: startActivityFlow},
        {label:'My Stats',        fn: showStats},
      ]);
      break;
    case 'food_log': parseFoodText(text); break;
    case 'fitness_qa': handleFitnessQA(text); break;
    default: handleGeneral(text);
  }
}

// ══════════════════════════════════════════════════════════════
// ARIA CONVERSATIONAL ENGINE
// Multi-turn, context-aware fitness coaching dialogue
// ══════════════════════════════════════════════════════════════

// ── Conversation state ────────────────────────────────────────
const ARIA = {
  // Active coaching flow
  flow:      null,   // 'weight_loss' | 'muscle' | 'nutrition' | 'workout' | etc.
  step:      0,      // current step within a flow
  data:      {},     // collected user data across turns

  // Session memory
  userName:  null,
  userAge:   null,
  userGoal:  null,   // set once confirmed

  // Last topic for follow-up context
  lastTopic: null,
  lastMsg:   '',

  reset() {
    this.flow = null; this.step = 0; this.data = {};
  },
  set(key, val) { this.data[key] = val; },
  get(key)      { return this.data[key]; }
};

// ── Main entry point ──────────────────────────────────────────
function handleFitnessQA(text) {
  const t = text.toLowerCase().trim();
  ARIA.lastMsg = t;

  // Always route food/activity logs first
  if (/\d+(g|kg|ml|cup|bowl|piece|egg|roti|slice)/i.test(t) || /^i (ate|had|drank|consumed)\b/i.test(t)) {
    ARIA.reset(); parseFoodText(text); return;
  }
  if (/\d+\s*(km|min|steps?|mile)/i.test(t) && /\b(ran|walked|cycled|swam|did|burned)\b/i.test(t)) {
    ARIA.reset(); parseActivityText(text); return;
  }

  // If we are mid-flow, continue it
  if (ARIA.flow) {
    continueFlow(text, t); return;
  }

  // Otherwise detect intent and start a new flow or answer directly
  startNewConversation(text, t);
}

// ── Detect intent and kick off the right flow ─────────────────
function startNewConversation(text, t) {

  // ── Handle follow-ups to factual answers ─────────────────────
  // When ARIA ends a factual answer with a counter-question, the
  // user answer should continue the conversation naturally
  if (ARIA.lastTopic) {
    const followUpReply = handleFactualFollowUp(ARIA.lastTopic, t, text);
    if (followUpReply) {
      ARIA.lastTopic = null;
      appendAiMsg(followUpReply.text);
      if (followUpReply.actions) setTimeout(() => appendActions(followUpReply.actions), 100);
      if (followUpReply.nextTopic) ARIA.lastTopic = followUpReply.nextTopic;
      return;
    }
  }

  // Greetings
  if (/^(hi+|hello|hey|yo|what'?s up|wassup|sup|howdy|namaste|hiya)\b/i.test(t)) {
    handleGreeting(); return;
  }
  // Small talk
  if (/\b(how are you|you good|are you (ok|good|fine))\b/i.test(t)) {
    ariaReply("Feeling great and ready to coach! What fitness goal are we working on today?"); return;
  }
  if (/\b(thank(s| you)|cheers|that('?s| is) (great|helpful|good|perfect|awesome))\b/i.test(t)) {
    ariaReply("Happy to help! What else would you like to work on?"); return;
  }
  if (/\b(who are you|what are you|what can you do|your capabilities)\b/i.test(t)) {
    handleCapabilities(); return;
  }

  // Goal-based flows — these ask questions instead of dumping info
  if (/\b(lose weight|weight loss|fat loss|lose fat|slim|get lean|cut|shred)\b/i.test(t)) {
    startFlow('weight_loss', text); return;
  }
  if (/\b(build muscle|gain muscle|bulk|get bigger|get stronger|hypertrophy|mass)\b/i.test(t)) {
    startFlow('muscle', text); return;
  }
  if (/\b(body recomp|recomposition|lose fat.*gain muscle|gain muscle.*lose fat)\b/i.test(t)) {
    startFlow('recomp', text); return;
  }
  if (/\b(workout plan|training plan|gym plan|programme|routine|how.*train|want.*workout)\b/i.test(t)) {
    startFlow('workout_plan', text); return;
  }
  if (/\b(what.*eat|diet plan|nutrition plan|meal plan|healthy.*eat|what.*should.*eat|how.*eat)\b/i.test(t)) {
    startFlow('nutrition_advice', text); return;
  }
  if (/\b(beginner|just start|new to (gym|fitness)|first time gym|where.*start)\b/i.test(t)) {
    startFlow('beginner', text); return;
  }
  if (/\b(not.*motivated|can'?t.*gym|lazy|no energy|struggling|give up|quit)\b/i.test(t)) {
    startFlow('motivation', text); return;
  }
  if (/\b(plateau|stuck|not.*progress|weight.*stopped|no.*result)\b/i.test(t)) {
    startFlow('plateau', text); return;
  }

  // Quick factual questions — answer directly but conversationally
  const factual = getFactualAnswer(t, text);
  if (factual) {
    ariaReply(factual.text);
    if (factual.followUp) {
      setTimeout(() => {
        appendAiMsg(factual.followUp);
        if (factual.actions) appendActions(factual.actions);
      }, 600);
    } else if (factual.actions) {
      appendActions(factual.actions);
    }
    ARIA.lastTopic = factual.topic;
    return;
  }

  // Last resort
  handleUnknown(text);
}

// ══════════════════════════════════════════════════════════════
// MULTI-TURN FLOWS
// Each flow has steps. Each step asks ONE question.
// The answer feeds into the next step.
// ══════════════════════════════════════════════════════════════

function startFlow(flowName, text) {
  ARIA.flow = flowName;
  ARIA.step = 0;
  ARIA.data = {};

  // Try to extract any data already given in the first message
  extractDataFromText(text);

  continueFlow(text, text.toLowerCase());
}

function continueFlow(text, t) {
  switch (ARIA.flow) {
    case 'weight_loss':      flowWeightLoss(text, t);   break;
    case 'muscle':           flowMuscle(text, t);        break;
    case 'recomp':           flowRecomp(text, t);        break;
    case 'workout_plan':     flowWorkoutPlan(text, t);   break;
    case 'nutrition_advice': flowNutrition(text, t);     break;
    case 'beginner':         flowBeginner(text, t);      break;
    case 'motivation':       flowMotivation(text, t);    break;
    case 'plateau':          flowPlateau(text, t);       break;
    default: ARIA.reset(); startNewConversation(text, t);
  }
}

// ── Extract any data the user already provided ────────────────
function extractDataFromText(text) {
  const t = text.toLowerCase();
  // Weight: "80kg", "80 kg", "I weigh 80"
  const wm = t.match(/\b(\d{2,3})\s*kg\b/) || t.match(/\b(weigh|weight is|weight:?)\s*(\d{2,3})\b/);
  if (wm) ARIA.set('weight', parseInt(wm[1] || wm[2]));
  // Height: "175cm", "5'10"
  const hm = t.match(/\b(\d{2,3})\s*cm\b/) || t.match(/(\d)\s*'?\s*(\d{1,2})\s*"?/);
  if (hm && !ARIA.get('height')) {
    if (hm[2]) ARIA.set('height', Math.round((parseInt(hm[1])*30.48 + parseInt(hm[2])*2.54)));
    else ARIA.set('height', parseInt(hm[1]));
  }
  // Age
  const am = t.match(/\b(\d{1,2})\s*(years?\s*old|yo)\b/) || t.match(/\bage\s*(?:is)?\s*(\d{1,2})\b/);
  if (am) ARIA.set('age', parseInt(am[1]));
  // Days available
  const dm = t.match(/\b(\d)\s*(?:days?\s*(?:a|per)\s*week|days?\s*(?:of|for)\s*(?:gym|training|workout))\b/);
  if (dm) ARIA.set('daysPerWeek', parseInt(dm[1]));
}

// helper to extract numeric answer from a short reply
function extractNumber(t) {
  const m = t.match(/\b(\d{1,3}(?:\.\d)?)\b/);
  return m ? parseFloat(m[1]) : null;
}

// ── Helper: send a message and advance the step ───────────────
function ariaReply(msg, actions) {
  appendAiMsg(msg);
  if (actions) setTimeout(() => appendActions(actions), 100);
}
function ariaAsk(msg, actions) {
  appendAiMsg(msg);
  if (actions) setTimeout(() => appendActions(actions), 100);
  // Don't advance step here — step advances when answer is received
}

// ── FLOW 1: WEIGHT LOSS ───────────────────────────────────────
function flowWeightLoss(text, t) {
  const s = ARIA.step;

  // Step 0 — ask current weight (unless already given)
  if (s === 0) {
    ARIA.step = 1;
    if (ARIA.get('weight')) { flowWeightLoss(text, t); return; } // skip if already known
    const wlOpeners = [
      "Okay, let us sort this out. To make the plan actually work for you, I need a few quick numbers. What is your current weight?",
      "Good — fat loss is totally doable, and I am going to make it straightforward. What do you weigh right now?",
      "Let us get you a real plan, not generic advice. First question — what is your current weight in kg?"
    ];
    ariaAsk(wlOpeners[Math.floor(Math.random()*wlOpeners.length)]);
    return;
  }

  // Step 1 — receive weight, ask target weight
  if (s === 1) {
    const n = extractNumber(t) || (ARIA.get('weight'));
    if (!n || n < 30 || n > 300) { ariaAsk("I didn't quite catch that. What is your current weight in kg? Just type a number like 75."); return; }
    ARIA.set('weight', n);
    ARIA.step = 2;
    const wlQ2 = [
      `${n} kg, got it. And what is your goal — do you have a target weight in mind, or is it more like "I want to lose around 10 kg"?`,
      `Noted — ${n} kg. How much are you looking to lose? You can say something like "10 kg" or "I want to reach 72 kg".`,
      `${n} kg. Perfect. What is the destination — how much are you trying to lose, or what weight do you want to reach?`
    ];
    ariaAsk(wlQ2[Math.floor(Math.random()*wlQ2.length)]);
    return;
  }

  // Step 2 — receive target, ask activity level
  if (s === 2) {
    const n = extractNumber(t);
    let target = n;
    // "I want to lose 10kg" vs "I want to reach 70kg"
    if (n && n > 30) ARIA.set('targetWeight', n); // absolute target
    else if (n) ARIA.set('targetWeight', ARIA.get('weight') - n); // relative
    ARIA.step = 3;
    ariaAsk("Perfect. How active are you currently?",
      [{label:'Mostly sitting (desk job)', fn:()=>handleTypedMessage('mostly sitting')},
       {label:'Light activity (some walking)', fn:()=>handleTypedMessage('light activity')},
       {label:'Moderate (gym 2–3x/week)', fn:()=>handleTypedMessage('moderate activity')},
       {label:'Very active (gym 4–5x/week)', fn:()=>handleTypedMessage('very active')}]);
    return;
  }

  // Step 3 — receive activity, ask diet
  if (s === 3) {
    let pal = 1.35;
    if (/very active|4|5|six|5x|6x/i.test(t)) pal = 1.725;
    else if (/moderate|gym|3x|4x|2-3|3 times/i.test(t)) pal = 1.55;
    else if (/light|walk|some/i.test(t)) pal = 1.4;
    ARIA.set('pal', pal);
    ARIA.step = 4;
    const wlQ4 = [
      "Almost there. One last thing — are you vegetarian, or do you eat non-veg?",
      "Good to know. Quick one — any dietary preferences I should factor in? Vegetarian, vegan, anything like that?",
      "Got it. Last question — do you eat non-veg, or are you vegetarian?"
    ];
    ariaAsk(wlQ4[Math.floor(Math.random()*wlQ4.length)],
      [{label:'No restrictions', fn:()=>handleTypedMessage('no restrictions')},
       {label:'Vegetarian', fn:()=>handleTypedMessage('vegetarian')},
       {label:'Vegan', fn:()=>handleTypedMessage('vegan')},
       {label:'Jain / No onion garlic', fn:()=>handleTypedMessage('jain diet')}]);
    return;
  }

  // Step 4 — deliver personalised plan
  if (s === 4) {
    const isVeg = /veg|vegan|plant|jain|no meat/i.test(t) || /veg|vegan|plant|jain/i.test(ARIA.get('diet')||'');
    ARIA.set('diet', /veg/i.test(t) ? 'vegetarian' : 'general');

    const w        = ARIA.get('weight') || memory.user?.weight || 70;
    const target   = ARIA.get('targetWeight') || Math.round(w * 0.9);
    const pal      = ARIA.get('pal') || 1.55;
    const bmr      = Math.round(10 * w + 6.25 * 170 - 5 * 28 + 5);
    const tdee     = Math.round(bmr * pal);
    const deficit  = Math.round(tdee - 500);
    const protein  = Math.round(w * 1.8);
    const tolose   = Math.round((w - target) * 10) / 10;
    const weeks    = Math.round(tolose / 0.75);
    const proteinSrc = isVeg
      ? 'dal, paneer, soya chunks, Greek yogurt, and eggs'
      : 'chicken, eggs, paneer, fish, and dal';

    // Save to memory
    memory.user.weight = w;
    memory.user.goal   = 'Lose Weight';
    saveMem({ user: memory.user });

    ARIA.reset();
    ARIA.lastTopic = 'weight_loss';

    appendAiMsg(`Okay, I have everything I need. Here is what this looks like for you.`);
    setTimeout(() => {
      appendAiMsg(`You are at ${w} kg and want to get to ${target} kg — that is ${tolose} kg to lose.\n\nYour body burns roughly ${tdee} kcal just maintaining itself at your activity level. So if you eat **${deficit} kcal a day**, you are in a 500 kcal deficit — which translates to about 0.5 kg of fat gone every week. At that pace, you are looking at **around ${weeks} weeks** to hit your goal.`);
    }, 500);
    setTimeout(() => {
      appendAiMsg(`The protein target is **${protein}g a day**. I know that sounds like a lot, but it is not optional — protein is what stops your body from burning muscle instead of fat when you are in a deficit. Spread it across your meals from ${proteinSrc}.`);
    }, 1100);
    setTimeout(() => {
      appendAiMsg(`And honestly? The simplest thing you can add right now is walking. 8,000 steps a day burns an extra 300–400 kcal with zero effort. You do not even need to go to the gym to start seeing results.\n\nDo you want me to build a workout plan on top of this, or sort out what you should actually be eating day to day?`);
      appendActions([
        {label:'Build me a workout plan', fn:()=>handleTypedMessage('give me a workout plan')},
        {label:'What should I eat?',      fn:()=>handleTypedMessage('what should I eat')},
        {label:'Start logging my food',   fn:startNutritionFlow},
      ]);
    }, 1800);
    return;
  }
}

// ── FLOW 2: BUILD MUSCLE ──────────────────────────────────────
function flowMuscle(text, t) {
  const s = ARIA.step;

  if (s === 0) {
    ARIA.step = 1;
    if (ARIA.get('weight')) { flowMuscle(text, t); return; }
    const mgOpeners = [
      "Building muscle — great goal. I need a couple of numbers to make this specific to you. What do you weigh right now?",
      "Let us do this properly. What is your current weight in kg?",
      "Solid goal. I will put together a plan that actually works for your body. What is your current weight?"
    ];
    ariaAsk(mgOpeners[Math.floor(Math.random()*mgOpeners.length)]);
    return;
  }
  if (s === 1) {
    const n = extractNumber(t) || ARIA.get('weight');
    if (!n || n < 30 || n > 300) { ariaAsk("What is your weight in kg? Just the number, like 72."); return; }
    ARIA.set('weight', n);
    ARIA.step = 2;
    const mgQ2 = [
      `${n} kg — nice. How long have you been lifting? Be honest — it changes the programme quite a bit.`,
      `Got it, ${n} kg. How much training experience do you have? Beginner, a few months in, or more experienced?`,
      `${n} kg, noted. Quick question — how long have you been training consistently?`
    ];
    ariaAsk(mgQ2[Math.floor(Math.random()*mgQ2.length)],
      [{label:'Complete beginner', fn:()=>handleTypedMessage('complete beginner')},
       {label:'A few months', fn:()=>handleTypedMessage('a few months')},
       {label:'1–2 years', fn:()=>handleTypedMessage('1 to 2 years')},
       {label:'3+ years', fn:()=>handleTypedMessage('3 plus years')}]);
    return;
  }
  if (s === 2) {
    let level = 'beginner';
    if (/3\+|3 plus|3 years|advanced|experienced/i.test(t)) level = 'advanced';
    else if (/1|2|year|intermediate/i.test(t)) level = 'intermediate';
    else if (/month|few|little/i.test(t)) level = 'novice';
    ARIA.set('level', level);
    ARIA.step = 3;
    ariaAsk("How many days a week can you commit to training?",
      [{label:'2–3 days', fn:()=>handleTypedMessage('3 days a week')},
       {label:'4 days', fn:()=>handleTypedMessage('4 days a week')},
       {label:'5–6 days', fn:()=>handleTypedMessage('5 days a week')}]);
    return;
  }
  if (s === 3) {
    const n = extractNumber(t);
    const days = n || ((/5|6|five|six/i.test(t)) ? 5 : /4|four/i.test(t) ? 4 : 3);
    ARIA.set('daysPerWeek', days);
    ARIA.step = 4;
    ariaAsk("Last one — gym or home?", 
      [{label:'Gym (full equipment)', fn:()=>handleTypedMessage('gym with full equipment')},
       {label:'Home (dumbbells only)', fn:()=>handleTypedMessage('home dumbbells')},
       {label:'Home (bodyweight only)', fn:()=>handleTypedMessage('bodyweight only')}]);
    return;
  }
  if (s === 4) {
    const isHome = /home|bodyweight|no gym/i.test(t);
    ARIA.set('location', isHome ? 'home' : 'gym');

    const w       = ARIA.get('weight') || memory.user?.weight || 70;
    const level   = ARIA.get('level') || 'beginner';
    const days    = ARIA.get('daysPerWeek') || 4;
    const tdee    = Math.round(w * 33);
    const surplus = Math.round(tdee + 300);
    const protein = Math.round(w * 1.8);
    const splitMap = {
      3: 'Full Body 3x per week (Monday, Wednesday, Friday)',
      4: 'Upper/Lower split — 4 days (Mon, Tue, Thu, Fri)',
      5: 'Push/Pull/Legs split — 5 days (PPL)',
    };
    const split = splitMap[days] || splitMap[4];
    const expectedGain = level === 'beginner' ? '8–12 kg' : level === 'novice' ? '5–8 kg' : level === 'intermediate' ? '3–5 kg' : '1–2 kg';

    memory.user.weight = w; memory.user.goal = 'Build Muscle'; saveMem({ user: memory.user });
    ARIA.reset(); ARIA.lastTopic = 'muscle';

    appendAiMsg(`Right — here is the actual plan.`);
    setTimeout(() => {
      appendAiMsg(`You need to eat **${surplus} kcal a day**. That is only 300 above your maintenance — enough to fuel muscle growth without piling on fat. Protein is **${protein}g daily**, spread across 4–5 meals. Your muscles are rebuilding all day, so you need a steady supply.\n\nFor training, I would put you on a **${split}**. That is the right frequency for your experience level — hitting each muscle twice a week, which is when the research shows the best growth.`);
    }, 500);
    setTimeout(() => {
      appendAiMsg(`One thing I want to be clear about: as a ${level}, you can gain **${expectedGain} of actual muscle this year** if you are consistent. That is real, visible change. But only if you do one thing above everything else — **add a little more weight to the bar every week**. That is the whole game. Without progression, the body has no reason to grow.`);
    }, 1200);
    setTimeout(() => {
      appendAiMsg(`Sleep is the other one people underestimate. 70% of your growth hormone releases during deep sleep. Skimping on sleep is literally leaving gains on the table.\n\nWant me to walk you through exactly what to do in your first week?`);
      appendActions([
        {label:'Show me week 1', fn:()=>handleTypedMessage('show me week 1 workouts')},
        {label:'What should I eat?', fn:()=>handleTypedMessage('what should I eat for muscle')},
        {label:'Open workout videos', fn:startEducationFlow},
      ]);
    }, 1900);
    return;
  }
}

// ── FLOW 3: RECOMPOSITION ─────────────────────────────────────
function flowRecomp(text, t) {
  const s = ARIA.step;
  if (s === 0) {
    ARIA.step = 1;
    ariaAsk("Body recomposition — losing fat and building muscle at the same time. It is absolutely possible. What is your current weight in kg?");
    return;
  }
  if (s === 1) {
    const n = extractNumber(t);
    if (!n) { ariaAsk("Just type your weight in kg, like 75."); return; }
    ARIA.set('weight', n);
    ARIA.step = 2;
    ariaAsk(`${n} kg, got it. How long have you been training consistently?`,
      [{label:'New to training', fn:()=>handleTypedMessage('new to training')},
       {label:'A few months', fn:()=>handleTypedMessage('a few months')},
       {label:'Over a year', fn:()=>handleTypedMessage('over a year')}]);
    return;
  }
  if (s === 2) {
    const isNew = /new|beginner|never|first|few month/i.test(t);
    ARIA.set('level', isNew ? 'beginner' : 'intermediate');
    const w = ARIA.get('weight') || 70;
    const maint = Math.round(w * 33);
    ARIA.reset(); ARIA.lastTopic = 'recomp';
    appendAiMsg(isNew
      ? `Good news — as someone newer to training, recomposition works excellently for you. Your body is very responsive right now.`
      : `Recomp is slower for experienced trainees, but absolutely doable with the right approach.`);
    setTimeout(() => {
      appendAiMsg(`**The recomp formula for you:**\n\nCalories: eat at **maintenance — ${maint} kcal/day**. Not in a deficit, not in a surplus.\nProtein: **${Math.round(w*2.0)}g/day** — this is higher than normal because protein itself is muscle-sparing and slightly thermogenic.\nTraining: strength training **4x per week** with progressive overload.\nCardio: light walking, 7,000–10,000 steps daily.\n\nThe scale may barely move — but your body is changing. Progress photos every 4 weeks will show it clearly.`);
      appendActions([
        {label:'Give me a 4-day programme', fn:()=>handleTypedMessage('give me a 4-day workout plan')},
        {label:'What should I eat?', fn:()=>handleTypedMessage('what should I eat')},
        {label:'Track my food', fn:startNutritionFlow},
      ]);
    }, 500);
    return;
  }
}

// ── FLOW 4: WORKOUT PLAN ──────────────────────────────────────
function flowWorkoutPlan(text, t) {
  const s = ARIA.step;
  if (s === 0) {
    ARIA.step = 1;
    ariaAsk("Sure — let me tailor it. What is the main goal?", 
      [{label:'Lose fat', fn:()=>handleTypedMessage('lose fat')},
       {label:'Build muscle', fn:()=>handleTypedMessage('build muscle')},
       {label:'Build strength', fn:()=>handleTypedMessage('build strength')},
       {label:'General fitness', fn:()=>handleTypedMessage('general fitness')}]);
    return;
  }
  if (s === 1) {
    let goal = 'general';
    if (/fat|los|lean|slim/i.test(t)) goal = 'fat_loss';
    else if (/muscle|mass|bulk|bigger/i.test(t)) goal = 'muscle';
    else if (/strength|strong|power/i.test(t)) goal = 'strength';
    ARIA.set('goal', goal);
    ARIA.step = 2;
    ariaAsk("How many days a week can you realistically commit to? Be honest — 3 consistent days beats 6 days that you skip.", 
      [{label:'3 days', fn:()=>handleTypedMessage('3 days')},
       {label:'4 days', fn:()=>handleTypedMessage('4 days')},
       {label:'5 days', fn:()=>handleTypedMessage('5 days')},
       {label:'6 days', fn:()=>handleTypedMessage('6 days')}]);
    return;
  }
  if (s === 2) {
    const n = extractNumber(t);
    const days = n || 4;
    ARIA.set('daysPerWeek', days);
    ARIA.step = 3;
    ariaAsk("And gym or home?", 
      [{label:'Gym', fn:()=>handleTypedMessage('gym')},
       {label:'Home with dumbbells', fn:()=>handleTypedMessage('home dumbbells')},
       {label:'Bodyweight only', fn:()=>handleTypedMessage('bodyweight')}]);
    return;
  }
  if (s === 3) {
    const isGym = /gym|dumbbell|weights?|barbell/i.test(t);
    const isHome = /home/i.test(t);
    ARIA.set('location', isGym ? 'gym' : 'home');

    const goal = ARIA.get('goal') || 'general';
    const days = ARIA.get('daysPerWeek') || 4;
    ARIA.reset(); ARIA.lastTopic = 'workout_plan';

    const plans = {
      3: {
        fat_loss:  ['Full Body Circuit (weights + cardio)', 'Full Body Strength', 'Full Body HIIT'],
        muscle:    ['Full Body A (Squat focus)', 'Full Body B (Hinge focus)', 'Full Body C (Push/Pull)'],
        strength:  ['Squat + Press', 'Deadlift + Row', 'Bench + Accessory'],
        general:   ['Full Body A', 'Cardio + Core', 'Full Body B'],
      },
      4: {
        fat_loss:  ['Upper Strength', 'Lower + Cardio', 'Push + HIIT', 'Pull + Core'],
        muscle:    ['Upper Push', 'Lower Quad', 'Upper Pull', 'Lower Posterior'],
        strength:  ['Squat Day', 'Press Day', 'Deadlift Day', 'Bench + Accessory'],
        general:   ['Upper A', 'Lower A', 'Upper B', 'Lower B + Core'],
      },
      5: {
        fat_loss:  ['Push + Cardio', 'Pull', 'Legs', 'Upper Circuit', 'Full Body HIIT'],
        muscle:    ['Push A', 'Pull A', 'Legs A', 'Push B', 'Pull B + Legs B'],
        strength:  ['Squat', 'Press', 'Deadlift', 'Squat variation', 'Bench + Accessory'],
        general:   ['Push', 'Pull', 'Legs', 'Upper', 'Cardio + Core'],
      },
    };

    const key = Math.min(days, 5);
    const schedule = (plans[key] || plans[4])[goal] || (plans[4])[goal];
    const dayNames = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
    const scheduleText = schedule.map((s, i) => `**${dayNames[i]}:** ${s}`).join('\n');

    appendAiMsg(`Alright — here is your ${days}-day schedule.`);
    setTimeout(() => {
      appendAiMsg(`${scheduleText}\n\nThe rest days are not wasted days — light walking on those days keeps your metabolism up and helps recovery. You are aiming for 7,000–10,000 steps daily even on days you do not train.`);
    }, 600);
    setTimeout(() => {
      appendAiMsg(`For each session, the structure is simple: start with the heaviest compound movement when you have the most energy (squat, deadlift, bench press, rows). Then two or three supporting exercises. Finish with one or two isolation movements. The whole thing should take 45–60 minutes.\n\nWant me to tell you exactly what to do on a specific day — just say something like "what do I do on Monday" and I will walk you through it.`);
      appendActions([
        {label:'What do I do on Monday?',  fn:()=>handleTypedMessage('what should I do on Monday')},
        {label:'Watch workout videos',      fn:startEducationFlow},
        {label:'Track a workout',           fn:startActivityFlow},
      ]);
    }, 1300);
    return;
  }
}

// ── FLOW 5: NUTRITION ADVICE ──────────────────────────────────
function flowNutrition(text, t) {
  const s = ARIA.step;
  if (s === 0) {
    ARIA.step = 1;
    ariaAsk("Let us figure out what you should actually be eating. What is the goal — fat loss, building muscle, or just cleaning up the diet?", 
      [{label:'Lose fat', fn:()=>handleTypedMessage('lose fat')},
       {label:'Build muscle', fn:()=>handleTypedMessage('build muscle')},
       {label:'Eat healthier', fn:()=>handleTypedMessage('eat healthier')}]);
    return;
  }
  if (s === 1) {
    let goal = 'health';
    if (/fat|los|slim|cut/i.test(t)) goal = 'fat_loss';
    else if (/muscle|bulk|mass|gain/i.test(t)) goal = 'muscle';
    ARIA.set('goal', goal);
    ARIA.step = 2;
    ariaAsk("Are you vegetarian or non-veg? This changes the protein sources I recommend.", 
      [{label:'Vegetarian / Vegan', fn:()=>handleTypedMessage('vegetarian')},
       {label:'Non-vegetarian', fn:()=>handleTypedMessage('non vegetarian')}]);
    return;
  }
  if (s === 2) {
    const isVeg = /veg|vegan|plant|jain|no meat/i.test(t);
    ARIA.set('diet', isVeg ? 'veg' : 'nonveg');
    ARIA.step = 3;
    ariaAsk("What is your weight? I will run the numbers and give you exact targets — not guesses.");
    return;
  }
  if (s === 3) {
    const n = extractNumber(t);
    if (!n) { ariaAsk("Just type your weight as a number, like 72."); return; }
    ARIA.set('weight', n);

    const w      = n;
    const goal   = ARIA.get('goal');
    const isVeg  = ARIA.get('diet') === 'veg';
    const maint  = Math.round(w * 33);
    const kcal   = goal === 'fat_loss' ? maint - 500 : goal === 'muscle' ? maint + 300 : maint;
    const protein = Math.round(w * (goal === 'fat_loss' ? 2.0 : goal === 'muscle' ? 1.8 : 1.4));
    const carbs   = Math.round((kcal * 0.45) / 4);
    const fat     = Math.round((kcal * 0.25) / 9);

    const proteinFoods = isVeg
      ? ['Soya chunks (25g protein / 50g dry)', 'Paneer (18g / 100g)', 'Dal (9g / cup)', 'Greek yogurt (15g / 150g)', 'Eggs (6g each)']
      : ['Chicken breast (31g / 100g)', 'Eggs (6g each)', 'Paneer (18g / 100g)', 'Fish (25g / 100g)', 'Dal (9g / cup)'];

    ARIA.reset(); ARIA.lastTopic = 'nutrition_advice';
    memory.user.weight = w; saveMem({ user: memory.user });

    appendAiMsg(`Okay — here are your actual numbers.`);
    setTimeout(() => {
      appendAiMsg(`You need **${kcal} kcal a day** and **${protein}g of protein**. That is the foundation — everything else (carbs at ${carbs}g, fat at ${fat}g) fills in around that.\n\nProtein is the one I want you to focus on first. It is what keeps you from losing muscle on a cut, or what actually builds the muscle on a bulk. Get that right and everything else falls into place.`);
    }, 600);
    setTimeout(() => {
      const topTwo = proteinFoods.slice(0, 2).join(' and ');
      appendAiMsg(`The best sources for you are ${topTwo} — those are the easiest ways to hit the target without overthinking it.\n\nHonest advice: do not track every macro perfectly from day one. Start by just hitting your protein and staying near your calorie number. That alone gets 80% of people to their goal.\n\nWant me to show you what a full day of eating looks like for these targets?`);
      appendActions([
        {label:'Show me a sample day',   fn:()=>handleTypedMessage('show me a sample meal plan')},
        {label:'Log my food today',      fn:startNutritionFlow},
        {label:'Consult a dietitian',    fn:startConsultationFlow},
      ]);
    }, 1300);
    return;
  }
}

// ── FLOW 6: BEGINNER ─────────────────────────────────────────
function flowBeginner(text, t) {
  const s = ARIA.step;
  if (s === 0) {
    ARIA.step = 1;
    ariaAsk("Starting out — honestly the hardest part is making the decision, and you have already done that. What is the goal? Lose weight, get stronger, or just feel generally healthier?", 
      [{label:'Lose weight', fn:()=>handleTypedMessage('lose weight')},
       {label:'Get stronger', fn:()=>handleTypedMessage('get stronger')},
       {label:'Just get fit and healthy', fn:()=>handleTypedMessage('get fit and healthy')}]);
    return;
  }
  if (s === 1) {
    ARIA.set('goal', t);
    ARIA.step = 2;
    ariaAsk("Gym, or working out at home?", 
      [{label:'Gym', fn:()=>handleTypedMessage('gym')},
       {label:'At home', fn:()=>handleTypedMessage('at home')}]);
    return;
  }
  if (s === 2) {
    const isGym = /gym/i.test(t);
    ARIA.set('location', isGym ? 'gym' : 'home');
    ARIA.step = 3;
    ariaAsk("How many days a week can you actually do this? Not what sounds impressive — what you will genuinely stick to.", 
      [{label:'2–3 days', fn:()=>handleTypedMessage('2 to 3 days')},
       {label:'3–4 days', fn:()=>handleTypedMessage('3 to 4 days')},
       {label:'5+ days', fn:()=>handleTypedMessage('5 days')}]);
    return;
  }
  if (s === 3) {
    ARIA.reset(); ARIA.lastTopic = 'beginner';
    const isGym = ARIA.get('location') === 'gym';
    appendAiMsg(`Perfect. I am going to keep this really simple — because simple is what actually works when you are just starting.`);
    setTimeout(() => {
      appendAiMsg(`For the first four weeks, your only job is to show up three times a week. Not to hit personal bests — just show up and do the work.\n\nEach session do these:\n${isGym ? '• Goblet squat 3×12\n• Dumbbell bench press 3×12\n• Lat pulldown 3×12\n• Dumbbell shoulder press 3×10\n• Plank — hold as long as you can, 3 rounds' : '• Bodyweight squat 3×15\n• Push-ups 3×max reps\n• Table row 3×12\n• Reverse lunges 3×10 each leg\n• Plank — hold as long as you can, 3 rounds'}\n\nOn rest days, just walk. 7,000 steps. That is enough for now.`);
    }, 500);
    setTimeout(() => {
      appendAiMsg(`For food — do not try to overhaul everything at once, it never sticks. Just do two things this week: put a protein source in every meal (eggs, chicken, dal, paneer, yogurt), and cut out sugary drinks. Those two changes alone will make a visible difference within two weeks. What else do you want to know?`);
      appendActions([
        {label:'What should I eat?',    fn:()=>handleTypedMessage('what should I eat as a beginner')},
        {label:'Log my food',           fn:startNutritionFlow},
        {label:'Watch beginner videos', fn:()=>startEducationFlow()},
      ]);
    }, 1200);
    return;
  }
}

// ── FLOW 7: MOTIVATION ────────────────────────────────────────
function flowMotivation(text, t) {
  const s = ARIA.step;
  if (s === 0) {
    ARIA.step = 1;
    ariaAsk("I hear you — everyone hits this wall. Can you tell me what is been going on? Is it more physical (no energy, exhausted), or mental (just cannot make yourself go)?",
      [{label:'Physical — I am exhausted', fn:()=>handleTypedMessage('physically exhausted no energy')},
       {label:'Mental — I can\'t make myself go', fn:()=>handleTypedMessage('mentally unmotivated')},
       {label:'Both honestly', fn:()=>handleTypedMessage('both physical and mental')}]);
    return;
  }
  if (s === 1) {
    const isPhysical = /exhaust|tired|energy|physical|body/i.test(t);
    const isMental   = /mental|motivat|lazy|mind|can't|will not/i.test(t);
    ARIA.reset(); ARIA.lastTopic = 'motivation';

    if (isPhysical) {
      appendAiMsg("Okay — if you are genuinely exhausted, that is not a motivation problem. That is your body telling you something.");
      setTimeout(() => {
        appendAiMsg(`Let me ask you a few things. Are you sleeping at least 7 hours? Because sleep deprivation alone can make everything feel like a massive effort. Are you eating enough — genuinely eating, not under 1400 kcal? Are you training every single day without rest days? Even mild dehydration causes real fatigue.\n\nWhich of those resonates most?`);
      }, 400);
    } else {
      appendAiMsg("Honestly — motivation is not reliable for anyone. You cannot wait for it. What you need is a system that removes the need to feel motivated.");
      setTimeout(() => {
        appendAiMsg(`Three things that genuinely work:\n\nTell yourself you will just put your gym clothes on and do 2 minutes. Once you start, you almost always finish — starting is the only hard part. Book your sessions in your calendar like meetings — not optional, not something you decide on the day. And lower the bar. A 20-minute session where you just show up beats skipping completely.\n\nHas the gym been feeling like a chore lately, or is it more just finding the energy to get there?`);
      }, 400);
    }
    return;
  }
}

// ── FLOW 8: PLATEAU ──────────────────────────────────────────
function flowPlateau(text, t) {
  const s = ARIA.step;
  if (s === 0) {
    ARIA.step = 1;
    ariaAsk("Plateaus are frustrating but they are actually a sign your body has adapted — which means progress was made. Is this a fat loss plateau or a strength/performance plateau?",
      [{label:'Fat loss — weight has stalled', fn:()=>handleTypedMessage('fat loss plateau weight stalled')},
       {label:'Strength — lifts are not going up', fn:()=>handleTypedMessage('strength plateau lifts stuck')},
       {label:'Both', fn:()=>handleTypedMessage('both plateau')}]);
    return;
  }
  if (s === 1) {
    const isFat    = /fat|weight|scale|not losing/i.test(t);
    const isStrength = /strength|lift|bar|stuck|weight not/i.test(t);
    ARIA.step = 2;
    if (isFat) {
      ARIA.set('plateauType', 'fat');
      ariaAsk("How long has the weight been stuck?",
        [{label:'1–2 weeks', fn:()=>handleTypedMessage('1 to 2 weeks')},
         {label:'3–4 weeks', fn:()=>handleTypedMessage('3 to 4 weeks')},
         {label:'Over a month', fn:()=>handleTypedMessage('over a month')}]);
    } else {
      ARIA.set('plateauType', 'strength');
      ariaAsk("Are you logging your workouts and tracking your weights? And how long since your last deload week?");
    }
    return;
  }
  if (s === 2) {
    const type  = ARIA.get('plateauType') || 'fat';
    const weeks = extractNumber(t) || 3;
    ARIA.reset(); ARIA.lastTopic = 'plateau';

    if (type === 'fat') {
      const tooShort = weeks <= 2;
      appendAiMsg(tooShort
        ? "One or two weeks is actually normal fluctuation — not a true plateau. Weight can vary by 1–2 kg from water retention, sodium, and glycogen."
        : "A three-week-plus stall is a real plateau. Your body has adapted. Here is what to do:");
      setTimeout(() => {
        appendAiMsg(`Here is the thing — there are really only a few reasons this happens and most people are dealing with one specific one.\n\nThe most common by far: calorie creep. Your portions have slowly gotten a little bigger, or you have started snacking without tracking it. Reweigh your food for one week — most people find they are eating 200–400 more kcal than they think.\n\nThe second is that your body is now lighter, so it needs fewer calories. What created a deficit at 85kg might be maintenance at 78kg. Drop your target by 100–150 kcal and reassess.\n\nThird option — try a diet break. Eat at maintenance for 1–2 weeks. It sounds backwards but it resets the hormones that regulate hunger and fat metabolism. A lot of people break through right after.\n\nWhich of those sounds most like what might be happening?`);
        appendActions([
          {label:'Recalculate my targets', fn:()=>handleTypedMessage('calculate my calories')},
          {label:'Track today\'s food', fn:startNutritionFlow},
        ]);
      }, 500);
    } else {
      appendAiMsg("Strength stalls are frustrating, but they are fixable. Let me ask — when did you last take a deload week?");
      setTimeout(() => {
        appendAiMsg(`If you have been training without a proper deload in the last 6–8 weeks, that is almost certainly the issue. Your nervous system and joints accumulate fatigue that does not show up as soreness — it shows up as a cap on your performance. Take one week at half your normal sets, same weight. Come back the week after and you will likely hit a new personal best.\n\nIf you have recently deloaded and still stuck: try changing your rep range. If you have been doing 3×10, run 5×5 for four weeks. A fresh stimulus forces a new adaptation.\n\nAlso worth checking — are you eating enough? You genuinely cannot get stronger in a significant calorie deficit. And sleep — one bad night cuts strength output by up to 20%.\n\nWhat does your sleep and eating look like right now?`);
      }, 500);
    }
    return;
  }
}

// ══════════════════════════════════════════════════════════════
// DIRECT FACTUAL ANSWERS (no follow-up questions needed)
// Short, conversational, not walls of text
// ══════════════════════════════════════════════════════════════

function getFactualAnswer(t, raw) {
  const w = memory.user?.weight || ARIA.get('weight') || 70;

  // What supplements
  if (/\b(what supplements|which supplements|best supplements|supplement.*guide|should i take supplements?)\b/i.test(t))
    return { topic:'supplements', text:`Honestly? Most supplements are a waste of money. The ones that actually work:\n\nCreatine monohydrate — 5g daily, take it with anything. Most studied supplement ever made. Real strength and power benefits.\n\nWhey protein — only useful if you are genuinely struggling to get enough protein from food. Not magic, just convenient.\n\nVitamin D3 — 2000–4000 IU daily. Most Indians are deficient and do not know it. Affects energy, testosterone, immunity.\n\nBlack coffee before training — legitimate performance boost, basically free.\n\nBCAAs, fat burners, fancy pre-workouts — skip them. What specifically were you thinking of taking? I can give a better answer if I know the goal.`,
      followUp: null,
      actions: [{label:'Tell me about creatine', fn:()=>handleTypedMessage('tell me about creatine')},{label:'Do I need protein powder?', fn:()=>handleTypedMessage('do I need whey protein')}]};

  if (/\b(what is creatine|tell me about creatine|creatine)\b/i.test(t))
    return { topic:'creatine', text:`Creatine is the most proven supplement in history — over 1,000 studies. It works by saturating your muscles' phosphocreatine stores, giving you more fuel for explosive efforts.\n\nTake **5g daily** — with water, food, a shake, anything. No loading phase needed. Time of day does not matter.\n\nYou'll gain 0.5–1.5 kg on the scale in the first week — that is water pulling into your muscle cells, making them fuller. Not fat.\n\nBest Indian brands: MuscleBlaze Creatine, AS-IT-IS, MyProtein. Get plain monohydrate — ignore the expensive "fancy" forms.\n\nAre you currently taking anything, or starting from scratch?`,
      followUp: null };

  if (/\b(whey|protein powder|protein shake|do i need protein powder|do i need whey)\b/i.test(t))
    return { topic:'whey', text:`Honest answer: you do not need whey if you can hit your protein from food. It is convenient, not magic.\n\nYour protein target is roughly **${Math.round(w*1.7)}g/day**. If you are getting that from eggs, chicken, paneer, dal, and yogurt — great, skip the powder. If you are consistently falling short, a scoop of whey fills the gap.\n\n**Best Indian brands:** MuscleBlaze Biozyme, ON Gold Standard, MyProtein Impact Whey.\n\nAre you vegetarian? That changes the recommendation a bit.`,
      followUp: null };

  if (/\b(how much protein|protein.*per day|protein.*target|protein.*need)\b/i.test(t))
    return { topic:'protein_amount', text:`For ${w}kg, you want somewhere between ${Math.round(w*1.6)}g and ${Math.round(w*2.0)}g of protein a day. Aim for the higher end if you are training hard.\n\nSpread it across your meals — 30–40g per sitting is roughly the most your body can use efficiently at one time, so four meals beats one big hit.\n\nBest sources: chicken breast, eggs, paneer, Greek yogurt, dal, soya chunks. Any of those your regular go-to? I can tell you if you are likely hitting the target based on what you usually eat.`,
      followUp: null };

  if (/\b(how many calories|calorie.*need|my.*calories|calorie.*target|how.*much.*eat)\b/i.test(t)) {
    const maint = Math.round(w * 33);
    return { topic:'calories', text:`For someone around ${w}kg with moderate activity, your body burns roughly ${maint} kcal a day just to maintain your weight.\n\nSo: to lose fat you eat ${maint-500} kcal, to gain muscle you eat ${maint+300} kcal, and to maintain you eat right at ${maint}.\n\nThat said — these are estimates. Your actual number shifts based on how active you really are. Want me to get more precise? Tell me what a typical day looks like for you.`,
      followUp: null };
  }

  if (/\b(what is hiit|hiit workout|how.*do hiit|hiit for fat loss)\b/i.test(t))
    return { topic:'hiit', text:`HIIT is intervals — you go as hard as you can for a short burst, rest briefly, then repeat. Simple example: 40 seconds of jumping jacks flat out, 20 seconds rest, eight rounds. Eight minutes and it is done.\n\nIt burns 25–30% more calories than steady cardio in the same time and keeps your metabolism elevated for hours after — which is why it is so popular for fat loss.\n\nTwo to three sessions a week is enough. More than that and you just accumulate fatigue without extra benefit.\n\nWant me to lay out a specific 20-minute session you can do today?`,
      followUp: null,
      actions: [{label:'Yes, give me a session', fn:()=>handleTypedMessage('give me a 20 minute HIIT workout')},{label:'Watch HIIT videos', fn:startEducationFlow}]};

  if (/\b(intermittent fasting|16.?8|should i.*fast|is fasting good|fasting for weight loss)\b/i.test(t))
    return { topic:'fasting', text:`Intermittent fasting works — but not because of anything magical. It works because most people naturally eat less when they squeeze eating into a shorter window. That is the whole mechanism.\n\nMost popular version: 16:8. Fast from 8pm to noon the next day, eat between noon and 8pm. Simple to maintain because most of the fast happens while you are asleep.\n\nIs it better than eating three normal meals? Research says no — they produce similar results when calories are equal. It is just a different tool.\n\nWhere it breaks down: if you train in the morning, if you are someone who overeats massively once your eating window opens, or if you have blood sugar issues.\n\nAre you thinking of trying it? Tell me your training schedule and I will tell you whether it actually makes sense for you.`,
      followUp: null };

  if (/\b(what.*eat|sample.*meal|meal.*example|sample.*day|example.*diet|what.*food|diet.*example)\b/i.test(t)) {
    const isVeg = /veg/i.test(ARIA.get('diet') || '');
    const meals = isVeg ? [
      'Breakfast: 3 eggs + 2 rotis + 1 cup masala chai (no sugar)',
      'Lunch: 1 cup dal + 2 rotis + sabzi + 1 cup curd',
      'Snack: 1 cup Greek yogurt + handful of almonds',
      'Dinner: Soya chunk curry + 1 cup rice + salad',
    ] : [
      'Breakfast: 3 eggs scrambled + 2 rotis + 1 cup chai',
      'Lunch: 150g chicken + 1 cup rice + dal + sabzi',
      'Snack: Greek yogurt + banana + black coffee',
      'Dinner: 150g fish or chicken + 1 cup dal + salad',
    ];
    return { topic:'sample_meals', text:`Here is a sample day of eating. This hits roughly 2000–2200 kcal and 130–150g protein:\n\n${meals.map(m => `• ${m}`).join('\n')}\n\nThis is a template — adjust portions based on whether you want to lose, gain, or maintain. The key principle: protein at every single meal, vegetables at lunch and dinner, carbs around your workouts.\n\nWant to log what you actually ate today and see how it compares?`,
      actions:[{label:'Log my food today', fn:startNutritionFlow}]};
  }

  if (/\b(how.*lose.*belly fat|reduce.*belly|stomach.*fat|belly.*fat.*how)\b/i.test(t))
    return { topic:'belly_fat', text:`Honest answer — you cannot target belly fat specifically. Spot reduction is a myth. Your body decides where the fat comes off, and for most people the belly is genuinely one of the last places to go.\n\nWhat works is losing overall body fat through a calorie deficit, high protein (which preserves muscle and keeps you full), and managing cortisol — stress and poor sleep specifically cause your body to store fat in the belly area.\n\nAlcohol is also worth mentioning. It drives visceral (belly) fat storage more than almost anything else.\n\nHow much are we talking here — a small amount, or is it a significant issue for you?`,
      followUp: null };

  if (/\b(sleep|how much sleep|can.?t sleep|improve.*sleep|not sleeping)\b/i.test(t))
    return { topic:'sleep', text:`Sleep is probably the most underrated part of fitness — and the most commonly skimped on.\n\nHere is what happens when you are under-slept: your growth hormone drops (that is when your muscles actually repair), cortisol goes up (fat storage signal), ghrelin spikes by 24% (you will be noticeably hungrier), and your strength output falls by up to 20%. One week of 5–6 hour nights cuts fat loss by around 55% even on the exact same diet.\n\nSeven to nine hours. That is the target — not optional if you want the training to actually work.\n\nAre you not sleeping enough, or struggling with the quality of sleep when you do? The fix is different depending on which it is.`,
      followUp: null };

  if (/\b(injury|knee pain|back pain|shoulder pain|hurt|sore (knee|back|shoulder))\b/i.test(t))
    return { topic:'injury', text:`First thing I need to know — is it sharp pain during movement, or more of a dull ache that shows up after? Sharp pain during movement means stop training that movement immediately. A dull ache is usually soreness or an overuse issue that can often be trained around carefully.\n\nMost common causes: knee pain is usually weak glutes making the knee track badly. Lower back is usually poor hip hinge technique or weak core. Shoulder is usually too much pressing without enough pulling — the rear delts get neglected and the joint becomes imbalanced.\n\nTell me exactly where it hurts and when — during training, after, or constantly? The more specific you are, the more useful I can be.`,
      followUp: null };

  if (/\b(yoga|should i do yoga|is yoga good|yoga.*fitness|yoga.*weight loss)\b/i.test(t))
    return { topic:'yoga', text:`Yoga is genuinely good for fitness — especially for people who also lift, which is where it gets underrated.\n\nFor fat loss specifically, yoga alone will not create a big enough calorie deficit. But it lowers cortisol (cortisol is a fat-storage signal), improves sleep quality, and keeps you feeling good — which keeps you consistent with the things that do drive fat loss.\n\nFor gym performance, even one yoga session a week makes a real difference to hip and shoulder mobility. Better hip mobility means better squat depth. Better shoulder mobility means better pressing.\n\nAre you thinking about adding it to your current training, or more as the main thing?`,
      followUp: null };

  if (/\b(how.*gain weight|underweight|need to gain weight|too skinny|ectomorph|hard.*gain)\b/i.test(t))
    return { topic:'weight_gain', text:`Gaining weight is simple in theory — eat more than you burn — but for some people the appetite is the real barrier.\n\nYour calorie target would be around ${Math.round(w*33 + 500)} kcal a day (500 above maintenance), with ${Math.round(w*1.8)}g of protein. The protein is what ensures the weight you gain is actually muscle.\n\nIf your appetite is the problem: liquid calories are your best friend. Whole milk, smoothies, protein shakes — much easier to get down than solid food. Peanut butter, nuts, avocado, olive oil are calorie-dense without being large amounts of food. And eat on a schedule — every 3–4 hours — rather than waiting to feel hungry, because you probably will not.\n\nWhat is your current weight and how much are you trying to put on?`,
      followUp: null };


  // Cardio
  if (/\b(how.*do cardio|best cardio|cardio.*fat loss|cardio.*beginners?|how much cardio|types of cardio)\b/i.test(t))
    return { topic:'cardio', text:`For fat loss, the best cardio is the one you will actually do consistently. That said — walking is genuinely underrated. 8,000–10,000 steps a day burns 300–500 extra kcal with zero recovery cost. If you are not doing that, start there before worrying about the gym.\n\nBeyond walking: zone 2 cardio (a pace where you can hold a conversation but it is slightly uncomfortable) done 3–4 times a week for 30–45 minutes is excellent for fat loss and does not interfere with strength training.\n\nHIIT twice a week on top of that if you want to accelerate things. But do not skip the walking — most people dramatically underestimate how much it contributes.\n\nHow much cardio are you currently doing?`,
      followUp: null,
      actions: [{label:'Build me a cardio plan', fn:()=>handleTypedMessage('give me a cardio plan')},{label:'Watch cardio videos', fn:startEducationFlow}]};

  // Alcohol and fitness
  if (/\b(alcohol|drinking|can i drink|beer.*gym|wine.*fitness|alcohol.*muscle|alcohol.*fat loss)\b/i.test(t))
    return { topic:'alcohol', text:`Alcohol and fitness have a complicated relationship — but the honest answer is that moderate drinking slows progress, and heavy drinking essentially stops it.\n\nHere is what alcohol actually does: it has 7 calories per gram (between carbs and fat) — so drinks add up fast without filling you up. It suppresses growth hormone by up to 70% for the night, meaning the sleep after a night out does not give you the muscle repair you would normally get. It also disrupts sleep quality significantly even if you fall asleep easily.\n\nFor most people trying to lose fat or build muscle: 1–2 drinks occasionally will not derail you. More than that regularly, and you are meaningfully slowing things down.\n\nHow often are we talking here?`,
      followUp: null };

  // Protein timing
  if (/\b(when.*eat protein|protein.*timing|after.*workout.*protein|protein.*before.*bed|anabolic window)\b/i.test(t))
    return { topic:'timing', text:`The "30-minute anabolic window" idea is overstated — the research now shows the window is more like 3–5 hours. If you ate protein 2 hours before training, you are covered for hours after.\n\nWhat does matter: spread your protein across the day. Four meals with 30–40g each gives better muscle protein synthesis than two meals with 80g each.\n\nBefore bed is worth doing — a slow-digesting protein (Greek yogurt, cottage cheese, or casein protein) gives your muscles a slow feed overnight.\n\nBut the honest hierarchy: total daily protein first, total daily calories second, timing third. Get the first two right and timing is optimisation, not foundation.`,
      followUp: null };

  // Specific exercises asked about
  if (/\b(how.*squat|squat.*form|proper.*squat|squat.*technique)\b/i.test(t))
    return { topic:'squat', text:`The squat is one of the most powerful exercises you can do — and also one of the most commonly done wrong.\n\nThe key points: feet shoulder-width apart, toes turned out slightly (10–15 degrees). Brace your core like you are about to take a punch — not just pulling in your stomach. Push your knees out over your toes as you descend, do not let them cave inward. Go below parallel if your mobility allows — thighs at least parallel to the floor.\n\nThe most common mistake: heels rising, which means tight ankles. Fix it with ankle mobility work or by elevating your heels slightly with small plates under them.\n\nSecond most common: not bracing the core, which leads to the lower back rounding under load. Practice the brace before you add weight.\n\nWhat weight are you squatting currently?`,
      followUp: null };

  if (/\b(how.*deadlift|deadlift.*form|proper.*deadlift|deadlift.*technique|hip hinge)\b/i.test(t))
    return { topic:'deadlift', text:`The deadlift is probably the single best exercise for building total body strength — but the technique matters a lot more than with most lifts.\n\nSetup: bar over mid-foot (about 2cm from shins), hip-width stance. Hinge at the hips to reach the bar — do not squat down to it. Grip just outside your legs. Before you pull, take a deep breath, brace your core hard, create tension by "pulling the slack out of the bar" before it leaves the floor.\n\nThe pull: push the floor away rather than thinking about pulling up. Keep the bar dragging up your shins and thighs the whole way — if it drifts forward, your lower back takes the load.\n\nCommon mistakes: rounded lower back (usually from not bracing), bar too far from body, jerking the bar off the floor instead of building tension first.\n\nHave you deadlifted before, or is this your first time learning the movement?`,
      followUp: null };

  if (/\b(how.*bench press|bench press.*form|bench.*technique|chest press.*form)\b/i.test(t))
    return { topic:'bench', text:`Bench press is simple in concept but there are a few things that make a real difference.\n\nSetup: pull your shoulder blades back and together before lying down, then maintain that throughout. This protects your shoulders and creates a more stable base to press from. Feet flat on the floor.\n\nGrip: slightly wider than shoulder-width. Bar should be over your lower chest, not your neck. Lower it with control — touch your chest at the bottom for full range of motion.\n\nThe press: think about pushing yourself away from the bar rather than pushing the bar up. Drive your feet into the floor and your upper back into the bench as you press.\n\nBiggest mistake: flared elbows at 90 degrees from the body — this hammers your shoulder joint. Keep elbows at about 45–75 degrees from your torso.\n\nWhat weight are you currently working with?`,
      followUp: null };

  // Goal-setting / realism
  if (/\b(is it possible|realistic|how long.*transform|can i really|will it work|does it really work)\b/i.test(t))
    return { topic:'realistic', text:`Yes — fitness works. It is one of the most well-researched areas in all of science. The question is just whether the timeline matches your expectations.\n\nHere is what is realistic:\n\nFat loss: 0.5–1 kg per week is sustainable. At that rate, 10 kg takes 10–20 weeks — roughly 3–5 months. You will start feeling and seeing changes in 4–6 weeks if you are consistent.\n\nMuscle gain: 8–12 kg of real muscle in the first year for most people. That is genuinely significant — enough to change how you look completely. But it is a year of consistent training and eating right.\n\nStrength: most beginners more than double their lifts in the first 6 months. Progress is fast early and slows over time.\n\nThe variable is consistency. The plan matters less than showing up. What is the goal you are working toward?`,
      followUp: null };

  // What to do on a specific day
  if (/\b(what (should i|do i|exercises?|workout).*monday|what.*do.*today|what.*train.*today|what.*workout.*today)\b/i.test(t)) {
    const goal = ARIA.get('goal') || 'general';
    const isGym = ARIA.get('location') !== 'home';
    return { topic:'daily_workout', text:`For a solid training session today — if this is an upper body day:\n\nStart with your heaviest pressing movement when fresh: bench press or overhead press, 4 sets of 6–8 reps. Then a pulling movement: rows or pull-ups, 4 sets of 8–10. Add a shoulder exercise (lateral raises, 3×15), a bicep exercise (curls, 3×12), and a tricep exercise (pushdowns or skull crushers, 3×12).\n\nTotal time: 45–55 minutes. Leave 1–2 reps in the tank on most sets — you should feel challenged but not wrecked.\n\nIf it is a lower body day, tell me and I will lay that out instead.`,
      followUp: null };
  }

  // Give me a specific HIIT workout
  if (/\b(give me.*hiit|hiit.*workout|20.*minute.*hiit|hiit.*session|specific.*hiit)\b/i.test(t))
    return { topic:'hiit_session', text:`Here is a 20-minute HIIT session — no equipment needed.\n\nWarm up for 3 minutes with light movement.\n\nThen 6 rounds of this circuit (40 seconds on, 20 seconds rest each):\n• Jumping jacks\n• High knees\n• Squat jumps\n• Mountain climbers\n• Burpees\n• Skaters\n\nThat is 6 minutes per circuit, 2 full rounds, then 2 minutes to cool down.\n\nGo genuinely hard during the 40 seconds — that is the whole point of HIIT. If you can hold a conversation, you are not working hard enough.\n\nLet me know how it goes.`,
      actions:[{label:'Track this workout', fn:startActivityFlow},{label:'Watch HIIT videos', fn:startEducationFlow}]};

  // No match
  return null;
}

// ── HELPERS ───────────────────────────────────────────────────
function handleGreeting() {
  const h      = new Date().getHours();
  const streak = memory.history.streak || 0;
  const kcal   = memory.today.calories  || 0;
  const steps  = memory.today.steps     || 0;
  const name   = (memory.user?.name || '').split(' ')[0];

  const timeGreets = h < 5
    ? [`Hey${name ? ' ' + name : ''}! Up late?`]
    : h < 12
    ? [`Morning${name ? ', ' + name : ''}!`, `Good morning${name ? ', ' + name : ''}!`, `Hey${name ? ' ' + name : ''}! Starting the day right?`]
    : h < 17
    ? [`Hey${name ? ' ' + name : ''}!`, `Good afternoon${name ? ', ' + name : ''}!`, `Hey — good to see you.`]
    : [`Evening${name ? ', ' + name : ''}!`, `Good evening${name ? ', ' + name : ''}!`, `Hey${name ? ' ' + name : ''}!`];

  const g = timeGreets[Math.floor(Math.random() * timeGreets.length)];
  let msg = g + ' ';

  if (streak >= 7)      msg += `${streak} days in a row — that is genuinely impressive. `;
  else if (streak >= 3) msg += `${streak}-day streak. Keep it going. `;
  else if (streak > 0)  msg += `Day ${streak} of your streak — let us build on it. `;

  if (kcal > 1500)      msg += `${kcal} kcal eaten already today — solid. `;
  else if (steps > 8000)msg += `${steps.toLocaleString()} steps already — great movement. `;

  msg += `I am ARIA, your fitness coach. What are we working on?`;

  ariaReply(msg, [
    {label:'I want to lose weight',     fn:()=>handleTypedMessage('I want to lose weight')},
    {label:'I want to build muscle',    fn:()=>handleTypedMessage('I want to build muscle')},
    {label:'Give me a workout plan',    fn:()=>handleTypedMessage('give me a workout plan')},
    {label:'I have a fitness question', fn:()=>handleTypedMessage('what supplements should I take')},
  ]);
}

function handleCapabilities() {
  ariaReply(`I am your personal AI fitness coach. Here is what I can do:\n\n• Build you a **personalised fat loss or muscle-building plan** (just tell me your goal and I will ask the right questions)\n• Answer any **fitness, nutrition, or supplement question**\n• **Track your food** and workouts\n• Show you **workout videos** for every muscle group\n• Calculate your **BMI and daily calorie targets**\n• Connect you with **expert coaches and dietitians**\n\nJust talk to me like you'd talk to a coach. What would you like to work on?`, [
    {label:'Build me a plan', fn:()=>handleTypedMessage('build me a fitness plan')},
    {label:'I have a question', fn:()=>handleTypedMessage('how do I lose belly fat')},
  ]);
}

function handleUnknown(text) {
  const suggestions = [
    "I want to lose weight",
    "Build me a workout plan",
    "What should I eat?",
    "How much protein do I need?",
  ];
  ariaReply(`I am not quite sure what you mean — could you say it differently? I am good at things like training, nutrition, fat loss, supplements, and recovery. Try something like:`, [
    {label:'How do I lose weight?',      fn:()=>handleTypedMessage('how do I lose weight')},
    {label:'Build me a workout plan',    fn:()=>handleTypedMessage('build me a workout plan')},
    {label:'What should I eat?',         fn:()=>handleTypedMessage('what should I eat')},
    {label:'What supplements do I need?',fn:()=>handleTypedMessage('what supplements should I take')},
  ]);
}


// ── Follow-up handler for factual answers ─────────────────────
// Called when user replies to ARIA's counter-question after a
// factual answer (e.g. "Are you vegetarian?" after protein answer)
function handleFactualFollowUp(lastTopic, t, raw) {
  const w = memory.user?.weight || ARIA.get('weight') || 70;

  // After protein amount question — "what do you usually eat?"
  if (lastTopic === 'protein_amount') {
    const foods = raw.toLowerCase();
    let estimate = 0;
    if (/egg/i.test(foods)) estimate += 18;
    if (/chicken/i.test(foods)) estimate += 30;
    if (/paneer/i.test(foods)) estimate += 18;
    if (/dal/i.test(foods)) estimate += 9;
    if (/yogurt|curd/i.test(foods)) estimate += 15;
    if (/protein shake|whey/i.test(foods)) estimate += 25;
    if (/rice|roti|bread/i.test(foods)) estimate += 4;
    const target = Math.round(w * 1.7);
    if (estimate > 0) {
      const gap = target - estimate;
      if (gap <= 20) return { text: `Based on that, you are likely getting around ${estimate}g — which is quite close to your ${target}g target. You might just need to be consistent with it every day rather than adding more sources.`, nextTopic: null };
      return { text: `Based on that, you are probably hitting around ${estimate}g — you need ${target}g, so there is a gap of roughly ${gap}g. The easiest way to fill that: add one more protein-focused meal or snack. A scoop of whey protein or an extra cup of dal would mostly cover it.`, nextTopic: null };
    }
    return null;
  }

  // After calories question — user says their activity level
  if (lastTopic === 'calories') {
    let pal = 1.55;
    if (/very active|5|6|athlete|intense/i.test(t)) pal = 1.725;
    else if (/moderate|gym|3|4/i.test(t)) pal = 1.55;
    else if (/light|walk|some/i.test(t)) pal = 1.4;
    else if (/sedentary|sit|desk|barely/i.test(t)) pal = 1.2;
    const bmr  = Math.round(10 * w + 6.25 * 170 - 5 * 28 + 5);
    const tdee = Math.round(bmr * pal);
    return { text: `With that activity level, your actual maintenance is closer to ${tdee} kcal/day. So: fat loss target is ${tdee-500} kcal, muscle gain is ${tdee+300} kcal. Does that help you figure out where to set yours?`,
      actions: [{label:'Build me a full plan', fn:()=>handleTypedMessage('I want to lose weight')},{label:'Track my food', fn:startNutritionFlow}] };
  }

  // After sleep question — user says whether they can't fall asleep or bad quality
  if (lastTopic === 'sleep') {
    if (/fall asleep|cannot.*sleep|hard.*sleep|takes.*long|mind racing/i.test(t)) {
      return { text: `If you are struggling to fall asleep, the most effective things are: consistent wake time (even weekends — this is the biggest single lever), no screens 30 minutes before bed (blue light blocks melatonin), and keeping the room cool. Magnesium glycinate (200–400mg before bed) genuinely helps a lot of people — it relaxes the nervous system without making you groggy.` };
    }
    if (/wake up|staying asleep|middle of.*night|early/i.test(t)) {
      return { text: `Waking in the night is often alcohol (even one drink disrupts sleep architecture), blood sugar dips (have a small protein snack before bed), or stress cortisol spiking around 3am. Try cutting alcohol completely for two weeks and see if it changes — most people are surprised how much it affects sleep quality even at low amounts.` };
    }
    if (/not prioritis|just.*not.*sleep|busy|time/i.test(t)) {
      return { text: `Honestly — if it is a priority issue, think of it this way: you are leaving 20–30% of your fitness results on the table every night you under-sleep. The training and diet is doing the work but sleep is where it cashes out. Is there something specific making it hard to get to bed earlier?` };
    }
    return null;
  }

  // After injury question — user describes specific pain
  if (lastTopic === 'injury') {
    if (/knee/i.test(t)) {
      if (/sharp|during|squatting|going down/i.test(t)) return { text: `Sharp knee pain during squats is a signal to stop and get it looked at — especially if it is inside the knee (meniscus territory) or under the kneecap (patellofemoral). Do not push through sharp joint pain. Is it one knee or both?` };
      return { text: `Dull knee ache after training is very often a glute activation issue — when the glutes are weak, the knee compensates and takes extra load. Try adding glute bridges and clamshells to your warm-up for two weeks and see if it changes. Also make sure you are not just doing quad work — Romanian deadlifts and leg curls to balance the hamstrings help a lot.` };
    }
    if (/back|lower back/i.test(t)) {
      if (/sharp|during|deadlift|bend/i.test(t)) return { text: `Sharp lower back pain during lifting is a red flag — often a disc issue. Stop the movement that causes it and see a physio before continuing. Do not try to train through disc pain.` };
      return { text: `Dull lower back ache after training usually means one of two things: your core is not bracing properly under load, or your hips are too tight and your lower back is compensating. Strengthen your glutes and core, work on hip flexor stretching, and make sure you are bracing your core before every rep of any compound lift.` };
    }
    if (/shoulder/i.test(t)) {
      return { text: `Shoulder pain is almost always an imbalance issue — too much pressing (bench, overhead) relative to pulling (rows, face pulls). Add face pulls 3–4 times a week (15–20 reps with a band or cable) and reduce bench volume temporarily. That fixes the vast majority of training-related shoulder pain.` };
    }
    return null;
  }

  // After belly fat question — user describes amount
  if (lastTopic === 'belly_fat') {
    if (/lot|significant|big|loads|huge|massive/i.test(t)) {
      return { text: `For a significant amount, the most effective approach is a sustained calorie deficit plus stress and sleep management — cortisol is a major driver of visceral fat and you cannot out-train chronic stress. Would you like me to build you a specific fat loss plan? I just need your current weight.`,
        actions: [{label:'Build me a fat loss plan', fn:()=>handleTypedMessage('I want to lose weight')}] };
    }
    return { text: `For a smaller amount of belly fat, you are probably close to your goal already — the last bit is just about consistency with a modest deficit and keeping stress and sleep in check. What is your current weight? I can tell you exactly where your calorie target should be.` };
  }

  // After fasting question — user shares schedule
  if (lastTopic === 'fasting') {
    if (/morning.*gym|train.*morn|early.*workout|6am|7am|8am/i.test(t)) {
      return { text: `With morning training, 16:8 is going to hurt you. Training fasted is fine for light cardio but for strength work your performance drops noticeably without fuel. A better approach: eat a small meal before training (banana, a few dates, or even just milk), train, then eat your main meals through the day. You get the simplicity of fewer meals without the performance cost.` };
    }
    if (/evening|afternoon|lunch|noon/i.test(t)) {
      return { text: `Evening or afternoon training makes 16:8 a natural fit. Fast through the morning, have your first meal around noon or 1pm, train in the late afternoon or evening, and have your last meal by 8pm. That structure works well — tell me if you want help planning what to eat in that window.` };
    }
    return null;
  }

  // After yoga question — gym + yoga combo
  if (lastTopic === 'yoga') {
    if (/both|alongside|gym|as well|and/i.test(t)) {
      return { text: `Gym plus yoga is a great combination. The way I would structure it: train weights 3–4 days a week, and use 1 yoga session as active recovery — ideally the day after your hardest training day. Yin yoga or slow vinyasa works best for this. It is not rest but it is not taxing either, and your body will recover faster.` };
    }
    if (/standalone|just yoga|only yoga|main/i.test(t)) {
      return { text: `Yoga as your main activity is absolutely valid. For body composition goals, you would want to lean toward power yoga or vinyasa (higher intensity, more strength demand) over yin or gentle styles. Pair it with a calorie target and adequate protein and you will make real progress.` };
    }
    return null;
  }

  // After HIIT question — wants a session
  if (lastTopic === 'hiit') {
    if (/yes|sure|give me|yeah|okay|go ahead/i.test(t)) {
      return { text: `Here is a 20-minute HIIT session, no equipment needed.\n\nWarm up 3 minutes. Then 6 rounds of this circuit (40 seconds on, 20 seconds rest):\n• Jumping jacks\n• High knees\n• Squat jumps\n• Mountain climbers\n• Burpees\n• Skaters\n\nTwo full circuits, then 2 minutes to cool down. Go genuinely hard — if you can hold a conversation, you are not working hard enough.`,
        actions: [{label:'Track this workout', fn:startActivityFlow}] };
    }
    return null;
  }

  return null;
}


function getContextActions(topic) {
  const log   = {label:'Log food today',    fn:startNutritionFlow};
  const vids  = {label:'Workout videos',    fn:startEducationFlow};
  const track = {label:'Track activity',    fn:startActivityFlow};
  const stats = {label:'My stats',          fn:showStats};
  const supp  = {label:'Shop supplements',  fn:startShopFlow};
  const cons  = {label:'Consult dietitian', fn:startConsultationFlow};
  const physio= {label:'Consult physio',    fn:startConsultationFlow};
  const bmi   = {label:'Calculate BMI',     fn:startBmiFlow};

  const map = {
    greeting:            [],
    smalltalk:           [],
    thanks:              [],
    capabilities:        [],
    weight_loss:         [log, vids, cons],
    recomp:              [log, vids, track],
    loss_rate:           [log, stats],
    muscle:              [vids, supp, log],
    strength:            [vids, track, supp],
    progressive_overload:[vids, track],
    deload:              [track, stats],
    compound:            [vids, track],
    protein:             [log, supp],
    whey:                [supp, log],
    creatine:            [supp],
    bcaa:                [supp, log],
    supplement_guide:    [supp, log],
    preworkout:          [supp, track],
    fat_burner:          [log, vids],
    macros:              [log, cons],
    calories:            [log, bmi],
    metabolism:          [bmi, log, cons],
    fasting:             [log, cons],
    vegetarian:          [log, supp, cons],
    diet:                [log, cons],
    workout_plan:        [vids, track],
    sets_reps:           [vids, track],
    cardio:              [{label:'Cardio videos', fn:()=>startEducationFlow()}, track],
    hiit:                [{label:'HIIT videos',   fn:()=>startEducationFlow()}, track],
    yoga:                [{label:'Yoga videos',   fn:()=>startEducationFlow()}, track],
    abs:                 [vids, log, track],
    chest:               [vids, track],
    back:                [vids, track],
    shoulders:           [vids, track],
    arms:                [vids, track],
    legs:                [vids, track],
    sleep:               [stats, track],
    recovery:            [track, vids],
    stress:              [cons, track],
    hormones:            [cons, bmi],
    hydration:           [log, stats],
    warmup:              [vids, track],
    injury:              [physio, vids],
    motivation:          [vids, track, stats],
    beginner:            [vids, log, track],
    goals:               [stats, track, log],
    plateau:             [log, cons, vids],
    vitamins:            [supp, cons],
    women_lifting:       [vids, track, supp],
    timeline:            [stats, track],
    meal_timing:         [log, vids],
    meal_frequency:      [log, cons],
    morning_workout:     [vids, track],
    preworkout_meal:     [log],
    postworkout_meal:    [log],
    steroids:            [cons],
  };
  return map[topic] || [log, vids, stats];
}
function handleGeneral(text) {
  if (/\d+(g|kg|ml|cup|bowl|piece|egg|roti|slice)/i.test(text) || /^i (ate|had|drank)/i.test(text)) {
    parseFoodText(text); return;
  }
  if (/\d+\s*(km|min|steps?|mile)/i.test(text)) {
    parseActivityText(text); return;
  }
  // Unknown question — give a helpful nudge
  appendAiMsg("I did not quite catch that. I can answer questions about **nutrition, workouts, supplements, fat loss, muscle building, or specific exercises**. Try asking something like: *How do I lose weight?*, *What is creatine?*, or *Give me a 4-day workout plan*.");
  appendActions([
    {label:'How do I lose weight?',   fn:()=>handleTypedMessage('How do I lose weight?')},
    {label:'What should I eat?',      fn:()=>handleTypedMessage('What should I eat?')},
    {label:'Build muscle guide',      fn:()=>handleTypedMessage('How do I build muscle?')},
    {label:'Workout plan',            fn:()=>handleTypedMessage('Give me a workout plan')},
  ]);
}

// ══════════════════════════════════════════
// MODULE 1 — GAME  (with scoring integration)
// ══════════════════════════════════════════

// Persistent leaderboard rivals
const RIVALS = [
  { name:'Priya S.',  score:2950 },
  { name:'Rahul M.',  score:2710 },
  { name:'Sanya K.',  score:2440 },
  { name:'Dev K.',    score:1980 },
];

// Game session state
let gameTimer    = null;
let gameSecs     = 0;
let gameScore    = 0;   // live score from iframe
let gameBest     = 0;   // best score this platform session
let gameKcal     = 0;
let gameDodge    = 0;
let gameLevel    = 1;
let gameSessionActive = false;

// Load persistent best score
(function loadGameBest() {
  try {
    const gs = JSON.parse(localStorage.getItem('aria_game_v2') || '{}');
    gameBest = gs.bestScore || 0;
  } catch {}
})();

// ── postMessage listener — receives live + final scores from game.html iframe ──
window.addEventListener('message', e => {
  if (!e.data || !e.data.type) return;

  if (e.data.type === 'ARIA_GAME_LIVE') {
    // Live score update while game is running
    gameScore   = e.data.score       || gameScore;
    gameSecs    = e.data.sessionSecs || gameSecs;
    gameLevel   = e.data.level       || gameLevel;
    updateGameHUD();
  }

  if (e.data.type === 'ARIA_GAME_SCORE') {
    // Game over — final score received
    gameScore   = e.data.score       || 0;
    gameKcal    = e.data.kcal        || 0;
    gameDodge   = e.data.dodgeCount  || 0;
    gameLevel   = e.data.level       || 1;
    gameSecs    = e.data.sessionSecs || gameSecs;
    const isNewBest = e.data.isNewBest || (gameScore > gameBest);
    if (isNewBest) gameBest = gameScore;
    updateGameHUD();
    updateLeaderboard(gameScore);
    // Auto-save to platform stats
    integrateGameScore(gameScore, gameKcal, gameSecs, gameDodge, gameLevel, isNewBest);
  }

  if (e.data.type === 'ARIA_GAME_CLOSE') {
    closeGameModal();
  }
});

function updateGameHUD() {
  const m = String(Math.floor(gameSecs/60)).padStart(2,'0');
  const s = String(gameSecs%60).padStart(2,'0');
  const gmTime  = document.getElementById('gm-time');
  const gmScore = document.getElementById('gm-score');
  const gmBest  = document.getElementById('gm-best');
  const gmCals  = document.getElementById('gm-cals');
  if (gmTime)  gmTime.textContent  = `${m}:${s}`;
  if (gmScore) gmScore.textContent = gameScore.toLocaleString();
  if (gmBest)  gmBest.textContent  = gameBest > 0 ? gameBest.toLocaleString() : '—';
  if (gmCals)  gmCals.textContent  = gameKcal;
}

function updateLeaderboard(currentScore) {
  // Build merged leaderboard: rivals + player's current score
  const entries = [...RIVALS];

  // Check if player's best already in memory
  const platformBest = memory.gameStats ? memory.gameStats.bestScore : 0;
  const displayScore = Math.max(currentScore, platformBest);

  // Sort all entries, then insert player
  const allEntries = [...entries, { name:'You', score: displayScore, isYou: true }]
    .sort((a, b) => b.score - a.score);

  const lb = document.getElementById('lb-list');
  if (!lb) return;
  lb.innerHTML = allEntries.slice(0, 6).map((e, i) => {
    const cls  = e.isYou ? 'lb-row you' : 'lb-row';
    const name = e.isYou ? `${i+1}. You — ${displayScore.toLocaleString()}` : `${i+1}. ${e.name} — ${e.score.toLocaleString()}`;
    return `<div class="${cls}">${name}</div>`;
  }).join('');

  // Also update the leaderboard player chip in real-time if score is live
  const youRow = lb.querySelector('.you');
  if (youRow && currentScore > 0) {
    const rank = allEntries.findIndex(e => e.isYou) + 1;
    youRow.textContent = `${rank}. You — ${displayScore.toLocaleString()}`;
  }
}

function integrateGameScore(score, kcal, secs, dodged, lvl, isNewBest) {
  // Initialize gameStats in memory if absent
  if (!memory.gameStats) {
    memory.gameStats = { bestScore:0, totalGames:0, totalKcal:0, totalDodged:0, highestLevel:1, scores:[] };
  }
  const gs = memory.gameStats;
  if (score > gs.bestScore) gs.bestScore = score;
  gs.totalGames++;
  gs.totalKcal    += kcal;
  gs.totalDodged  += dodged;
  if (lvl > gs.highestLevel) gs.highestLevel = lvl;
  gs.scores.push({ score, kcal, secs, date: new Date().toISOString() });
  if (gs.scores.length > 20) gs.scores = gs.scores.slice(-20);

  // Merge into platform fitness stats
  memory.today.burnedCal += kcal;
  memory.today.activeMin += Math.floor(secs/60);

  saveMem({ today: memory.today, gameStats: gs });
  updateVitalChips();
  gameBest = gs.bestScore;

  // Update leaderboard with confirmed saved best
  updateLeaderboard(gs.bestScore);
}

function launchGame() {
  hideWelcome();
  const savedBest = memory.gameStats ? memory.gameStats.bestScore : 0;
  const bestTxt   = savedBest > 0 ? ` Your personal best is **${savedBest.toLocaleString()}**.` : '';
  appendAiMsg(`**Fitness game launching.** Your webcam will activate for gesture control — raise both hands to jump, squat to slide, lean head left or right to change lane.${bestTxt}`);
  setTimeout(() => openGameModal(), 400);
}

function openGameModal() {
  const modal = document.getElementById('game-modal');
  modal.classList.remove('hidden');

  // Reset session counters
  gameSecs  = 0; gameScore = 0; gameKcal = 0;
  gameDodge = 0; gameLevel = 1; gameSessionActive = true;

  // Restore leaderboard
  updateLeaderboard(memory.gameStats ? memory.gameStats.bestScore : 0);
  updateGameHUD();

  // Wall-clock timer for the HUD (game iframe posts exact secs too)
  clearInterval(gameTimer);
  gameTimer = setInterval(() => {
    if (gameSessionActive) {
      gameSecs++;
      gameKcal = Math.round(6 * 70 * gameSecs / 3600);
      updateGameHUD();
    }
  }, 1000);

  // Send current difficulty to game iframe
  const activeDiff = document.querySelector('.diff-btn.active');
  if (activeDiff) sendDifficultyToGame(activeDiff.dataset.d);
}

function closeGameModal() {
  clearInterval(gameTimer);
  gameSessionActive = false;
  const modal = document.getElementById('game-modal');
  modal.style.transition = 'opacity .3s ease';
  modal.style.opacity = '0';
  setTimeout(() => {
    modal.classList.add('hidden');
    modal.style.opacity = '';
    modal.style.transition = '';
  }, 300);

  // If game ended with score (from postMessage) — already handled by integrateGameScore
  // Only show summary if we have a meaningful session
  if (gameSecs > 5) {
    const gs      = memory.gameStats;
    const isNewBest = gs && gameScore > 0 && gameScore >= gs.bestScore;
    const newBestTxt = isNewBest ? ' **New personal best!**' : '';
    const totalTxt   = gs ? ` · Career total: **${gs.totalGames} games**, **${Math.round(gs.totalKcal)} kcal burned**` : '';

    if (gameScore > 0) {
      appendAiMsg(
        `**Game session complete.**\n\nScore: **${gameScore.toLocaleString()}** · Level **${gameLevel}** reached · **${gameDodge} obstacles** dodged · **${gameKcal} kcal** burned.${newBestTxt}${totalTxt}`
      );
    } else {
      // Fallback if no score received from iframe (e.g. before game was started)
      const cal = gameKcal || Math.floor(gameSecs * 0.13);
      appendAiMsg(
        `**Game session complete.**\n\nPlayed for **${Math.floor(gameSecs/60)}m ${gameSecs%60}s** · burned approximately **${cal} kcal**.`
      );
      // Still log the kcal
      memory.today.burnedCal += cal;
      memory.today.activeMin += Math.floor(gameSecs/60);
      saveMem({today: memory.today}); updateVitalChips();
    }

    appendActions([
      {label:'Play Again',    fn: launchGame},
      {label:'View Stats',    fn: showStats},
      {label:'Log a Meal',    fn: startNutritionFlow},
    ]);
  }
}

function sendDifficultyToGame(difficulty) {
  const iframe = document.getElementById('game-iframe');
  if (!iframe || !iframe.contentWindow) return;
  try {
    iframe.contentWindow.postMessage({ type:'ARIA_SET_DIFFICULTY', difficulty }, '*');
  } catch(e) {}
}

// ══════════════════════════════════════════
// MODULE 2 — NUTRITION FLOW
// ══════════════════════════════════════════
const FOOD_DB = {
  'oatmeal':       {cal:148,p:5.5,c:27,f:2.9}, 'banana':  {cal:89,p:1.1,c:23,f:0.3},
  'egg':           {cal:78, p:6,  c:.6,f:5  }, 'eggs':    {cal:78,p:6,c:.6,f:5},
  'rice':          {cal:206,p:4.3,c:45,f:.4 }, 'chicken': {cal:165,p:31,c:0,f:3.6},
  'bread':         {cal:79, p:2.7,c:15,f:1  }, 'milk':    {cal:61,p:3.2,c:4.8,f:3.3},
  'toast':         {cal:70, p:2.5,c:13,f:1  }, 'apple':   {cal:52,p:.3,c:14,f:.2},
  'protein shake': {cal:120,p:25, c:5, f:1.5}, 'almonds': {cal:164,p:6,c:6,f:14},
  'pasta':         {cal:220,p:8,  c:43,f:1.3}, 'salmon':  {cal:208,p:28,c:0,f:10},
  'roti':          {cal:104,p:3,  c:20,f:2  }, 'dal':     {cal:116,p:8,c:20,f:.4},
  'coffee':        {cal:5,  p:.3, c:1, f:0  }, 'orange':  {cal:47,p:.9,c:12,f:.1},
  'yogurt':        {cal:59, p:10, c:3.6,f:.4},
};

function startNutritionFlow() {
  hideWelcome();
  askChoice("How would you like to log your meal?", [
    {label:'Type my meal',       fn: () => nutritionTypeFlow()},
    {label:'Voice input',        fn: () => nutritionVoiceFlow()},
    {label:'Upload food photo',  fn: () => nutritionPhotoFlow()},
  ]);
}

function nutritionTypeFlow() {
  askInput("Tell me what you ate (e.g. *\"2 eggs and toast with coffee\"*):",
    "Type your meal here…",
    (text) => { parseFoodText(text); }
  );
}

function nutritionVoiceFlow() {
  hideWelcome();
  appendAiMsg("**Listening for your meal.** Speak now.");
  document.getElementById('tb-status').textContent = 'Listening…';

  if (!('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
    setTimeout(() => {
      document.getElementById('tb-status').textContent = 'Ready';
      const examples = ['I had oatmeal and a banana','Two eggs and toast with coffee','Rice and chicken for lunch'];
      const text = examples[Math.floor(Math.random()*examples.length)];
      appendUserMsg(text);
      parseFoodText(text);
    }, 2000);
    return;
  }

  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const rec = new SR(); rec.lang='en-IN'; rec.continuous=false; rec.interimResults=false;
  rec.onresult = e => {
    const text = e.results[0][0].transcript;
    document.getElementById('tb-status').textContent = 'Ready';
    appendUserMsg(text);
    parseFoodText(text);
  };
  rec.onerror = () => {
    document.getElementById('tb-status').textContent = 'Ready';
    appendAiMsg("Could not capture audio. Using a simulated example.");
    const text = 'I had oatmeal with banana for breakfast';
    appendUserMsg(text); parseFoodText(text);
  };
  rec.start();
}

function nutritionPhotoFlow() {
  hideWelcome();
  const body = appendAiMsg("Upload a photo of your food and ARIA will analyze it.");
  const zone = document.createElement('div'); zone.className = 'flow-upload-zone';
  zone.innerHTML = `
    <div class="fuz-svg"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg></div>
    <div class="fuz-text">Tap to <span>choose a photo</span></div>`;
  const fi = document.createElement('input'); fi.type='file'; fi.accept='image/*'; fi.hidden=true;
  zone.onclick = () => fi.click();
  fi.onchange = e => {
    const file = e.target.files[0]; if(!file) return;
    zone.style.opacity='.5'; zone.style.pointerEvents='none';
    appendUserMsg(`Photo: ${file.name.substring(0,28)}`);
    const tid = appendThinking();
    setTimeout(() => { removeThinking(tid); handleFoodPhoto(file); }, 1600);
  };
  body.appendChild(zone); body.appendChild(fi); scrollChat();
}

const PHOTO_FOODS = [
  {name:'Grilled Chicken Bowl',cal:520,p:42,c:38,f:16},
  {name:'Avocado Toast',       cal:310,p:10,c:28,f:18},
  {name:'Protein Pancakes',    cal:420,p:32,c:42,f:12},
  {name:'Vegetable Stir Fry',  cal:280,p:9, c:35,f:9 },
  {name:'Egg White Omelette',  cal:180,p:28,c:3, f:5 },
];

function handleFoodPhoto(file) {
  const result = PHOTO_FOODS[Math.floor(Math.random()*PHOTO_FOODS.length)];
  const url = URL.createObjectURL(file);
  memory.today.calories += result.cal;
  memory.today.protein  += result.p;
  memory.today.carbs    += result.c;
  memory.today.fat      += result.f;
  memory.today.meals.push({name:result.name, cal:result.cal});
  saveMem({today:memory.today}); updateVitalChips();

  const imgHtml = `<div style="margin:.5rem 0"><img src="${url}" style="width:100%;max-width:260px;border-radius:8px;border:1px solid var(--border);display:block"/></div>`;
  const confirmHtml = buildMealCard([{name:result.name,cal:result.cal,p:result.p,c:result.c,f:result.f}], result.cal, result.p, result.c, result.f);
  appendAiMsg(`**AI analysis complete.**\n\nDetected: **${result.name}**`, imgHtml + confirmHtml);
  appendActions([
    {label:'Daily summary',    fn: showStats},
    {label:'Log another meal', fn: startNutritionFlow},
  ]);
}

function parseFoodText(text) {
  const lower = text.toLowerCase();
  const parsed = [];
  let totCal=0,totP=0,totC=0,totF=0;

  for (const [food,data] of Object.entries(FOOD_DB)) {
    const re = new RegExp(`(\\d+)?\\s*${food}`, 'i');
    const m = lower.match(re);
    if (m) {
      const qty = parseInt(m[1])||1;
      parsed.push({name: food, qty, cal:data.cal*qty, p:data.p*qty, c:data.c*qty, f:data.f*qty});
      totCal+=data.cal*qty; totP+=data.p*qty; totC+=data.c*qty; totF+=data.f*qty;
    }
  }

  if (!parsed.length) {
    totCal=200+Math.floor(Math.random()*300); totP=10+Math.floor(Math.random()*20);
    totC=20+Math.floor(Math.random()*40);     totF=5+Math.floor(Math.random()*15);
    parsed.push({name:'your meal',qty:1,cal:totCal,p:totP,c:totC,f:totF});
  }

  memory.today.calories += totCal;
  memory.today.protein  += totP;
  memory.today.carbs    += totC;
  memory.today.fat      += totF;
  memory.today.meals.push({name:parsed.map(f=>f.name).join(', '), cal:totCal});
  saveMem({today:memory.today}); updateVitalChips();

  const dailyPct  = Math.min(100, Math.round(memory.today.calories/2200*100));
  const confirmHtml = buildMealCard(parsed, totCal, totP, totC, totF);
  const nutrHtml    = buildNutrBar(memory.today.calories, 2200, dailyPct);

  appendAiMsg(`Logged. **${totCal} kcal** added — you are at **${memory.today.calories} kcal** today (${dailyPct}% of goal).`, confirmHtml + nutrHtml);
  appendActions([
    {label:'Full summary',  fn: showStats},
    {label:'Log more',      fn: startNutritionFlow},
    {label:'Work it off',   fn: launchGame},
  ]);
}

// ── Food images (real photographs) ──────────────────────────
const FOOD_IMAGES = {
  oatmeal:        'https://images.unsplash.com/photo-1517673400267-0251440c45dc?w=120&h=120&fit=crop&q=80',
  banana:         'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=120&h=120&fit=crop&q=80',
  egg:            'https://images.unsplash.com/photo-1582169296194-e4d644c48063?w=120&h=120&fit=crop&q=80',
  eggs:           'https://images.unsplash.com/photo-1582169296194-e4d644c48063?w=120&h=120&fit=crop&q=80',
  rice:           'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=120&h=120&fit=crop&q=80',
  chicken:        'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?w=120&h=120&fit=crop&q=80',
  bread:          'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=120&h=120&fit=crop&q=80',
  milk:           'https://images.unsplash.com/photo-1563636619-e9143da7973b?w=120&h=120&fit=crop&q=80',
  toast:          'https://images.unsplash.com/photo-1525351484163-7529414344d8?w=120&h=120&fit=crop&q=80',
  apple:          'https://images.unsplash.com/photo-1570913149827-d2ac84ab3f9a?w=120&h=120&fit=crop&q=80',
  'protein shake':'https://images.unsplash.com/photo-1622485831930-34623baafb40?w=120&h=120&fit=crop&q=80',
  almonds:        'https://images.unsplash.com/photo-1508061253366-f7da158b6d46?w=120&h=120&fit=crop&q=80',
  pasta:          'https://images.unsplash.com/photo-1551183053-bf91a1d81141?w=120&h=120&fit=crop&q=80',
  salmon:         'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?w=120&h=120&fit=crop&q=80',
  roti:           'https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=120&h=120&fit=crop&q=80',
  dal:            'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=120&h=120&fit=crop&q=80',
  coffee:         'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=120&h=120&fit=crop&q=80',
  orange:         'https://images.unsplash.com/photo-1547514701-42fee3e453c9?w=120&h=120&fit=crop&q=80',
  yogurt:         'https://images.unsplash.com/photo-1488477181946-6428a0291777?w=120&h=120&fit=crop&q=80',
};
const FOOD_IMG_DEFAULT = 'https://images.unsplash.com/photo-1476224203421-9ac39bcb3327?w=120&h=120&fit=crop&q=80';

function getFoodImage(name) {
  return FOOD_IMAGES[name.toLowerCase()] || FOOD_IMG_DEFAULT;
}

function buildMealCard(foods, totCal, totP, totC, totF) {
  const foodItems = foods.map(f => `
    <div class="mc-food-item">
      <div class="mc-food-img">
        <img src="${getFoodImage(f.name)}" alt="${f.name}" loading="lazy"
             onerror="this.style.display='none';this.parentNode.classList.add('mc-food-img-fallback')"/>
      </div>
      <div class="mc-food-info">
        <div class="mc-food-name">${f.qty > 1 ? f.qty + 'x ' : ''}${f.name}</div>
        <div class="mc-food-cal">${f.cal} kcal</div>
      </div>
    </div>`).join('');

  // Macro ring percentages
  const macroTotal = totP + totC + totF || 1;
  const pPct = Math.round((totP / macroTotal) * 100);
  const cPct = Math.round((totC / macroTotal) * 100);
  const fPct = Math.round((totF / macroTotal) * 100);

  return `
  <div class="meal-confirm">
    <div class="mc-header"><div class="mc-check">✓</div> Meal logged successfully</div>
    <div class="mc-food-grid">${foodItems}</div>
    <div class="mc-divider"></div>
    <div class="mc-total-row">
      <span class="mc-total-label">Total</span>
      <span class="mc-total-val">${totCal} kcal</span>
    </div>
    <div class="mc-macros">
      <div class="mcm-item">
        <div class="mcm-ring" style="background:conic-gradient(var(--saffron) ${pPct}%, var(--border) ${pPct}%)"></div>
        <span class="mcm-val">${Math.round(totP)}g</span>
        <span class="mcm-lbl">Protein</span>
      </div>
      <div class="mcm-item">
        <div class="mcm-ring" style="background:conic-gradient(var(--saffron-d) ${cPct}%, var(--border) ${cPct}%)"></div>
        <span class="mcm-val">${Math.round(totC)}g</span>
        <span class="mcm-lbl">Carbs</span>
      </div>
      <div class="mcm-item">
        <div class="mcm-ring" style="background:conic-gradient(var(--dim) ${fPct}%, var(--border) ${fPct}%)"></div>
        <span class="mcm-val">${Math.round(totF)}g</span>
        <span class="mcm-lbl">Fat</span>
      </div>
      <div class="mcm-item mcm-kcal">
        <div class="mcm-ring mcm-ring-kcal" style="background:conic-gradient(var(--jade) 100%, var(--border) 100%)"></div>
        <span class="mcm-val">${totCal}</span>
        <span class="mcm-lbl">kcal</span>
      </div>
    </div>
  </div>`;
}

function buildNutrBar(consumed, target, pct) {
  return `
  <div class="nutr-summary" style="margin-top:.6rem">
    <div class="ns-title">Daily Progress</div>
    <div class="ns-progress">
      <div class="ns-bar-track"><div class="ns-bar-fill" style="width:${pct}%"></div></div>
      <div class="ns-pct">${consumed} / ${target} kcal (${pct}%)</div>
    </div>
    <div class="ns-macros">
      <div class="ns-macro"><div class="ns-macro-val">${memory.today.protein}g</div><div class="ns-macro-lbl">Protein</div></div>
      <div class="ns-macro"><div class="ns-macro-val">${memory.today.carbs}g</div><div class="ns-macro-lbl">Carbs</div></div>
      <div class="ns-macro"><div class="ns-macro-val">${memory.today.fat}g</div><div class="ns-macro-lbl">Fat</div></div>
    </div>
  </div>`;
}

// ══════════════════════════════════════════
// MODULE 3 — ACTIVITY FLOW
// ══════════════════════════════════════════
const ACTIVITIES = [
  {type:'Running',  abbr:'RUN', met:8,   color:'var(--blue)',
   icon:`<svg width="22" height="22" viewBox="0 0 48 48" fill="none" stroke="var(--saffron-d)" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="28" cy="7" r="4" fill="none"/><path d="M18 18L25 14L32 18L28 28"/><path d="M25 14L20 24L12 28"/><path d="M28 28L20 38L14 42"/><path d="M28 28L36 36L40 44"/><path d="M32 18L40 14"/><path d="M14 42L10 44" stroke-width="3"/><path d="M40 44L44 42" stroke-width="3"/></svg>`},
  {type:'Jogging',  abbr:'JOG', met:7,   color:'var(--blue-m)',
   icon:`<svg width="22" height="22" viewBox="0 0 48 48" fill="none" stroke="var(--saffron-d)" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="26" cy="7" r="4" fill="none"/><path d="M22 16L26 13L30 18L27 28"/><path d="M26 13L22 22L16 26"/><path d="M27 28L22 36L18 42"/><path d="M27 28L33 36L36 44"/><path d="M30 18L36 16"/><path d="M18 42L15 44" stroke-width="3"/><path d="M36 44L39 43" stroke-width="3"/></svg>`},
  {type:'Walking',  abbr:'WALK',met:3.5, color:'var(--green)',
   icon:`<svg width="22" height="22" viewBox="0 0 48 48" fill="none" stroke="var(--saffron-d)" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="24" cy="7" r="4" fill="none"/><path d="M24 13L24 28"/><path d="M24 20L17 26"/><path d="M24 20L31 26"/><path d="M24 28L19 38L16 44"/><path d="M24 28L29 38L32 44"/><path d="M16 44L13 45" stroke-width="3"/><path d="M32 44L35 45" stroke-width="3"/></svg>`},
  {type:'Cycling',  abbr:'CYC', met:6,   color:'var(--amber)',
   icon:`<svg width="22" height="22" viewBox="0 0 48 48" fill="none" stroke="var(--saffron-d)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="34" r="8" fill="none"/><circle cx="36" cy="34" r="8" fill="none"/><circle cx="26" cy="12" r="4" fill="none"/><path d="M12 34L22 20L36 34"/><path d="M22 20L26 16"/><path d="M22 20L18 26"/><path d="M26 16L32 14"/></svg>`},
  {type:'Swimming', abbr:'SWIM',met:7,   color:'var(--blue)',
   icon:`<svg width="22" height="22" viewBox="0 0 48 48" fill="none" stroke="var(--saffron-d)" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="10" cy="18" r="4" fill="none"/><path d="M16 18L34 15"/><path d="M22 17L18 24"/><path d="M28 16L36 10"/><path d="M34 15L40 20"/><path d="M34 15L42 13"/><path d="M4 32C8 28 12 28 16 32S24 36 28 32S36 28 40 32S44 36 48 32" stroke-width="2.5"/><path d="M4 38C8 34 12 34 16 38S24 42 28 38S36 34 40 38S44 42 48 38" stroke-width="2" opacity=".5"/></svg>`},
  {type:'Gym',      abbr:'GYM', met:5,   color:'var(--red)',
   icon:`<svg width="22" height="22" viewBox="0 0 48 48" fill="none" stroke="var(--saffron-d)" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="24" cy="7" r="4" fill="none"/><path d="M24 13L24 28"/><path d="M24 28L18 38L16 44"/><path d="M24 28L30 38L32 44"/><path d="M24 18L14 14"/><path d="M24 18L34 14"/><line x1="8" y1="10" x2="8" y2="18" stroke-width="4"/><line x1="40" y1="10" x2="40" y2="18" stroke-width="4"/><line x1="8" y1="14" x2="14" y2="14"/><line x1="34" y1="14" x2="40" y2="14"/></svg>`},
];

let activityTimerRef = null, activitySecs = 0, selectedActivity = null;

function startActivityFlow() {
  hideWelcome();
  appendAiMsg("**What activity do you want to track?** Choose one to start a session:");

  const msgs = document.getElementById('messages');
  const wrap = document.createElement('div'); wrap.className = 'msg-ai';
  const av   = document.createElement('div'); av.className   = 'msg-ai-av'; av.textContent = 'A';
  const body = document.createElement('div'); body.className = 'msg-ai-body';

  const grid = document.createElement('div'); grid.className = 'act-type-grid';
  ACTIVITIES.forEach((act, i) => {
    const btn = document.createElement('button'); btn.className = 'act-type-btn';
    btn.style.animationDelay = `${i * 0.07}s`;
    btn.innerHTML = `<span class="at-icon">${act.icon}</span><span class="at-label">${act.type}</span>`;
    btn.onclick = () => {
      grid.querySelectorAll('.act-type-btn').forEach(b=>{b.disabled=true;b.style.opacity='.5'});
      btn.style.opacity='1'; btn.classList.add('selected');
      appendUserMsg(act.type);
      openActivityModal(act);
    };
    grid.appendChild(btn);
  });

  body.appendChild(grid);
  wrap.appendChild(av); wrap.appendChild(body); msgs.appendChild(wrap); scrollChat();
}

function openActivityModal(act) {
  selectedActivity = act;
  activitySecs = 0;
  const modal = document.getElementById('activity-modal');
  document.getElementById('act-modal-title').textContent = `${act.type} Tracker`;
  document.getElementById('activity-modal-body').innerHTML = buildActivitySelectUI(act);
  modal.classList.remove('hidden');

  document.getElementById('lt-start-btn').onclick = () => startLiveTracking(act);
  document.getElementById('activity-close').onclick = () => {
    clearInterval(activityTimerRef);
    modal.classList.add('hidden');
  };
}

// Animated activity illustrations for the live tracker
const ACTIVITY_ANIM = {
  Running: `<svg class="lt-anim-icon" viewBox="0 0 120 120" fill="none">
    <g class="lt-runner">
      <circle cx="68" cy="18" r="9" fill="var(--saffron)" opacity=".85"/>
      <path d="M65 27L58 52" stroke="var(--saffron-d)" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M62 38L44 46" stroke="var(--saffron-d)" stroke-width="3" stroke-linecap="round"/>
      <path d="M62 38L80 42" stroke="var(--saffron-d)" stroke-width="3" stroke-linecap="round"/>
      <path d="M58 52L40 76L32 98" stroke="var(--saffron-d)" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M58 52L76 72L86 96" stroke="var(--saffron-d)" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
    </g>
    <path class="lt-ground" d="M15 104h90" stroke="var(--border-2)" stroke-width="2" stroke-dasharray="6 5"/>
  </svg>`,
  Jogging: `<svg class="lt-anim-icon" viewBox="0 0 120 120" fill="none">
    <g class="lt-jogger">
      <circle cx="62" cy="18" r="9" fill="var(--saffron)" opacity=".85"/>
      <path d="M60 27L57 54" stroke="var(--saffron-d)" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M59 40L46 50" stroke="var(--saffron-d)" stroke-width="3" stroke-linecap="round"/>
      <path d="M59 40L74 46" stroke="var(--saffron-d)" stroke-width="3" stroke-linecap="round"/>
      <path d="M57 54L44 78L40 98" stroke="var(--saffron-d)" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M57 54L70 76L76 98" stroke="var(--saffron-d)" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
    </g>
    <path class="lt-ground" d="M15 104h90" stroke="var(--border-2)" stroke-width="2" stroke-dasharray="6 5"/>
  </svg>`,
  Walking: `<svg class="lt-anim-icon" viewBox="0 0 120 120" fill="none">
    <g class="lt-walker">
      <circle cx="60" cy="18" r="9" fill="var(--saffron)" opacity=".85"/>
      <path d="M60 27L60 56" stroke="var(--saffron-d)" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M60 40L48 52" stroke="var(--saffron-d)" stroke-width="3" stroke-linecap="round"/>
      <path d="M60 40L72 52" stroke="var(--saffron-d)" stroke-width="3" stroke-linecap="round"/>
      <path d="M60 56L48 80L44 98" stroke="var(--saffron-d)" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M60 56L72 80L76 98" stroke="var(--saffron-d)" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
    </g>
    <path class="lt-ground" d="M15 104h90" stroke="var(--border-2)" stroke-width="2" stroke-dasharray="6 5"/>
  </svg>`,
  Cycling: `<svg class="lt-anim-icon" viewBox="0 0 120 120" fill="none">
    <g class="lt-cyclist">
      <circle cx="62" cy="28" r="8" fill="var(--saffron)" opacity=".85"/>
      <path d="M58 36L52 54" stroke="var(--saffron-d)" stroke-width="3" stroke-linecap="round"/>
      <path d="M55 44L68 40" stroke="var(--saffron-d)" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M52 54L35 80" stroke="var(--saffron-d)" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M52 54L85 80" stroke="var(--saffron-d)" stroke-width="2.5" stroke-linecap="round"/>
    </g>
    <circle class="lt-wheel-l" cx="35" cy="82" r="16" stroke="var(--saffron-d)" stroke-width="2.5" fill="none" stroke-dasharray="8 6"/>
    <circle class="lt-wheel-r" cx="85" cy="82" r="16" stroke="var(--saffron-d)" stroke-width="2.5" fill="none" stroke-dasharray="8 6"/>
  </svg>`,
  Swimming: `<svg class="lt-anim-icon" viewBox="0 0 120 120" fill="none">
    <g class="lt-swimmer">
      <circle cx="28" cy="46" r="8" fill="var(--saffron)" opacity=".85"/>
      <path d="M36 46L82 42" stroke="var(--saffron-d)" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M50 44L40 56" stroke="var(--saffron-d)" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M65 43L78 34" stroke="var(--saffron-d)" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M82 42L96 50" stroke="var(--saffron-d)" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M82 42L94 38" stroke="var(--saffron-d)" stroke-width="2.5" stroke-linecap="round"/>
    </g>
    <path class="lt-wave-1" d="M0 70c10-6 20-6 30 0s20 6 30 0 20-6 30 0 20 6 30 0 20-6 30 0" stroke="var(--saffron)" stroke-width="2.5" opacity=".3" fill="none"/>
    <path class="lt-wave-2" d="M0 82c10-5 20-5 30 0s20 5 30 0 20-5 30 0 20 5 30 0 20-5 30 0" stroke="var(--saffron)" stroke-width="2" opacity=".2" fill="none"/>
    <path class="lt-wave-3" d="M0 94c10-4 20-4 30 0s20 4 30 0 20-4 30 0 20 4 30 0 20-4 30 0" stroke="var(--saffron)" stroke-width="1.5" opacity=".15" fill="none"/>
  </svg>`,
  Gym: `<svg class="lt-anim-icon" viewBox="0 0 120 120" fill="none">
    <circle cx="60" cy="18" r="9" fill="var(--saffron)" opacity=".85"/>
    <path d="M60 27L60 58" stroke="var(--saffron-d)" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M60 58L48 84L44 102" stroke="var(--saffron-d)" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M60 58L72 84L76 102" stroke="var(--saffron-d)" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
    <g class="lt-barbell">
      <path d="M60 36L38 36" stroke="var(--saffron-d)" stroke-width="3" stroke-linecap="round"/>
      <path d="M60 36L82 36" stroke="var(--saffron-d)" stroke-width="3" stroke-linecap="round"/>
      <line x1="32" y1="36" x2="38" y2="36" stroke="var(--saffron-d)" stroke-width="3" stroke-linecap="round"/>
      <line x1="82" y1="36" x2="88" y2="36" stroke="var(--saffron-d)" stroke-width="3" stroke-linecap="round"/>
      <rect x="24" y="28" width="10" height="16" rx="2.5" fill="var(--saffron)" opacity=".25" stroke="var(--saffron-d)" stroke-width="2"/>
      <rect x="86" y="28" width="10" height="16" rx="2.5" fill="var(--saffron)" opacity=".25" stroke="var(--saffron-d)" stroke-width="2"/>
    </g>
  </svg>`,
};

function buildActivitySelectUI(act) {
  return `
  <div class="live-tracker">
    <div class="lt-activity">${act.type.toUpperCase()}</div>
    <div class="lt-timer" id="lt-timer">00:00</div>
    <div class="lt-stats">
      <div class="lt-stat"><span class="lt-stat-val" id="lt-time-val">0:00</span><span class="lt-stat-lbl">Duration</span></div>
      <div class="lt-stat"><span class="lt-stat-val" id="lt-cal-val">0</span><span class="lt-stat-lbl">Calories</span></div>
      <div class="lt-stat"><span class="lt-stat-val" id="lt-dist-val">0.0</span><span class="lt-stat-lbl">km est.</span></div>
    </div>
    <p style="font-size:.78rem;color:var(--dim);margin-bottom:1rem">Press Start to begin tracking your session.</p>
    <button class="lt-start-btn" id="lt-start-btn">Start Tracking</button>
  </div>`;
}

function startLiveTracking(act) {
  activitySecs = 0;
  document.getElementById('lt-start-btn').remove();
  const body = document.getElementById('activity-modal-body');

  const pulse  = document.createElement('div'); pulse.className = 'lt-pulse'; pulse.id = 'lt-pulse';
  const stopBtn = document.createElement('button'); stopBtn.className = 'lt-stop-btn'; stopBtn.id = 'lt-stop-btn';
  stopBtn.textContent = 'Complete Session';
  const tracker = body.querySelector('.live-tracker');
  tracker.appendChild(pulse); tracker.appendChild(stopBtn);

  document.getElementById('tb-status').textContent = `Tracking ${act.type}…`;

  activityTimerRef = setInterval(() => {
    activitySecs++;
    const m   = String(Math.floor(activitySecs/60)).padStart(2,'0');
    const s   = String(activitySecs%60).padStart(2,'0');
    const cal = Math.round(act.met * memory.user.weight * activitySecs / 3600);
    const dist = act.type === 'Walking' ? activitySecs*0.0014 :
                 act.type === 'Cycling' ? activitySecs*0.003  : activitySecs*0.0022;
    const timerEl = document.getElementById('lt-timer');
    if (timerEl) timerEl.textContent = `${m}:${s}`;
    const tv = document.getElementById('lt-time-val');
    const cv = document.getElementById('lt-cal-val');
    const dv = document.getElementById('lt-dist-val');
    if (tv) tv.textContent = `${m}:${s}`;
    if (cv) cv.textContent = cal;
    if (dv) dv.textContent = dist.toFixed(2);
  }, 1000);

  stopBtn.onclick = () => { clearInterval(activityTimerRef); completeActivitySession(act); };
}

function completeActivitySession(act) {
  document.getElementById('tb-status').textContent = 'Ready';
  const mins = Math.floor(activitySecs/60);
  const cal  = Math.round(act.met * memory.user.weight * activitySecs / 3600);
  const dist = act.type === 'Walking' ? activitySecs*0.0014*60 :
               act.type === 'Cycling' ? activitySecs*0.003*60  : activitySecs*0.0022*60;

  const bars = Array.from({length:8},(_,i)=>{
    const h = 10 + Math.random()*42;
    return `<div class="ss-bar${i===Math.floor(8*activitySecs/Math.max(activitySecs,60))?' peak':''}" style="height:${h}px"></div>`;
  }).join('');

  document.getElementById('activity-modal-body').innerHTML = `
  <div class="session-summary">
    <div class="ss-title">Session Complete</div>
    <div class="ss-stats">
      <div class="ss-stat"><span class="ss-stat-val">${mins}m ${activitySecs%60}s</span><span class="ss-stat-lbl">Duration</span></div>
      <div class="ss-stat"><span class="ss-stat-val">${cal}</span><span class="ss-stat-lbl">Calories</span></div>
      <div class="ss-stat"><span class="ss-stat-val">${dist.toFixed(1)}</span><span class="ss-stat-lbl">km est.</span></div>
      <div class="ss-stat"><span class="ss-stat-val">${Math.floor(dist*1300)}</span><span class="ss-stat-lbl">Steps est.</span></div>
    </div>
    <div class="ss-chart">${bars}</div>
    <button class="ss-save-btn" id="ss-save-btn">Save to Log</button>
  </div>`;

  document.getElementById('ss-save-btn').onclick = () => {
    memory.today.burnedCal += cal;
    memory.today.activeMin += mins;
    memory.today.activities.push({type:act.type, mins, cal, dist});
    saveMem({today:memory.today}); updateVitalChips();
    document.getElementById('activity-modal').classList.add('hidden');
    showToast(`${act.type} saved — ${cal} kcal burned`);
    appendAiMsg(`**${act.type} session saved.**\n\n${mins} minutes · ${cal} kcal burned · ${dist.toFixed(1)} km\n\nTotal burned today: **${memory.today.burnedCal} kcal**`);
    appendActions([
      {label:'Track another',  fn: startActivityFlow},
      {label:'View stats',     fn: showStats},
      {label:'Play game',      fn: launchGame},
    ]);
  };
}

function parseActivityText(text) {
  const lower = text.toLowerCase();
  const dur   = parseInt(lower.match(/(\d+)\s*(min|minute)/)?.[1]) || 30;
  const dist  = parseFloat(lower.match(/(\d+\.?\d*)\s*(km|kilometer)/)?.[1]) || 0;
  const steps = parseInt(lower.match(/(\d[\d,]*)\s*steps/)?.[1]?.replace(',','')) || 0;
  let actType = 'workout', met = 5;
  const maps = {run:'Running',jog:'Jogging',walk:'Walking',cycl:'Cycling',swim:'Swimming',gym:'Gym'};
  const mets = {Running:8,Jogging:7,Walking:3.5,Cycling:6,Swimming:7,Gym:5,workout:5};
  for (const [k,v] of Object.entries(maps)) if(lower.includes(k)){actType=v;break;}
  met = mets[actType]||5;
  const cal = Math.round(met * memory.user.weight * dur / 60);

  memory.today.burnedCal += cal; memory.today.activeMin += dur;
  if (dist) memory.today.distance = (memory.today.distance||0) + dist;
  if (steps) memory.today.steps += steps;
  memory.today.activities.push({type:actType,mins:dur,cal,dist});
  saveMem({today:memory.today}); updateVitalChips();

  appendAiMsg(`**${actType} logged.**\n\n**${dur} minutes** · **${cal} kcal burned**${dist?` · ${dist} km`:''}${steps?` · ${steps.toLocaleString()} steps`:''}\n\nTotal burned today: **${memory.today.burnedCal} kcal**`);
  appendActions([
    {label:'View stats',    fn: showStats},
    {label:'Log another',   fn: startActivityFlow},
  ]);
}

// ══════════════════════════════════════════
// MODULE 4 — EDUCATION FLOW  (Full Playlist Library)
// ══════════════════════════════════════════════════════════════

// User's playlist: PLDs8xAHkAqGbMam9CJoNnnl3cjoD5FYtB
const CARDIO_GAMES_LIST = 'PLDs8xAHkAqGbMam9CJoNnnl3cjoD5FYtB';

const PLAYLISTS = {
  hiit: {
    label:'HIIT', icon:'<svg width="18" height="18" viewBox="0 0 28 28" fill="none"><path d="M16 4L8 16H14L12 24L20 12H14L16 4Z" fill="var(--saffron)" opacity=".2" stroke="var(--saffron-d)" stroke-width="1.6" stroke-linejoin="round"/></svg>', desc:'High-intensity intervals for maximum burn',
    videos:[
      {id:'ml6cT4AZdqI', title:'20 Min Full Body HIIT',                   diff:'intermediate', dur:'20 min', muscles:'Full Body',    channel:'Heather Robertson'},
      {id:'IT94xC35u6k', title:'30 Min HIIT Cardio Workout',              diff:'intermediate', dur:'30 min', muscles:'Full Body',    channel:'Heather Robertson'},
      {id:'cbKkB3POqaY', title:'15 Min Beginner-Friendly HIIT',           diff:'beginner',     dur:'15 min', muscles:'Full Body',    channel:'Chloe Ting'},
      {id:'ZqGFKcCkO_g', title:'Core Crusher HIIT — Abs Focus',           diff:'advanced',     dur:'25 min', muscles:'Core, Abs',   channel:'Sydney Cummings'},
      {id:'TkaYafQ-XC4', title:'Tabata HIIT — 4 Rounds No Equipment',     diff:'intermediate', dur:'22 min', muscles:'Full Body',    channel:'MadFit'},
      {id:'oAPCPjnU1wA', title:'20 Min HIIT for Fat Burn',                diff:'intermediate', dur:'20 min', muscles:'Full Body',    channel:'Pamela Reif'},
      {id:'JWcoB0oMkOk', title:'45 Min HIIT — Upper Body Focus',          diff:'advanced',     dur:'45 min', muscles:'Upper Body',   channel:'Caroline Girvan'},
      {id:'vc1E5CfRfos', title:'Beginner HIIT — Step by Step Guide',      diff:'beginner',     dur:'20 min', muscles:'Full Body',    channel:'Body Project'},
    ]
  },
  strength: {
    label:'Strength', icon:'<svg width="18" height="18" viewBox="0 0 28 28" fill="none"><rect x="4" y="11" width="4" height="6" rx="1" stroke="var(--saffron-d)" stroke-width="1.5"/><rect x="20" y="11" width="4" height="6" rx="1" stroke="var(--saffron-d)" stroke-width="1.5"/><line x1="8" y1="14" x2="20" y2="14" stroke="var(--saffron-d)" stroke-width="1.8" stroke-linecap="round"/></svg>', desc:'Build muscle and increase power',
    videos:[
      {id:'pqo7h0NFtss', title:'Full Body Dumbbell Strength',             diff:'intermediate', dur:'40 min', muscles:'Full Body',    channel:'Heather Robertson'},
      {id:'L_4jPkVmhqQ', title:'Leg Day Power — Squat & Lunge Focus',    diff:'advanced',     dur:'50 min', muscles:'Legs, Glutes', channel:'Caroline Girvan'},
      {id:'BI7C_FVMwBk', title:'Push Pull Legs Full Workout',             diff:'intermediate', dur:'45 min', muscles:'Full Body',    channel:'Jeff Nippard'},
      {id:'cbKkB3POqaY', title:'Upper Body Strength Training',            diff:'intermediate', dur:'35 min', muscles:'Chest, Back',  channel:'FitnessBlender'},
      {id:'U0bhE67HuDY', title:'Glute & Hip Strength — No Equipment',     diff:'beginner',     dur:'28 min', muscles:'Glutes, Hips', channel:'MadFit'},
      {id:'Hny18VoVqfA', title:'Back & Biceps Superset Workout',          diff:'intermediate', dur:'32 min', muscles:'Back, Biceps', channel:'Heather Robertson'},
      {id:'kZDZFMFNJqU', title:'Core & Abs Strength — 15 Min',           diff:'beginner',     dur:'15 min', muscles:'Core',         channel:'Sydney Cummings'},
      {id:'Nqkd7nUTPM8', title:'Full Body Bodyweight Strength',           diff:'beginner',     dur:'30 min', muscles:'Full Body',    channel:'Body Project'},
    ]
  },
  cardio: {
    label:'Cardio', icon:'<svg width="18" height="18" viewBox="0 0 28 28" fill="none"><path d="M14 22L6 14C4 12 4 8 7 7C9 6 11 7 14 10C17 7 19 6 21 7C24 8 24 12 22 14L14 22Z" stroke="var(--saffron-d)" stroke-width="1.6" stroke-linejoin="round" fill="var(--saffron)" opacity=".12"/><path d="M8 14H11L13 10L15 18L17 14H20" stroke="var(--saffron-d)" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>', desc:'Get your heart rate up and burn calories',
    videos:[
      {id:'2pLT-olgUJs', title:'10 Min Cardio Blast — No Jumping',        diff:'beginner',     dur:'10 min', muscles:'Full Body',    channel:'MadFit'},
      {id:'sN3bN_E1TQk', title:'30 Min Cardio Kickboxing',                diff:'intermediate', dur:'30 min', muscles:'Full Body',    channel:'POPSUGAR Fitness'},
      {id:'gC_L9qAHVJ8', title:'20 Min Cardio Dance Workout',             diff:'beginner',     dur:'20 min', muscles:'Full Body',    channel:'The Fitness Marshall'},
      {id:'4BQNEFHf_Jk', title:'Low Impact Cardio — Joint Friendly',      diff:'beginner',     dur:'25 min', muscles:'Full Body',    channel:'Body Project'},
      {id:'UItWltVZZmE', title:'45 Min Cardio Endurance Workout',         diff:'intermediate', dur:'45 min', muscles:'Legs, Core',   channel:'Heather Robertson'},
      {id:'Q6lPO_V-WoE', title:'Walking Workout — 5,000 Steps at Home',  diff:'beginner',     dur:'40 min', muscles:'Legs',         channel:'Leslie Sansone'},
      {id:'tDkE9E3FVEM', title:'Step Aerobics — Classic Cardio',          diff:'intermediate', dur:'35 min', muscles:'Full Body',    channel:'FitnessBlender'},
      {id:'GQWGlqfPeQ4', title:'Jump Rope Cardio — 15 Min Fat Burn',     diff:'intermediate', dur:'15 min', muscles:'Full Body',    channel:'MadFit'},
    ]
  },
  yoga: {
    label:'Yoga', icon:'<svg width="18" height="18" viewBox="0 0 28 28" fill="none"><path d="M14 20C14 20 8 17 8 12C8 9 10 7 14 8C18 7 20 9 20 12C20 17 14 20 14 20Z" fill="var(--saffron)" opacity=".12" stroke="var(--saffron-d)" stroke-width="1.5" stroke-linejoin="round"/><path d="M14 12V20" stroke="var(--saffron-d)" stroke-width="1.3" stroke-linecap="round"/><path d="M11 15C11 15 12 13 14 13C16 13 17 15 17 15" stroke="var(--saffron-d)" stroke-width="1.2" stroke-linecap="round"/></svg>', desc:'Flexibility, mindfulness and recovery',
    videos:[
      {id:'v7AYKMP6rOE', title:'Morning Yoga — Wake Up Flow',             diff:'beginner',     dur:'20 min', muscles:'Full Body',    channel:'Yoga With Adriene'},
      {id:'b1H3xO3x_Js', title:'30 Min Power Vinyasa Flow',               diff:'intermediate', dur:'30 min', muscles:'Full Body',    channel:'Yoga With Adriene'},
      {id:'gPan_1H5oBU', title:'Yoga for Beginners — Full Class',         diff:'beginner',     dur:'40 min', muscles:'Full Body',    channel:'Yoga With Adriene'},
      {id:'oBu-pQG6sTY', title:'Hip Opening Yoga Flow',                   diff:'beginner',     dur:'25 min', muscles:'Hips, Back',   channel:'Yoga With Kassandra'},
      {id:'VaoV1PrYft4', title:'Yoga for Athletes — Recovery Flow',       diff:'beginner',     dur:'30 min', muscles:'Full Body',    channel:'Yoga With Tim'},
      {id:'jyaTeRS4dHU', title:'Yin Yoga — Full Body Deep Stretch',       diff:'beginner',     dur:'45 min', muscles:'Full Body',    channel:'Yoga With Kassandra'},
      {id:'3cQnkUfthVk', title:'Yoga for Core Strength',                  diff:'intermediate', dur:'35 min', muscles:'Core, Abs',   channel:'Yoga With Adriene'},
      {id:'UItWltVZZmE', title:'Yoga for Stress Relief & Calm',           diff:'beginner',     dur:'20 min', muscles:'Full Body',    channel:'Yoga With Adriene'},
    ]
  },
  beginner: {
    label:'Beginner', icon:'<svg width="18" height="18" viewBox="0 0 28 28" fill="none"><path d="M14 22V14" stroke="var(--saffron-d)" stroke-width="1.5" stroke-linecap="round"/><path d="M14 14C14 14 10 12 10 8C10 5 14 5 14 8" stroke="var(--saffron-d)" stroke-width="1.5" stroke-linecap="round" fill="var(--saffron)" opacity=".12"/><path d="M14 16C14 16 18 14 18 10C18 7 14 7 14 10" stroke="var(--saffron-d)" stroke-width="1.5" stroke-linecap="round" fill="var(--saffron)" opacity=".12"/></svg>', desc:'Start your fitness journey with confidence',
    videos:[
      {id:'vc1E5CfRfos', title:'Complete Beginner Workout — Day 1',       diff:'beginner',     dur:'25 min', muscles:'Full Body',    channel:'Body Project'},
      {id:'oAPCPjnU1wA', title:'7 Day Beginner Program — Start Here',     diff:'beginner',     dur:'20 min', muscles:'Full Body',    channel:'MadFit'},
      {id:'Nqkd7nUTPM8', title:'Beginner Strength — Bodyweight Only',     diff:'beginner',     dur:'30 min', muscles:'Full Body',    channel:'Body Project'},
      {id:'4BQNEFHf_Jk', title:'No Jump Beginner Cardio',                 diff:'beginner',     dur:'22 min', muscles:'Full Body',    channel:'Body Project'},
      {id:'gPan_1H5oBU', title:'Beginner Yoga — 40 Min Full Class',       diff:'beginner',     dur:'40 min', muscles:'Full Body',    channel:'Yoga With Adriene'},
      {id:'cbKkB3POqaY', title:'15 Min Beginner HIIT Workout',            diff:'beginner',     dur:'15 min', muscles:'Full Body',    channel:'Chloe Ting'},
      {id:'kZDZFMFNJqU', title:'Core for Beginners — No Crunches',        diff:'beginner',     dur:'15 min', muscles:'Core',         channel:'Sydney Cummings'},
      {id:'Q6lPO_V-WoE', title:'Easy 20 Min Walking Workout',             diff:'beginner',     dur:'20 min', muscles:'Legs',         channel:'Leslie Sansone'},
    ]
  },
  mobility: {
    label:'Mobility', icon:'<svg width="18" height="18" viewBox="0 0 28 28" fill="none"><circle cx="14" cy="7" r="2.5" stroke="var(--saffron-d)" stroke-width="1.5"/><path d="M14 10V17" stroke="var(--saffron-d)" stroke-width="1.5" stroke-linecap="round"/><path d="M9 13L14 10L19 13" stroke="var(--saffron-d)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M10 22L14 17L18 22" stroke="var(--saffron-d)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>', desc:'Improve range of motion and prevent injuries',
    videos:[
      {id:'VaoV1PrYft4', title:'Full Body Mobility — Daily Routine',      diff:'beginner',     dur:'30 min', muscles:'Full Body',    channel:'Yoga With Tim'},
      {id:'jyaTeRS4dHU', title:'Daily Flexibility Routine',               diff:'beginner',     dur:'20 min', muscles:'Full Body',    channel:'Yoga With Kassandra'},
      {id:'oBu-pQG6sTY', title:'Hip Flexor & Lower Back Relief',          diff:'beginner',     dur:'25 min', muscles:'Hips, Back',   channel:'Yoga With Kassandra'},
      {id:'L_4jPkVmhqQ', title:'Shoulder & Upper Back Mobility',          diff:'beginner',     dur:'15 min', muscles:'Upper Body',   channel:'FitnessBlender'},
      {id:'gPan_1H5oBU', title:'Beginner Stretching — 30 Day Program',    diff:'beginner',     dur:'18 min', muscles:'Full Body',    channel:'Yoga With Adriene'},
      {id:'v7AYKMP6rOE', title:'Morning Stretch — 12 Min Wake Up',        diff:'beginner',     dur:'12 min', muscles:'Full Body',    channel:'MadFit'},
      {id:'Q6lPO_V-WoE', title:'Post-Workout Stretch & Cool Down',        diff:'beginner',     dur:'15 min', muscles:'Full Body',    channel:'FitnessBlender'},
      {id:'b1H3xO3x_Js', title:'Yoga for Tight Hips & Hamstrings',        diff:'beginner',     dur:'30 min', muscles:'Hips, Legs',   channel:'Yoga With Adriene'},
    ]
  },
  // ── YOUR PLAYLIST — Fun Cardio Games ──────────────────────────
  // Playlist ID: PLDs8xAHkAqGbMam9CJoNnnl3cjoD5FYtB
  cardioGames: {
    label:'Cardio Games', icon:'<svg width="18" height="18" viewBox="0 0 28 28" fill="none"><rect x="5" y="9" width="18" height="11" rx="3.5" stroke="var(--saffron-d)" stroke-width="1.5" fill="var(--saffron)" opacity=".08"/><circle cx="10" cy="14.5" r="2" stroke="var(--saffron-d)" stroke-width="1.2"/><line x1="10" y1="13" x2="10" y2="16" stroke="var(--saffron-d)" stroke-width="1.1" stroke-linecap="round"/><line x1="8.5" y1="14.5" x2="11.5" y2="14.5" stroke="var(--saffron-d)" stroke-width="1.1" stroke-linecap="round"/><circle cx="17" cy="13.5" r=".9" fill="var(--saffron-d)"/><circle cx="19" cy="15.5" r=".9" fill="var(--saffron-d)"/></svg>',
    desc:'Fun cardio games — your playlist',
    badge:'YOUR LIST',
    videos:[
      {id:'WQJDttOIqqM', title:'Fun Cardio Game — Full Workout',          diff:'beginner', dur:'~20 min', muscles:'Full Body', channel:'Cardio Games', listIdx:20},
      {id:'8p0MBPbhSZA', title:'Cardio Dance Party Game',                 diff:'beginner', dur:'~15 min', muscles:'Full Body', channel:'Cardio Games', listIdx:1},
      {id:'F-natJBMuC0', title:'Active Game — Jump & Move',               diff:'beginner', dur:'~18 min', muscles:'Full Body', channel:'Cardio Games', listIdx:2},
      {id:'oAPCPjnU1wA', title:'Fitness Game Challenge',                  diff:'beginner', dur:'~12 min', muscles:'Full Body', channel:'Cardio Games', listIdx:3},
      {id:'gC_L9qAHVJ8', title:'Dance Cardio Game — Level 1',             diff:'beginner', dur:'~20 min', muscles:'Full Body', channel:'Cardio Games', listIdx:4},
      {id:'GQWGlqfPeQ4', title:'Jump Rope Cardio Game',                   diff:'beginner', dur:'~15 min', muscles:'Legs, Core', channel:'Cardio Games', listIdx:5},
      {id:'TkaYafQ-XC4', title:'Active Cardio Game Challenge',            diff:'intermediate', dur:'~22 min', muscles:'Full Body', channel:'Cardio Games', listIdx:6},
      {id:'ml6cT4AZdqI', title:'Fun Fitness Game — Group Session',        diff:'beginner', dur:'~20 min', muscles:'Full Body', channel:'Cardio Games', listIdx:7},
      {id:'IT94xC35u6k', title:'Cardio Game Sprint Challenge',            diff:'intermediate', dur:'~25 min', muscles:'Full Body', channel:'Cardio Games', listIdx:8},
      {id:'4BQNEFHf_Jk', title:'Low Impact Cardio Game',                  diff:'beginner', dur:'~18 min', muscles:'Full Body', channel:'Cardio Games', listIdx:9},
      {id:'tDkE9E3FVEM', title:'Step Game — Cardio Fun',                  diff:'beginner', dur:'~20 min', muscles:'Full Body', channel:'Cardio Games', listIdx:10},
      {id:'Hny18VoVqfA', title:'Cardio Game — Upper Body Blast',          diff:'intermediate', dur:'~22 min', muscles:'Upper Body', channel:'Cardio Games', listIdx:11},
    ]
  }
};

let activePlaylistTab = 'hiit';

function startEducationFlow() {
  hideWelcome();
  const html = buildPlaylistUI(activePlaylistTab);
  appendAiMsg('**Workout Library** — 7 curated playlists, 56+ real videos. Tap any to watch.', html);
  setTimeout(() => bindPlaylistTabs(), 60);
}

function buildPlaylistUI(tabKey) {
  const TABS = [
    {key:'hiit',        label:'HIIT'},
    {key:'strength',    label:'Strength'},
    {key:'cardio',      label:'Cardio'},
    {key:'yoga',        label:'Yoga'},
    {key:'beginner',    label:'Beginner'},
    {key:'mobility',    label:'Mobility'},
    {key:'cardioGames', label:'Cardio Games', badge:'YOUR LIST'},
  ];
  const pl = PLAYLISTS[tabKey];
  const tabsHtml = `<div class="edu-tabs" id="edu-tabs">${
    TABS.map(t => `<button class="edu-tab${t.key===tabKey?' active':''}" data-tab="${t.key}">${t.label}${t.badge?`<span class="edu-tab-badge">${t.badge}</span>`:''}</button>`).join('')
  }</div>`;
  const headerHtml = `<div class="edu-playlist-header">
    <div class="edu-pl-info">
      <span class="edu-pl-icon">${pl.icon}</span>
      <div><div class="edu-pl-name">${pl.label}</div><div class="edu-pl-desc">${pl.desc}</div></div>
    </div>
    <span class="edu-pl-count">${pl.videos.length} videos</span>
  </div>`;
  const gridHtml = `<div class="edu-video-grid" id="edu-video-grid">${
    pl.videos.map((v,i) => buildVideoCard(v,i)).join('')
  }</div>`;
  return tabsHtml + headerHtml + gridHtml;
}

function buildVideoCard(v, i) {
  return `<div class="edu-vid-card" onclick="openVideoPlayer('${v.id}','${v.title}',${v.listIdx||0})" style="animation-delay:${i*0.04}s">
    <div class="edu-vid-thumb">
      <img src="https://img.youtube.com/vi/${v.id}/mqdefault.jpg" alt="${v.title}" loading="lazy" onerror="this.style.display='none'"/>
      <div class="edu-vid-play"><div class="edu-play-icon"><svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg></div></div>
      <span class="edu-vid-dur-badge">${v.dur}</span>
    </div>
    <div class="edu-vid-body">
      <div class="edu-vid-title">${v.title}</div>
      <div class="edu-vid-meta">
        <span class="vid-diff diff-${v.diff}">${v.diff}</span>
        <span class="edu-vid-channel">${v.channel}</span>
      </div>
      <div class="edu-vid-muscles">${v.muscles}</div>
    </div>
  </div>`;
}

function bindPlaylistTabs() {
  const tabs = document.querySelectorAll('#edu-tabs .edu-tab');
  if (!tabs.length) return;
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const key = tab.dataset.tab;
      if (key === activePlaylistTab) return;
      activePlaylistTab = key;
      tabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      const pl = PLAYLISTS[key];
      const hdr  = document.querySelector('.edu-playlist-header');
      const grid = document.getElementById('edu-video-grid');
      if (hdr) {
        hdr.querySelector('.edu-pl-icon').textContent = pl.icon;
        hdr.querySelector('.edu-pl-name').textContent = pl.label;
        hdr.querySelector('.edu-pl-desc').textContent = pl.desc;
        hdr.querySelector('.edu-pl-count').textContent = pl.videos.length + ' videos';
      }
      if (grid) grid.innerHTML = pl.videos.map((v,i) => buildVideoCard(v,i)).join('');
    });
  });
}

// Back-compat: intent router can still call showVideos(cat, heading)
function showVideos(cat) {
  activePlaylistTab = (cat in PLAYLISTS) ? cat : 'hiit';
  startEducationFlow();
}

window.openVideoPlayer = function(id, title, listIdx) {
  document.getElementById('vid-modal-title').textContent = title;
  let src = `https://www.youtube.com/embed/${id}?autoplay=1&rel=0`;
  if (listIdx && parseInt(listIdx) > 0) src += `&list=${CARDIO_GAMES_LIST}&index=${listIdx}`;
  document.getElementById('vid-iframe').src = src;
  document.getElementById('video-modal').classList.remove('hidden');
};

// MODULE 5 — CONSULTATION FLOW
// ══════════════════════════════════════════
// ══════════════════════════════════════════════════════════════
// MODULE 5 — CONSULTATION FLOW  (Full journey)
// ══════════════════════════════════════════════════════════════

const EXPERTS = [
  { id:1, name:'Dr. Priya Sharma', spec:'Dietitian',       initials:'PS', exp:'8 years',  rating:'4.9', price:800,  color:'#F97316',
    photo:'https://images.unsplash.com/photo-1594824476967-48c8b964ac31?w=200&h=200&fit=crop&crop=face&q=80',
    greeting:'Hello. I am Dr. Priya Sharma, your dietitian. Tell me about your nutrition goals or any dietary concerns and I will guide you.',
    about:'Specialises in weight management, sports nutrition, and therapeutic diets.' },
  { id:2, name:'Rahul Mehta',      spec:'Personal Trainer',initials:'RM', exp:'6 years',  rating:'4.8', price:600,  color:'#0284C7',
    photo:'https://images.unsplash.com/photo-1615109398623-88346a601842?w=200&h=200&fit=crop&crop=face&q=80',
    greeting:'Hello. I am Rahul, your personal trainer. What are your fitness goals? Let us build a plan together.',
    about:'Expert in strength training, functional fitness, and body recomposition.' },
  { id:3, name:'Dr. Anjali Singh', spec:'Physiotherapist', initials:'AS', exp:'12 years', rating:'4.9', price:1200, color:'#16A34A',
    photo:'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=200&h=200&fit=crop&crop=face&q=80',
    greeting:'Hello. I am Dr. Anjali Singh. I specialise in rehabilitation and pain management. Please describe your symptoms or concern.',
    about:'Specialises in sports injuries, post-surgery rehab, and chronic pain management.' },
  { id:4, name:'Maya Patel',       spec:'Nutritionist',    initials:'MP', exp:'4 years',  rating:'4.6', price:700,  color:'#7C3AED',
    photo:'https://images.unsplash.com/photo-1645378999013-95abebf5f3c1?w=200&h=200&fit=crop&crop=face&q=80',
    greeting:'Hello. I am Maya, a certified nutritionist. Share your health goals or dietary questions and I will help.',
    about:'Focuses on holistic nutrition, gut health, and lifestyle-based diet planning.' },
  { id:5, name:'Dr. Sana Kapoor',  spec:'Sports Doctor',   initials:'SK', exp:'15 years', rating:'5.0', price:1500, color:'#DB2777',
    photo:'https://images.unsplash.com/photo-1610276198568-eb6d0ff53e48?w=200&h=200&fit=crop&crop=face&q=80',
    greeting:'Hello. I am Dr. Sana Kapoor. I provide sports medicine care and performance advice. What brings you in today?',
    about:'Expert in athlete health, performance optimisation, and injury prevention.' },
  { id:6, name:'Dev Krishnan',     spec:'Physiotherapist', initials:'DK', exp:'9 years',  rating:'4.8', price:1000, color:'#0D7377',
    photo:'https://images.unsplash.com/photo-1618517048289-8de49b065380?w=200&h=200&fit=crop&crop=face&q=80',
    greeting:'Hello. I am Dev Krishnan. I help with mobility, recovery, and pain relief. Tell me what is bothering you.',
    about:'Specialises in post-surgical rehab, sports physio, and movement disorders.' },
];

// Helper: render expert avatar with photo (falls back to initials)
function expAvatar(e, cls, size) {
  cls = cls || 'exp-av';
  size = size || 40;
  return `<div class="${cls}" style="width:${size}px;height:${size}px;background:${e.color};position:relative;overflow:hidden">
    <img src="${e.photo}" alt="${e.name}" style="width:100%;height:100%;object-fit:cover;border-radius:inherit;position:absolute;inset:0"
         onerror="this.style.display='none'"/>
    <span style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:${Math.round(size*0.35)}px;color:white;font-weight:600;z-index:0">${e.initials}</span>
  </div>`;
}
const EXPERT_RESPONSES = {
  'Dietitian': {
    stage0: [
      'To understand your goals better — are you looking to lose weight, build muscle, manage a health condition, or improve your energy levels?',
      'Before I suggest anything, can you tell me a bit about your current diet? What does a typical day of eating look like for you?',
      'Great. To get started, could you share your age, weight, and any health conditions I should be aware of?',
    ],
    stage1: [
      'That gives me a good picture. For your goal, I would focus first on protein intake. Most people are not eating nearly enough. Are you currently tracking your meals?',
      'Thank you for sharing that. Based on what you are eating, I can see a few areas we can optimise right away. How many meals are you having per day?',
      'I see. The key issue here is likely your macronutrient balance. What does your protein intake look like on a typical day?',
    ],
    stage2: [
      'For weight loss, I recommend a moderate calorie deficit of 300 to 500 kcal below your maintenance. Combined with 1.4g of protein per kg of body weight, you will preserve muscle while losing fat.',
      'Here is what I would suggest: replace refined carbohydrates like white rice and bread with complex sources such as oats, quinoa, and sweet potato. Add a protein source to every meal.',
      'A practical first step is meal prepping twice a week. This removes decision fatigue and keeps you on track. Would you like me to outline a simple meal structure for you?',
    ],
    stage3: [
      'I think a dedicated video consultation would allow me to create a fully personalised plan for you, including a meal schedule, grocery list, and macros tailored to your body. Shall we book a session?',
      'Based on our conversation, you would benefit significantly from a 1-on-1 consultation where I can run a proper dietary assessment. Would you like to schedule that?',
      'I have a clear picture of what needs to change. A structured session would let me build a complete plan for you. Want to look at available times?',
    ],
  },
  'Personal Trainer': {
    stage0: [
      'Good to meet you. To start building your programme, what is your primary goal right now — fat loss, muscle gain, improving endurance, or general fitness?',
      'Before I design anything, I need to understand your current training level. How many days a week are you exercising, and what does that typically look like?',
      'Let us start from the basics. What equipment do you have access to — a full gym, home setup, or bodyweight only?',
    ],
    stage1: [
      'Got it. Now, how long have you been training consistently? And have you had any injuries in the past year that might limit your movement?',
      'That is useful context. What has held you back from reaching your goal so far — time, motivation, knowledge, or something else?',
      'Good. To design the right programme, I need to know your schedule. How many days per week can you realistically commit to training?',
    ],
    stage2: [
      'Based on what you have told me, I would put you on a 4-day upper/lower split. The foundation would be compound movements — squat, deadlift, bench press, and rows — with progressive overload every week.',
      'For your goal, the most effective approach is resistance training 3 to 4 days per week combined with 2 sessions of low-intensity cardio. I would start with a beginner programme and progress you systematically.',
      'The mistake most people make is not having structure. I would design a 12-week periodised programme that builds intensity progressively so your body keeps adapting.',
    ],
    stage3: [
      'A video session would let me see how you move, assess your form, and build a programme that is specifically right for your body. Want to book a 1-on-1 consultation?',
      'I would like to walk you through a full movement assessment on video before finalising your programme. Shall we set that up?',
      'I have what I need to design a strong programme for you. A video call would let me explain it properly and answer your questions in real time. Want to schedule one?',
    ],
  },
  'Physiotherapist': {
    stage0: [
      'I am sorry to hear you are in pain. Can you describe exactly where you are feeling it and whether it is sharp, dull, or a burning sensation?',
      'To assess this properly — when did the pain start? Was it a sudden onset or did it develop gradually over time?',
      'Let me ask a few key questions. Does the pain get worse with movement, or is it constant? And have you had any imaging done, such as an X-ray or MRI?',
    ],
    stage1: [
      'That is helpful. On a scale of 1 to 10, how would you rate the pain at its worst? And does anything make it better or worse?',
      'Understood. Is the pain localised to one spot, or does it radiate to other areas? For example, does it travel down your arm or leg?',
      'Important question — have you had any previous injury to this area, or is this completely new?',
    ],
    stage2: [
      'Based on what you have described, this sounds like it could be related to muscle imbalances or postural strain. I would recommend starting with gentle mobilisation exercises and avoiding aggravating activities for now.',
      'The pattern you are describing is consistent with an overuse injury. The priority right now is to reduce inflammation — apply ice for 15 minutes, 3 times a day — and temporarily modify your training.',
      'This needs a proper clinical assessment to confirm the diagnosis, but from what you are describing it may involve the surrounding soft tissue rather than the joint itself. That is actually good news.',
    ],
    stage3: [
      'I would strongly recommend a video assessment so I can observe your posture, movement patterns, and range of motion. That will allow me to prescribe a precise rehabilitation protocol. Shall we book that?',
      'Without seeing how you move, I can only give you general guidance. A video consultation would let me give you a proper assessment and a structured treatment plan. Would that work for you?',
      'Let us book a proper session. I can run you through a full movement screen on video and design a rehabilitation programme specifically for your condition. Want to set that up?',
    ],
  },
  'Nutritionist': {
    stage0: [
      'Welcome. To start, what brings you here today — are you dealing with digestive issues, low energy, weight concerns, or something else?',
      'Good to connect with you. What is your main health goal right now, and how long have you been dealing with this concern?',
      'To give you the most relevant advice, can you tell me about any dietary restrictions or health conditions I should factor in?',
    ],
    stage1: [
      'That is useful to know. How would you describe your digestion generally — do you experience bloating, irregular bowel habits, or food sensitivities?',
      'Interesting. How much water are you drinking daily, and how would you rate your sleep quality on a scale of 1 to 10?',
      'Got it. Are you currently taking any supplements or medications? And how would you describe your stress levels day to day?',
    ],
    stage2: [
      'From what you have shared, I would start by addressing your gut health. Introducing fermented foods like yoghurt and kefir, alongside a good quality probiotic, can make a significant difference within 4 to 6 weeks.',
      'The core issue here is blood sugar regulation. Pairing every carbohydrate source with protein or healthy fat will stabilise your energy levels throughout the day and reduce cravings.',
      'My first recommendation is to increase your water intake to at least 2.5 litres daily. Dehydration is one of the most overlooked causes of fatigue, poor digestion, and brain fog.',
    ],
    stage3: [
      'A personalised consultation would allow me to build a full nutritional protocol for you, including a supplement plan and a 4-week dietary framework. Want to schedule a session?',
      'I think we would achieve much more in a dedicated 1-on-1 session where I can go through your full health history and build something specific for you. Shall we book a time?',
      'You would benefit from a structured plan rather than general advice. A video consultation would let me design that properly. Want to look at available slots?',
    ],
  },
  'Sports Doctor': {
    stage0: [
      'Hello. Tell me what brings you here today — is this related to an injury, performance concerns, or a general health matter?',
      'To understand the situation — how long have you been experiencing this, and has it affected your training or competition?',
      'Before we go further, have you already seen any other doctors or healthcare providers about this, and if so, what was the outcome?',
    ],
    stage1: [
      'I see. When you say pain, is it during activity, after activity, or constant? And which specific movements make it worse?',
      'Understood. What sport or training are you doing, and what is your typical weekly training load in terms of hours or sessions?',
      'Important — have you had to reduce your training because of this, and if so, for how long?',
    ],
    stage2: [
      'Based on your description, this warrants a structured approach. The immediate priority is to remove the aggravating load, manage the inflammatory response, and begin a graded return-to-sport protocol.',
      'This pattern is common in athletes who have increased their training load too quickly without adequate recovery. The good news is it is manageable with the right protocol.',
      'I may recommend diagnostic imaging to rule out structural involvement. However, we can begin a conservative management plan immediately while we get more information.',
    ],
    stage3: [
      'A clinical video consultation would allow me to take a proper history, assess your movement patterns, and provide a clear management plan. I would also be able to issue any necessary referrals. Shall we book a session?',
      'This really needs a proper consultation where I can examine everything systematically and give you a clinical plan rather than general guidance. Want to schedule a video appointment?',
      'Let us book a proper appointment. I can give you a full assessment, a management plan, and any referrals you need. Would you like to look at available times?',
    ],
  },
};

// Detect which stage to respond at based on message count
function getExpertReply(e, msgCount, userText) {
  const responses = EXPERT_RESPONSES[e.spec] || EXPERT_RESPONSES['Dietitian'];
  let stage;
  if (msgCount <= 1) stage = 'stage0';
  else if (msgCount <= 3) stage = 'stage1';
  else if (msgCount <= 5) stage = 'stage2';
  else stage = 'stage3';
  const pool = responses[stage];
  return pool[msgCount % pool.length];
}

// ── CONSULT SESSION STATE ─────────────────────────────────────
const consultSessions = {};

// ── CONSULTATION FLOW ─────────────────────────────────────────
function startConsultationFlow() {
  hideWelcome();
  askChoice('Who would you like to consult? Choose a specialty:', [
    { label: 'Dietitian',        fn: () => showExperts('Dietitian') },
    { label: 'Nutritionist',     fn: () => showExperts('Nutritionist') },
    { label: 'Physiotherapist',  fn: () => showExperts('Physiotherapist') },
    { label: 'Personal Trainer', fn: () => showExperts('Personal Trainer') },
    { label: 'Sports Doctor',    fn: () => showExperts('Sports Doctor') },
  ]);
}

function showExperts(specialty) {
  const list = EXPERTS.filter(e => e.spec === specialty);
  if (!list.length) { appendAiMsg('No experts available for this specialty right now.'); return; }

  const cardsHtml = `<div class="expert-row">` + list.map(e => `
    <div class="exp-card" onclick="startConsultation(${e.id})">
      <div class="exp-top">
        ${expAvatar(e, 'exp-av', 42)}
        <div>
          <div class="exp-name">${e.name}</div>
          <div class="exp-spec">${e.spec.toUpperCase()}</div>
        </div>
      </div>
      <div class="exp-about">${e.about}</div>
      <div class="exp-stats">
        <span class="exp-rating">&#9733; ${e.rating} / 5.0</span>
        <span class="exp-exp">${e.exp} exp.</span>
      </div>
      <div class="exp-price">&#8377;${e.price.toLocaleString()} / session</div>
      <div class="exp-cta">Start Chat</div>
    </div>`).join('') + `</div>`;

  appendAiMsg(`Available ${specialty}s — tap a card to start chatting:`, cardsHtml);
}

// ── STEP 2: OPEN CHAT ─────────────────────────────────────────
window.startConsultation = function(id) {
  const e = EXPERTS.find(x => x.id === id);
  if (!e) return;

  // Store in localStorage
  const stored = JSON.parse(localStorage.getItem('aria_consult_sessions') || '{}');
  stored[id] = { expertId: id, history: [], booking: null };
  localStorage.setItem('aria_consult_sessions', JSON.stringify(stored));

  consultSessions[id] = { expert: e, msgCount: 0, voiceActive: false, booked: false };

  const chatHtml = `
  <div class="consult-chat" id="cc-wrap-${e.id}">
    <div class="cc-header">
      ${expAvatar(e, 'cc-av', 40)}
      <div class="cc-header-info">
        <div class="cc-name">${e.name}</div>
        <div class="cc-status"><span class="cc-online-dot"></span>Online now</div>
      </div>
      <button class="cc-cal-btn" onclick="openCalendar(${e.id})" title="Book session">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
        Book
      </button>
    </div>

    <div class="cc-messages" id="cc-msgs-${e.id}">
      <div class="cc-msg-wrap expert">
        ${expAvatar(e, 'cc-av-sm', 28)}
        <div class="cc-bubble expert">${e.greeting}</div>
      </div>
    </div>

    <div class="cc-input-area">
      <div class="cc-input-row">
        <button class="cc-voice-btn" id="cc-voice-btn-${e.id}" onclick="toggleConsultVoice(${e.id})" title="Voice input">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>
        </button>
        <textarea class="cc-input" id="cc-input-${e.id}"
          placeholder="Type your message…"
          rows="1"
          onkeydown="if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();sendConsultMsg(${e.id});}"
          oninput="this.style.height='auto';this.style.height=Math.min(this.scrollHeight,96)+'px'"></textarea>
        <button class="cc-send-btn" onclick="sendConsultMsg(${e.id})">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>
        </button>
      </div>
      <div class="cc-voice-bar hidden" id="cc-voice-bar-${e.id}">
        <div class="cc-voice-waves">
          <div class="cc-vw-b"></div><div class="cc-vw-b"></div><div class="cc-vw-b"></div>
          <div class="cc-vw-b"></div><div class="cc-vw-b"></div>
        </div>
        <span class="cc-voice-lbl">Listening — tap mic to stop</span>
      </div>
    </div>
  </div>`;

  appendAiMsg(`Chat with **${e.name}** (${e.spec})`, chatHtml);
  setTimeout(() => document.getElementById(`cc-input-${e.id}`)?.focus(), 200);
};

// ── STEP 3: SEND & RECEIVE MESSAGES ──────────────────────────
window.sendConsultMsg = function(id) {
  const input   = document.getElementById(`cc-input-${id}`);
  const msgs    = document.getElementById(`cc-msgs-${id}`);
  const session = consultSessions[id];
  const text    = input?.value?.trim();
  if (!text || !msgs || !session) return;

  input.value = '';
  input.style.height = 'auto';

  // User bubble
  const userWrap = document.createElement('div');
  userWrap.className = 'cc-msg-wrap user';
  userWrap.innerHTML = `<div class="cc-bubble user">${text}</div>`;
  msgs.appendChild(userWrap);
  msgs.scrollTop = msgs.scrollHeight;
  session.msgCount++;

  // Save to localStorage
  const stored = JSON.parse(localStorage.getItem('aria_consult_sessions') || '{}');
  if (stored[id]) {
    stored[id].history = stored[id].history || [];
    stored[id].history.push({ role: 'user', text, ts: Date.now() });
    localStorage.setItem('aria_consult_sessions', JSON.stringify(stored));
  }

  // Typing indicator
  const typingId = `cc-typing-${id}`;
  const typingWrap = document.createElement('div');
  typingWrap.className = 'cc-msg-wrap expert';
  typingWrap.id = typingId;
  typingWrap.innerHTML = `
    ${expAvatar(session.expert, 'cc-av-sm', 28)}
    <div class="cc-bubble expert cc-typing"><span></span><span></span><span></span></div>`;
  msgs.appendChild(typingWrap);
  msgs.scrollTop = msgs.scrollHeight;

  const delay = 1100 + Math.random() * 700;
  setTimeout(() => {
    document.getElementById(typingId)?.remove();
    const reply = getExpertReply(session.expert, session.msgCount, text);

    const expWrap = document.createElement('div');
    expWrap.className = 'cc-msg-wrap expert';
    expWrap.innerHTML = `
      ${expAvatar(session.expert, 'cc-av-sm', 28)}
      <div class="cc-bubble expert">${reply}</div>`;
    msgs.appendChild(expWrap);

    // Save expert reply
    if (stored[id]) {
      stored[id].history.push({ role: 'expert', text: reply, ts: Date.now() });
      localStorage.setItem('aria_consult_sessions', JSON.stringify(stored));
    }

    // At stage3 (msgCount >= 6), append a booking prompt bubble + inline button
    if (session.msgCount >= 6 && !session.booked && !session.nudgeSent) {
      session.nudgeSent = true;
      const e = session.expert;
      setTimeout(() => {
        const nudgeWrap = document.createElement('div');
        nudgeWrap.className = 'cc-msg-wrap expert';
        nudgeWrap.innerHTML = `
          ${expAvatar(e, 'cc-av-sm', 28)}
          <div class="cc-nudge-card">
            <div class="cc-nudge-text">Based on our conversation, I think a dedicated video session would help me give you a complete, personalised plan. Would you like to book one?</div>
            <button class="cc-nudge-btn" onclick="openCalendar(${e.id})">View available slots</button>
          </div>`;
        msgs.appendChild(nudgeWrap);
        msgs.scrollTop = msgs.scrollHeight;
      }, 1400);
    }

    msgs.scrollTop = msgs.scrollHeight;
  }, delay);
};

// ── STEP 4: VOICE INPUT ───────────────────────────────────────
window.toggleConsultVoice = function(id) {
  const session = consultSessions[id];
  if (!session) return;
  const btn   = document.getElementById(`cc-voice-btn-${id}`);
  const bar   = document.getElementById(`cc-voice-bar-${id}`);
  const input = document.getElementById(`cc-input-${id}`);

  if (session.voiceActive) {
    session.voiceActive = false;
    session.recog?.stop();
    btn?.classList.remove('active');
    bar?.classList.add('hidden');
    return;
  }

  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { showToast('Voice input not supported in this browser'); return; }

  const recog = new SR();
  recog.lang = 'en-IN';
  recog.continuous = false;
  recog.interimResults = true;
  session.recog = recog;
  session.voiceActive = true;
  btn?.classList.add('active');
  bar?.classList.remove('hidden');

  recog.onresult = (ev) => {
    const transcript = Array.from(ev.results).map(r => r[0].transcript).join('');
    if (input) {
      input.value = transcript;
      input.style.height = 'auto';
      input.style.height = Math.min(input.scrollHeight, 96) + 'px';
    }
  };
  recog.onend = () => {
    session.voiceActive = false;
    btn?.classList.remove('active');
    bar?.classList.add('hidden');
    if (input?.value?.trim()) sendConsultMsg(id);
  };
  recog.onerror = () => {
    session.voiceActive = false;
    btn?.classList.remove('active');
    bar?.classList.add('hidden');
  };
  recog.start();
};

// ── STEP 6: BOOKING CALENDAR ──────────────────────────────────
window.openCalendar = function(expertId) {
  const e = EXPERTS.find(x => x.id === expertId);
  if (!e) return;
  document.getElementById('cal-modal-title').textContent = `Book a Session — ${e.name}`;

  const today = new Date();
  let selectedDate = null;
  let selectedTime = null;
  const timeSlots = ['9:00 AM', '10:30 AM', '12:00 PM', '2:00 PM', '3:30 PM', '5:00 PM', '6:30 PM', '8:00 PM'];
  const bookedSlots = new Set(['10:30 AM', '2:00 PM', '6:30 PM']);

  const days = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    return d;
  });

  function renderCal() {
    const body = document.getElementById('consult-cal-body');

    const dateGrid = days.map((d, i) => {
      const isToday    = i === 0;
      const isSelected = selectedDate && d.toDateString() === selectedDate.toDateString();
      return `<button class="cal-day-btn${isToday ? ' today' : ''}${isSelected ? ' selected' : ''}" onclick="window._calDate(${i})">
        <span class="cal-dn">${d.toLocaleDateString('en-IN', { weekday: 'short' })}</span>
        <span class="cal-dd">${d.getDate()}</span>
        <span class="cal-dm">${d.toLocaleDateString('en-IN', { month: 'short' })}</span>
      </button>`;
    }).join('');

    const timeGrid = selectedDate
      ? timeSlots.map(t => {
          const isBkd = bookedSlots.has(t);
          const isSel = t === selectedTime && !isBkd;
          return `<button class="cal-time-btn${isBkd ? ' booked' : ''}${isSel ? ' selected' : ''}"
            ${isBkd ? 'disabled' : `onclick="window._calTime('${t}')"`}>${t}${isBkd ? ' · Full' : ''}</button>`;
        }).join('')
      : '<p class="cal-pick-hint">Select a date to see available times</p>';

    const confirmBar = selectedDate && selectedTime ? `
      <div class="cal-confirm-bar">
        <div class="cal-confirm-detail">
          <strong>${e.name}</strong><br/>
          ${selectedDate.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })} at ${selectedTime} &middot; 60 min &middot; &#8377;${e.price.toLocaleString()}
        </div>
        <button class="cal-confirm-btn" onclick="confirmBooking(${e.id},'${selectedDate.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}','${selectedTime}')">
          Confirm &amp; Pay &#8377;${e.price.toLocaleString()}
        </button>
      </div>` : '';

    body.innerHTML = `
    <div class="cal-body">
      <div class="cal-expert-info">
        ${expAvatar(e, 'cal-exp-av', 40)}
        <div>
          <div class="cal-exp-name">${e.name}</div>
          <div class="cal-exp-meta">${e.spec} &middot; &#8377;${e.price.toLocaleString()} / session &middot; 60 min</div>
        </div>
      </div>
      <div class="cal-label">Select Date</div>
      <div class="cal-day-grid">${dateGrid}</div>
      <div class="cal-label">Select Time${selectedDate ? ' — ' + selectedDate.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' }) : ''}</div>
      <div class="cal-time-grid">${timeGrid}</div>
      ${confirmBar}
    </div>`;

    window._calDate = (i) => { selectedDate = days[i]; renderCal(); };
    window._calTime = (t) => { selectedTime = t; renderCal(); };
  }

  renderCal();
  document.getElementById('consult-cal-modal').classList.remove('hidden');
};

// ── STEP 6b: CONFIRM BOOKING → PAYMENT FLOW ─────────────────
let _bookingPayData = { method: 'upi', upiId: '', expertId: null, dateStr: '', timeStr: '' };

window.confirmBooking = function(expertId, dateStr, timeStr) {
  const e = EXPERTS.find(x => x.id === expertId);
  if (!e) return;

  // Store booking details for after payment
  _bookingPayData = { method: 'upi', upiId: '', expertId, dateStr, timeStr };

  // Show payment step inside the calendar modal
  const body = document.querySelector('#consult-cal-modal .modal-card .cal-body') ||
               document.querySelector('#consult-cal-modal .modal-card > div:last-child');
  if (!body) { document.getElementById('consult-cal-modal').classList.add('hidden'); return; }

  body.innerHTML = `
  <div class="cal-body" style="padding:1.2rem 1.4rem">
    <div class="cal-expert-info">
      ${expAvatar(e, 'cal-exp-av', 40)}
      <div>
        <div class="cal-exp-name">${e.name}</div>
        <div class="cal-exp-meta">${e.spec} &middot; ${dateStr} at ${timeStr}</div>
      </div>
    </div>

    <h3 style="font-size:.88rem;font-weight:700;color:var(--ink-2);margin-bottom:.7rem">Payment Method</h3>
    <div class="co2-pay-methods" id="bk-pay-methods">

      <label class="co2-pay-option selected" onclick="selectBookingPay('upi')">
        <input type="radio" name="bk-pay" value="upi" checked/>
        <div class="co2-pay-icon"><svg width="22" height="22" viewBox="0 0 28 28" fill="none"><rect x="9" y="4" width="10" height="20" rx="2.5" stroke="var(--saffron-d)" stroke-width="1.6"/><line x1="12" y1="6" x2="16" y2="6" stroke="var(--saffron-d)" stroke-width="1.2" stroke-linecap="round"/><circle cx="14" cy="21" r="1" fill="var(--saffron)" opacity=".5"/></svg></div>
        <div class="co2-pay-info">
          <div class="co2-pay-name">UPI</div>
          <div class="co2-pay-sub">GPay, PhonePe, Paytm, BHIM</div>
        </div>
      </label>
      <div class="co2-card-fields" id="bk-upi-fields">
        <input class="co2-input" id="bk-upi-id" placeholder="yourname@upi"/>
        <div class="co2-upi-apps">
          <button class="co2-upi-app" onclick="document.getElementById('bk-upi-id').value='yourname@okaxis'">GPay</button>
          <button class="co2-upi-app" onclick="document.getElementById('bk-upi-id').value='yourname@ybl'">PhonePe</button>
          <button class="co2-upi-app" onclick="document.getElementById('bk-upi-id').value='yourname@paytm'">Paytm</button>
        </div>
      </div>

      <label class="co2-pay-option" onclick="selectBookingPay('card')">
        <input type="radio" name="bk-pay" value="card"/>
        <div class="co2-pay-icon"><svg width="22" height="22" viewBox="0 0 28 28" fill="none"><rect x="4" y="8" width="20" height="13" rx="2.5" stroke="var(--saffron-d)" stroke-width="1.6"/><line x1="4" y1="13" x2="24" y2="13" stroke="var(--saffron-d)" stroke-width="1.6"/><rect x="7" y="16" width="6" height="2" rx="1" fill="var(--saffron)" opacity=".4"/></svg></div>
        <div class="co2-pay-info">
          <div class="co2-pay-name">Credit / Debit Card</div>
          <div class="co2-pay-sub">Visa, Mastercard, RuPay</div>
        </div>
      </label>
      <div class="co2-card-fields hidden" id="bk-card-fields">
        <input class="co2-input" placeholder="Card number" maxlength="19" oninput="this.value=this.value.replace(/\\D/g,'').replace(/(.{4})/g,'$1 ').trim()"/>
        <div class="co2-field-row">
          <input class="co2-input" placeholder="MM / YY" maxlength="7"/>
          <input class="co2-input" placeholder="CVV" maxlength="4" type="password"/>
        </div>
        <input class="co2-input" placeholder="Name on card"/>
      </div>

      <label class="co2-pay-option" onclick="selectBookingPay('netbanking')">
        <input type="radio" name="bk-pay" value="netbanking"/>
        <div class="co2-pay-icon"><svg width="22" height="22" viewBox="0 0 28 28" fill="none"><path d="M14 5L5 11H23L14 5Z" stroke="var(--saffron-d)" stroke-width="1.5" fill="var(--saffron)" opacity=".1"/><line x1="8" y1="12" x2="8" y2="19" stroke="var(--saffron-d)" stroke-width="1.5"/><line x1="14" y1="12" x2="14" y2="19" stroke="var(--saffron-d)" stroke-width="1.5"/><line x1="20" y1="12" x2="20" y2="19" stroke="var(--saffron-d)" stroke-width="1.5"/><line x1="5" y1="20" x2="23" y2="20" stroke="var(--saffron-d)" stroke-width="1.6"/></svg></div>
        <div class="co2-pay-info">
          <div class="co2-pay-name">Net Banking</div>
          <div class="co2-pay-sub">All major Indian banks</div>
        </div>
      </label>
      <div class="co2-card-fields hidden" id="bk-nb-fields">
        <select class="co2-input">
          ${['HDFC Bank','ICICI Bank','SBI','Axis Bank','Kotak Bank','Yes Bank','PNB'].map(b => `<option>${b}</option>`).join('')}
        </select>
      </div>

    </div>

    <div class="co2-ssl-note" style="margin-top:.6rem"><svg width="12" height="12" viewBox="0 0 28 28" fill="none" style="vertical-align:middle;margin-right:4px"><rect x="8" y="13" width="12" height="9" rx="2" stroke="currentColor" stroke-width="2"/><path d="M10.5 13V10C10.5 8 12 6 14 6C16 6 17.5 8 17.5 10V13" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg> 256-bit SSL encrypted</div>

    <div class="cal-confirm-bar" style="margin-top:.8rem">
      <div class="cal-confirm-detail">
        <strong>Total: &#8377;${e.price.toLocaleString()}</strong><br/>
        ${e.name} &middot; ${dateStr} at ${timeStr}
      </div>
      <button class="cal-confirm-btn" onclick="processBookingPayment()">
        Pay &#8377;${e.price.toLocaleString()}
      </button>
    </div>

    <button style="background:none;border:none;color:var(--dim);font-size:.72rem;cursor:pointer;margin-top:.5rem;font-family:var(--ff)" onclick="openCalendar(${e.id})">← Back to calendar</button>
  </div>`;
};

window.selectBookingPay = function(method) {
  _bookingPayData.method = method;
  // Toggle selected class
  document.querySelectorAll('#bk-pay-methods .co2-pay-option').forEach(el => {
    const radio = el.querySelector('input[type=radio]');
    if (radio) {
      const isMatch = radio.value === method;
      el.classList.toggle('selected', isMatch);
      radio.checked = isMatch;
    }
  });
  // Show/hide fields
  ['bk-upi-fields','bk-card-fields','bk-nb-fields'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.add('hidden');
  });
  const fieldMap = { upi:'bk-upi-fields', card:'bk-card-fields', netbanking:'bk-nb-fields' };
  if (fieldMap[method]) {
    const f = document.getElementById(fieldMap[method]);
    if (f) f.classList.remove('hidden');
  }
};

window.processBookingPayment = function() {
  const { expertId, dateStr, timeStr } = _bookingPayData;
  const e = EXPERTS.find(x => x.id === expertId);
  if (!e) return;

  // Show processing state
  const btn = document.querySelector('.cal-confirm-btn');
  if (btn) { btn.disabled = true; btn.textContent = 'Processing…'; btn.style.opacity = '.7'; }

  // Simulate payment processing
  setTimeout(() => {
    document.getElementById('consult-cal-modal').classList.add('hidden');

    // Mark session as booked
    if (consultSessions[expertId]) {
      consultSessions[expertId].booked = true;
    }

    // Store booking
    const stored = JSON.parse(localStorage.getItem('aria_consult_sessions') || '{}');
    if (stored[expertId]) {
      stored[expertId].booking = { dateStr, timeStr, price: e.price };
      localStorage.setItem('aria_consult_sessions', JSON.stringify(stored));
    }

    // Payment method label
    const payLabels = { upi: 'UPI', card: 'Card', netbanking: 'Net Banking' };
    const payLabel = payLabels[_bookingPayData.method] || 'Online';

    // Booking confirmation card
    const confirmHtml = `
    <div class="booking-confirm-card">
      <div class="bcc-check">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
      </div>
      <div class="bcc-info">
        <div class="bcc-title">Payment Successful</div>
        <div class="bcc-expert">${e.name} &middot; ${e.spec}</div>
        <div class="bcc-detail">${dateStr} at ${timeStr} &middot; 60 min &middot; &#8377;${e.price.toLocaleString()} via ${payLabel}</div>
      </div>
      <button class="bcc-join-btn" onclick="startVideoCall(${e.id},'${dateStr}','${timeStr}')">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>
        Join Call
      </button>
    </div>`;

    showToast('Payment of ₹' + e.price.toLocaleString() + ' successful');
    appendAiMsg(`Your session with **${e.name}** is confirmed. Payment of **₹${e.price.toLocaleString()}** received via ${payLabel}.`, confirmHtml);
  }, 2000);
};

// ── STEP 7: VIDEO CALL ────────────────────────────────────────
let vcTimer      = null;
let vcSeconds    = 0;
let vcExpertId   = null;
let vcMuted      = false;
let vcVideoOff   = false;
let vcStream     = null;
let vcSpeakTimer = null;
let vcNetTimer   = null;

window.startVideoCall = function(expertId) {
  const e = EXPERTS.find(x => x.id === expertId);
  if (!e) return;
  vcExpertId = expertId;
  vcSeconds  = 0;
  vcMuted    = false;
  vcVideoOff = false;

  const overlay  = document.getElementById('video-call-modal');
  overlay.style.setProperty('--vc-color', e.color + 'aa');

  const avEl     = document.getElementById('vc-remote-av');
  const nameEl   = document.getElementById('vc-remote-name');
  const statusEl = document.getElementById('vc-remote-status');
  const titleEl  = document.getElementById('vc-call-title');

  if (avEl) {
    avEl.textContent = '';
    avEl.style.background = e.color;
    avEl.style.boxShadow = `0 0 50px ${e.color}55`;
    avEl.style.overflow = 'hidden';
    avEl.style.position = 'relative';
    avEl.innerHTML = `<img src="${e.photo}" alt="${e.name}" style="width:100%;height:100%;object-fit:cover;border-radius:inherit;position:absolute;inset:0" onerror="this.style.display='none'"/><span style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:inherit;color:white;z-index:0">${e.initials}</span>`;
  }
  if (nameEl)   nameEl.textContent   = e.name;
  if (statusEl) statusEl.textContent = 'Connecting…';
  if (titleEl)  titleEl.textContent  = e.spec + ' Consultation';
  document.getElementById('vc-timer').textContent = '00:00';

  const connecting = document.getElementById('vc-connecting');
  if (connecting) connecting.classList.remove('hidden');
  overlay.classList.remove('hidden');

  clearInterval(vcTimer);
  clearTimeout(vcSpeakTimer);
  clearInterval(vcNetTimer);
  document.getElementById('vc-mute-btn')?.classList.remove('vc-ctrl-off');
  document.getElementById('vc-video-btn')?.classList.remove('vc-ctrl-off');

  vcStartCamera();

  setTimeout(() => {
    if (connecting) connecting.classList.add('hidden');
    if (statusEl)   statusEl.textContent = e.name + ' — Connected';
    const netEl = document.getElementById('vc-network-qual');
    if (netEl) netEl.className = 'vc-network-qual good';

    vcTimer = setInterval(() => {
      vcSeconds++;
      const m = String(Math.floor(vcSeconds / 60)).padStart(2, '0');
      const s = String(vcSeconds % 60).padStart(2, '0');
      document.getElementById('vc-timer').textContent = `${m}:${s}`;
    }, 1000);

    vcSimulateExpertSpeaking();

    vcNetTimer = setInterval(() => {
      const nEl = document.getElementById('vc-network-qual');
      if (nEl) nEl.className = 'vc-network-qual ' + (Math.random() > .85 ? 'ok' : 'good');
    }, 8000);
  }, 2500);
};

async function vcStartCamera() {
  const videoEl = document.getElementById('vc-self-video');
  const noCamEl = document.getElementById('vc-self-no-cam');
  if (!videoEl) return;
  try {
    vcStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 280, height: 210 }, audio: false });
    videoEl.srcObject = vcStream;
    videoEl.classList.remove('hidden');
    if (noCamEl) noCamEl.classList.add('hidden');
  } catch {
    videoEl.classList.add('hidden');
    if (noCamEl) noCamEl.classList.remove('hidden');
  }
}

function vcStopCamera() {
  if (vcStream) { vcStream.getTracks().forEach(t => t.stop()); vcStream = null; }
  const v = document.getElementById('vc-self-video');
  if (v) v.srcObject = null;
}

function vcSimulateExpertSpeaking() {
  const el = document.getElementById('vc-expert-video');
  if (!el) return;
  let speaking = false;
  function toggleSpeak() {
    speaking = !speaking;
    el.classList.toggle('speaking', speaking);
    const dur = speaking ? 3000 + Math.random() * 6000 : 1000 + Math.random() * 3000;
    vcSpeakTimer = setTimeout(toggleSpeak, dur);
  }
  vcSpeakTimer = setTimeout(toggleSpeak, 1200);
}

window.vcToggleMute = function() {
  vcMuted = !vcMuted;
  document.getElementById('vc-mute-btn')?.classList.toggle('vc-ctrl-off', vcMuted);
  if (vcStream) vcStream.getAudioTracks().forEach(t => { t.enabled = !vcMuted; });
};

window.vcToggleVideo = function() {
  vcVideoOff = !vcVideoOff;
  const btn     = document.getElementById('vc-video-btn');
  const videoEl = document.getElementById('vc-self-video');
  const noCamEl = document.getElementById('vc-self-no-cam');
  btn?.classList.toggle('vc-ctrl-off', vcVideoOff);
  if (vcVideoOff) {
    if (vcStream) vcStream.getVideoTracks().forEach(t => { t.enabled = false; });
    videoEl?.classList.add('hidden');
    noCamEl?.classList.remove('hidden');
  } else {
    if (vcStream) {
      vcStream.getVideoTracks().forEach(t => { t.enabled = true; });
      videoEl?.classList.remove('hidden');
      noCamEl?.classList.add('hidden');
    } else { vcStartCamera(); }
  }
};

window.vcToggleChat = function() {
  const p = document.getElementById('vc-chat-panel');
  if (!p) return;
  p.classList.toggle('hidden');
  if (!p.classList.contains('hidden')) document.getElementById('vc-chat-input')?.focus();
};

window.vcSendChat = function() {
  const input = document.getElementById('vc-chat-input');
  const msgs  = document.getElementById('vc-chat-msgs');
  const text  = input?.value?.trim();
  if (!text || !msgs) return;
  input.value = '';
  const div = document.createElement('div');
  div.className = 'vc-chat-line you';
  div.textContent = 'You: ' + text;
  msgs.appendChild(div);
  msgs.scrollTop = msgs.scrollHeight;
  const e = vcExpertId ? EXPERTS.find(x => x.id === vcExpertId) : null;
  if (e) {
    setTimeout(() => {
      const replies = ['That is a great point.','Yes, I was just about to mention that.','Absolutely — let me elaborate.','I hear you — this is important.','Good question. Let me explain.'];
      const reply = document.createElement('div');
      reply.className = 'vc-chat-line';
      reply.textContent = e.name.split(' ')[0] + ': ' + replies[Math.floor(Math.random() * replies.length)];
      msgs.appendChild(reply);
      msgs.scrollTop = msgs.scrollHeight;
    }, 2000 + Math.random() * 2000);
  }
};

window.vcEndCall = function() {
  clearInterval(vcTimer);
  clearTimeout(vcSpeakTimer);
  clearInterval(vcNetTimer);
  const duration = vcSeconds;
  const e = vcExpertId ? EXPERTS.find(x => x.id === vcExpertId) : null;
  vcStopCamera();
  const el = document.getElementById('vc-expert-video');
  if (el) el.classList.remove('speaking');
  document.getElementById('video-call-modal').classList.add('hidden');
  document.getElementById('vc-chat-panel')?.classList.add('hidden');
  if (e) generateCallReport(e, duration);
};

// ── STEP 8: POST-CALL REPORT ──────────────────────────────────
function generateCallReport(e, durationSec) {
  const mins = Math.max(1, Math.floor(durationSec / 60));
  const date = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  const reportData = {
    'Dietitian': {
      title: 'Nutrition Consultation Report',
      summary: 'Discussed current dietary habits, caloric intake, macronutrient targets, and weight management strategy.',
      recs: [
        'Increase daily protein intake to 120–140g (target: 1.4g per kg body weight)',
        'Replace refined carbohydrates with complex sources: oats, brown rice, sweet potato',
        'Meal prep twice per week to maintain consistency and reduce impulsive eating',
        'Add one serving of vegetables to every meal for micronutrient density',
        'Limit alcohol to a maximum of one unit per week during the transformation phase',
      ],
      plan: '12-week personalised meal plan shared via profile. Follow-up in 2 weeks.',
      next: 'Log meals daily in ARIA. Book a follow-up session in 2 weeks.',
    },
    'Personal Trainer': {
      title: 'Personal Training Consultation Report',
      summary: 'Assessed current fitness level, training history, movement quality, and body composition goals.',
      recs: [
        'Begin with a 4-day upper/lower training split for the first 6 weeks',
        'Prioritise compound movements: squat, deadlift, bench press, and rows',
        'Apply progressive overload: increase load by 2.5–5% every 7–10 days',
        'Add 2 sessions of low-intensity cardio per week (30-minute walk or cycle)',
        'Target 7–9 hours of sleep nightly — recovery is where adaptation occurs',
      ],
      plan: '12-week periodised programme added to your ARIA profile.',
      next: 'Log every training session in ARIA. Weekly check-in via chat.',
    },
    'Physiotherapist': {
      title: 'Physiotherapy Assessment Report',
      summary: 'Conducted movement screening, reviewed injury history, and assessed pain patterns and range of motion.',
      recs: [
        'Perform prescribed rehabilitation exercises twice daily — morning and evening',
        'Apply ice for 15 minutes post-exercise to manage local inflammation',
        'Avoid high-impact activities for the next two weeks',
        'Focus on hip flexor and thoracic spine mobility drills as demonstrated',
        'Review workstation ergonomics to reduce postural load during the day',
      ],
      plan: 'Rehabilitation protocol with video demonstrations uploaded to your profile.',
      next: 'Daily exercise log in ARIA. Follow-up assessment in 3 weeks.',
    },
    'Nutritionist': {
      title: 'Nutrition and Wellness Consultation Report',
      summary: 'Reviewed gut health status, food sensitivities, hydration patterns, and overall nutritional balance.',
      recs: [
        'Introduce a probiotic supplement and one serving of fermented food daily',
        'Eliminate processed sugar for 4 weeks to identify sensitivity patterns',
        'Prioritise omega-3 rich foods: walnuts, chia seeds, and oily fish',
        'Time your largest meal 4–5 hours before sleep for better digestion and recovery',
        'Begin each morning with 500ml of water before any food or coffee',
      ],
      plan: 'Personalised nutrition protocol and supplement list sent via email.',
      next: 'Daily food diary in ARIA. Monthly check-in call recommended.',
    },
    'Sports Doctor': {
      title: 'Sports Medicine Consultation Report',
      summary: 'Evaluated injury presentation, training load history, performance targets, and return-to-sport timeline.',
      recs: [
        'Reduce training intensity by 30% for the next two weeks — active recovery phase',
        'Schedule the recommended diagnostic imaging as discussed',
        'Begin the prescribed anti-inflammatory protocol as outlined in your plan',
        'Implement Heart Rate Variability monitoring to objectively track recovery status',
        'Return-to-sport criteria: pain-free full range of motion and 90% strength symmetry',
      ],
      plan: 'Clinical notes and referral letters shared. Follow-up in 3 weeks.',
      next: 'Monitor symptoms daily in ARIA. Emergency contact details provided.',
    },
  };

  const r = reportData[e.spec] || reportData['Dietitian'];

  const reportHtml = `
  <div class="call-report">
    <div class="cr-header">
      <div class="cr-check-icon">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
      </div>
      <div class="cr-header-info">
        <div class="cr-title">${r.title}</div>
        <div class="cr-meta">
          ${expAvatar(e, 'cr-av', 22)}
          <span>${e.name}</span>
          <span class="cr-sep">·</span>
          <span>${date}</span>
          <span class="cr-sep">·</span>
          <span>${mins} min</span>
        </div>
      </div>
    </div>
    <div class="cr-section">
      <div class="cr-section-label">Session Summary</div>
      <div class="cr-summary-text">${r.summary}</div>
    </div>
    <div class="cr-section">
      <div class="cr-section-label">Recommendations</div>
      <ul class="cr-recs-list">${r.recs.map(rec => `<li>${rec}</li>`).join('')}</ul>
    </div>
    <div class="cr-section">
      <div class="cr-section-label">Plan</div>
      <div class="cr-plan-text">${r.plan}</div>
    </div>
    <div class="cr-section cr-next-section">
      <div class="cr-section-label">Next Steps</div>
      <div class="cr-next-text">${r.next}</div>
    </div>
    <div class="cr-actions">
      <button class="cr-btn-primary" onclick="downloadReportPDF()">Save Report</button>
      <button class="cr-btn-secondary" onclick="emailReportPDF()">Email Report</button>
    </div>
  </div>`;

  // Store report data globally for PDF generation
  window._lastReport = { title: r.title, expert: e.name, initials: e.initials, color: e.color, spec: e.spec, date, mins, summary: r.summary, recs: r.recs, plan: r.plan, next: r.next };

  appendAiMsg(`Call ended. Here is your consultation report from **${e.name}**:`, reportHtml);
  appendActions([
    { label: 'Book follow-up', fn: () => openCalendar(e.id) },
    { label: 'See other experts', fn: startConsultationFlow },
  ]);
}

// ── PDF Report Generation ────────────────────────────────────
window.downloadReportPDF = function() {
  const r = window._lastReport;
  if (!r) { showToast('No report available'); return; }

  try {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    const W = 210, margin = 20;
    const contentW = W - margin * 2;
    let y = 20;

    // ── Brand header bar
    doc.setFillColor(249, 115, 22); // saffron
    doc.rect(0, 0, W, 12, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(255, 255, 255);
    doc.text('ARIA — AI Fitness Coach', margin, 8);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.text('Consultation Report', W - margin, 8, { align: 'right' });

    y = 24;

    // ── Title
    doc.setTextColor(13, 13, 11);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.text(r.title, margin, y);
    y += 10;

    // ── Meta line
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(140, 136, 133);
    doc.text(`${r.expert} (${r.spec})  ·  ${r.date}  ·  ${r.mins} min`, margin, y);
    y += 10;

    // ── Divider
    doc.setDrawColor(232, 229, 223);
    doc.setLineWidth(0.5);
    doc.line(margin, y, W - margin, y);
    y += 8;

    // ── Section: Session Summary
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(140, 136, 133);
    doc.text('SESSION SUMMARY', margin, y);
    y += 6;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(45, 44, 40);
    const summaryLines = doc.splitTextToSize(r.summary, contentW);
    doc.text(summaryLines, margin, y);
    y += summaryLines.length * 5 + 8;

    // ── Section: Recommendations
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(140, 136, 133);
    doc.text('RECOMMENDATIONS', margin, y);
    y += 6;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(45, 44, 40);
    r.recs.forEach((rec, i) => {
      if (y > 270) { doc.addPage(); y = 20; }
      const lines = doc.splitTextToSize(`${i + 1}. ${rec}`, contentW - 5);
      doc.text(lines, margin + 2, y);
      y += lines.length * 5 + 3;
    });
    y += 5;

    // ── Section: Plan
    if (y > 255) { doc.addPage(); y = 20; }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(140, 136, 133);
    doc.text('PLAN', margin, y);
    y += 6;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(45, 44, 40);
    const planLines = doc.splitTextToSize(r.plan, contentW);
    doc.text(planLines, margin, y);
    y += planLines.length * 5 + 8;

    // ── Section: Next Steps (highlighted box)
    if (y > 250) { doc.addPage(); y = 20; }
    doc.setFillColor(255, 243, 232); // saffron-l
    const nextLines = doc.splitTextToSize(r.next, contentW - 10);
    const boxH = nextLines.length * 5 + 14;
    doc.roundedRect(margin, y, contentW, boxH, 3, 3, 'F');
    y += 5;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(194, 89, 12); // saffron-d
    doc.text('NEXT STEPS', margin + 5, y + 2);
    y += 7;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(nextLines, margin + 5, y);
    y += nextLines.length * 5 + 10;

    // ── Footer
    doc.setDrawColor(232, 229, 223);
    doc.line(margin, 282, W - margin, 282);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(184, 180, 174);
    doc.text('Generated by ARIA — AI Fitness Coach', margin, 288);
    doc.text(new Date().toLocaleString('en-IN'), W - margin, 288, { align: 'right' });

    // ── Save
    const fileName = `ARIA_Report_${r.expert.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0,10)}.pdf`;
    doc.save(fileName);
    showToast('Report downloaded as PDF');
  } catch (err) {
    console.error('PDF generation error:', err);
    showToast('PDF download failed — try again');
  }
};

window.emailReportPDF = function() {
  const r = window._lastReport;
  if (!r) { showToast('No report available'); return; }

  // Build plain-text email body
  const body = [
    `${r.title}`,
    `Expert: ${r.expert} (${r.spec})`,
    `Date: ${r.date}  |  Duration: ${r.mins} min`,
    ``,
    `SESSION SUMMARY`,
    r.summary,
    ``,
    `RECOMMENDATIONS`,
    ...r.recs.map((rec, i) => `${i + 1}. ${rec}`),
    ``,
    `PLAN`,
    r.plan,
    ``,
    `NEXT STEPS`,
    r.next,
    ``,
    `---`,
    `Generated by ARIA — AI Fitness Coach`,
  ].join('\n');

  const subject = encodeURIComponent(`${r.title} — ${r.expert} — ${r.date}`);
  const emailBody = encodeURIComponent(body);

  // Open mail client with pre-filled content
  window.location.href = `mailto:?subject=${subject}&body=${emailBody}`;
  showToast('Opening email client with report');
};


// ══════════════════════════════════════════
// MODULE 6 — SHOP FLOW
// ══════════════════════════════════════════
const PRODUCTS = [
  // Supplements
  {id:1,  name:'ON Gold Standard Whey 5lb',   cat:'supplements', abbr:'WHY', price:2999,  desc:'24g protein per serving. Best seller.', rating:'5.0', tag:'Best Seller', img:'https://images.unsplash.com/photo-1619737932853-a341738db546?w=400&q=80'},
  {id:6,  name:'Creatine Monohydrate 500g',   cat:'supplements', abbr:'CRE', price:899,   desc:'Micronized, unflavored, 3rd-party tested.', rating:'5.0', tag:'Top Pick', img:'https://images.unsplash.com/photo-1616279969862-40df4cd53398?w=400&q=80'},
  {id:21, name:'MuscleBlaze Biozyme Whey',    cat:'supplements', abbr:'MBZ', price:2499,  desc:'Enhanced absorption, 25g protein, informed sport certified.', rating:'4.9', tag:'Indian Brand', img:'https://images.unsplash.com/photo-1593095948071-474c5cc2989d?w=400&q=80'},
  {id:22, name:'BCAA Recovery Drink',         cat:'supplements', abbr:'BCA', price:1199,  desc:'2:1:1 ratio, electrolytes, 30 servings, mango flavour.', rating:'4.7', tag:null, img:'https://images.unsplash.com/photo-1622485831930-34623baafb40?w=400&q=80'},
  {id:23, name:'Omega-3 Fish Oil 90 caps',    cat:'supplements', abbr:'OMG', price:649,   desc:'1000mg EPA+DHA per serving, enteric coated.', rating:'4.8', tag:null, img:'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=400&q=80'},
  // Equipment
  {id:2,  name:'Adjustable Dumbbells 5-25kg', cat:'equipment',   abbr:'DUB', price:8499,  desc:'Replaces 9 pairs, quick-lock dial, space-saving.', rating:'4.8', tag:'Space Saver', img:'https://images.unsplash.com/photo-1638536532686-d610adfc8e5c?w=400&q=80'},
  {id:7,  name:'Doorframe Pull-up Bar',       cat:'equipment',   abbr:'PUL', price:1599,  desc:'No screws, 300 lb capacity, fits 24-36 inch doors.', rating:'4.8', tag:null, img:'https://images.unsplash.com/photo-1597452485669-2c7bb5fef90d?w=400&q=80'},
  {id:24, name:'Foldable Workout Bench',      cat:'equipment',   abbr:'BNC', price:6999,  desc:'7 adjustable positions, 300kg capacity, anti-slip legs.', rating:'4.7', tag:null, img:'https://images.unsplash.com/photo-1540497077202-7c8a3999166f?w=400&q=80'},
  {id:25, name:'Kettlebell 16kg Cast Iron',   cat:'equipment',   abbr:'KTB', price:2299,  desc:'Powder-coated, flat base, wide grip handle.', rating:'4.9', tag:null, img:'https://images.unsplash.com/photo-1517963879433-6ad2b056d712?w=400&q=80'},
  {id:26, name:'Barbell + Weight Plates Set', cat:'equipment',   abbr:'BBL', price:12499, desc:'20kg chrome barbell, 60kg total plates, Olympic standard.', rating:'4.8', tag:'Complete Set', img:'https://images.unsplash.com/photo-1526401485004-46910ecc8e51?w=400&q=80'},
  // Shoes
  {id:3,  name:'Nike Air Zoom Pegasus 40',    cat:'shoes',       abbr:'NIK', price:9999,  desc:'React foam cushioning, breathable mesh, best daily trainer.', rating:'5.0', tag:'Top Rated', img:'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400&q=80'},
  {id:27, name:'Adidas Ultraboost 23',        cat:'shoes',       abbr:'ADB', price:14999, desc:'BOOST midsole, Primeknit upper, Continental rubber outsole.', rating:'4.9', tag:'Premium', img:'https://images.unsplash.com/photo-1556906781-9a412961c28c?w=400&q=80'},
  {id:28, name:'ASICS Gel-Kayano 30',         cat:'shoes',       abbr:'ASC', price:11999, desc:'Stability running, GEL technology, for overpronation support.', rating:'4.8', tag:null, img:'https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?w=400&q=80'},
  {id:29, name:'Puma Velocity Nitro 2',       cat:'shoes',       abbr:'PMA', price:7499,  desc:'NITRO foam, lightweight, ideal for tempo runs and races.', rating:'4.7', tag:'Value Pick', img:'https://images.unsplash.com/photo-1608231387042-66d1773d3028?w=400&q=80'},
  {id:30, name:'Saucony Endorphin Speed 3',   cat:'shoes',       abbr:'SAU', price:13499, desc:'SPEEDROLL tech, PWRRUN PB foam, race-day feel for daily use.', rating:'4.9', tag:null, img:'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=400&q=80'},
  // Wearables
  {id:4,  name:'Fitbit Charge 6',             cat:'wearables',   abbr:'FIT', price:14999, desc:'GPS, heart rate, sleep tracking, Google Maps and Wallet.', rating:'4.8', tag:'Best Value', img:'https://images.unsplash.com/photo-1576243345690-4e4b79b63288?w=400&q=80'},
  {id:31, name:'Apple Watch Series 9',        cat:'wearables',   abbr:'APL', price:41900, desc:'Blood oxygen, ECG, crash detection, 18-hour battery.', rating:'5.0', tag:'Premium', img:'https://images.unsplash.com/photo-1551816230-ef5deaed4a26?w=400&q=80'},
  {id:32, name:'Garmin Forerunner 165',       cat:'wearables',   abbr:'GRM', price:26990, desc:'AMOLED display, body battery, 11-day battery, 30+ sports.', rating:'4.9', tag:"Runner's Choice", img:'https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?w=400&q=80'},
  {id:33, name:'Mi Smart Band 8 Pro',         cat:'wearables',   abbr:'MIS', price:4499,  desc:'1.74 inch AMOLED, GPS, SpO2, 14-day battery life.', rating:'4.7', tag:'Budget Pick', img:'https://images.unsplash.com/photo-1575311373937-040b8e1fd5b6?w=400&q=80'},
  {id:34, name:'Samsung Galaxy Watch 6',      cat:'wearables',   abbr:'SAM', price:28999, desc:'Body composition sensor, sleep coaching, rotating bezel.', rating:'4.8', tag:null, img:'https://images.unsplash.com/photo-1546868871-7041f2a55e12?w=400&q=80'},
  // Accessories
  {id:5,  name:'Resistance Band Set (5pc)',   cat:'accessories', abbr:'RBD', price:799,   desc:'10-50 lbs resistance, latex-free, door anchor and handles.', rating:'5.0', tag:'Best Seller', img:'https://images.unsplash.com/photo-1517344884509-a0c97ec11bcc?w=400&q=80'},
  {id:8,  name:'Premium Yoga Mat 6mm',        cat:'accessories', abbr:'YOG', price:1299,  desc:'Non-slip, alignment lines, 183cm length, carry strap.', rating:'4.8', tag:null, img:'https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?w=400&q=80'},
  {id:35, name:'Lifting Straps and Gloves',   cat:'accessories', abbr:'GLV', price:899,   desc:'Anti-slip silicone grip, wrist support, full-palm protection.', rating:'4.7', tag:null, img:'https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?w=400&q=80'},
  {id:36, name:'Foam Roller 33cm',            cat:'accessories', abbr:'FRM', price:1099,  desc:'High-density EVA, textured surface for deep tissue massage.', rating:'4.8', tag:null, img:'https://images.unsplash.com/photo-1518611012118-696072aa579a?w=400&q=80'},
  {id:37, name:'Jump Rope Speed Cable',       cat:'accessories', abbr:'JMP', price:599,   desc:'Ball-bearing handle, adjustable steel cable, 3-meter length.', rating:'4.9', tag:'Top Pick', img:'https://images.unsplash.com/photo-1434682881908-b43d0467b798?w=400&q=80'},
];

function startShopFlow() {
  hideWelcome();
  askChoice("**What are you looking for?** I will find the best options:", [
    {label:'Protein and Supplements', fn:()=>showProducts('supplements','Top protein supplements and health aids:')},
    {label:'Gym Equipment',           fn:()=>showProducts('equipment',  'Best home gym equipment for you:')},
    {label:'Running Shoes',           fn:()=>showProducts('shoes',      'Top running shoes this season:')},
    {label:'Fitness Wearables',       fn:()=>showProducts('wearables',  'Smart fitness trackers and wearables:')},
    {label:'Accessories and Bands',   fn:()=>showProducts('accessories','Essential fitness accessories:')},
    {label:'Browse Everything',       fn:()=>showProducts('all',        'Full product catalog:')},
  ]);
}

function showProducts(cat, heading) {
  const prods = cat === 'all' ? PRODUCTS : PRODUCTS.filter(p => p.cat === cat);

  const cardsHtml = `<div class="product-row">` + prods.map((p, i) => `
    <div class="prod-card" style="animation-delay:${i * 0.05}s">
      <div class="prod-img-wrap">
        <img class="prod-img" src="${p.img}" alt="${p.name}" loading="lazy"
             onerror="this.style.display='none';this.parentNode.classList.add('prod-img-fallback')"/>
        ${p.tag ? `<span class="prod-tag">${p.tag}</span>` : ''}
      </div>
      <div class="prod-body">
        <div class="prod-name">${p.name}</div>
        <div class="prod-desc">${p.desc}</div>
        <div class="prod-rating"><svg width="11" height="11" viewBox="0 0 24 24" fill="var(--saffron)" stroke="var(--saffron)" stroke-width="1.5" style="vertical-align:-1px"><polygon points="12 2 15 9 22 9 17 14 19 21 12 17 5 21 7 14 2 9 9 9"/></svg> ${p.rating} / 5.0</div>
        <div class="prod-price">₹${p.price.toLocaleString()}</div>
        <button class="prod-add" id="add-${p.id}" onclick="addToCart(${p.id})">Add to cart</button>
      </div>
    </div>`).join('') + `</div>`;

  appendAiMsg(heading, cardsHtml);
  appendActions([
    { label: 'View Cart',         fn: showCart },
    { label: 'Browse categories', fn: startShopFlow },
  ]);
}

// ══════════════════════════════════════════════════════════════
// SHOPPING JOURNEY — Amazon-inspired end-to-end flow
// ══════════════════════════════════════════════════════════════

// ── ADD TO CART ──────────────────────────────────────────────
window.addToCart = function(id, qty) {
  const p = PRODUCTS.find(x => x.id === id);
  if (!p) return;
  qty = qty || 1;
  const existing = memory.cart.find(c => c.id === id);
  if (existing) existing.qty = (existing.qty || 1) + qty;
  else memory.cart.push({ ...p, qty });
  saveMem({ cart: memory.cart });
  const btn = document.getElementById('add-' + id);
  if (btn) { btn.textContent = '✓ Added'; btn.classList.add('added'); }
  showToast(p.name + ' added to cart');
  updateCartBadge();
};

// ── REMOVE FROM CART ─────────────────────────────────────────
window.removeFromCart = function(id) {
  memory.cart = memory.cart.filter(c => c.id !== id);
  saveMem({ cart: memory.cart });
  updateCartBadge();
  showCart(); // refresh cart view
};

// ── UPDATE QUANTITY ──────────────────────────────────────────
window.updateQty = function(id, delta) {
  const item = memory.cart.find(c => c.id === id);
  if (!item) return;
  item.qty = Math.max(1, (item.qty || 1) + delta);
  saveMem({ cart: memory.cart });
  // Update qty display and subtotal inline
  const qtyEl = document.getElementById('qty-' + id);
  const subEl = document.getElementById('sub-' + id);
  if (qtyEl) qtyEl.textContent = item.qty;
  if (subEl) subEl.textContent = '₹' + (item.price * item.qty).toLocaleString();
  refreshCartTotal();
};

function refreshCartTotal() {
  const total = memory.cart.reduce((s, c) => s + c.price * (c.qty || 1), 0);
  const totalEl = document.getElementById('cart-grand-total');
  if (totalEl) totalEl.textContent = '₹' + total.toLocaleString();
  const btnEl = document.getElementById('cart-checkout-btn');
  if (btnEl) btnEl.textContent = 'Proceed to Checkout (' + memory.cart.length + ' items)';
}

function updateCartBadge() {
  const count = memory.cart.reduce((s, c) => s + (c.qty || 1), 0);
  let badge = document.getElementById('cart-badge');
  const vcBtn = document.querySelector('.qpill[data-flow="shop"]');
  if (vcBtn && count > 0) {
    if (!badge) {
      badge = document.createElement('span');
      badge.id = 'cart-badge';
      badge.className = 'cart-badge';
      vcBtn.appendChild(badge);
    }
    badge.textContent = count;
  } else if (badge) {
    badge.remove();
  }
}

// ── SHOW CART ────────────────────────────────────────────────
function showCart() {
  hideWelcome();
  if (!memory.cart.length) {
    appendAiMsg('Your cart is empty. Add products to get started.');
    appendActions([
      { label: 'Browse Products', fn: startShopFlow },
      { label: 'Protein & Supplements', fn: () => showProducts('supplements', 'Top protein supplements:') },
    ]);
    return;
  }

  const subtotal  = memory.cart.reduce((s, c) => s + c.price * (c.qty || 1), 0);
  const delivery  = subtotal >= 499 ? 0 : 49;
  const total     = subtotal + delivery;
  const itemCount = memory.cart.reduce((s, c) => s + (c.qty || 1), 0);

  const itemsHtml = memory.cart.map(c => {
    const qty = c.qty || 1;
    return `
    <div class="cart-row" id="cart-row-${c.id}">
      <div class="cart-row-img">
        <img src="${c.img}" alt="${c.name}" onerror="this.style.display='none'"/>
      </div>
      <div class="cart-row-info">
        <div class="cart-row-name">${c.name}</div>
        <div class="cart-row-meta">In stock · Ships in 2–4 days</div>
        <div class="cart-row-controls">
          <div class="cart-qty-group">
            <button class="cart-qty-btn" onclick="updateQty(${c.id}, -1)">−</button>
            <span class="cart-qty-val" id="qty-${c.id}">${qty}</span>
            <button class="cart-qty-btn" onclick="updateQty(${c.id}, 1)">+</button>
          </div>
          <button class="cart-remove-btn" onclick="removeFromCart(${c.id})">Remove</button>
        </div>
      </div>
      <div class="cart-row-price">
        <div class="cart-row-subtotal" id="sub-${c.id}">₹${(c.price * qty).toLocaleString()}</div>
        <div class="cart-row-unit">₹${c.price.toLocaleString()} each</div>
      </div>
    </div>`;
  }).join('');

  const cartHtml = `
  <div class="cart-full">
    <div class="cart-header-row">
      <span class="cart-title">Shopping Cart</span>
      <span class="cart-count">${itemCount} item${itemCount !== 1 ? 's' : ''}</span>
    </div>
    <div class="cart-items-full">${itemsHtml}</div>
    <div class="cart-summary-box">
      <div class="cart-summary-row">
        <span>Subtotal (${itemCount} items)</span>
        <span>₹${subtotal.toLocaleString()}</span>
      </div>
      <div class="cart-summary-row">
        <span>Delivery</span>
        <span class="${delivery === 0 ? 'cart-free-delivery' : ''}">
          ${delivery === 0 ? 'FREE' : '₹' + delivery}
        </span>
      </div>
      ${delivery === 0 ? '<div class="cart-free-msg">✓ Free delivery on this order</div>' : '<div class="cart-free-msg">Add ₹' + (499 - subtotal) + ' more for free delivery</div>'}
      <div class="cart-summary-total">
        <span>Order Total</span>
        <span id="cart-grand-total">₹${total.toLocaleString()}</span>
      </div>
      <button class="cart-checkout-btn" id="cart-checkout-btn" onclick="openCheckout()">
        Proceed to Checkout (${itemCount} items)
      </button>
      <button class="cart-continue-btn" onclick="startShopFlow()">Continue Shopping</button>
    </div>
    <div class="cart-trust-row">
      <span class="cart-trust-item"><svg width="12" height="12" viewBox="0 0 28 28" fill="none" style="vertical-align:middle;margin-right:4px"><rect x="8" y="13" width="12" height="9" rx="2" stroke="currentColor" stroke-width="2"/><path d="M10.5 13V10C10.5 8 12 6 14 6C16 6 17.5 8 17.5 10V13" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg> Secure checkout</span>
      <span class="cart-trust-item">↩ Easy returns</span>
      <span class="cart-trust-item">✓ Authentic products</span>
    </div>
  </div>`;

  appendAiMsg(`You have **${itemCount} item${itemCount !== 1 ? 's' : ''}** in your cart.`, cartHtml);
}

// ── CHECKOUT FLOW ─────────────────────────────────────────────
// Checkout state (persists across steps)
let checkoutData = {
  address: null,
  payMethod: 'card', // card | upi | cod | netbanking
  upiId: '',
};

window.openCheckout = function() {
  const modal = document.getElementById('checkout-modal');
  modal.classList.remove('hidden');
  renderCheckoutStep(1);
};

function renderCheckoutStep(step) {
  const body  = document.getElementById('checkout-body');
  const total = memory.cart.reduce((s, c) => s + c.price * (c.qty || 1), 0);
  const delivery = total >= 499 ? 0 : 49;
  const grandTotal = total + delivery;
  const itemCount = memory.cart.reduce((s, c) => s + (c.qty || 1), 0);

  const stepLabels = ['Delivery', 'Payment', 'Review'];
  const stepsHtml = stepLabels.map((l, i) => `
    <div class="co2-step ${i + 1 === step ? 'active' : i + 1 < step ? 'done' : ''}">
      <div class="co2-step-num">${i + 1 < step ? '✓' : i + 1}</div>
      <div class="co2-step-label">${l}</div>
    </div>
    ${i < stepLabels.length - 1 ? '<div class="co2-step-line ' + (i + 1 < step ? 'done' : '') + '"></div>' : ''}
  `).join('');

  // Order summary sidebar (persistent across all steps)
  const summaryHtml = `
  <div class="co2-summary">
    <div class="co2-summary-title">Order Summary</div>
    ${memory.cart.map(c => `
      <div class="co2-summary-item">
        <img src="${c.img}" alt="${c.name}" class="co2-summary-img" onerror="this.style.display='none'"/>
        <div class="co2-summary-info">
          <div class="co2-summary-name">${c.name}</div>
          <div class="co2-summary-qty">Qty: ${c.qty || 1}</div>
        </div>
        <div class="co2-summary-price">₹${(c.price * (c.qty || 1)).toLocaleString()}</div>
      </div>`).join('')}
    <div class="co2-summary-divider"></div>
    <div class="co2-summary-row"><span>Items (${itemCount})</span><span>₹${total.toLocaleString()}</span></div>
    <div class="co2-summary-row"><span>Delivery</span><span class="${delivery === 0 ? 'co2-free' : ''}">${delivery === 0 ? 'FREE' : '₹' + delivery}</span></div>
    <div class="co2-summary-total"><span>Total</span><span>₹${grandTotal.toLocaleString()}</span></div>
  </div>`;

  let stepContent = '';

  if (step === 1) {
    // ── STEP 1: Delivery Address ───────────────────────────────
    const saved = checkoutData.address;
    stepContent = `
    <div class="co2-step-content">
      <h3 class="co2-step-heading">Delivery Address</h3>

      ${saved ? `
      <div class="co2-saved-addr" id="co2-saved-addr">
        <div class="co2-saved-addr-header">
          <span class="co2-addr-name">${saved.name}</span>
          <button class="co2-addr-edit" onclick="document.getElementById('co2-saved-addr').style.display='none';document.getElementById('co2-addr-form').style.display='flex'">Edit</button>
        </div>
        <div class="co2-addr-line">${saved.line1}</div>
        <div class="co2-addr-line">${saved.city}, ${saved.pin}</div>
        <div class="co2-addr-line">${saved.phone}</div>
        <button class="co2-primary-btn" onclick="renderCheckoutStep(2)">Deliver to this address</button>
      </div>
      ` : ''}

      <div class="co2-addr-form" id="co2-addr-form" style="${saved ? 'display:none' : 'display:flex'}">
        <div class="co2-field-row">
          <div class="co2-field">
            <label class="co2-label">Full Name</label>
            <input class="co2-input" id="co2-name" placeholder="Arjun Sharma" value="${saved?.name || memory.user?.name || ''}"/>
          </div>
          <div class="co2-field">
            <label class="co2-label">Phone</label>
            <input class="co2-input" id="co2-phone" placeholder="+91 98765 43210" value="${saved?.phone || ''}"/>
          </div>
        </div>
        <div class="co2-field">
          <label class="co2-label">Address Line 1</label>
          <input class="co2-input" id="co2-line1" placeholder="House / Flat / Building name, Street" value="${saved?.line1 || ''}"/>
        </div>
        <div class="co2-field">
          <label class="co2-label">Address Line 2 (optional)</label>
          <input class="co2-input" id="co2-line2" placeholder="Area, Landmark" value="${saved?.line2 || ''}"/>
        </div>
        <div class="co2-field-row">
          <div class="co2-field">
            <label class="co2-label">City</label>
            <input class="co2-input" id="co2-city" placeholder="Mumbai" value="${saved?.city || ''}"/>
          </div>
          <div class="co2-field">
            <label class="co2-label">PIN Code</label>
            <input class="co2-input" id="co2-pin" placeholder="400001" maxlength="6" value="${saved?.pin || ''}"/>
          </div>
        </div>
        <div class="co2-field">
          <label class="co2-label">State</label>
          <select class="co2-input" id="co2-state">
            ${['Maharashtra','Delhi','Karnataka','Tamil Nadu','Telangana','Gujarat','Rajasthan','West Bengal','Uttar Pradesh','Kerala'].map(s => `<option ${saved?.state === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </div>
        <button class="co2-primary-btn" onclick="saveAddress()">Use this address</button>
      </div>
    </div>`;

  } else if (step === 2) {
    // ── STEP 2: Payment ────────────────────────────────────────
    stepContent = `
    <div class="co2-step-content">
      <h3 class="co2-step-heading">Payment Method</h3>
      <div class="co2-pay-methods">

        <label class="co2-pay-option ${checkoutData.payMethod === 'card' ? 'selected' : ''}" onclick="selectPayMethod('card')">
          <input type="radio" name="pay" value="card" ${checkoutData.payMethod === 'card' ? 'checked' : ''}/>
          <div class="co2-pay-icon"><svg width="22" height="22" viewBox="0 0 28 28" fill="none"><rect x="4" y="8" width="20" height="13" rx="2.5" stroke="var(--saffron-d)" stroke-width="1.6"/><line x1="4" y1="13" x2="24" y2="13" stroke="var(--saffron-d)" stroke-width="1.6"/><rect x="7" y="16" width="6" height="2" rx="1" fill="var(--saffron)" opacity=".4"/></svg></div>
          <div class="co2-pay-info">
            <div class="co2-pay-name">Credit / Debit Card</div>
            <div class="co2-pay-sub">Visa, Mastercard, RuPay</div>
          </div>
        </label>

        <div class="co2-card-fields ${checkoutData.payMethod === 'card' ? '' : 'hidden'}" id="co2-card-fields">
          <input class="co2-input" id="co2-card-num" placeholder="Card number" maxlength="19"
            oninput="this.value=this.value.replace(/\D/g,'').replace(/(.{4})/g,'$1 ').trim()"/>
          <div class="co2-field-row">
            <input class="co2-input" id="co2-card-exp" placeholder="MM / YY" maxlength="7"/>
            <input class="co2-input" id="co2-card-cvv" placeholder="CVV" maxlength="4" type="password"/>
          </div>
          <input class="co2-input" id="co2-card-name" placeholder="Name on card"/>
        </div>

        <label class="co2-pay-option ${checkoutData.payMethod === 'upi' ? 'selected' : ''}" onclick="selectPayMethod('upi')">
          <input type="radio" name="pay" value="upi" ${checkoutData.payMethod === 'upi' ? 'checked' : ''}/>
          <div class="co2-pay-icon"><svg width="22" height="22" viewBox="0 0 28 28" fill="none"><rect x="9" y="4" width="10" height="20" rx="2.5" stroke="var(--saffron-d)" stroke-width="1.6"/><line x1="12" y1="6" x2="16" y2="6" stroke="var(--saffron-d)" stroke-width="1.2" stroke-linecap="round"/><circle cx="14" cy="21" r="1" fill="var(--saffron)" opacity=".5"/></svg></div>
          <div class="co2-pay-info">
            <div class="co2-pay-name">UPI</div>
            <div class="co2-pay-sub">GPay, PhonePe, Paytm, BHIM</div>
          </div>
        </label>

        <div class="co2-card-fields ${checkoutData.payMethod === 'upi' ? '' : 'hidden'}" id="co2-upi-fields">
          <input class="co2-input" id="co2-upi-id" placeholder="yourname@upi" value="${checkoutData.upiId}"/>
          <div class="co2-upi-apps">
            <button class="co2-upi-app" onclick="document.getElementById('co2-upi-id').value='yourname@okaxis'">GPay</button>
            <button class="co2-upi-app" onclick="document.getElementById('co2-upi-id').value='yourname@ybl'">PhonePe</button>
            <button class="co2-upi-app" onclick="document.getElementById('co2-upi-id').value='yourname@paytm'">Paytm</button>
          </div>
        </div>

        <label class="co2-pay-option ${checkoutData.payMethod === 'netbanking' ? 'selected' : ''}" onclick="selectPayMethod('netbanking')">
          <input type="radio" name="pay" value="netbanking" ${checkoutData.payMethod === 'netbanking' ? 'checked' : ''}/>
          <div class="co2-pay-icon"><svg width="22" height="22" viewBox="0 0 28 28" fill="none"><path d="M14 5L5 11H23L14 5Z" stroke="var(--saffron-d)" stroke-width="1.5" fill="var(--saffron)" opacity=".1"/><line x1="8" y1="12" x2="8" y2="19" stroke="var(--saffron-d)" stroke-width="1.5"/><line x1="14" y1="12" x2="14" y2="19" stroke="var(--saffron-d)" stroke-width="1.5"/><line x1="20" y1="12" x2="20" y2="19" stroke="var(--saffron-d)" stroke-width="1.5"/><line x1="5" y1="20" x2="23" y2="20" stroke="var(--saffron-d)" stroke-width="1.6"/></svg></div>
          <div class="co2-pay-info">
            <div class="co2-pay-name">Net Banking</div>
            <div class="co2-pay-sub">All major Indian banks</div>
          </div>
        </label>

        <div class="co2-card-fields ${checkoutData.payMethod === 'netbanking' ? '' : 'hidden'}" id="co2-nb-fields">
          <select class="co2-input" id="co2-bank">
            ${['HDFC Bank','ICICI Bank','SBI','Axis Bank','Kotak Bank','Yes Bank','PNB'].map(b => `<option>${b}</option>`).join('')}
          </select>
        </div>

        <label class="co2-pay-option ${checkoutData.payMethod === 'cod' ? 'selected' : ''}" onclick="selectPayMethod('cod')">
          <input type="radio" name="pay" value="cod" ${checkoutData.payMethod === 'cod' ? 'checked' : ''}/>
          <div class="co2-pay-icon"><svg width="22" height="22" viewBox="0 0 28 28" fill="none"><rect x="4" y="8" width="20" height="12" rx="2" stroke="var(--saffron-d)" stroke-width="1.5" fill="var(--saffron)" opacity=".08"/><circle cx="14" cy="14" r="3.5" stroke="var(--saffron-d)" stroke-width="1.3"/><line x1="14" y1="12" x2="14" y2="16" stroke="var(--saffron-d)" stroke-width="1.2" stroke-linecap="round"/><circle cx="7" cy="14" r="1" fill="var(--saffron)" opacity=".3"/><circle cx="21" cy="14" r="1" fill="var(--saffron)" opacity=".3"/></svg></div>
          <div class="co2-pay-info">
            <div class="co2-pay-name">Cash on Delivery</div>
            <div class="co2-pay-sub">Pay when your order arrives</div>
          </div>
        </label>

      </div>
      <div class="co2-ssl-note"><svg width="12" height="12" viewBox="0 0 28 28" fill="none" style="vertical-align:middle;margin-right:4px"><rect x="8" y="13" width="12" height="9" rx="2" stroke="currentColor" stroke-width="2"/><path d="M10.5 13V10C10.5 8 12 6 14 6C16 6 17.5 8 17.5 10V13" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg> 256-bit SSL encrypted · PCI-DSS compliant</div>
      <button class="co2-primary-btn" onclick="savePayment()">Continue to Review</button>
      <button class="co2-back-btn" onclick="renderCheckoutStep(1)">← Back</button>
    </div>`;

  } else if (step === 3) {
    // ── STEP 3: Review & Place Order ──────────────────────────
    const addr = checkoutData.address;
    const payLabel = {card:'Credit / Debit Card', upi:'UPI — ' + (checkoutData.upiId || ''), netbanking:'Net Banking', cod:'Cash on Delivery'}[checkoutData.payMethod];
    const deliveryDate = new Date(Date.now() + 4 * 24 * 60 * 60 * 1000).toLocaleDateString('en-IN', {weekday:'long', day:'numeric', month:'short'});

    stepContent = `
    <div class="co2-step-content">
      <h3 class="co2-step-heading">Review your order</h3>

      <div class="co2-review-section">
        <div class="co2-review-label">Delivering to</div>
        <div class="co2-review-value">
          <strong>${addr.name}</strong> · ${addr.phone}<br/>
          ${addr.line1}${addr.line2 ? ', ' + addr.line2 : ''}<br/>
          ${addr.city}, ${addr.state} — ${addr.pin}
        </div>
        <button class="co2-review-edit" onclick="renderCheckoutStep(1)">Change</button>
      </div>

      <div class="co2-review-section">
        <div class="co2-review-label">Payment</div>
        <div class="co2-review-value">${payLabel}</div>
        <button class="co2-review-edit" onclick="renderCheckoutStep(2)">Change</button>
      </div>

      <div class="co2-review-section">
        <div class="co2-review-label">Expected delivery</div>
        <div class="co2-review-value co2-delivery-date">${deliveryDate}</div>
      </div>

      <div class="co2-review-section">
        <div class="co2-review-label">Order total</div>
        <div class="co2-review-value co2-review-total">₹${grandTotal.toLocaleString()}</div>
      </div>

      <div class="co2-place-order-wrap">
        <button class="co2-place-btn" onclick="checkoutPlace(${grandTotal})">
          Place Order · ₹${grandTotal.toLocaleString()}
        </button>
        <div class="co2-terms-note">By placing your order you agree to ARIA's Terms of Use</div>
      </div>
      <button class="co2-back-btn" onclick="renderCheckoutStep(2)">← Back</button>
    </div>`;
  }

  body.innerHTML = `
  <div class="co2-layout">
    <div class="co2-main">
      <div class="co2-stepper">${stepsHtml}</div>
      ${stepContent}
    </div>
    ${summaryHtml}
  </div>`;
}

// ── Save address helper ───────────────────────────────────────
window.saveAddress = function() {
  const name  = document.getElementById('co2-name')?.value.trim();
  const phone = document.getElementById('co2-phone')?.value.trim();
  const line1 = document.getElementById('co2-line1')?.value.trim();
  const city  = document.getElementById('co2-city')?.value.trim();
  const pin   = document.getElementById('co2-pin')?.value.trim();
  const state = document.getElementById('co2-state')?.value;
  const line2 = document.getElementById('co2-line2')?.value.trim();

  if (!name || !phone || !line1 || !city || !pin) {
    showToast('Please fill in all required fields'); return;
  }
  checkoutData.address = { name, phone, line1, line2, city, pin, state };
  renderCheckoutStep(2);
};

// ── Payment method selection ──────────────────────────────────
window.selectPayMethod = function(method) {
  checkoutData.payMethod = method;
  document.querySelectorAll('.co2-pay-option').forEach(el => el.classList.remove('selected'));
  document.querySelectorAll('.co2-card-fields').forEach(el => el.classList.add('hidden'));
  // Visually select chosen option
  const opts = document.querySelectorAll('.co2-pay-option');
  opts.forEach(opt => { if (opt.querySelector(`input[value="${method}"]`)) opt.classList.add('selected'); });
  const fieldMap = { card: 'co2-card-fields', upi: 'co2-upi-fields', netbanking: 'co2-nb-fields' };
  if (fieldMap[method]) document.getElementById(fieldMap[method])?.classList.remove('hidden');
};

// ── Save payment + validate ───────────────────────────────────
window.savePayment = function() {
  if (checkoutData.payMethod === 'upi') {
    const uid = document.getElementById('co2-upi-id')?.value.trim();
    if (!uid || !uid.includes('@')) { showToast('Enter a valid UPI ID (e.g. name@upi)'); return; }
    checkoutData.upiId = uid;
  }
  renderCheckoutStep(3);
};

// ── Place order ───────────────────────────────────────────────
window.checkoutPlace = function(total) {
  const orderId = 'AR-' + Math.random().toString(36).substring(2, 8).toUpperCase();
  const deliveryDate = new Date(Date.now() + 4 * 24 * 60 * 60 * 1000)
    .toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });

  document.getElementById('checkout-body').innerHTML = `
  <div class="co2-success">
    <div class="co2-success-icon">
      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
    </div>
    <h2 class="co2-success-title">Order Placed!</h2>
    <p class="co2-success-sub">Thank you for your order. You'll receive a confirmation shortly.</p>
    <div class="co2-order-id-box">
      <span class="co2-order-label">Order ID</span>
      <span class="co2-order-id">${orderId}</span>
    </div>
    <div class="co2-tracking-steps">
      <div class="co2-track-step done">
        <div class="co2-track-dot"></div>
        <div class="co2-track-info"><strong>Order Confirmed</strong><span>Just now</span></div>
      </div>
      <div class="co2-track-step">
        <div class="co2-track-dot"></div>
        <div class="co2-track-info"><strong>Processing</strong><span>1–2 hours</span></div>
      </div>
      <div class="co2-track-step">
        <div class="co2-track-dot"></div>
        <div class="co2-track-info"><strong>Shipped</strong><span>Within 24 hours</span></div>
      </div>
      <div class="co2-track-step">
        <div class="co2-track-dot"></div>
        <div class="co2-track-info"><strong>Out for Delivery</strong><span>${deliveryDate}</span></div>
      </div>
    </div>
    <div class="co2-success-total">Order Total: ₹${(total || 0).toLocaleString()}</div>
    <button class="co2-success-close" onclick="document.getElementById('checkout-modal').classList.add('hidden');document.getElementById('checkout-body').innerHTML='';">
      Continue
    </button>
  </div>`;

  // Clear cart, save, update chat
  memory.cart = [];
  saveMem({ cart: [] });
  checkoutData = { address: checkoutData.address, payMethod: 'card', upiId: '' }; // keep address
  updateCartBadge();

  setTimeout(() => {
    showToast('Order ' + orderId + ' confirmed!');
    appendAiMsg(`**Order placed successfully!**\n\nOrder **${orderId}** will be delivered by **${deliveryDate}**.\n\nKeep pushing toward your goals!`);
    appendActions([
      { label: 'Shop more', fn: startShopFlow },
      { label: 'Track order', fn: () => showToast('Tracking: ' + orderId + ' — Confirmed') },
    ]);
  }, 3000);
};

// ══════════════════════════════════════════
// STATS MODULE
// ══════════════════════════════════════════
// ══════════════════════════════════════════════════════════════
// BMI CALCULATOR MODULE
// ══════════════════════════════════════════════════════════════

function startBmiFlow() {
  hideWelcome();
  appendAiMsg(
    "**BMI Calculator** — Enter your measurements to calculate your Body Mass Index and get a personalised health assessment.",
    buildBmiCard()
  );
}

function buildBmiCard() {
  return `
  <div class="bmi-card" id="bmi-card">
    <div class="bmi-toggle-row">
      <button class="bmi-unit-btn active" id="bmi-metric-btn" onclick="setBmiUnit('metric')">Metric</button>
      <button class="bmi-unit-btn" id="bmi-imperial-btn" onclick="setBmiUnit('imperial')">Imperial</button>
    </div>

    <!-- Metric inputs -->
    <div class="bmi-inputs" id="bmi-metric-inputs">
      <div class="bmi-field">
        <label class="bmi-label">Height</label>
        <div class="bmi-input-row">
          <input class="bmi-input" id="bmi-height-cm" type="number" placeholder="170" min="50" max="250"/>
          <span class="bmi-unit-tag">cm</span>
        </div>
      </div>
      <div class="bmi-field">
        <label class="bmi-label">Weight</label>
        <div class="bmi-input-row">
          <input class="bmi-input" id="bmi-weight-kg" type="number" placeholder="70" min="10" max="300"/>
          <span class="bmi-unit-tag">kg</span>
        </div>
      </div>
    </div>

    <!-- Imperial inputs -->
    <div class="bmi-inputs hidden" id="bmi-imperial-inputs">
      <div class="bmi-field">
        <label class="bmi-label">Height</label>
        <div class="bmi-input-row">
          <input class="bmi-input" id="bmi-height-ft" type="number" placeholder="5" min="1" max="8"/>
          <span class="bmi-unit-tag">ft</span>
          <input class="bmi-input" id="bmi-height-in" type="number" placeholder="10" min="0" max="11"/>
          <span class="bmi-unit-tag">in</span>
        </div>
      </div>
      <div class="bmi-field">
        <label class="bmi-label">Weight</label>
        <div class="bmi-input-row">
          <input class="bmi-input" id="bmi-weight-lbs" type="number" placeholder="155" min="20" max="660"/>
          <span class="bmi-unit-tag">lbs</span>
        </div>
      </div>
    </div>

    <!-- Optional age + gender for context -->
    <div class="bmi-inputs">
      <div class="bmi-field">
        <label class="bmi-label">Age <span class="bmi-optional">(optional)</span></label>
        <div class="bmi-input-row">
          <input class="bmi-input" id="bmi-age" type="number" placeholder="25" min="5" max="120"/>
          <span class="bmi-unit-tag">yrs</span>
        </div>
      </div>
      <div class="bmi-field">
        <label class="bmi-label">Sex <span class="bmi-optional">(optional)</span></label>
        <div class="bmi-sex-row">
          <button class="bmi-sex-btn" id="bmi-sex-m" onclick="setBmiSex('male')">Male</button>
          <button class="bmi-sex-btn" id="bmi-sex-f" onclick="setBmiSex('female')">Female</button>
        </div>
      </div>
    </div>

    <button class="bmi-calc-btn" onclick="calculateBmi()">Calculate BMI</button>

    <!-- Result panel (hidden until calculated) -->
    <div class="bmi-result hidden" id="bmi-result"></div>
  </div>`;
}

let bmiUnit = 'metric';
let bmiSex  = null;

window.setBmiUnit = function(unit) {
  bmiUnit = unit;
  document.getElementById('bmi-metric-btn')?.classList.toggle('active', unit === 'metric');
  document.getElementById('bmi-imperial-btn')?.classList.toggle('active', unit === 'imperial');
  document.getElementById('bmi-metric-inputs')?.classList.toggle('hidden', unit === 'imperial');
  document.getElementById('bmi-imperial-inputs')?.classList.toggle('hidden', unit === 'metric');
};

window.setBmiSex = function(sex) {
  bmiSex = sex;
  document.getElementById('bmi-sex-m')?.classList.toggle('active', sex === 'male');
  document.getElementById('bmi-sex-f')?.classList.toggle('active', sex === 'female');
};

window.calculateBmi = function() {
  let heightM, weightKg;

  if (bmiUnit === 'metric') {
    const hcm = parseFloat(document.getElementById('bmi-height-cm')?.value);
    const wkg  = parseFloat(document.getElementById('bmi-weight-kg')?.value);
    if (!hcm || !wkg || hcm < 50 || wkg < 10) {
      showToast('Please enter valid height and weight.'); return;
    }
    heightM = hcm / 100;
    weightKg = wkg;
  } else {
    const ft  = parseFloat(document.getElementById('bmi-height-ft')?.value) || 0;
    const ins = parseFloat(document.getElementById('bmi-height-in')?.value) || 0;
    const lbs = parseFloat(document.getElementById('bmi-weight-lbs')?.value);
    if (!lbs || (ft === 0 && ins === 0)) {
      showToast('Please enter valid height and weight.'); return;
    }
    heightM  = (ft * 12 + ins) * 0.0254;
    weightKg = lbs * 0.453592;
  }

  const bmi = weightKg / (heightM * heightM);
  const age = parseInt(document.getElementById('bmi-age')?.value) || null;

  // Classification
  let category, categoryClass, advice, emoji;
  const _svgDown = '<svg width="16" height="16" viewBox="0 0 28 28" fill="none" style="vertical-align:middle"><path d="M14 6V20M8 16L14 22L20 16" stroke="var(--saffron-d)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const _svgOk = '<svg width="16" height="16" viewBox="0 0 28 28" fill="none" style="vertical-align:middle"><circle cx="14" cy="14" r="10" stroke="var(--jade)" stroke-width="2"/><path d="M9 14.5L12.5 18L19 11" stroke="var(--jade)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const _svgWarn = '<svg width="16" height="16" viewBox="0 0 28 28" fill="none" style="vertical-align:middle"><path d="M14 5L3 23H25L14 5Z" stroke="var(--saffron-d)" stroke-width="2" stroke-linejoin="round" fill="var(--saffron)" opacity=".12"/><line x1="14" y1="12" x2="14" y2="17" stroke="var(--saffron-d)" stroke-width="2" stroke-linecap="round"/><circle cx="14" cy="20" r="1" fill="var(--saffron-d)"/></svg>';
  const _svgDot = '<svg width="16" height="16" viewBox="0 0 28 28" fill="none" style="vertical-align:middle"><circle cx="14" cy="14" r="10" stroke="var(--rose)" stroke-width="2"/><line x1="14" y1="9" x2="14" y2="15" stroke="var(--rose)" stroke-width="2" stroke-linecap="round"/><circle cx="14" cy="19" r="1.2" fill="var(--rose)"/></svg>';
  if (bmi < 18.5) {
    category = 'Underweight'; categoryClass = 'bmi-under';
    advice   = 'Your BMI suggests you are underweight. Focus on nutrient-dense foods and consider consulting a dietitian to build a healthy weight gain plan.';
    emoji    = _svgDown;
  } else if (bmi < 25) {
    category = 'Healthy Weight'; categoryClass = 'bmi-healthy';
    advice   = 'Excellent — your BMI is in the healthy range. Keep up your balanced diet and regular activity to maintain this.';
    emoji    = _svgOk;
  } else if (bmi < 30) {
    category = 'Overweight'; categoryClass = 'bmi-over';
    advice   = 'Your BMI is in the overweight range. A modest calorie deficit of 300–500 kcal per day with regular cardio can help you reach a healthy weight.';
    emoji    = _svgWarn;
  } else if (bmi < 35) {
    category = 'Obese — Class I'; categoryClass = 'bmi-obese';
    advice   = 'Your BMI indicates Class I obesity. Sustainable lifestyle changes — regular exercise and a balanced diet — can make a significant difference. Consider speaking with a health professional.';
    emoji    = _svgDot;
  } else {
    category = 'Obese — Class II+'; categoryClass = 'bmi-obese';
    advice   = 'Your BMI indicates Class II+ obesity. We strongly recommend consulting a doctor or dietitian for a personalised plan. Small consistent steps lead to lasting results.';
    emoji    = _svgDot;
  }

  // Ideal weight range (BMI 18.5–24.9)
  const idealMin = Math.round(18.5 * heightM * heightM * 10) / 10;
  const idealMax = Math.round(24.9 * heightM * heightM * 10) / 10;

  // Gauge needle position (BMI 10–40 range mapped to 0–100%)
  const gaugePos = Math.min(100, Math.max(0, ((bmi - 10) / 30) * 100));

  // Build result HTML
  const resultHtml = `
    <div class="bmi-result-inner">
      <div class="bmi-score-row">
        <div class="bmi-score-circle ${categoryClass}">
          <span class="bmi-score-num">${bmi.toFixed(1)}</span>
          <span class="bmi-score-lbl">BMI</span>
        </div>
        <div class="bmi-score-info">
          <div class="bmi-category ${categoryClass}">${category}</div>
          ${age ? `<div class="bmi-age-note">Age ${age}${bmiSex ? ' · ' + bmiSex.charAt(0).toUpperCase() + bmiSex.slice(1) : ''}</div>` : ''}
          <div class="bmi-ideal">Healthy range: <strong>${idealMin}–${idealMax} kg</strong></div>
        </div>
      </div>

      <!-- Visual gauge bar -->
      <div class="bmi-gauge-wrap">
        <div class="bmi-gauge-track">
          <div class="bmi-gauge-seg bmi-seg-under"  title="Underweight (<18.5)"></div>
          <div class="bmi-gauge-seg bmi-seg-healthy" title="Healthy (18.5–24.9)"></div>
          <div class="bmi-gauge-seg bmi-seg-over"   title="Overweight (25–29.9)"></div>
          <div class="bmi-gauge-seg bmi-seg-obese"  title="Obese (≥30)"></div>
          <div class="bmi-gauge-needle" style="left:${gaugePos}%"></div>
        </div>
        <div class="bmi-gauge-labels">
          <span>10</span><span>18.5</span><span>25</span><span>30</span><span>40</span>
        </div>
      </div>

      <!-- Reference table -->
      <div class="bmi-table">
        <div class="bmi-table-row ${bmi < 18.5 ? 'active' : ''}">
          <span class="bmi-tbl-dot" style="background:#0284C7"></span>
          <span class="bmi-tbl-range">Below 18.5</span>
          <span class="bmi-tbl-cat">Underweight</span>
        </div>
        <div class="bmi-table-row ${bmi >= 18.5 && bmi < 25 ? 'active' : ''}">
          <span class="bmi-tbl-dot" style="background:#16A34A"></span>
          <span class="bmi-tbl-range">18.5 – 24.9</span>
          <span class="bmi-tbl-cat">Healthy Weight</span>
        </div>
        <div class="bmi-table-row ${bmi >= 25 && bmi < 30 ? 'active' : ''}">
          <span class="bmi-tbl-dot" style="background:#F97316"></span>
          <span class="bmi-tbl-range">25.0 – 29.9</span>
          <span class="bmi-tbl-cat">Overweight</span>
        </div>
        <div class="bmi-table-row ${bmi >= 30 ? 'active' : ''}">
          <span class="bmi-tbl-dot" style="background:#DC2626"></span>
          <span class="bmi-tbl-range">30.0 and above</span>
          <span class="bmi-tbl-cat">Obese</span>
        </div>
      </div>

      <!-- Advice -->
      <div class="bmi-advice ${categoryClass}">
        <div class="bmi-advice-text">${advice}</div>
      </div>
    </div>`;

  const resultEl = document.getElementById('bmi-result');
  if (resultEl) {
    resultEl.classList.remove('hidden');
    resultEl.innerHTML = resultHtml;
    resultEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  // Save to memory for context
  memory.user = memory.user || {};
  memory.user.bmi        = parseFloat(bmi.toFixed(1));
  memory.user.bmiCategory = category;
  memory.user.weight     = Math.round(weightKg);
  saveMem({ user: memory.user });

  // Suggest next step in chat
  appendActions([
    { label: 'Consult a dietitian', fn: startConsultationFlow },
    { label: 'Log my meals',        fn: startNutritionFlow    },
    { label: 'Start a workout',     fn: startEducationFlow    },
    { label: 'Calculate again',     fn: startBmiFlow          },
  ]);
};


// ══════════════════════════════════════════════════════════════
// STREAKS & BADGES
// ══════════════════════════════════════════════════════════════

// ══════════════════════════════════════════════════════════════
// RIGHT PANEL — Live stats, streak ring, badges
// ══════════════════════════════════════════════════════════════

function initRightPanel() {
  updateRightPanel();
  // Refresh every 30s so live stats stay current
  setInterval(updateRightPanel, 30000);
}

function updateRightPanel() {
  if (!memory) return;
  const s = memory.today.steps        || 0;
  const k = memory.today.calories     || 0;
  const b = memory.today.burnedCal    || 0;
  const a = memory.today.activeMin    || 0;
  const p = Math.round(memory.today.protein || 0);
  const c = Math.round(memory.today.carbs   || 0);
  const f = Math.round(memory.today.fat     || 0);
  const streak = memory.history.streak || 0;

  // Stats
  const el = id => document.getElementById(id);
  if (el('rp-steps'))  el('rp-steps').textContent  = s.toLocaleString();
  if (el('rp-kcal'))   el('rp-kcal').textContent   = k.toLocaleString();
  if (el('rp-burned')) el('rp-burned').textContent = b.toLocaleString();
  if (el('rp-active')) el('rp-active').textContent = a;
  if (el('rp-pro'))    el('rp-pro').textContent    = p + 'g';
  if (el('rp-carb'))   el('rp-carb').textContent   = c + 'g';
  if (el('rp-fat'))    el('rp-fat').textContent    = f + 'g';

  // Calorie bar
  const goal = 2200;
  const pct  = Math.min(100, Math.round((k / goal) * 100));
  if (el('rp-cal-fill')) el('rp-cal-fill').style.width = pct + '%';
  if (el('rp-cal-text')) el('rp-cal-text').textContent = `${k.toLocaleString()} / ${goal} kcal`;
  if (el('rp-cal-pct'))  el('rp-cal-pct').textContent  = pct + '%';

  // Streak ring — max 30 days
  const circumference = 175.9;
  const offset = circumference - Math.min(1, streak / 30) * circumference;
  if (el('rp-streak-dash')) el('rp-streak-dash').style.strokeDashoffset = offset;
  if (el('rp-streak-num'))  el('rp-streak-num').textContent = streak;
  if (el('rp-streak-title')) {
    el('rp-streak-title').textContent =
      streak === 0 ? 'Start your streak!' :
      streak < 3  ? 'Building momentum' :
      streak < 7  ? 'On a roll' :
      streak < 14 ? 'Week warrior' :
      streak < 30 ? 'Unstoppable' : 'Legend status!';
  }
  if (el('rp-streak-sub')) {
    el('rp-streak-sub').textContent =
      streak === 0 ? 'Log any activity to begin.' :
      `${30 - Math.min(streak, 30)} days to diamond badge.`;
  }

  // Badges
  if (!memory.earnedBadges) memory.earnedBadges = [];
  // Auto-check
  BADGE_DEFS.forEach(bd => {
    if (!memory.earnedBadges.includes(bd.id) && bd.check(memory)) {
      memory.earnedBadges.push(bd.id);
      saveMem({ earnedBadges: memory.earnedBadges });
      setTimeout(() => showToast(`Badge unlocked: ${bd.name}!`), 600);
    }
  });

  const earned = BADGE_DEFS.filter(bd => memory.earnedBadges.includes(bd.id));
  const locked = BADGE_DEFS.filter(bd => !memory.earnedBadges.includes(bd.id));

  if (el('rp-badges-label'))
    el('rp-badges-label').textContent = `Badges — ${earned.length} earned`;

  const grid = el('rp-badges-grid');
  if (grid) {
    grid.innerHTML =
      earned.map(bd => `
        <div class="rp-badge earned" title="${bd.desc}">
          <div class="rp-badge-icon">${bd.icon}</div>
          <div class="rp-badge-name">${bd.name}</div>
        </div>`).join('') +
      locked.map(bd => `
        <div class="rp-badge locked" title="${bd.desc}">
          <div class="rp-badge-icon">${BADGE_ICONS.locked}</div>
          <div class="rp-badge-name">${bd.name}</div>
        </div>`).join('');
  }
}

// ── SVG Badge Icons (brand-consistent, no emojis) ────────────
const BADGE_ICONS = {
  streak_3: `<svg viewBox="0 0 48 48" fill="none" stroke="var(--saffron)" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M24 4C24 4 14 14 14 26C14 33 18 38 24 42C30 38 34 33 34 26C34 14 24 4 24 4Z" fill="var(--saffron)" opacity=".15"/><path d="M24 6C24 6 16 15 16 25.5C16 31.5 19 36 24 39C29 36 32 31.5 32 25.5C32 15 24 6 24 6Z"/><path d="M24 18C24 18 20 22 20 27C20 30 21.8 32.5 24 34C26.2 32.5 28 30 28 27C28 22 24 18 24 18Z" fill="var(--saffron)" opacity=".4" stroke="none"/></svg>`,
  streak_7: `<svg viewBox="0 0 48 48" fill="none" stroke="var(--saffron)" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M24 4L28 16H40L30 24L34 36L24 28L14 36L18 24L8 16H20L24 4Z" fill="var(--saffron)" opacity=".12"/><path d="M24 8L27 17H36L29 22.5L32 32L24 26L16 32L19 22.5L12 17H21L24 8Z"/><circle cx="24" cy="22" r="3.5" fill="var(--saffron)" opacity=".35" stroke="none"/></svg>`,
  streak_30: `<svg viewBox="0 0 48 48" fill="none" stroke="var(--saffron-d)" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M24 6L18 22L24 18L30 22L24 6Z" fill="var(--saffron)" opacity=".2"/><path d="M24 6L18 22L24 18L30 22L24 6Z"/><path d="M18 22L14 40H34L30 22" fill="var(--saffron)" opacity=".1"/><path d="M18 22L14 40H34L30 22"/><circle cx="24" cy="28" r="4" fill="var(--saffron)" opacity=".4" stroke="none"/><path d="M22 28L23.5 30L27 26" stroke="var(--saffron-d)" stroke-width="2"/></svg>`,
  meals_5: `<svg viewBox="0 0 48 48" fill="none" stroke="var(--saffron)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="24" cy="30" rx="16" ry="10" fill="var(--saffron)" opacity=".1"/><ellipse cx="24" cy="30" rx="16" ry="10"/><path d="M14 26C14 26 18 22 24 22C30 22 34 26 34 26"/><path d="M24 8V16" stroke-width="2.8"/><path d="M20 9L21 16"/><path d="M28 9L27 16"/><circle cx="20" cy="29" r="2" fill="var(--saffron)" opacity=".3" stroke="none"/><circle cx="28" cy="28" r="2.5" fill="var(--saffron)" opacity=".25" stroke="none"/></svg>`,
  meals_20: `<svg viewBox="0 0 48 48" fill="none" stroke="var(--saffron)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="10" width="32" height="28" rx="5" fill="var(--saffron)" opacity=".08"/><rect x="8" y="10" width="32" height="28" rx="5"/><line x1="8" y1="20" x2="40" y2="20"/><rect x="14" y="25" width="8" height="8" rx="2" fill="var(--saffron)" opacity=".2" stroke="var(--saffron)" stroke-width="2"/><rect x="26" y="25" width="8" height="8" rx="2" fill="var(--saffron)" opacity=".2" stroke="var(--saffron)" stroke-width="2"/></svg>`,
  calorie_goal: `<svg viewBox="0 0 48 48" fill="none" stroke="var(--saffron)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="24" cy="24" r="18" fill="var(--saffron)" opacity=".06"/><circle cx="24" cy="24" r="18"/><circle cx="24" cy="24" r="12" opacity=".5"/><circle cx="24" cy="24" r="6" opacity=".7"/><circle cx="24" cy="24" r="2.5" fill="var(--saffron)" stroke="none"/><line x1="24" y1="2" x2="24" y2="8" stroke-width="2" opacity=".4"/><line x1="38" y1="10" x2="34" y2="14" stroke-width="2" opacity=".4"/></svg>`,
  first_game: `<svg viewBox="0 0 48 48" fill="none" stroke="var(--saffron)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="14" width="36" height="20" rx="7" fill="var(--saffron)" opacity=".1"/><rect x="6" y="14" width="36" height="20" rx="7"/><circle cx="17" cy="24" r="5" stroke-width="2"/><line x1="17" y1="20" x2="17" y2="28"/><line x1="13" y1="24" x2="21" y2="24"/><circle cx="31" cy="21" r="2" fill="var(--saffron)" opacity=".5" stroke="none"/><circle cx="35" cy="26" r="2" fill="var(--saffron)" opacity=".5" stroke="none"/></svg>`,
  steps_10k: `<svg viewBox="0 0 48 48" fill="none" stroke="var(--saffron)" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M17 14C17 14 19 8 24 8C29 8 31 14 31 14"/><path d="M20 14V22" stroke-width="2.5"/><path d="M28 14V22" stroke-width="2.5"/><path d="M17 22H31"/><path d="M16 40L21 26L24 30L27 26L32 40" fill="var(--saffron)" opacity=".1"/><path d="M16 40L21 26L24 30L27 26L32 40"/><path d="M16 40L13 43" stroke-width="2"/><path d="M32 40L35 43" stroke-width="2"/></svg>`,
  burn_500: `<svg viewBox="0 0 48 48" fill="none" stroke="var(--saffron)" stroke-width="2.5" stroke-linecap="round"><circle cx="24" cy="24" r="14" fill="var(--saffron)" opacity=".06"/><circle cx="24" cy="24" r="14"/><path d="M24 8V12M24 36V40M8 24H12M36 24H40M12 12L15 15M33 33L36 36M36 12L33 15M15 33L12 36" stroke-width="2.2"/><circle cx="24" cy="24" r="6" fill="var(--saffron)" opacity=".25" stroke="none"/><circle cx="24" cy="24" r="3" fill="var(--saffron)" opacity=".5" stroke="none"/></svg>`,
  water_goal: `<svg viewBox="0 0 48 48" fill="none" stroke="var(--saffron)" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M24 4L14 24C14 24 12 32 16 37C19 40 24 42 24 42C24 42 29 40 32 37C36 32 34 24 34 24L24 4Z" fill="var(--saffron)" opacity=".12"/><path d="M24 6L16 23C16 23 14 30 17.5 35C20 38 24 39.5 24 39.5C24 39.5 28 38 30.5 35C34 30 32 23 32 23L24 6Z"/><path d="M18 28C18 28 20 32 24 32C28 32 30 28 30 28" stroke-width="2" opacity=".4"/></svg>`,
  sleep_7: `<svg viewBox="0 0 48 48" fill="none" stroke="var(--saffron)" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M32 10C26 10 20 14 18 20C17.5 22 17.5 24 18 26C20 32 26 38 32 38C27 38 18 34 18 24C18 16 23 10 32 10Z" fill="var(--saffron)" opacity=".12"/><path d="M32 12C26.5 12 21 15.5 19 21C18.5 23 18.5 25 19 27C21 32 26.5 36 32 36C28 36 20 32 20 24C20 17 24.5 11 32 12Z"/><circle cx="34" cy="12" r="1.5" fill="var(--saffron)" opacity=".5" stroke="none"/><circle cx="37" cy="17" r="1" fill="var(--saffron)" opacity=".4" stroke="none"/><circle cx="36" cy="9" r=".8" fill="var(--saffron)" opacity=".3" stroke="none"/></svg>`,
  sleep_streak: `<svg viewBox="0 0 48 48" fill="none" stroke="var(--saffron)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M10 18H18L10 26H18"/><path d="M22 10H32L22 20H32"/><path d="M14 30H22L14 38H22" opacity=".5" stroke-width="2.5"/></svg>`,
  first_consult: `<svg viewBox="0 0 48 48" fill="none" stroke="var(--saffron)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="24" cy="14" r="7" fill="var(--saffron)" opacity=".1"/><circle cx="24" cy="14" r="7"/><path d="M10 42C10 34 16 28 24 28C32 28 38 34 38 42" fill="var(--saffron)" opacity=".06"/><path d="M10 42C10 34 16 28 24 28C32 28 38 34 38 42"/><line x1="24" y1="32" x2="24" y2="40" stroke-width="2.8"/><line x1="20" y1="36" x2="28" y2="36" stroke-width="2.8"/></svg>`,
  bmi_checked: `<svg viewBox="0 0 48 48" fill="none" stroke="var(--saffron)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="10" width="36" height="28" rx="4" fill="var(--saffron)" opacity=".06"/><rect x="6" y="10" width="36" height="28" rx="4"/><rect x="12" y="24" width="6" height="10" rx="2" fill="var(--saffron)" opacity=".3" stroke="none"/><rect x="21" y="18" width="6" height="16" rx="2" fill="var(--saffron)" opacity=".4" stroke="none"/><rect x="30" y="21" width="6" height="13" rx="2" fill="var(--saffron)" opacity=".5" stroke="none"/></svg>`,
  meal_planned: `<svg viewBox="0 0 48 48" fill="none" stroke="var(--saffron)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="8" width="32" height="32" rx="5" fill="var(--saffron)" opacity=".06"/><rect x="8" y="8" width="32" height="32" rx="5"/><line x1="8" y1="18" x2="40" y2="18"/><line x1="21" y1="8" x2="21" y2="40" opacity=".25"/><line x1="31" y1="8" x2="31" y2="40" opacity=".25"/><line x1="8" y1="28" x2="40" y2="28" opacity=".25"/><path d="M16 10V5" stroke-width="2.8"/><path d="M32 10V5" stroke-width="2.8"/><circle cx="26" cy="23" r="2.5" fill="var(--saffron)" opacity=".4" stroke="none"/><circle cx="16" cy="33" r="2.5" fill="var(--saffron)" opacity=".3" stroke="none"/></svg>`,
  locked: `<svg viewBox="0 0 48 48" fill="none" stroke="var(--dim-2)" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><rect x="12" y="22" width="24" height="18" rx="4" fill="var(--dim-2)" opacity=".08"/><rect x="12" y="22" width="24" height="18" rx="4"/><path d="M17 22V17C17 12.5 20 9 24 9C28 9 31 12.5 31 17V22"/><circle cx="24" cy="31" r="3" fill="var(--dim-2)" opacity=".3" stroke="none"/></svg>`,
};

const BADGE_DEFS = [
  // Streak badges
  { id:'streak_3',    icon: BADGE_ICONS.streak_3,    name:'On Fire',        desc:'3-day activity streak',       check: m => m.history.streak >= 3 },
  { id:'streak_7',    icon: BADGE_ICONS.streak_7,    name:'Week Warrior',    desc:'7-day activity streak',       check: m => m.history.streak >= 7 },
  { id:'streak_30',   icon: BADGE_ICONS.streak_30,   name:'Diamond Habit',   desc:'30-day activity streak',      check: m => m.history.streak >= 30 },
  // Nutrition badges
  { id:'meals_5',     icon: BADGE_ICONS.meals_5,     name:'Mindful Eater',   desc:'Logged 5 meals',              check: m => (m.today.meals?.length || 0) + (m.totalMealsLogged || 0) >= 5 },
  { id:'meals_20',    icon: BADGE_ICONS.meals_20,    name:'Nutrition Pro',   desc:'Logged 20 meals',             check: m => (m.totalMealsLogged || 0) >= 20 },
  { id:'calorie_goal',icon: BADGE_ICONS.calorie_goal,name:'Calorie Control', desc:'Hit calorie goal for a day',  check: m => m.today.calories >= 1800 && m.today.calories <= 2400 },
  // Activity badges
  { id:'first_game',  icon: BADGE_ICONS.first_game,  name:'Game On',         desc:'Played first fitness game',   check: m => (m.gameStats?.total || 0) > 0 },
  { id:'steps_10k',   icon: BADGE_ICONS.steps_10k,   name:'10K Steps',       desc:'Walked 10,000 steps in a day',check: m => m.today.steps >= 10000 },
  { id:'burn_500',    icon: BADGE_ICONS.burn_500,     name:'Calorie Burner',  desc:'Burned 500 calories in a day',check: m => m.today.burnedCal >= 500 },
  // Health badges
  { id:'water_goal',  icon: BADGE_ICONS.water_goal,   name:'Hydration Hero',  desc:'Hit 8 glasses of water',      check: m => (m.today.water || 0) >= 8 },
  { id:'sleep_7',     icon: BADGE_ICONS.sleep_7,      name:'Rest Master',     desc:'Logged 7+ hours of sleep',    check: m => (m.sleepLog?.[m.sleepLog.length-1]?.hours || 0) >= 7 },
  { id:'sleep_streak',icon: BADGE_ICONS.sleep_streak, name:'Sleep Streak',    desc:'Good sleep 5 nights in a row',check: m => (m.sleepLog?.slice(-5) || []).filter(e=>e.hours>=7).length >= 5 },
  // Platform badges
  { id:'first_consult',icon: BADGE_ICONS.first_consult,name:'Expert Insight', desc:'Consulted a fitness expert',  check: m => (m.consultCount || 0) >= 1 },
  { id:'bmi_checked', icon: BADGE_ICONS.bmi_checked,  name:'Know Your Body',  desc:'Calculated your BMI',          check: m => !!m.user?.bmi },
  { id:'meal_planned',icon: BADGE_ICONS.meal_planned,  name:'Meal Maestro',    desc:'Planned a full week of meals', check: m => Object.keys(m.mealPlan || {}).length >= 7 },
];

function startBadgesFlow() {
  hideWelcome();
  if (!memory.earnedBadges) memory.earnedBadges = [];

  // Auto-check all badges
  BADGE_DEFS.forEach(b => {
    if (!memory.earnedBadges.includes(b.id) && b.check(memory)) {
      memory.earnedBadges.push(b.id);
    }
  });
  saveMem({ earnedBadges: memory.earnedBadges });

  const earned   = BADGE_DEFS.filter(b => memory.earnedBadges.includes(b.id));
  const locked   = BADGE_DEFS.filter(b => !memory.earnedBadges.includes(b.id));
  const streakVal = memory.history.streak || 0;

  // Streak ring
  const ringPct = Math.min(100, (streakVal / 30) * 100);
  const circumference = 2 * Math.PI * 36;
  const dashOffset = circumference - (ringPct / 100) * circumference;

  const card = `
  <div class="bg-card">
    <!-- Streak hero -->
    <div class="bg-streak-hero">
      <div class="bg-ring-wrap">
        <svg width="100" height="100" viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="36" fill="none" stroke="var(--border-2)" stroke-width="8"/>
          <circle cx="50" cy="50" r="36" fill="none" stroke="var(--saffron)" stroke-width="8"
            stroke-dasharray="${circumference.toFixed(1)}" stroke-dashoffset="${dashOffset.toFixed(1)}"
            stroke-linecap="round" transform="rotate(-90 50 50)"
            style="transition:stroke-dashoffset .8s var(--ease)"/>
        </svg>
        <div class="bg-ring-inner">
          <div class="bg-streak-num">${streakVal}</div>
          <div class="bg-streak-lbl">day streak</div>
        </div>
      </div>
      <div class="bg-streak-info">
        <div class="bg-streak-title">Current Streak</div>
        <div class="bg-streak-sub">Keep going — consistency is everything.</div>
        <div class="bg-progress-row">
          <div class="bg-prog-item"><div class="bg-prog-val">${earned.length}</div><div class="bg-prog-lbl">Badges</div></div>
          <div class="bg-prog-item"><div class="bg-prog-val">${(memory.today.steps || 0).toLocaleString()}</div><div class="bg-prog-lbl">Steps today</div></div>
          <div class="bg-prog-item"><div class="bg-prog-val">${memory.today.burnedCal || 0}</div><div class="bg-prog-lbl">kcal burned</div></div>
        </div>
      </div>
    </div>

    <!-- Earned badges -->
    ${earned.length > 0 ? `
    <div class="bg-section-title">Earned Badges (${earned.length})</div>
    <div class="bg-badges-grid">
      ${earned.map(b => `
        <div class="bg-badge earned" title="${b.desc}">
          <div class="bg-badge-icon">${b.icon}</div>
          <div class="bg-badge-name">${b.name}</div>
          <div class="bg-badge-desc">${b.desc}</div>
        </div>`).join('')}
    </div>` : ''}

    <!-- Locked badges -->
    <div class="bg-section-title">Locked Badges (${locked.length})</div>
    <div class="bg-badges-grid">
      ${locked.map(b => `
        <div class="bg-badge locked" title="${b.desc}">
          <div class="bg-badge-icon">${BADGE_ICONS.locked}</div>
          <div class="bg-badge-name">${b.name}</div>
          <div class="bg-badge-desc">${b.desc}</div>
        </div>`).join('')}
    </div>
  </div>`;

  const msg = earned.length > 0
    ? `You have earned **${earned.length} badge${earned.length > 1 ? 's' : ''}** and are on a **${streakVal}-day streak**. ${locked.length} more to unlock.`
    : `You are on a **${streakVal}-day streak**. Start earning badges by completing activities!`;
  appendAiMsg(msg, card);
  appendActions([
    { label: 'Log activity',  fn: startActivityFlow },
    { label: 'My stats',      fn: showStats },
    { label: 'My stats',      fn: showStats },
  ]);
}

// Called when unlockable actions are completed
function checkBadgeUnlock(trigger) {
  if (!memory.earnedBadges) memory.earnedBadges = [];
  const newly = [];
  BADGE_DEFS.forEach(b => {
    if (!memory.earnedBadges.includes(b.id) && b.check(memory)) {
      memory.earnedBadges.push(b.id);
      newly.push(b);
    }
  });
  saveMem({ earnedBadges: memory.earnedBadges });
  if (newly.length > 0) {
    setTimeout(() => {
      newly.forEach(b => showToast(`Badge unlocked: ${b.name}!`));
    }, 800);
  }
}


function showStats() {
  const t = memory.today; const h = memory.history;
  const gs = memory.gameStats || { bestScore:0, totalGames:0, totalKcal:0, totalDodged:0, highestLevel:1, scores:[] };
  const calPct = Math.min(100,Math.round(t.calories/2200*100));
  const bars = h.calories.map((c,i)=>{
    const ht = Math.max(4,Math.round(c/2500*48));
    const isToday = i===6;
    return `<div class="sp-bar${isToday?' peak':''}" style="height:${ht}px;background:${isToday?'var(--blue)':'var(--bg-3)'}"></div>`;
  }).join('');

  // Game score sparkline (last 7 scores)
  const recentScores = gs.scores.slice(-7);
  const maxSc = Math.max(...recentScores.map(s=>s.score), 1);
  const scoreBars = recentScores.length > 1
    ? recentScores.map((s,i) => {
        const ht = Math.max(4, Math.round(s.score/maxSc*40));
        const isLast = i === recentScores.length-1;
        return `<div class="sp-bar${isLast?' peak':''}" style="height:${ht}px;background:${isLast?'var(--blue)':'var(--bg-3)'}"></div>`;
      }).join('')
    : '';

  const gamePanel = gs.totalGames > 0 ? `
    <div class="stats-panel" style="margin-top:.6rem">
      <div class="sp-title">GAME STATS</div>
      <div class="sp-grid">
        <div class="sp-item"><span class="sp-val">${gs.bestScore.toLocaleString()}</span><span class="sp-lbl">best score</span></div>
        <div class="sp-item"><span class="sp-val">${gs.totalGames}</span><span class="sp-lbl">games played</span></div>
        <div class="sp-item"><span class="sp-val">${Math.round(gs.totalKcal)}</span><span class="sp-lbl">kcal burned</span></div>
        <div class="sp-item"><span class="sp-val">${gs.totalDodged}</span><span class="sp-lbl">obstacles dodged</span></div>
        <div class="sp-item"><span class="sp-val">${gs.highestLevel}</span><span class="sp-lbl">highest level</span></div>
        <div class="sp-item"><span class="sp-val">${gs.scores.length>0?gs.scores[gs.scores.length-1].score.toLocaleString():'—'}</span><span class="sp-lbl">last score</span></div>
      </div>
      ${scoreBars ? `<div style="display:flex;align-items:flex-end;gap:3px;height:48px;margin-top:.6rem">${scoreBars}</div>` : ''}
    </div>` : '';

  const html = `<div class="stats-panel">
    <div class="sp-title">TODAY — ${new Date().toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'short'})}</div>
    <div class="sp-grid">
      <div class="sp-item"><span class="sp-val">${t.calories.toLocaleString()}</span><span class="sp-lbl">kcal eaten</span></div>
      <div class="sp-item"><span class="sp-val">${t.burnedCal}</span><span class="sp-lbl">kcal burned</span></div>
      <div class="sp-item"><span class="sp-val">${t.steps.toLocaleString()}</span><span class="sp-lbl">steps</span></div>
      <div class="sp-item"><span class="sp-val">${t.protein}g</span><span class="sp-lbl">protein</span></div>
      <div class="sp-item"><span class="sp-val">${t.activeMin}m</span><span class="sp-lbl">active</span></div>
      <div class="sp-item"><span class="sp-val">${h.streak}</span><span class="sp-lbl">day streak</span></div>
    </div>
    <div class="sp-bars">
      <div class="sp-bar-row"><div class="sp-bar-label">Protein</div><div class="sp-bar-track"><div class="sp-bar-fill" style="width:${Math.min(100,t.protein/120*100)}%;background:var(--blue)"></div></div><div class="sp-bar-val">${t.protein}/120g</div></div>
      <div class="sp-bar-row"><div class="sp-bar-label">Carbs</div><div class="sp-bar-track"><div class="sp-bar-fill" style="width:${Math.min(100,t.carbs/250*100)}%;background:var(--amber)"></div></div><div class="sp-bar-val">${t.carbs}/250g</div></div>
      <div class="sp-bar-row"><div class="sp-bar-label">Fat</div><div class="sp-bar-track"><div class="sp-bar-fill" style="width:${Math.min(100,t.fat/100*100)}%;background:var(--red)"></div></div><div class="sp-bar-val">${t.fat}/100g</div></div>
    </div>
    <div style="display:flex;align-items:flex-end;gap:3px;height:56px;margin-top:.8rem">${bars}</div>
  </div>${gamePanel}`;

  const netCal = t.calories - t.burnedCal;
  const gameSnippet = gs.bestScore > 0 ? ` Best game score: **${gs.bestScore.toLocaleString()}**.` : '';
  appendAiMsg(`Here is your fitness snapshot for today.\n\nNet calories: **${netCal} kcal** · ${calPct}% of daily goal.${gameSnippet}`, html);
  appendActions([
    {label:'Log a meal',     fn: startNutritionFlow},
    {label:'Log activity',   fn: startActivityFlow},
    {label:'Play game',      fn: launchGame},
  ]);
}

const TIPS = [
  "**Progressive overload** is key — increase weight or reps every week to continue making gains.",
  "Drink **2 to 3 litres of water** daily. Hydration boosts physical performance by up to 15%.",
  "**Sleep is training.** Muscle is built during recovery, not in the gym. Aim for 7 to 9 hours.",
  "Prioritize **protein at every meal** — aim for 0.8 to 1g per pound of bodyweight.",
  "**Compound movements** (squat, deadlift, bench press) give you more results in less time.",
  "HIIT burns **25 to 30% more calories** than steady-state cardio in the same time window.",
];

function showTip() {
  const tip = TIPS[Math.floor(Math.random()*TIPS.length)];
  appendAiMsg(`**Fitness insight:**\n\n${tip}`);
  appendActions([{label:'Another insight', fn: showTip}, {label:'Start training', fn: launchGame}]);
}

// ══════════════════════════════════════════
// VOICE INPUT — Unified conversational voice
// Single mic button: tap to listen, recognized
// speech goes directly into chat as if typed.
// Supports continuous listening with interim
// results shown in the input field.
// ══════════════════════════════════════════
let isRecording = false, recognition = null;

function toggleVoice() {
  const btn     = document.getElementById('voice-btn');
  const input   = document.getElementById('chat-input');
  const tbStat  = document.getElementById('tb-status');

  // If already recording — stop
  if (isRecording) {
    stopVoice();
    return;
  }

  // Check browser support
  if (!('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
    showToast('Voice not supported in this browser. Try Chrome.');
    return;
  }

  // Start listening
  isRecording = true;
  btn.classList.add('recording');
  if (tbStat) tbStat.textContent = 'Listening…';
  if (input)  input.placeholder  = 'Listening — speak now…';

  const SR  = window.SpeechRecognition || window.webkitSpeechRecognition;
  recognition = new SR();
  recognition.lang            = 'en-IN';
  recognition.continuous      = true;
  recognition.interimResults  = true;

  let finalTranscript  = '';
  let silenceTimer     = null;

  recognition.onresult = e => {
    let interim = '';
    finalTranscript = '';

    for (let i = 0; i < e.results.length; i++) {
      if (e.results[i].isFinal) {
        finalTranscript += e.results[i][0].transcript;
      } else {
        interim += e.results[i][0].transcript;
      }
    }

    // Show live preview in input field
    if (input) {
      input.value = finalTranscript + interim;
      input.style.height = 'auto';
      input.style.height = Math.min(input.scrollHeight, 140) + 'px';
    }

    // Reset silence timer on every result
    clearTimeout(silenceTimer);

    // If we have a final result, wait a short pause then auto-submit
    if (finalTranscript.trim()) {
      silenceTimer = setTimeout(() => {
        const text = finalTranscript.trim();
        stopVoice();
        if (text) {
          if (input) input.value = '';
          handleTypedMessage(text);
        }
      }, 1500); // 1.5s of silence after final = auto-submit
    }
  };

  recognition.onerror = (e) => {
    // "no-speech" is common — just stop gracefully
    if (e.error === 'no-speech') {
      stopVoice();
      showToast('No speech detected. Tap mic to try again.');
    } else if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
      stopVoice();
      showToast('Microphone access denied. Check browser permissions.');
    } else {
      stopVoice();
      showToast('Voice input error. Please try again.');
    }
  };

  recognition.onend = () => {
    // If we still have pending text that wasn't submitted
    if (isRecording && finalTranscript.trim()) {
      const text = finalTranscript.trim();
      stopVoice();
      if (input) input.value = '';
      handleTypedMessage(text);
    } else {
      stopVoice();
    }
  };

  recognition.start();
}

function stopVoice() {
  isRecording = false;
  const btn    = document.getElementById('voice-btn');
  const input  = document.getElementById('chat-input');
  const tbStat = document.getElementById('tb-status');

  if (btn)    btn.classList.remove('recording');
  if (tbStat) tbStat.textContent = 'Ready';
  if (input)  input.placeholder  = 'Ask ARIA anything…';

  if (recognition) {
    try { recognition.stop(); } catch {}
    recognition = null;
  }
}

// ══════════════════════════════════════════
// INPUT HANDLERS
// ══════════════════════════════════════════
function initInputHandlers() {
  const input   = document.getElementById('chat-input');
  const sendBtn = document.getElementById('send-btn');
  const photoIn = document.getElementById('photo-input');

  input.addEventListener('input', () => {
    input.style.height = 'auto';
    input.style.height = Math.min(input.scrollHeight, 140) + 'px';
  });
  input.addEventListener('keydown', e => { if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();sendMessage();} });
  sendBtn.addEventListener('click', sendMessage);
  document.getElementById('voice-btn').addEventListener('click', toggleVoice);
  document.getElementById('photo-btn').addEventListener('click', () => photoIn.click());
  photoIn.addEventListener('change', e => {
    const file = e.target.files[0]; if(!file) return;
    hideWelcome();
    appendUserMsg(`Photo: ${file.name.substring(0,28)}`);
    const tid = appendThinking();
    setTimeout(() => { removeThinking(tid); handleFoodPhoto(file); }, 1400);
    photoIn.value = '';
  });

  document.querySelectorAll('.module-card').forEach(btn => {
    btn.addEventListener('click', (e) => {
      // Only respond to real user clicks, not synthetic or ghost events
      if (!e.isTrusted || btn.disabled) return;
      launchFlow(btn.dataset.flow);
    });
  });

  document.querySelectorAll('.qpill').forEach(pill => {
    pill.addEventListener('click', (e) => {
      if (!e.isTrusted || pill.disabled) return;
      launchFlow(pill.dataset.flow);
    });
  });

  document.getElementById('game-close').addEventListener('click', closeGameModal);
  document.getElementById('game-modal').addEventListener('click', e => {
    if(e.target===document.getElementById('game-modal')) closeGameModal();
  });
  document.getElementById('activity-close').addEventListener('click', () => {
    clearInterval(activityTimerRef);
    document.getElementById('activity-modal').classList.add('hidden');
  });
  document.getElementById('checkout-close').addEventListener('click', () =>
    document.getElementById('checkout-modal').classList.add('hidden'));
  document.getElementById('vid-close').addEventListener('click', () => {
    document.getElementById('vid-iframe').src='';
    document.getElementById('video-modal').classList.add('hidden');
  });

  document.querySelectorAll('.diff-btn').forEach(b => {
    b.addEventListener('click', () => {
      document.querySelectorAll('.diff-btn').forEach(x=>x.classList.remove('active'));
      b.classList.add('active');
      sendDifficultyToGame(b.dataset.d);
    });
  });
}

// Central flow dispatcher
let _lastFlowTime = 0;
function launchFlow(flow) {
  // Guard: ignore if a flow was launched in the last 600ms (prevents ghost/double clicks)
  const now = Date.now();
  if (now - _lastFlowTime < 600) return;
  _lastFlowTime = now;

  hideWelcome();
  switch(flow) {
    case 'game':      launchGame();             break;
    case 'nutrition': startNutritionFlow();     break;
    case 'activity':  startActivityFlow();      break;
    case 'education': startEducationFlow();     break;
    case 'consult':   startConsultationFlow();  break;
    case 'shop':      startShopFlow();          break;
    case 'stats':     showStats();              break;
    case 'bmi':       startBmiFlow();           break;
    case 'badges':    startBadgesFlow();        break;
  }
}

function sendMessage() {
  const input = document.getElementById('chat-input');
  const text  = input.value.trim(); if(!text) return;
  input.value = ''; input.style.height = 'auto';
  handleTypedMessage(text);
}

// ══════════════════════════════════════════
// PROACTIVE COACH
// ══════════════════════════════════════════
// ══════════════════════════════════════════
// VOICE GREETING — Speaks a warm welcome on load
// ══════════════════════════════════════════
let hasGreetedThisSession = false;

function speakGreeting() {
  if (hasGreetedThisSession) return;
  if (!('speechSynthesis' in window)) return;
  hasGreetedThisSession = true;

  const h    = new Date().getHours();
  const name = memory.user?.name || 'there';
  const first = name.split(' ')[0];

  let timeGreet, body;
  if (h >= 5 && h < 12) {
    timeGreet = 'Good morning';
    body = `Ready to crush your goals today? Let's get started.`;
  } else if (h >= 12 && h < 17) {
    timeGreet = 'Good afternoon';
    body = `Hope your day's going well. Let's keep the momentum going.`;
  } else if (h >= 17 && h < 21) {
    timeGreet = 'Good evening';
    body = `Great time to check in on your progress. I'm here to help.`;
  } else {
    timeGreet = 'Hey';
    body = `Burning the midnight oil? I'm here whenever you need me.`;
  }

  const streak = memory.history?.streak || 0;
  const streakLine = streak > 1 ? ` You're on a ${streak}-day streak, keep it up!` : '';

  const text = `${timeGreet}, ${first}! Welcome back to Aria. ${body}${streakLine}`;

  // Small delay so UI is fully rendered before speaking
  setTimeout(() => {
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate  = 1.0;
    utter.pitch = 1.05;
    utter.volume = 0.85;

    // Try to pick a natural-sounding English voice
    const voices = speechSynthesis.getVoices();
    const preferred = voices.find(v =>
      (v.name.includes('Google') || v.name.includes('Samantha') || v.name.includes('Microsoft') || v.name.includes('Natural'))
      && v.lang.startsWith('en')
    ) || voices.find(v => v.lang.startsWith('en') && v.localService) || voices[0];

    if (preferred) utter.voice = preferred;

    // Cancel anything in queue and speak
    speechSynthesis.cancel();
    speechSynthesis.speak(utter);
  }, 600);
}

// Voices load async in some browsers — preload them
if ('speechSynthesis' in window) {
  speechSynthesis.getVoices();
  speechSynthesis.addEventListener('voiceschanged', () => speechSynthesis.getVoices());
}

function proactiveCoach() {
  // No longer auto-hides welcome cards or auto-triggers flows.
  // The user should interact with the module cards at their own pace.
  // The voice greeting already provides a warm welcome on load.
}

// ══════════════════════════════════════════
// START
// ══════════════════════════════════════════

// ── SIDEBAR GROUP TOGGLE ──────────────────────────────────────
window.toggleSbGroup = function(headerBtn) {
  const group = headerBtn.closest('.sb-group');
  if (!group) return;
  group.classList.toggle('collapsed');
};

// Mark the group header as "has-active" when a child is active
function updateSbGroupHeaders() {
  document.querySelectorAll('.sb-group').forEach(group => {
    const hasActive = group.querySelector('.sb-nav-btn.active');
    const header    = group.querySelector('.sb-group-header');
    if (!header) return;
    header.classList.toggle('has-active', !!hasActive);
    // Auto-expand a group if one of its children is active
    if (hasActive) group.classList.remove('collapsed');
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initProfiles();          // set up multi-profile system
  initRightPanel();        // wire up right stats + badges panel
  updateSbGroupHeaders();  // sync group header states
  boot().then(() => { speakGreeting(); proactiveCoach(); });
});

// ══════════════════════════════════════════════════════════
// MULTI-PROFILE SYSTEM
// ══════════════════════════════════════════════════════════
const PROFILES_KEY = 'aria_profiles_v1';
const ACTIVE_PROFILE_KEY = 'aria_active_profile';

// Default profile colours
const PROFILE_COLORS = ['#F97316','#0284C7','#16A34A','#7C3AED','#DB2777'];

function loadProfiles() {
  try { return JSON.parse(localStorage.getItem(PROFILES_KEY) || '[]'); } catch { return []; }
}

function saveProfiles(profiles) {
  try { localStorage.setItem(PROFILES_KEY, JSON.stringify(profiles)); } catch {}
}

function getActiveProfileId() {
  return localStorage.getItem(ACTIVE_PROFILE_KEY) || null;
}

function setActiveProfileId(id) {
  try { localStorage.setItem(ACTIVE_PROFILE_KEY, id); } catch {}
}

function getActiveProfile() {
  const profiles = loadProfiles();
  const id = getActiveProfileId();
  return profiles.find(p => p.id === id) || profiles[0] || null;
}

function createProfile(data) {
  const id = 'p_' + Date.now();
  const profile = {
    id,
    name: data.name || 'User',
    age: data.age || null,
    weight: data.weight || null,
    goal: data.goal || 'Stay Active',
    color: data.color || PROFILE_COLORS[0],
    createdAt: new Date().toISOString(),
    // Each profile gets its own stats
    stats: {
      today: { calories:1840, protein:92, carbs:210, fat:58, steps:7450, burnedCal:840, activeMin:68, meals:[], activities:[] },
      history: { calories:[1620,1940,1780,2100,1650,2200,1840], steps:[5200,7400,6800,8100,6200,9400,7450], streak:7 },
      cart: [],
    }
  };
  const profiles = loadProfiles();
  profiles.push(profile);
  saveProfiles(profiles);
  return profile;
}

function switchToProfile(id) {
  setActiveProfileId(id);
  const profile = getActiveProfile();
  if (!profile) return;
  // Merge profile stats into global memory
  memory.user = { name: profile.name, weight: profile.weight || 72, goal: profile.goal };
  if (profile.stats) {
    memory.today   = { ...memory.today,   ...profile.stats.today   };
    memory.history = { ...memory.history, ...profile.stats.history };
    memory.cart    = profile.stats.cart || [];
  }
  updateVitalChips();
  updateSidebarProfile(profile);
  initSidebarStats();
  // Reset chat for this profile
  welcomeHidden = false;
  const msgs = document.getElementById('messages');
  if (msgs) msgs.innerHTML = '';
  const welcome = document.getElementById('welcome');
  if (welcome) {
    welcome.classList.remove('hidden');
    welcome.style.opacity = '1';
    welcome.style.transform = '';
  }
  document.getElementById('profile-modal').classList.add('hidden');
  renderHistory();
  showToast(`Switched to ${profile.name}`);
  // Greet the newly switched profile with voice
  hasGreetedThisSession = false;
  speakGreeting();
}

/* ── Profile Modal ─────────────────────────────────────── */
let selectedColor = PROFILE_COLORS[0];
let selectedGoal  = '';

function initProfiles() {
  const profiles = loadProfiles();

  // First run — create default profile
  if (profiles.length === 0) {
    const def = createProfile({ name:'Arjun', age:27, weight:72, goal:'Build Muscle', color:'#F97316' });
    setActiveProfileId(def.id);
  }

  // Wire modal
  document.getElementById('pm-new-btn').addEventListener('click', () => {
    document.getElementById('profile-step-pick').classList.remove('active');
    document.getElementById('profile-step-create').classList.add('active');
    selectedColor = PROFILE_COLORS[0];
    selectedGoal  = '';
    document.getElementById('pm-avatar-preview').style.background = selectedColor;
    document.getElementById('pm-avatar-preview').textContent = '';
    document.getElementById('pm-name').value = '';
  });

  document.getElementById('pm-back-btn').addEventListener('click', () => {
    document.getElementById('profile-step-create').classList.remove('active');
    document.getElementById('profile-step-pick').classList.add('active');
    renderProfilePicker();
  });

  // Colour swatches
  document.querySelectorAll('.pm-swatch').forEach(sw => {
    sw.addEventListener('click', () => {
      document.querySelectorAll('.pm-swatch').forEach(s => s.classList.remove('active'));
      sw.classList.add('active');
      selectedColor = sw.dataset.color;
      document.getElementById('pm-avatar-preview').style.background = selectedColor;
    });
  });

  // Name → avatar letter
  document.getElementById('pm-name').addEventListener('input', e => {
    const val = e.target.value.trim();
    document.getElementById('pm-avatar-preview').textContent = val ? val[0].toUpperCase() : '';
  });

  // Goal buttons
  document.querySelectorAll('.pm-goal-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.pm-goal-btn').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      selectedGoal = btn.dataset.goal;
    });
  });

  // Create
  document.getElementById('pm-create-btn').addEventListener('click', () => {
    const name = document.getElementById('pm-name').value.trim();
    if (!name) { showToast('Please enter a name.'); return; }
    const profile = createProfile({
      name,
      age:    parseInt(document.getElementById('pm-age').value) || null,
      weight: parseInt(document.getElementById('pm-weight').value) || null,
      goal:   selectedGoal || 'Stay Active',
      color:  selectedColor,
    });
    switchToProfile(profile.id);
  });

  // Switch button in sidebar
  document.getElementById('sb-switch').addEventListener('click', openProfileModal);

  // Render and switch to active
  const active = getActiveProfile();
  if (active) switchToProfile(active.id);
}

function openProfileModal() {
  renderProfilePicker();
  document.getElementById('profile-step-pick').classList.add('active');
  document.getElementById('profile-step-create').classList.remove('active');
  document.getElementById('profile-modal').classList.remove('hidden');
}

function renderProfilePicker() {
  const profiles = loadProfiles();
  const activeId = getActiveProfileId();
  const list = document.getElementById('pm-profile-list');
  list.innerHTML = '';
  profiles.forEach(p => {
    const item = document.createElement('button');
    item.className = 'pm-profile-item';
    const isActive = p.id === activeId;
    item.innerHTML = `
      <div class="pm-pi-av" style="background:${p.color}">${p.name[0].toUpperCase()}</div>
      <div class="pm-pi-info">
        <div class="pm-pi-name">${p.name}</div>
        <div class="pm-pi-meta">${p.goal}${p.weight ? ' · ' + p.weight + 'kg' : ''}</div>
      </div>
      ${isActive
        ? '<span class="pm-active-badge">Active</span>'
        : '<svg class="pm-pi-arrow" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>'
      }`;
    item.addEventListener('click', () => switchToProfile(p.id));
    list.appendChild(item);
  });
}

function updateSidebarProfile(profile) {
  const av   = document.getElementById('sb-av');
  const name = document.getElementById('sb-pname');
  const goal = document.getElementById('sb-pgoal');
  if (av)   { av.textContent = profile.name[0].toUpperCase(); av.style.background = profile.color; }
  if (name) name.textContent = profile.name;
  if (goal) goal.textContent = profile.goal;
}

// ══════════════════════════════════════════════════════════
// SIDEBAR
// ══════════════════════════════════════════════════════════
let sidebarOpen = true;   // desktop default
let conversationHistory = [];

function initSidebar() {
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('sb-overlay');

  // Desktop collapse
  document.getElementById('sb-collapse').addEventListener('click', () => {
    sidebar.classList.toggle('collapsed');
  });

  // Mobile hamburger
  const menuBtn = document.getElementById('tb-menu-btn');
  if (menuBtn) {
    menuBtn.addEventListener('click', () => {
      sidebar.classList.toggle('open');
      if (sidebar.classList.contains('open')) {
        overlay.classList.remove('hidden');
      } else {
        overlay.classList.add('hidden');
      }
    });
  }

  // Overlay closes sidebar (mobile)
  overlay.addEventListener('click', () => {
    sidebar.classList.remove('open');
    overlay.classList.add('hidden');
  });

  // New chat button
  document.getElementById('sb-new-chat').addEventListener('click', startNewChat);

  // Nav buttons
  document.querySelectorAll('.sb-nav-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.sb-nav-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      launchFlow(btn.dataset.flow);
      // Close sidebar on mobile
      if (window.innerWidth < 769) {
        sidebar.classList.remove('open');
        overlay.classList.add('hidden');
      }
    });
  });
}

function initSidebarStats() {
  const steps  = document.getElementById('sb-s-steps');
  const kcal   = document.getElementById('sb-s-kcal');
  const streak = document.getElementById('sb-s-streak');
  if (steps)  steps.textContent  = (memory.today.steps  || 0).toLocaleString();
  if (kcal)   kcal.textContent   = (memory.today.calories || 0).toLocaleString();
  if (streak) streak.textContent = (memory.history.streak || 0);
}

function startNewChat() {
  // Save current convo to history if it has messages
  const msgs = document.getElementById('messages');
  if (msgs && msgs.children.length > 0) {
    saveConversationToHistory();
  }
  // Reset UI
  welcomeHidden = false;
  if (msgs) msgs.innerHTML = '';
  const welcome = document.getElementById('welcome');
  if (welcome) {
    welcome.classList.remove('hidden');
    welcome.style.opacity = '1';
    welcome.style.transform = '';
  }
  document.querySelectorAll('.sb-nav-btn').forEach(b => b.classList.remove('active'));
  renderHistory();
}

/* Conversation history */
function saveConversationToHistory() {
  const msgs = document.getElementById('messages');
  if (!msgs || msgs.children.length === 0) return;
  // Get first user message as title
  const firstUser = msgs.querySelector('.msg-user');
  const title = firstUser
    ? (firstUser.textContent.length > 40 ? firstUser.textContent.slice(0, 40) + '…' : firstUser.textContent)
    : 'Conversation';

  const histKey = 'aria_history_v1';
  let hist = [];
  try { hist = JSON.parse(localStorage.getItem(histKey) || '[]'); } catch {}
  hist.unshift({ id: Date.now(), title, time: new Date().toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit',hour12:true}), profileId: getActiveProfileId() });
  if (hist.length > 20) hist = hist.slice(0, 20);
  try { localStorage.setItem(histKey, JSON.stringify(hist)); } catch {}
}

function renderHistory() {
  const histKey = 'aria_history_v1';
  let hist = [];
  try { hist = JSON.parse(localStorage.getItem(histKey) || '[]'); } catch {}
  // Filter to current profile
  const activeId = getActiveProfileId();
  hist = hist.filter(h => !h.profileId || h.profileId === activeId);

  const container = document.getElementById('sb-history');
  const empty     = document.getElementById('sb-history-empty');
  if (!container) return;

  // Clear existing items (keep empty msg)
  container.querySelectorAll('.sb-history-item').forEach(el => el.remove());

  if (hist.length === 0) {
    if (empty) empty.style.display = 'block';
    return;
  }
  if (empty) empty.style.display = 'none';

  hist.forEach(item => {
    const btn = document.createElement('button');
    btn.className = 'sb-history-item';
    btn.innerHTML = `
      <svg class="sb-hi-icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
      </svg>
      <span class="sb-hi-text">
        <span class="sb-hi-title">${item.title}</span>
        <span class="sb-hi-time">${item.time}</span>
      </span>`;
    container.insertBefore(btn, empty || null);
  });
}



// ══════════════════════════════════════════════════════════════
// ARIA ANIMATION SYSTEM
// ══════════════════════════════════════════════════════════════

(function initARIAAnimations() {

  // ── 1. CURSOR GLOW + DOT ──────────────────────────────────
  const glowEl = document.getElementById('cursor-glow');
  const dotEl  = document.getElementById('cursor-dot');

  // Smooth interpolation state
  let mouseX = window.innerWidth / 2;
  let mouseY = window.innerHeight / 2;
  let glowX  = mouseX;
  let glowY  = mouseY;
  let dotX   = mouseX;
  let dotY   = mouseY;
  let rafId  = null;

  document.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    if (!rafId) rafId = requestAnimationFrame(animateCursor);
  });

  function animateCursor() {
    // Glow: lazy follow (lerp factor 0.06 = dreamy trail)
    glowX += (mouseX - glowX) * 0.06;
    glowY += (mouseY - glowY) * 0.06;

    // Dot: faster follow (lerp factor 0.18)
    dotX += (mouseX - dotX) * 0.18;
    dotY += (mouseY - dotY) * 0.18;

    if (glowEl) glowEl.style.transform = `translate(${glowX - 160}px, ${glowY - 160}px)`;
    if (dotEl)  dotEl.style.transform  = `translate(${dotX - 3}px, ${dotY - 3}px)`;

    rafId = requestAnimationFrame(animateCursor);
  }
  requestAnimationFrame(animateCursor);

  // Show dot on interactive elements
  const INTERACTIVE = 'button, a, input, textarea, select, .module-card, .qpill, .exp-card, .prod-card, .edu-vid-card, .vital-pill, .sb-nav-btn, .sb-profile-card, .cc-nudge-btn, .bcc-join-btn, .co2-place-btn, .cart-checkout-btn';
  document.addEventListener('mouseover', (e) => {
    if (e.target.closest(INTERACTIVE)) document.body.classList.add('cursor-on-interactive');
  });
  document.addEventListener('mouseout', (e) => {
    if (e.target.closest(INTERACTIVE)) document.body.classList.remove('cursor-on-interactive');
  });

  // ── 3. MAGNETIC BUTTON EFFECT ─────────────────────────────
  function applyMagnetic(el) {
    if (el.dataset.magneticBound) return;
    el.dataset.magneticBound = '1';

    el.addEventListener('mousemove', (e) => {
      const rect   = el.getBoundingClientRect();
      const cx     = rect.left + rect.width  / 2;
      const cy     = rect.top  + rect.height / 2;
      const dx     = (e.clientX - cx) * 0.28;
      const dy     = (e.clientY - cy) * 0.28;
      // Clamp to 8px max
      const mx     = Math.max(-8, Math.min(8, dx));
      const my     = Math.max(-8, Math.min(8, dy));
      el.style.transform = `translate(${mx}px, ${my}px)`;
    });
    el.addEventListener('mouseleave', () => {
      el.style.transform = '';
    });
  }

  function bindMagneticButtons() {
    document.querySelectorAll('.send-btn, .cc-send-btn, .voice-btn, .cart-checkout-btn, .co2-place-btn, .cr-btn-primary').forEach(applyMagnetic);
  }
  bindMagneticButtons();

  // Re-bind when new content is added (chat messages)
  const chatArea = document.getElementById('chat-area') || document.getElementById('messages');
  if (chatArea) {
    new MutationObserver(() => bindMagneticButtons()).observe(chatArea, { childList: true, subtree: true });
  }

  // ── 4. MODULE CARD INNER GLOW (radial gradient tracks cursor) ─
  function bindCardGlow(el) {
    if (el.dataset.glowBound) return;
    el.dataset.glowBound = '1';
    el.addEventListener('mousemove', (e) => {
      const rect = el.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width  * 100).toFixed(1) + '%';
      const y = ((e.clientY - rect.top)  / rect.height * 100).toFixed(1) + '%';
      el.style.setProperty('--mx', x);
      el.style.setProperty('--my', y);
    });
    el.addEventListener('mouseleave', () => {
      el.style.setProperty('--mx', '50%');
      el.style.setProperty('--my', '50%');
    });
  }

  document.querySelectorAll('.module-card').forEach(bindCardGlow);

  // ── 5. BACKGROUND PARALLAX ────────────────────────────────
  const chatBg = document.getElementById('chat-area');
  if (chatBg) {
    document.addEventListener('mousemove', (e) => {
      const nx = (e.clientX / window.innerWidth  - 0.5) * 6;   // ±3px
      const ny = (e.clientY / window.innerHeight - 0.5) * 6;
      chatBg.style.backgroundPosition = `${nx}px ${ny}px`;
    });
  }

  // ── 7. SCROLL-BASED REVEAL ────────────────────────────────
  const revealObs = new IntersectionObserver((entries) => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('revealed'); revealObs.unobserve(e.target); } });
  }, { threshold: 0.15 });

  function bindReveal(el) {
    if (!el.classList.contains('reveal-ready')) {
      el.classList.add('reveal-ready');
      revealObs.observe(el);
    }
  }

  // Apply reveal to cards in messages
  const messagesEl = document.getElementById('messages');
  if (messagesEl) {
    new MutationObserver((mutations) => {
      mutations.forEach(m => {
        m.addedNodes.forEach(node => {
          if (node.nodeType !== 1) return;
          // Reveal product rows, expert rows, stats panels
          node.querySelectorAll?.('.product-row, .expert-row, .stats-panel, .call-report, .cart-full, .co2-layout').forEach(bindReveal);
        });
      });
    }).observe(messagesEl, { childList: true, subtree: true });
  }

  // ── 8. RIPPLE EFFECT on click ─────────────────────────────
  function addRipple(e) {
    const btn = e.currentTarget;
    const existing = btn.querySelector('.ripple-wave');
    if (existing) existing.remove();

    const rect   = btn.getBoundingClientRect();
    const size   = Math.max(rect.width, rect.height) * 2;
    const x      = e.clientX - rect.left - size / 2;
    const y      = e.clientY - rect.top  - size / 2;

    const ripple = document.createElement('span');
    ripple.className = 'ripple-wave';
    ripple.style.cssText = `
      position:absolute;
      width:${size}px; height:${size}px;
      left:${x}px; top:${y}px;
      border-radius:50%;
      background:rgba(249,115,22,.18);
      transform:scale(0);
      animation:ripple-grow .5s ease-out forwards;
      pointer-events:none;
      z-index:0;
    `;
    btn.style.position = btn.style.position || 'relative';
    btn.style.overflow = 'hidden';
    btn.appendChild(ripple);
    setTimeout(() => ripple.remove(), 520);
  }

  function bindRipple(el) {
    if (el.dataset.rippleBound) return;
    el.dataset.rippleBound = '1';
    el.addEventListener('click', addRipple);
  }

  function bindAllRipples() {
    document.querySelectorAll('.module-card, .qpill, .action-btn, .exp-card, .cart-checkout-btn, .co2-primary-btn, .co2-place-btn, .cr-btn-primary, .cal-confirm-btn, .exp-cta').forEach(bindRipple);
  }
  bindAllRipples();

  if (messagesEl) {
    new MutationObserver(() => bindAllRipples()).observe(messagesEl, { childList: true, subtree: true });
  }

  // ── SIDEBAR re-binds ──────────────────────────────────────
  const sidebarEl = document.getElementById('sidebar');
  if (sidebarEl) {
    sidebarEl.querySelectorAll('.module-card').forEach(bindCardGlow);
  }

  // ── APP-LEVEL OBSERVER (for modals + sidebar new cards) ───
  new MutationObserver(() => {
    document.querySelectorAll('.module-card:not([data-glow-bound])').forEach(bindCardGlow);
    bindAllRipples();
    bindMagneticButtons();
  }).observe(document.body, { childList: true, subtree: true });

})();

// ── RIPPLE KEYFRAME (injected once) ───────────────────────────
(function () {
  if (document.getElementById('aria-ripple-style')) return;
  const s = document.createElement('style');
  s.id = 'aria-ripple-style';
  s.textContent = `@keyframes ripple-grow { to { transform: scale(1); opacity: 0; } }`;
  document.head.appendChild(s);
})();


// ══════════════════════════════════════════════════════════════
// PWA — Service Worker · Install Prompt · Mobile Tab Bar
// ══════════════════════════════════════════════════════════════

// ── Register Service Worker ───────────────────────────────────
(function registerSW() {
  if (!('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', { scope: './' })
      .then(reg => {
        console.log('[ARIA PWA] Service worker registered:', reg.scope);
        reg.addEventListener('updatefound', () => {
          const nw = reg.installing;
          nw.addEventListener('statechange', () => {
            if (nw.state === 'installed' && navigator.serviceWorker.controller) {
              console.log('[ARIA PWA] Update available');
            }
          });
        });
      })
      .catch(err => console.warn('[ARIA PWA] SW registration failed:', err));
  });
})();

// ── PWA Install Prompt ────────────────────────────────────────
let _pwaPrompt = null;

window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  _pwaPrompt = e;

  // Show banner if not already installed and not dismissed
  const dismissed = sessionStorage.getItem('aria-pwa-dismissed');
  if (!dismissed) {
    setTimeout(() => {
      const banner = document.getElementById('pwa-install-banner');
      if (banner) banner.classList.remove('hidden');
    }, 3000);
  }
});

document.addEventListener('DOMContentLoaded', () => {
  const installBtn  = document.getElementById('pwa-install-btn');
  const dismissBtn  = document.getElementById('pwa-dismiss-btn');
  const banner      = document.getElementById('pwa-install-banner');

  if (installBtn) {
    installBtn.addEventListener('click', async () => {
      if (!_pwaPrompt) return;
      _pwaPrompt.prompt();
      const { outcome } = await _pwaPrompt.userChoice;
      _pwaPrompt = null;
      if (banner) banner.classList.add('hidden');
      console.log('[ARIA PWA] Install outcome:', outcome);
    });
  }

  if (dismissBtn) {
    dismissBtn.addEventListener('click', () => {
      if (banner) banner.classList.add('hidden');
      sessionStorage.setItem('aria-pwa-dismissed', '1');
    });
  }

  // Hide banner if already running as PWA
  if (window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true) {
    if (banner) banner.classList.add('hidden');
  }

  // Handle URL shortcut flows (?flow=nutrition etc.)
  const urlFlow = new URLSearchParams(location.search).get('flow');
  if (urlFlow) {
    setTimeout(() => launchFlow(urlFlow), 800);
  }
});

window.addEventListener('appinstalled', () => {
  console.log('[ARIA PWA] App installed!');
  const banner = document.getElementById('pwa-install-banner');
  if (banner) banner.classList.add('hidden');
  _pwaPrompt = null;
});

// ── Mobile Tab Bar ────────────────────────────────────────────
let _currentMobTab = 'chat';

window.switchMobileTab = function(tab) {
  // Update active state
  document.querySelectorAll('.mob-tab').forEach(b => {
    b.classList.toggle('active', b.dataset.tab === tab);
  });
  _currentMobTab = tab;

  // Close more sheet if open
  if (tab !== 'more') closeMobMore();

  // Route to the right section
  switch (tab) {
    case 'chat':
      // Already on chat — if in a module, go back to welcome
      hideWelcome(); // no-op if already hidden
      break;

    case 'track': {
      // Show a quick track menu in chat
      const items = [
        { label: 'Log Food',        fn: startNutritionFlow },
        { label: 'Log Activity',    fn: startActivityFlow  },
        { label: 'My Stats',        fn: () => launchFlow('stats') },
        { label: 'BMI Calculator',  fn: () => launchFlow('bmi')   },
      ];
      // Quick-launch sheet for tracking
      showMobQuickSheet('Track', items);
      break;
    }

    case 'aria':
      // Trigger unified voice input
      if (typeof toggleVoice === 'function') toggleVoice();
      // Reset active to chat tab
      setTimeout(() => {
        document.querySelectorAll('.mob-tab').forEach(b => {
          b.classList.toggle('active', b.dataset.tab === 'chat');
        });
      }, 100);
      break;

    case 'learn':
      hideWelcome();
      startEducationFlow();
      // Switch active back to chat visually
      setTimeout(() => {
        document.querySelectorAll('.mob-tab').forEach(b => {
          b.classList.toggle('active', b.dataset.tab === 'learn');
        });
      }, 50);
      break;

    case 'more':
      showMobMore();
      break;
  }
};

// Quick sheet (mini bottom drawer for track options)
function showMobQuickSheet(title, items) {
  const existing = document.getElementById('mob-quick-sheet');
  if (existing) existing.remove();

  const sheet = document.createElement('div');
  sheet.id = 'mob-quick-sheet';
  sheet.className = 'mob-more-sheet';
  sheet.innerHTML = `
    <div class="mob-more-handle"></div>
    <div style="font-size:.7rem;font-family:var(--ff-mono);letter-spacing:.12em;color:var(--dim);text-transform:uppercase;margin-bottom:14px">${title}</div>
    <div class="mob-more-grid" style="grid-template-columns:repeat(2,1fr)">
      ${items.map((it, i) => `
        <button class="mob-more-item" onclick="closeMobQuick();(${i})">
          <span style="font-size:.82rem;font-weight:600;color:var(--saffron-d)">${it.label}</span>
        </button>`).join('')}
    </div>`;

  // Wire up buttons properly
  const backdrop = document.createElement('div');
  backdrop.className = 'mob-more-backdrop';
  backdrop.onclick = () => { sheet.remove(); backdrop.remove(); };

  document.body.appendChild(backdrop);
  document.body.appendChild(sheet);

  // Re-wire item buttons
  sheet.querySelectorAll('.mob-more-item').forEach((btn, i) => {
    btn.onclick = () => {
      sheet.remove(); backdrop.remove();
      items[i].fn();
    };
  });
}

window.closeMobQuick = function() {
  const s = document.getElementById('mob-quick-sheet');
  if (s) s.remove();
};

// More sheet
window.showMobMore = function() {
  const sheet    = document.getElementById('mob-more-sheet');
  const backdrop = document.getElementById('mob-more-backdrop');
  if (sheet)    sheet.classList.remove('hidden');
  if (backdrop) backdrop.classList.remove('hidden');
};

window.closeMobMore = function() {
  const sheet    = document.getElementById('mob-more-sheet');
  const backdrop = document.getElementById('mob-more-backdrop');
  if (sheet)    sheet.classList.add('hidden');
  if (backdrop) backdrop.classList.add('hidden');
  // Reset tab to chat
  document.querySelectorAll('.mob-tab').forEach(b => {
    b.classList.toggle('active', b.dataset.tab === 'chat');
  });
};

// Keep tab bar in sync with launchFlow calls
const _origLaunchFlow = typeof launchFlow !== 'undefined' ? launchFlow : null;

// Sync tab bar active state when any flow launches
document.addEventListener('DOMContentLoaded', () => {
  // Map flows to tabs
  const flowToTab = {
    nutrition: 'track', activity: 'track', stats: 'track', bmi: 'track',
    education: 'learn',
    game: 'more', consult: 'more', shop: 'more',
  };

  // Observe flow launches by watching sb-nav-btn clicks
  document.querySelectorAll('[data-flow]').forEach(btn => {
    btn.addEventListener('click', () => {
      const tab = flowToTab[btn.dataset.flow];
      if (tab && window.innerWidth <= 768) {
        document.querySelectorAll('.mob-tab').forEach(b => {
          b.classList.toggle('active', b.dataset.tab === tab);
        });
      }
    });
  });
});

// ── Prevent double-tap zoom on iOS ────────────────────────────
let _lastTap = 0;
document.addEventListener('touchend', e => {
  const now = Date.now();
  if (now - _lastTap < 300) e.preventDefault();
  _lastTap = now;
}, { passive: false });

// ── Haptic feedback for tab bar (if supported) ────────────────
function haptic(type = 'light') {
  if (navigator.vibrate) {
    navigator.vibrate(type === 'light' ? 10 : type === 'medium' ? 20 : 40);
  }
}

document.querySelectorAll && document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.mob-tab, .mob-more-item').forEach(btn => {
    btn.addEventListener('touchstart', () => haptic('light'), { passive: true });
  });
});

// ══════════════════════════════════════════════════════════════
// ARIA VOICE AGENT — ElevenLabs Conversational AI
// ══════════════════════════════════════════════════════════════
let vaWs = null;
let vaAgentId = 'agent_9301kn1jvjsbe1va3q0gqbmhr375';
let vaAudioCtx = null;
let vaMediaStream = null;
let vaProcessor = null;
let vaIsConnected = false;
let vaAudioQueue = [];
let vaIsPlaying = false;
let vaCurrentSource = null;
let vaOutputSampleRate = 16000;

// Init voice agent
document.addEventListener('DOMContentLoaded', () => {
  // ESC to close voice agent
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !document.getElementById('va-agent-modal').classList.contains('hidden')) {
      closeAriaVoiceAgent();
    }
  });
});

window.openAriaVoiceAgent = function() {
  document.getElementById('va-agent-modal').classList.remove('hidden');
  // Clear previous transcript
  const t = document.getElementById('vaTranscript');
  if (t) t.innerHTML = '';
  // Auto-start the voice session immediately
  if (!vaIsConnected) {
    setTimeout(() => vaStartSession(), 300);
  }
};

window.closeAriaVoiceAgent = function() {
  vaStopSession();
  document.getElementById('va-agent-modal').classList.add('hidden');
};

function vaSetStatus(type, text) {
  const txt = document.getElementById('vaStatusText');
  if (txt) txt.textContent = text;
}

function vaAddBubble(role, text) {
  const t = document.getElementById('vaTranscript');
  if (!t) return;
  const d = document.createElement('div');
  d.className = `va-bubble ${role}`;
  if (role === 'agent') {
    d.innerHTML = `<div class="va-who">ARIA</div><span class="va-bd"></span>`;
    d.querySelector('.va-bd').textContent = text;
  } else if (role === 'user') {
    d.innerHTML = `<div class="va-who">YOU</div><span class="va-bd"></span>`;
    d.querySelector('.va-bd').textContent = text;
  } else {
    d.textContent = text;
  }
  t.appendChild(d);
  t.scrollTop = t.scrollHeight;
  return d;
}

function vaAppState(s) {
  const a = document.getElementById('va-agent-app');
  if (!a) return;
  a.classList.remove('listening', 'speaking', 'connecting');
  if (s) a.classList.add(s);
}

window.vaToggleSession = function() {
  if (vaIsConnected) vaStopSession();
  else vaStartSession();
};

async function vaStartSession() {
  if (!vaAgentId) { vaSetStatus('err', 'No Agent ID'); return; }

  try {
    vaAppState('connecting');
    vaSetStatus('warn', 'Connecting...');

    vaMediaStream = await navigator.mediaDevices.getUserMedia({
      audio: { sampleRate: 16000, channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true }
    });

    vaAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (vaAudioCtx.state === 'suspended') await vaAudioCtx.resume();

    const wsUrl = `wss://api.elevenlabs.io/v1/convai/conversation?agent_id=${vaAgentId}`;
    vaWs = new WebSocket(wsUrl);

    vaWs.onopen = () => console.log('[VA] WebSocket opened');

    vaWs.onmessage = (evt) => {
      try { vaHandleMessage(JSON.parse(evt.data)); } catch(e) { console.error('[VA] Parse error:', e); }
    };

    vaWs.onerror = () => {
      vaSetStatus('err', 'Connection failed — check Agent ID');
      vaCleanup();
    };

    vaWs.onclose = () => {
      if (vaIsConnected) { vaCleanup(); vaAddBubble('sys', 'Session ended'); }
    };

  } catch (err) {
    vaSetStatus('err', err.message || 'Failed to connect');
    vaCleanup();
  }
}

function vaHandleMessage(msg) {
  switch (msg.type) {
    case 'conversation_initiation_metadata': {
      const meta = msg.conversation_initiation_metadata_event || {};
      const outFmt = meta.agent_output_audio_format || 'pcm_16000';
      const match = outFmt.match(/(\d+)/);
      if (match) vaOutputSampleRate = parseInt(match[1]);
      vaIsConnected = true;
      vaAppState('listening');
      vaSetStatus('on', 'Listening...');
      const endBtn = document.getElementById('vaEndBtn');
      if (endBtn) endBtn.style.display = '';
      // Clear the hint
      const t = document.getElementById('vaTranscript');
      if (t) t.innerHTML = '';
      vaAddBubble('sys', 'Voice session started');
      vaStartMicCapture();
      break;
    }
    case 'user_transcript': {
      const text = (msg.user_transcription_event || {}).user_transcript || '';
      if (text.trim()) vaAddBubble('user', text.trim());
      break;
    }
    case 'agent_response': {
      const text = (msg.agent_response_event || {}).agent_response || '';
      if (text.trim()) vaAddBubble('agent', text.trim());
      break;
    }
    case 'agent_response_correction': {
      const text = (msg.agent_response_correction_event || {}).agent_response || (msg.agent_response_correction_event || {}).corrected_agent_response || '';
      if (text) {
        const bubbles = document.querySelectorAll('#vaTranscript .va-bubble.agent');
        if (bubbles.length) {
          const bd = bubbles[bubbles.length - 1].querySelector('.va-bd');
          if (bd) bd.textContent = text.trim();
        }
      }
      break;
    }
    case 'audio': {
      const b64 = (msg.audio_event || {}).audio_base_64 || '';
      if (b64) {
        vaQueueAudio(b64);
        vaAppState('speaking');
        vaSetStatus('on', 'ARIA is speaking...');
      }
      break;
    }
    case 'interruption': {
      vaStopPlayback();
      vaAppState('listening');
      vaSetStatus('on', 'Listening...');
      break;
    }
    case 'ping': {
      const evt = msg.ping_event || {};
      if (vaWs && vaWs.readyState === WebSocket.OPEN) {
        vaWs.send(JSON.stringify({ type: 'pong', event_id: evt.event_id }));
      }
      break;
    }
  }
}

function vaStartMicCapture() {
  if (!vaMediaStream || !vaWs) return;
  const captureCtx = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 16000 });
  const source = captureCtx.createMediaStreamSource(vaMediaStream);
  vaProcessor = captureCtx.createScriptProcessor(4096, 1, 1);

  vaProcessor.onaudioprocess = (e) => {
    if (!vaIsConnected || !vaWs || vaWs.readyState !== WebSocket.OPEN) return;
    const float32 = e.inputBuffer.getChannelData(0);
    const pcm16 = new Int16Array(float32.length);
    for (let i = 0; i < float32.length; i++) {
      const s = Math.max(-1, Math.min(1, float32[i]));
      pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
    }
    const bytes = new Uint8Array(pcm16.buffer);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
    vaWs.send(JSON.stringify({ user_audio_chunk: btoa(binary) }));
  };

  source.connect(vaProcessor);
  vaProcessor.connect(captureCtx.destination);
  vaProcessor._captureCtx = captureCtx;
}

function vaQueueAudio(b64) {
  const bStr = atob(b64);
  const bytes = new Uint8Array(bStr.length);
  for (let i = 0; i < bStr.length; i++) bytes[i] = bStr.charCodeAt(i);
  const pcm16 = new Int16Array(bytes.buffer);
  const float32 = new Float32Array(pcm16.length);
  for (let i = 0; i < pcm16.length; i++) float32[i] = pcm16[i] / 32768.0;
  vaAudioQueue.push(float32);
  if (!vaIsPlaying) vaPlayNext();
}

function vaPlayNext() {
  if (vaAudioQueue.length === 0) {
    vaIsPlaying = false; vaCurrentSource = null;
    if (vaIsConnected) { vaAppState('listening'); vaSetStatus('on', 'Listening...'); }
    return;
  }
  vaIsPlaying = true;
  const chunk = vaAudioQueue.shift();
  const buffer = vaAudioCtx.createBuffer(1, chunk.length, vaOutputSampleRate);
  buffer.copyToChannel(chunk, 0);
  const src = vaAudioCtx.createBufferSource();
  src.buffer = buffer;
  src.connect(vaAudioCtx.destination);
  src.onended = () => vaPlayNext();
  vaCurrentSource = src;
  try { src.start(0); } catch(e) { vaPlayNext(); }
}

function vaStopPlayback() {
  vaAudioQueue = []; vaIsPlaying = false;
  if (vaCurrentSource) { try { vaCurrentSource.stop(); } catch(e) {} vaCurrentSource = null; }
}

window.vaStopSession = function() {
  if (vaWs && vaWs.readyState === WebSocket.OPEN) vaWs.close();
  vaCleanup();
  vaAddBubble('sys', 'Session ended — consistency beats perfection!');
};

function vaCleanup() {
  vaIsConnected = false;
  vaStopPlayback();
  if (vaProcessor) { try { vaProcessor.disconnect(); } catch(e) {} if (vaProcessor._captureCtx) vaProcessor._captureCtx.close().catch(()=>{}); vaProcessor = null; }
  if (vaMediaStream) { vaMediaStream.getTracks().forEach(t => t.stop()); vaMediaStream = null; }
  vaWs = null;
  vaAppState('');
  vaSetStatus('', 'Session ended');
  const endBtn = document.getElementById('vaEndBtn');
  if (endBtn) endBtn.style.display = 'none';
}

window.vaQuickSay = function(text) {
  vaAddBubble('user', text);
  if (!vaIsConnected) {
    const replies = {
      'Log my lunch': "Tell me what you had — I will estimate calories and macros for you!",
      'Give me a workout': "First question — what is your main goal? Lose weight, build muscle, or stay active?",
      'Calorie advice': "That depends on your weight and goal. What do you weigh, and are you trying to lose, maintain, or gain?",
      'Motivate me': "You are here — that already counts. Consistency beats perfection. What is one small thing you can do right now?"
    };
    vaAddBubble('agent', replies[text] || "Start a voice session to chat with me!");
  }
};
