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

const excluded = loadSet('excluded');

function updateMenu() {
  eligible = meals.filter(meal => !excluded.has(meal.id));
  renderWheel(wheel, eligible);
  const n = eligible.length;
  count.textContent = n + (n === 1 ? ' meal' : ' meals') + ' on the wheel';
  $('#included').textContent = n + ' of ' + meals.length + ' on the wheel';
  $('#reset').disabled = n === meals.length;
  go.disabled = !meals.length;
  $('#go span').textContent = n ? 'Spin for dinner' : 'No meals selected';
  if (!n && meals.length) $('#go span').textContent = 'Include all meals';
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
  $('.eyebrow').textContent = won ? 'Tonight’s pick' : 'Our cookbook';
  $('#food').src = meal.art;
  $('#dish').textContent = meal.name;
  $('.actions').hidden = !won;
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

async function spin() {
  if (go.disabled) return;
  if (!eligible.length) return includeAll();
  go.disabled = count.disabled = browse.disabled = true;
  $('#go span').textContent = 'Spinning…';
  const meal = await spinWheel(wheel, eligible);
  go.disabled = count.disabled = browse.disabled = false;
  $('#go span').textContent = 'Spin for dinner';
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
  spin();
};
$('#reset').onclick = includeAll;
$('#done').onclick = () => cookbook.close();
for (const dialog of [cookbook, recipe]) {
  dialog.querySelector('.close').onclick = () => dialog.close();
}
go.onclick = spin;
browse.onclick = count.onclick = () => cookbook.showModal();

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
  browse.disabled = count.disabled = !meals.length;
}

init().catch(error => {
  console.error(error);
  $('#intro').textContent = 'Couldn’t load the menu. Check meals.json and try again.';
  $('#go span').textContent = 'Reload menu';
  go.disabled = false;
  go.onclick = () => location.reload();
  count.hidden = true;
});
