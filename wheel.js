const wheels = new WeakMap();
const colors = ['#ffbb8c', '#f8d36d', '#b9d398', '#f5acac'];
const mod = (value, n) => ((value % n) + n) % n;

function svg(tag, attrs, parent) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  parent.append(node);
  return node;
}

function sector(count) {
  if (count === 1) return 'M0 -214 A214 214 0 1 1 0 214 A214 214 0 1 1 0 -214Z';
  const x = 214 * Math.sin(Math.PI / count);
  const y = -214 * Math.cos(Math.PI / count);
  return `M0 0 L${-x} ${y} A214 214 0 0 1 ${x} ${y} Z`;
}

function label(group, name, count) {
  const lines = svg('g', { class: 'dinner-label' }, group);
  const words = name.trim().split(/\s+/);
  const rows = count <= 14 && words.length > 1 && name.length > 9
    ? [words.shift(), words.join(' ')] : [name];
  const size = count > 14 ? 15 : rows.length === 1 ? 19 : 16;
  rows.forEach((row, i) => {
    const text = svg('text', {
      x: 0, y: size * (i - (rows.length - 1) / 2 + 0.33), 'font-size': size,
    }, lines);
    const letters = Array.from(row);
    text.textContent = letters.length > 10 ? letters.slice(0, 9).join('') + '…' : row;
    text.setAttribute('lengthAdjust', 'spacingAndGlyphs');
  });
  return lines;
}

function fitLabels(plate) {
  if (!plate.isConnected) return;
  const rows = Array.from(plate.querySelectorAll('text'));
  rows.forEach(row => row.removeAttribute('textLength'));
  const lengths = rows.map(row => row.getComputedTextLength());
  rows.forEach((row, i) => {
    const width = row.parentNode.childElementCount > 1 ? 63 : 74;
    if (lengths[i] > width) row.setAttribute('textLength', width);
  });
}

function orientLabels(state) {
  state.labels.forEach((node, i) => {
    const left = mod(state.angle + i * state.step, 360) > 180;
    node.setAttribute('transform', `translate(0 -89) rotate(${left ? 90 : -90})`);
  });
}

export function renderWheel(container, meals) {
  const count = meals.length;
  container.replaceChildren();
  const plate = svg('svg', {
    viewBox: '0 0 500 500', class: 'dinner-wheel', 'aria-hidden': true,
    fill: '#fff6dc', stroke: '#40251e', 'stroke-width': 3, 'stroke-linejoin': 'round',
  }, container);
  const center = svg('g', { transform: 'translate(250 260)' }, plate);
  svg('circle', { cy: 4, r: 233, fill: '#bd7543' }, center);
  svg('circle', { r: 233 }, center);
  svg('circle', { r: 224, stroke: '#be5135', 'stroke-width': 4.5,
    'stroke-dasharray': '0.1 11.629', 'stroke-linecap': 'round' }, center);

  const rotor = svg('g', {}, center);
  const state = { rotor, angle: 0, step: 360 / (count || 1), labels: [], slices: [], images: [],
    meals: meals.slice() };
  wheels.set(container, state);
  meals.forEach((meal, i) => {
    const angle = i * state.step;
    const group = svg('g', { transform: `rotate(${angle})` }, rotor);
    const color = i === count - 1 && i && i % 4 === 0 ? 2 : i % 4;
    state.slices.push(svg('path', { d: sector(count), fill: colors[color],
      'stroke-width': count > 48 ? 0.5 : 1.9 }, group));
    if (count <= 48) {
      const side = Math.min(66, 800 / count);
      state.images.push(svg('image', { href: meal.art, x: -side / 2, y: -side / 2, width: side, height: side,
        transform: `translate(0 -167) rotate(${-angle})` }, group));
    }
    if (count <= 20) state.labels.push(label(group, meal.name, count));
  });
  orientLabels(state);
  fitLabels(plate);
  if (document.fonts.status === 'loading') document.fonts.ready.then(() => fitLabels(plate));
  svg('circle', { r: 214, fill: 'none' }, center);
  svg('circle', { r: 40, cy: 2, fill: '#c88654' }, center);
  svg('circle', { r: 40 }, center);
  svg('circle', { r: 34, stroke: '#cc8e5f', 'stroke-width': 1.4 }, center);
  svg('path', { d: 'M-1 -10 C-15 -31 -38 -5 0 21 C38 -7 13 -30 -1 -10Z',
    fill: '#eb503d', 'stroke-width': 2.5 }, center);
  svg('path', { d: 'M-14 -5 Q-14 -11 -9 -11', stroke: '#ffd7b6', fill: 'none',
    'stroke-linecap': 'round' }, center);
  const fork = svg('g', {}, svg('g', { transform: 'translate(0 2)' }, plate));
  state.fork = fork;
  svg('path', { d: 'M226 26 A24 24 0 0 1 274 26 Q274 36 250 65 Q226 36 226 26Z',
    fill: '#e84932', 'stroke-width': 3.5 }, fork);
  svg('path', { d: 'M243 15 V26 Q243 33 250 33 Q257 33 257 26 V15 M250 15 V47',
    stroke: '#fff6dc', 'stroke-width': 4, 'stroke-linecap': 'round', fill: 'none' }, fork);
}

function animate(state, end) {
  const start = state.angle;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const began = performance.now();
  let lastTick = -Infinity;
  return new Promise(resolve => {
    function frame(now) {
      const t = reduced.matches ? 1 : Math.min(1, Math.max(0, now - began) / 3200);
      const angle = end - (end - start) * (1 - t) ** 3;
      if (Math.round(angle / state.step) !== Math.round(state.angle / state.step)) lastTick = now;
      const kick = t === 1 ? 0 : Math.max(0, 1 - (now - lastTick) / 105);
      state.fork.setAttribute('transform', `rotate(${-9 * kick * kick} 250 26)`);
      state.angle = t === 1 ? mod(end, 360) : angle;
      state.rotor.setAttribute('transform', `rotate(${state.angle})`);
      // Counter-rotate each illustration so it stays upright as the plate turns.
      state.images.forEach((image, i) => {
        image.setAttribute('transform', `translate(0 -167) rotate(${-state.angle - i * state.step})`);
      });
      if (t < 1) requestAnimationFrame(frame);
      else resolve();
    }
    frame(began);
  });
}

export async function spinWheel(container, meals) {
  let state = wheels.get(container);
  if (state?.pending) return state.pending;
  if (!state || state.meals.length !== meals.length || state.meals.some((m, i) =>
    m.id !== meals[i].id || m.name !== meals[i].name || m.art !== meals[i].art)) {
    renderWheel(container, meals);
    state = wheels.get(container);
  }
  if (!meals.length) return null;
  const index = Math.floor(Math.random() * meals.length);
  const winner = meals[index];
  state.slices.forEach(slice => slice.classList.remove('dinner-winner'));
  // Slice zero is centered at noon. Rotate the chosen center back to noon.
  const end = state.angle + 1080 + mod(-index * state.step - state.angle, 360);
  state.pending = (async () => {
    if (meals.length > 1) await animate(state, end);
    orientLabels(state);
    state.slices[index].classList.add('dinner-winner');
    return winner;
  })();
  try {
    return await state.pending;
  } finally {
    state.pending = null;
  }
}
