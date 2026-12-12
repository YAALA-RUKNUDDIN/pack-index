import { summarize } from './weight.js';

const key = 'pack-index:v1';
const get = id => document.getElementById(id);
const form = get('item-form');
const bagForm = get('bag-form');
const filter = get('filter');
const categories = ['Clothing', 'Electronics', 'Toiletries', 'Other'];
const formatter = new Intl.NumberFormat(undefined, { style: 'unit', unit: 'kilogram', maximumFractionDigits: 3 });
const kg = grams => formatter.format(grams / 1000);
let state = { items: [], bagGrams: 0, limitGrams: 7000 };
let editing;
try {
  const saved = JSON.parse(localStorage.getItem(key));
  if (saved && Array.isArray(saved.items) && saved.limitGrams > 0) state = saved;
} catch {
  get('status').textContent = 'The saved packing list could not be loaded.';
}

function save(message) {
  get('status').textContent = message;
  try {
    localStorage.setItem(key, JSON.stringify(state));
  } catch {
    get('status').textContent = 'Browser storage is unavailable. This session’s packing list is still open.';
  }
  render();
}

function renderWeight() {
  const totals = summarize(state.items, state.bagGrams, state.limitGrams);
  get('packed').textContent = kg(totals.packedGrams);
  get('planned').textContent = kg(totals.plannedGrams);
  get('limit-display').textContent = kg(state.limitGrams);
  get('gauge').value = Math.min(100, totals.plannedGrams / state.limitGrams * 100);
  get('gauge').classList.toggle('over', totals.headroom < 0);
  get('headroom').textContent = totals.headroom < 0
    ? `${kg(-totals.headroom)} over your limit`
    : `${kg(totals.headroom)} left for planned items`;
  get('progress-text').textContent = `${totals.packedPieces} of ${totals.pieces} pieces packed`;
  get('unpack').hidden = totals.packedPieces === 0;
}

function itemRow(item) {
  const row = document.createElement('li');
  const label = document.createElement('label');
  const check = document.createElement('input');
  const name = document.createElement('span');
  const weight = document.createElement('span');
  const actions = document.createElement('div');
  check.type = 'checkbox';
  check.checked = item.packed;
  check.dataset.id = item.id;
  check.addEventListener('change', () => {
    item.packed = check.checked;
    save(item.packed ? `${item.name} packed.` : `${item.name} unpacked.`);
    get('items').querySelector(`[data-id="${item.id}"]`)?.focus();
  });
  name.textContent = item.name;
  weight.className = 'item-weight';
  weight.textContent = `${item.quantity} × ${item.grams} g`;
  label.append(check, name);
  actions.className = 'actions';
  for (const [text, handle] of [
    ['Edit', () => edit(item)],
    ['Remove', () => {
      state.items = state.items.filter(entry => entry.id !== item.id);
      if (editing?.id === item.id) resetForm();
      save('Item removed.');
    }]
  ]) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = text;
    button.setAttribute('aria-label', `${text} ${item.name}`);
    button.addEventListener('click', handle);
    actions.append(button);
  }
  row.append(label, weight, actions);
  return row;
}

function render() {
  renderWeight();
  const shown = state.items.filter(item => filter.value === 'all' || item.packed === (filter.value === 'packed'));
  get('empty').hidden = shown.length > 0;
  get('empty').textContent = filter.value === 'all' ? 'Add an item to start your packing list.' : 'No items in this view.';
  get('sample').hidden = state.items.length > 0;
  get('items').replaceChildren();
  for (const category of categories) {
    const matching = shown.filter(item => item.category === category);
    if (!matching.length) continue;
    const section = document.createElement('section');
    const heading = document.createElement('h3');
    const list = document.createElement('ul');
    heading.textContent = category;
    list.setAttribute('aria-label', category);
    list.append(...matching.map(itemRow));
    section.append(heading, list);
    get('items').append(section);
  }
}

function edit(item) {
  editing = item;
  for (const key of ['name', 'category', 'quantity', 'grams']) form.elements.namedItem(key).value = item[key];
  get('item-title').textContent = 'Edit item';
  get('save').textContent = 'Save item';
  get('cancel').hidden = false;
  get('name').focus();
}

function resetForm() {
  editing = undefined;
  form.reset();
  get('item-title').textContent = 'Add an item';
  get('save').textContent = 'Add item';
  get('cancel').hidden = true;
}

form.addEventListener('submit', event => {
  event.preventDefault();
  const name = get('name').value.trim();
  if (!name) {
    get('status').textContent = 'Enter an item name.';
    return;
  }
  const item = {
    id: editing?.id ?? crypto.randomUUID(),
    packed: editing?.packed ?? false,
    name,
    category: get('category').value,
    quantity: get('quantity').valueAsNumber,
    grams: get('grams').valueAsNumber
  };
  if (editing) state.items = state.items.map(entry => entry.id === editing.id ? item : entry);
  else state.items.push(item);
  const message = editing ? 'Item updated.' : 'Item added.';
  resetForm();
  filter.value = 'all';
  save(message);
});
bagForm.addEventListener('submit', event => {
  event.preventDefault();
  state.bagGrams = Math.round(get('bag').valueAsNumber * 1000);
  state.limitGrams = Math.round(get('limit').valueAsNumber * 1000);
  save('Bag settings saved.');
});
get('cancel').addEventListener('click', resetForm);
get('filter').addEventListener('change', render);
get('unpack').addEventListener('click', () => {
  for (const item of state.items) item.packed = false;
  save('Packed checks cleared.');
});
get('sample').addEventListener('click', () => {
  if (state.items.length) return;
  state.items = [
    { name: 'T-shirt', category: 'Clothing', quantity: 3, grams: 180, packed: true },
    { name: 'Walking shoes', category: 'Clothing', quantity: 1, grams: 650, packed: false },
    { name: 'Phone charger', category: 'Electronics', quantity: 1, grams: 120, packed: true },
    { name: 'Toiletry pouch', category: 'Toiletries', quantity: 1, grams: 400, packed: false }
  ].map(item => ({ ...item, id: crypto.randomUUID() }));
  filter.value = 'all';
  save('Example packing list loaded.');
});

get('bag').value = state.bagGrams / 1000;
get('limit').value = state.limitGrams / 1000;
render();
