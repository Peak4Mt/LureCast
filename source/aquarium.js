// ---------- Aquarium: somewhere for coins to go once the gear is maxed ----------
const TANK_ROOM = 8;
const tankCost = n => Math.round(5000 * Math.pow(2.5, n));       // every tank costs more than the last, with no limit
const DECOR = {
  plants:  { name:'Seaweed',        cost:2000 },
  rocks:   { name:'Rock Arch',      cost:8000 },
  coral:   { name:'Coral Garden',   cost:25000 },
  bubbles: { name:'Bubbler',        cost:60000 },
  chest:   { name:'Treasure Chest', cost:150000 },
  wreck:   { name:'Sunken Ship',    cost:600000 },
  crown:   { name:'Golden Trident', cost:2500000 },
};
const tanks = () => (S.aqua ||= { tanks:[], cur:0 }).tanks;
const placed = art => tanks().reduce((n, t) => n + t.fish.filter(a => a === art).length, 0);
const spare = f => (S.log[f.art]?.n || 0) - placed(f.art);

function aquariumHTML() {
  const list = tanks(), next = tankCost(list.length);
  const coins = `<div style="text-align:center;font-weight:bold"><span class="coin" style="vertical-align:-3px"></span> ${money(S.money)}</div>`;
  const buy = `<button class="buybtn" data-tank="new" ${S.money < next ? 'disabled' : ''}>+ Buy tank ${list.length + 1} &middot; ${money(next)}</button>`;
  if (!list.length) return coins + `<div class="summary">Buy a tank, then fill it with fish you have caught.<br><br>${buy}</div>`;
  S.aqua.cur = clamp(S.aqua.cur, 0, list.length - 1);
  const t = list[S.aqua.cur];
  const choices = FISH.filter(f => S.log[f.art] && spare(f) > 0).sort((a, b) => b.r - a.r || b.value - a.value);
  const chip = (f, attr, note) => `<button class="chip" ${attr}="${f.art}"><img src="${IMG[f.art].src}" alt=""><b>${f.name}</b>${note}</button>`;
  return coins +
    `<div class="tabs">${list.map((_, i) => `<button class="chip${i === S.aqua.cur ? ' on' : ''}" data-tank="${i}">Tank ${i + 1}</button>`).join('')}${buy}</div>
    <canvas id="tank" width="1080" height="340"></canvas>
    <div class="family">In this tank (${t.fish.length} / ${TANK_ROOM})</div>
    <div class="tabs">${t.fish.map(a => chip(FISH.find(f => f.art === a), 'data-remove', '<span>remove</span>')).join('') || 'No fish yet.'}</div>
    <div class="family">Add a fish you have caught</div>
    <div class="tabs">${t.fish.length >= TANK_ROOM ? 'This tank is full. Remove a fish, or buy another tank.' : choices.map(f => chip(f, 'data-add', `<span>${spare(f)} spare</span>`)).join('') || 'Catch some fish first.'}</div>
    <div class="family">Decorations for this tank</div>
    <div class="tabs">${Object.entries(DECOR).map(([k, d]) => { const own = t.decor.includes(k); return `<button class="buybtn" data-decor="${k}" ${own || S.money < d.cost ? 'disabled' : ''}>${d.name} &middot; ${own ? 'OWNED' : money(d.cost)}</button>`; }).join('')}</div>`;
}

// Handles a click in the aquarium; returns true if anything changed.
function aquariumClick(b) {
  const { tank, add, remove, decor } = b.dataset, list = tanks(), t = list[S.aqua.cur];
  if (tank === 'new') {
    const cost = tankCost(list.length);
    if (S.money < cost) return false;
    S.money -= cost; list.push({ fish:[], decor:[] }); S.aqua.cur = list.length - 1; play('buy');
  } else if (tank !== undefined) S.aqua.cur = +tank;
  else if (add) {
    const f = FISH.find(g => g.art === add);
    if (t.fish.length >= TANK_ROOM || spare(f) <= 0) return false;
    t.fish.push(add);
  } else if (remove) t.fish.splice(t.fish.indexOf(remove), 1);
  else if (decor) {
    if (t.decor.includes(decor) || S.money < DECOR[decor].cost) return false;
    S.money -= DECOR[decor].cost; t.decor.push(decor); play('buy');
  } else return false;
  return true;
}

