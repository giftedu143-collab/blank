import { initializeApp } from 'https://www.gstatic.com/firebasejs/12.16.0/firebase-app.js';
import { getFirestore, collection, addDoc, deleteDoc, doc, onSnapshot } from 'https://www.gstatic.com/firebasejs/12.16.0/firebase-firestore.js';

const firebaseConfig = {
  apiKey: 'AIzaSyDJr7NJJqvEV-YcuE08cuK9JBg0SFYSUNY',
  authDomain: 'blank-5a736.firebaseapp.com',
  projectId: 'blank-5a736',
  storageBucket: 'blank-5a736.firebasestorage.app',
  messagingSenderId: '962550221460',
  appId: '1:962550221460:web:264d9d20144f45f3814281'
};

const db = getFirestore(initializeApp(firebaseConfig));
const grid = document.querySelector('#calendarGrid');
const monthLabel = document.querySelector('#monthLabel');
const selectedDateLabel = document.querySelector('#selectedDate');
const selectedBadge = document.querySelector('#selectedBadge');
const eventList = document.querySelector('#eventList');
const countLabel = document.querySelector('#scheduleCount');
const eventForm = document.querySelector('#eventForm');
const nameInput = document.querySelector('#nameInput');
const eventInput = document.querySelector('#eventInput');
const today = new Date();
let shown = new Date(today.getFullYear(), today.getMonth(), 1);
let selected = new Date(today.getFullYear(), today.getMonth(), today.getDate());
let events = [];

function key(date) { return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`; }
function sameDay(a, b) { return key(a) === key(b); }
function formatDate(date) { return new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' }).format(date); }
function eventsOn(date) { return events.filter(event => event.date === key(date)); }

function renderEvents() {
  const list = eventsOn(selected);
  selectedDateLabel.textContent = formatDate(selected);
  selectedBadge.textContent = `일정 ${list.length}개`;
  eventList.innerHTML = '';
  if (!list.length) { eventList.innerHTML = '<li class="empty-event">아직 등록된 일정이 없어요.</li>'; return; }
  list.forEach(event => {
    const item = document.createElement('li');
    const details = document.createElement('span'); details.className = 'event-text'; details.textContent = event.title;
    const author = document.createElement('small'); author.className = 'author'; author.textContent = `작성자: ${event.author}`;
    details.append(author);
    const remove = document.createElement('button'); remove.className = 'delete-event'; remove.type = 'button'; remove.textContent = '삭제'; remove.setAttribute('aria-label', `${event.title} 삭제`);
    remove.addEventListener('click', async () => { if (confirm('이 일정을 삭제할까요?')) await deleteDoc(doc(db, 'shared-events', event.id)); });
    item.append(details, remove); eventList.append(item);
  });
}

function render() {
  const year = shown.getFullYear(), month = shown.getMonth();
  monthLabel.textContent = `${year}년 ${month + 1}월`;
  countLabel.textContent = `공유된 일정 ${events.length}개`;
  grid.innerHTML = '';
  for (let i = 0; i < new Date(year, month, 1).getDay(); i++) grid.insertAdjacentHTML('beforeend', '<div class="day empty" aria-hidden="true"></div>');
  const last = new Date(year, month + 1, 0).getDate();
  for (let day = 1; day <= last; day++) {
    const date = new Date(year, month, day), list = eventsOn(date);
    const classes = ['day', date.getDay() === 0 ? 'sunday' : '', date.getDay() === 6 ? 'saturday' : '', sameDay(date, today) ? 'today' : '', sameDay(date, selected) ? 'selected' : ''].filter(Boolean).join(' ');
    const button = document.createElement('button'); button.type = 'button'; button.className = classes;
    button.innerHTML = `<span class="day-number">${day}</span>${list.length ? `<span class="dots">${list.slice(0, 3).map(() => '<i class="dot"></i>').join('')}</span>` : ''}`;
    button.addEventListener('click', () => { selected = date; render(); }); grid.append(button);
  }
  renderEvents();
}

onSnapshot(collection(db, 'shared-events'), snapshot => {
  events = snapshot.docs.map(item => ({ id: item.id, ...item.data() })).sort((a, b) => a.createdAt - b.createdAt);
  render();
}, error => { eventList.innerHTML = `<li class="empty-event">데이터베이스 연결 오류: ${error.code}</li>`; });

document.querySelector('#previousButton').addEventListener('click', () => { shown.setMonth(shown.getMonth() - 1); render(); });
document.querySelector('#nextButton').addEventListener('click', () => { shown.setMonth(shown.getMonth() + 1); render(); });
document.querySelector('#todayButton').addEventListener('click', () => { shown = new Date(today.getFullYear(), today.getMonth(), 1); selected = new Date(today.getFullYear(), today.getMonth(), today.getDate()); render(); });
eventForm.addEventListener('submit', async event => {
  event.preventDefault(); const title = eventInput.value.trim(), author = nameInput.value.trim(); if (!title || !author) return;
  await addDoc(collection(db, 'shared-events'), { title, author, date: key(selected), createdAt: Date.now() });
  eventInput.value = ''; render();
});
