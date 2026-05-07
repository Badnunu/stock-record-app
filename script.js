'use strict';

const STORAGE_KEY = 'stock_records';

const form = document.getElementById('record-form');
const nameInput = document.getElementById('name');
const priceInput = document.getElementById('price');
const quantityInput = document.getElementById('quantity');
const dateInput = document.getElementById('date');
const memoInput = document.getElementById('memo');
const recordList = document.getElementById('record-list');
const emptyState = document.getElementById('empty-state');
const searchInput = document.getElementById('search');
const btnClearAll = document.getElementById('btn-clear-all');
const totalItems = document.getElementById('total-items');
const totalAmount = document.getElementById('total-amount');
const modal = document.getElementById('modal');
const modalMessage = document.getElementById('modal-message');
const modalConfirm = document.getElementById('modal-confirm');
const modalCancel = document.getElementById('modal-cancel');

// Set today's date as default
dateInput.value = new Date().toISOString().split('T')[0];

let records = loadRecords();
let pendingAction = null;

function loadRecords() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveRecords() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
}

function formatNumber(n) {
  return Number(n).toLocaleString('ko-KR');
}

function formatDate(dateStr) {
  const [y, m, d] = dateStr.split('-');
  return `${y}년 ${m}월 ${d}일`;
}

function updateSummary() {
  const total = records.reduce((sum, r) => sum + r.price * r.quantity, 0);
  totalItems.textContent = records.length;
  totalAmount.textContent = formatNumber(total) + '원';
}

function renderRecords(filter = '') {
  const filtered = filter
    ? records.filter(r => r.name.toLowerCase().includes(filter.toLowerCase()))
    : records;

  // Keep empty state element, remove only cards
  const cards = recordList.querySelectorAll('.record-card');
  cards.forEach(c => c.remove());

  if (filtered.length === 0) {
    emptyState.style.display = '';
    return;
  }

  emptyState.style.display = 'none';

  // Render newest first
  [...filtered].reverse().forEach(record => {
    const card = createCard(record);
    recordList.appendChild(card);
  });
}

function createCard(record) {
  const card = document.createElement('div');
  card.className = 'record-card';
  card.dataset.id = record.id;

  const totalVal = record.price * record.quantity;

  card.innerHTML = `
    <div class="card-top">
      <div>
        <div class="card-name">${escapeHtml(record.name)}</div>
        <div class="card-date">${formatDate(record.date)}</div>
      </div>
      <button class="btn-delete" title="삭제">✕</button>
    </div>
    <div class="card-stats">
      <div class="stat">
        <span class="stat-label">매수가</span>
        <span class="stat-value">${formatNumber(record.price)}원</span>
      </div>
      <div class="stat">
        <span class="stat-label">수량</span>
        <span class="stat-value">${formatNumber(record.quantity)}주</span>
      </div>
      <div class="stat">
        <span class="stat-label">총 금액</span>
        <span class="stat-value total">${formatNumber(totalVal)}원</span>
      </div>
    </div>
    ${record.memo ? `<div class="card-memo">${escapeHtml(record.memo)}</div>` : ''}
  `;

  card.querySelector('.btn-delete').addEventListener('click', () => {
    openModal(`"${record.name}" 기록을 삭제할까요?`, () => deleteRecord(record.id));
  });

  return card;
}

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function addRecord(data) {
  const record = {
    id: Date.now().toString(),
    ...data,
  };
  records.push(record);
  saveRecords();
  updateSummary();
  renderRecords(searchInput.value);
}

function deleteRecord(id) {
  records = records.filter(r => r.id !== id);
  saveRecords();
  updateSummary();
  renderRecords(searchInput.value);
}

function openModal(message, onConfirm) {
  modalMessage.textContent = message;
  pendingAction = onConfirm;
  modal.classList.remove('hidden');
}

function closeModal() {
  modal.classList.add('hidden');
  pendingAction = null;
}

// Form submit
form.addEventListener('submit', e => {
  e.preventDefault();

  const name = nameInput.value.trim();
  const price = parseFloat(priceInput.value);
  const quantity = parseInt(quantityInput.value, 10);
  const date = dateInput.value;
  const memo = memoInput.value.trim();

  if (!name || isNaN(price) || price <= 0 || isNaN(quantity) || quantity <= 0 || !date) return;

  addRecord({ name, price, quantity, date, memo });

  nameInput.value = '';
  priceInput.value = '';
  quantityInput.value = '';
  memoInput.value = '';
  dateInput.value = new Date().toISOString().split('T')[0];
  nameInput.focus();
});

// Search
searchInput.addEventListener('input', () => {
  renderRecords(searchInput.value);
});

// Clear all
btnClearAll.addEventListener('click', () => {
  if (records.length === 0) return;
  openModal('모든 기록을 삭제할까요? 되돌릴 수 없습니다.', () => {
    records = [];
    saveRecords();
    updateSummary();
    renderRecords();
  });
});

// Modal buttons
modalConfirm.addEventListener('click', () => {
  if (pendingAction) pendingAction();
  closeModal();
});

modalCancel.addEventListener('click', closeModal);

modal.addEventListener('click', e => {
  if (e.target === modal) closeModal();
});

// Init
updateSummary();
renderRecords();