// The open tank, redrawn every frame.
function drawTank() {
  const c = document.getElementById('tank'), t = S.aqua?.tanks[S.aqua.cur];
  if (!c || !t) return;
  const g = c.getContext('2d');
  g.setTransform(2, 0, 0, 2, 0, 0);
  const water = g.createLinearGradient(0, 0, 0, 170);
  water.addColorStop(0, '#9fe0f5'); water.addColorStop(1, '#1b6f9e');
  g.fillStyle = water; g.fillRect(0, 0, 540, 170);
  g.fillStyle = '#e8c274'; g.fillRect(0, 150, 540, 20);
  const has = k => t.decor.includes(k), shape = (d, fill, line) => { const p = new Path2D(d); g.fillStyle = fill; g.fill(p); g.strokeStyle = line; g.lineWidth = 3; g.stroke(p); };
  g.lineJoin = 'round'; g.lineCap = 'round';
  if (has('wreck')) { shape('M300,152L320,110H430L468,86L450,152Z', '#7a5230', '#3d2410'); shape('M366,110V54H372V110Z', '#5a3a1e', '#3d2410'); shape('M374,58L414,96H374Z', '#d9d0bc', '#6d6450'); }
  if (has('rocks')) shape('M40,156Q36,92 88,90Q140,92 134,156H108Q112,118 88,118Q64,118 68,156Z', '#8d949c', '#4d545c');
  if (has('plants')) for (const x of [20, 160, 250, 500, 520]) {
    g.strokeStyle = '#2f8a3a'; g.lineWidth = 7; g.beginPath(); g.moveTo(x, 154);
    for (let y = 154; y > 80 + (x % 37); y -= 6) g.lineTo(x + Math.sin(y / 14 + T * 1.6 + x) * 7, y);
    g.stroke();
  }
  if (has('coral')) { shape('M200,154V124Q188,120 190,104Q200,104 204,118V98Q214,88 220,100V122Q224,108 234,110Q236,124 220,132V154Z', '#ff7a6b', '#a53a30'); shape('M460,154Q450,122 476,120Q500,122 492,154Z', '#b56cf0', '#5f2a99'); }
  if (has('chest')) { shape('M262,140Q262,124 284,124Q306,124 306,140V156H262Z', '#8a5224', '#54300f'); shape('M278,134H290V146H278Z', '#ffd84d', '#8a6a00'); }
  if (has('crown')) shape('M166,154V92L156,100L152,76L164,86L172,66L180,86L192,76L188,100L178,92V154Z', '#ffd84d', '#8a6a00');
  if (has('bubbles')) { g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1.5; for (let i = 0; i < 16; i++) { const y = 150 - ((T * 34 + i * 29) % 150); g.beginPath(); g.arc(352 + Math.sin(i * 2 + T * 2) * 6, y, 2 + i % 3, 0, 7); g.stroke(); } }
  t.fish.forEach((art, i) => {
    const f = FISH.find(x => x.art === art), i2 = IMG[art];
    if (!f || !i2.complete || !i2.naturalWidth) return;
    const box = fishBox(f), fit = Math.min(1, 120 / box.w, 62 / box.h), w = Math.max(34, box.w * fit), h = w * i2.naturalHeight / i2.naturalWidth;
    const phase = T * (0.25 + (i % 4) * 0.06) + i * 2.3, x = 270 + (262 - w / 2) * Math.sin(phase);
    const y = clamp(22 + (i * 47) % 112 + Math.sin(T + i) * 4, h / 2 + 2, 154 - h / 2);
    g.save(); g.translate(x, y); if (Math.cos(phase) < 0) g.scale(-1, 1); g.drawImage(i2, -w / 2, -h / 2, w, h); g.restore();
  });
}
