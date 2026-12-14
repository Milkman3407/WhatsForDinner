import { renderWheel, spinWheel } from './wheel.js';

const $ = selector => document.querySelector(selector);
const wheel = $('#wheel');
const cookbook = $('#cookbook');
const recipe = $('#recipe');
const go = $('#go');
const count = $('#count');
const browse = $('#browse');
let meals = [];
let eligible = [];

function loadSet(key) {
  try {
    return new Set(JSON.parse(localStorage.getItem('dinnerClub:' + key)));
  } catch {
    return new Set();
  }
}

function saveSet(key, set) {
  try {
    localStorage.setItem('dinnerClub:' + key, JSON.stringify([...set]));
  } catch {
    // Browsers with storage disabled can still use the current page.
  }
}

const week = $('#week');
const planner = $('#planner');
const excluded = loadSet('excluded');

function updateMenu() {
  eligible = meals.filter(meal => !excluded.has(meal.id));
  renderWheel(wheel, eligible);
  const n = eligible.length;
  count.textContent = n + (n === 1 ? ' meal' : ' meals') + ' on the wheel';
  $('#included').textContent = n + ' of ' + meals.length + ' on the wheel';
  $('#reset').disabled = n === meals.length;
  go.disabled = !meals.length;
  $('#spinLabel').textContent = n ? 'Spin for dinner' : 'No meals selected';
  go.classList.toggle('no-meals', !n);
  $('#intro').textContent = n ? 'Tap the wheel to spin for dinner.' : 'Nothing on the wheel yet.';
  if (!n && meals.length) $('#spinLabel').textContent = 'Include all meals';
  if (!meals.length) $('#intro').textContent = 'Add your first meal to meals.json to get started.';
}

function includeAll() {
  excluded.clear();
  saveSet('excluded', excluded);
  cookbook.querySelectorAll('input').forEach(input => input.checked = true);
  updateMenu();
}

function addRow(meal) {
  const row = document.createElement('div');
  row.className = 'row';
  const open = document.createElement('button');
  const image = new Image();
  image.alt = '';
  image.src = meal.art;
  open.append(image, meal.name);
  open.onclick = () => showRecipe(meal, false);
  const label = document.createElement('label');
  const toggle = document.createElement('input');
  toggle.type = 'checkbox';
  toggle.setAttribute('role', 'switch');
  toggle.setAttribute('aria-label', 'Include ' + meal.name + ' on the wheel');
  toggle.checked = !excluded.has(meal.id);
  toggle.onchange = () => {
    if (toggle.checked) excluded.delete(meal.id);
    else excluded.add(meal.id);
    saveSet('excluded', excluded);
    updateMenu();
  };
  label.append(toggle);
  row.append(open, label);
  $('#meals').append(row);
}

function showRecipe(meal, won) {
  recipe.classList.toggle('focused', !won);
  $('.eyebrow').textContent = won ? 'Your pick' : 'Our cookbook';
  $('#food').src = meal.art;
  $('#dish').textContent = meal.name;
  $('.actions').hidden = false;
  $('#again').hidden = $('#make').hidden = !won;
  $('#add span').textContent = won && target ? 'Add to ' + weekday(target) : 'Add to week';
  $('#add').onclick = () => {
    if (won && target) {
      assign(target, meal);
      openWeek();
    } else {
      openWeek(meal);
    }
  };
  const list = $('#list');
  const clear = $('#clear');
  list.replaceChildren();
  const checked = meal.checked;
  const save = () => {
    clear.disabled = !checked.size;
    saveSet(meal.id + ':checked', checked);
  };
  clear.disabled = !checked.size;
  clear.onclick = () => {
    checked.clear();
    list.querySelectorAll('input').forEach(input => input.checked = false);
    save();
  };
  meal.ingredients.forEach((ingredient, index) => {
    const item = document.createElement('label');
    const box = document.createElement('input');
    const text = document.createElement('span');
    const key = index + ':' + ingredient;
    box.type = 'checkbox';
    box.checked = checked.has(key);
    box.onchange = () => {
      if (box.checked) checked.add(key);
      else checked.delete(key);
      save();
    };
    text.textContent = ingredient;
    item.append(box, text);
    list.append(item);
  });
  recipe.showModal();
  recipe.scrollTop = 0;
  if (won && !matchMedia('(prefers-reduced-motion: reduce)').matches) celebrate();
}

function celebrate() {
  const container = $('#confetti');
  const colors = ['#eb5137', '#ffc348', '#6a9049', '#f79f9f'];
  for (let i = 0; i < 30; i++) {
    const bit = document.createElement('i');
    bit.style.background = colors[i % colors.length];
    container.append(bit);
    const x = (i % 2 ? 1 : -1) * (60 + Math.random() * 180);
    bit.animate([
      { transform: 'scale(0)' },
      { transform: `translate(${x}px, -90px) rotate(150deg)`, offset: .35 },
      { transform: `translate(${x * 1.2}px, 160px) rotate(450deg)`, opacity: 0 }
    ], 700 + Math.random() * 500).onfinish = () => bit.remove();
  }
}

async function spin(day = null) {
  target = day;
  if (go.disabled) return;
  if (!eligible.length) return includeAll();
  go.disabled = count.disabled = week.disabled = browse.disabled = true;
  $('#spinLabel').textContent = 'Spinning…';
  const meal = await spinWheel(wheel, eligible);
  go.disabled = count.disabled = week.disabled = browse.disabled = false;
  $('#spinLabel').textContent = 'Spin for dinner';
  go.focus({preventScroll:true});
  showRecipe(meal, true);
}

$('#make').onclick = () => {
  recipe.classList.add('focused');
  $('.eyebrow').textContent = 'Tonight’s dinner';
  $('.actions').hidden = true;
  recipe.scrollTop = 0;
  $('#list input').focus();
};
$('#again').onclick = () => {
  recipe.close();
  spin(target);
};
$('#reset').onclick = includeAll;
$('#done').onclick = () => cookbook.close();
for (const dialog of [cookbook, recipe]) {
  dialog.querySelector('.close').onclick = () => dialog.close();
}
go.onclick = () => spin();
browse.onclick = count.onclick = () => cookbook.showModal();

// Use local calendar dates so Sunday nights and daylight-saving changes stay in the right week.
function offset(date, days) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days, 12);
}

function monday(date) {
  return offset(date, -((date.getDay() + 6) % 7));
}

function dateKey(date) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].join('-');
}

const weekday = date => date.toLocaleDateString('en-US', {weekday:'long'});
const shortDay = date => weekday(date).slice(0, 3) + ' ' + date.getDate();
const stamp = date => date.toLocaleDateString('en-US', {month:'short', day:'numeric'});
const days = $('#days');
const groceries = $('#groceries');
let start = monday(new Date());
let picking = null;
let target = null;
let prepping = false;
let plan = {};
let saved = true;
try {
  const data = JSON.parse(localStorage.getItem('dinnerClub:plan'));
  if (data && typeof data === 'object' && !Array.isArray(data)) plan = data;
} catch {
  saved = false;
}

function savePlan() {
  try {
    localStorage.setItem('dinnerClub:plan', JSON.stringify(plan));
    saved = true;
  } catch {
    saved = false;
  }
}

function dinner(day) {
  const id = plan[dateKey(day)]?.id;
  return meals.find(meal => meal.id === id);
}

function assign(day, meal) {
  const key = dateKey(day);
  const old = dinner(day);
  if (old && old !== meal && !confirm(`Replace ${old.name} with ${meal.name} on ${weekday(day)}?`)) return;
  if (old !== meal) {
    plan[key] = { id: meal.id, checked: [] };
    savePlan();
  }
  if (recipe.open) recipe.close();
  if (cookbook.open) cookbook.close();
  picking = null;
  target = null;
  renderPlan();
}

function spinFor(day) {
  planner.close();
  if (eligible.length) spin(day);
  else cookbook.showModal();
}

function dayRow(day, meal) {
  const row = document.createElement('div');
  row.className = 'day';
  const slot = document.createElement('button');
  slot.className = 'slot';
  const date = document.createElement('time');
  date.textContent = shortDay(day);
  if (dateKey(day) === dateKey(new Date())) date.className = 'today';
  slot.append(date);
  if (meal) {
    const img = new Image();
    img.src = meal.art;
    img.alt = '';
    slot.append(img, meal.name);
  } else {
    const hint = document.createElement('span');
    hint.className = 'empty';
    hint.textContent = picking ? '+ Add here' : eligible.length ? '+ Spin for ' + weekday(day) : 'Include meals';
    slot.append(hint);
  }
  slot.onclick = () => {
    if (picking) assign(day, picking);
    else if (!meal) spinFor(day);
    else {
      setPrep(true);
      document.getElementById('prep-' + dateKey(day)).focus();
    }
  };
  row.append(slot);
  if (meal && !picking) {
    const remove = document.createElement('button');
    remove.className = 'remove';
    remove.textContent = '×';
    remove.setAttribute('aria-label', 'Remove ' + meal.name + ' from ' + weekday(day));
    remove.onclick = () => {
      if (!confirm(`Remove ${meal.name} from ${weekday(day)}?`)) return;
      delete plan[dateKey(day)];
      savePlan();
      renderPlan();
    };
    row.append(remove);
  }
  days.append(row);
}

function prepGroup(day, meal) {
  const title = document.createElement('h3');
  title.id = 'prep-' + dateKey(day);
  title.tabIndex = -1;
  title.textContent = weekday(day) + ' · ' + meal.name;
  groceries.append(title);
  const entry = plan[dateKey(day)];
  const checked = new Set(entry.checked);
  meal.ingredients.forEach((line, i) => {
    const key = i + ':' + line;
    const label = document.createElement('label');
    const box = document.createElement('input');
    const text = document.createElement('span');
    box.type = 'checkbox';
    box.checked = checked.has(key);
    box.onchange = () => {
      if (box.checked) checked.add(key);
      else checked.delete(key);
      entry.checked = [...checked];
      savePlan();
      if (!saved) $('#weekStatus').textContent = 'Storage unavailable. Changes only last on this page.';
    };
    text.textContent = line;
    label.append(box, text);
    groceries.append(label);
  });
}

function renderPlan() {
  const end = offset(start, 6);
  const dates = Array.from({length:7}, (_, i) => offset(start, i));
  const total = dates.filter(dinner).length;
  $('#dates').textContent = stamp(start) + ' – ' + stamp(end) + ', ' + end.getFullYear();
  $('#weekTitle').textContent = picking ? 'Choose a day' : 'My week';
  $('#tabs').hidden = $('#weekActions').hidden = !!picking;
  $('#cancel').hidden = !picking;
  $('#dinners').setAttribute('aria-pressed', !prepping);
  $('#prep').setAttribute('aria-pressed', prepping);
  days.hidden = prepping;
  groceries.hidden = !prepping;
  $('#copy').disabled = !total;
  $('#copy').textContent = prepping ? 'Copy list' : 'Copy week';
  $('#more').hidden = !eligible.length;
  let message = picking ? 'Add ' + picking.name + ' to your week. Choose a filled day to swap meals.'
    : prepping ? (total ? 'Check off ingredients as you prep.' : 'Add a dinner to see its ingredients here.')
    : total + ' of 7 dinners planned';
  if (!saved) message += ' Storage unavailable. Changes only last on this page.';
  $('#weekStatus').textContent = message;
  days.replaceChildren();
  groceries.replaceChildren();
  const lines = [$('#dates').textContent];
  for (const day of dates) {
    const meal = dinner(day);
    if (!prepping) dayRow(day, meal);
    if (!meal) continue;
    lines.push(shortDay(day) + ' – ' + meal.name);
    if (prepping) {
      prepGroup(day, meal);
      lines.push(...meal.ingredients.map(line => '• ' + line));
    }
  }
  $('#copy').onclick = async () => {
    const text = lines.join('\n');
    try {
      await navigator.clipboard.writeText(text);
      $('#copy').textContent = 'Copied!';
    } catch {
      prompt('Copy your plan', text);
    }
  };
}

function setPrep(value) {
  prepping = value;
  renderPlan();
  planner.scrollTop = 0;
}

function openWeek(meal = null) {
  picking = meal;
  setPrep(false);
  planner.showModal();
  planner.scrollTop = 0;
}

week.onclick = () => {
  start = monday(new Date());
  openWeek();
};
$('#prev').onclick = () => { start = offset(start, -7); renderPlan(); };
$('#next').onclick = () => { start = offset(start, 7); renderPlan(); };
$('#prep').onclick = () => setPrep(true);
$('#dinners').onclick = () => setPrep(false);
$('#more').onclick = () => spinFor(null);
$('#cancel').onclick = planner.querySelector('.close').onclick = () => planner.close();

async function init() {
  browse.disabled = true;
  const response = await fetch('./meals.json', {cache:'no-cache'});
  if (!response.ok) throw new Error('Menu unavailable');
  meals = await response.json();
  const ids = new Set();
  for (const meal of meals) {
    if (typeof meal.id !== 'string' || !/^[a-z0-9-]+$/.test(meal.id) || ids.has(meal.id)
      || typeof meal.name !== 'string' || !meal.name.trim()
      || !Array.isArray(meal.ingredients) || !meal.ingredients.length
      || !meal.ingredients.every(line => typeof line === 'string' && line.trim())) {
      throw new Error('Check meal IDs, names and ingredients');
    }
    ids.add(meal.id);
    meal.checked = loadSet(meal.id + ':checked');
  }
  await Promise.all(meals.map(async meal => {
    const image = new Image();
    if (typeof meal.art === 'string' && /^[a-z0-9-]+\.(svg|png|webp)$/.test(meal.art)) {
      image.src = './art/' + meal.art;
    } else if (typeof meal.emoji === 'string' && meal.emoji.trim()) {
      const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      icon.setAttribute('viewBox', '0 0 100 100');
      const text = document.createElementNS(icon.namespaceURI, 'text');
      text.setAttribute('font-size', '82');
      text.setAttribute('y', '80');
      text.textContent = meal.emoji;
      icon.append(text);
      image.src = 'data:image/svg+xml,' + encodeURIComponent(new XMLSerializer().serializeToString(icon));
    } else {
      meal.art = './art/tomato.svg';
      return;
    }
    try {
      await image.decode();
      meal.art = image.src;
    } catch {
      meal.art = './art/tomato.svg';
    }
  }));
  await document.fonts.ready;
  meals.forEach(addRow);
  updateMenu();
  week.disabled = browse.disabled = count.disabled = !meals.length;
}

init().catch(error => {
  console.error(error);
  $('#intro').textContent = 'Couldn’t load the menu. Check meals.json and try again.';
  go.classList.add('no-meals');
  $('#spinLabel').textContent = 'Reload menu';
  go.disabled = false;
  go.onclick = () => location.reload();
  count.hidden = true;
});
