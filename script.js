import { initializeApp } from 'https://www.gstatic.com/firebasejs/12.16.0/firebase-app.js';
import { getAuth, onAuthStateChanged, signInAnonymously } from 'https://www.gstatic.com/firebasejs/12.16.0/firebase-auth.js';
import { getFirestore, collection, addDoc, deleteDoc, doc, onSnapshot } from 'https://www.gstatic.com/firebasejs/12.16.0/firebase-firestore.js';

const firebaseConfig = {
  apiKey: 'AIzaSyDJr7NJJqvEV-YcuE08cuK9JBg0SFYSUNY', authDomain: 'blank-5a736.firebaseapp.com', projectId: 'blank-5a736',
  storageBucket: 'blank-5a736.firebasestorage.app', messagingSenderId: '962550221460', appId: '1:962550221460:web:264d9d20144f45f3814281'
};
const app = initializeApp(firebaseConfig), db = getFirestore(app), auth = getAuth(app);
const grid = document.querySelector('#calendarGrid'), monthLabel = document.querySelector('#monthLabel'), selectedDateLabel = document.querySelector('#selectedDate');
const selectedBadge = document.querySelector('#selectedBadge'), eventList = document.querySelector('#eventList'), countLabel = document.querySelector('#scheduleCount');
const eventForm = document.querySelector('#eventForm'), nameInput = document.querySelector('#nameInput'), eventInput = document.querySelector('#eventInput'), loginStatus = document.querySelector('#loginStatus');
const today = new Date(); let shown = new Date(today.getFullYear(), today.getMonth(), 1), selected = new Date(today.getFullYear(), today.getMonth(), today.getDate());
let events = [], currentUser = null;
nameInput.value = localStorage.getItem('calendar-nickname') || '';

function key(date) { return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`; }
function sameDay(a, b) { return key(a) === key(b); }
function formatDate(date) { return new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' }).format(date); }
function eventsOn(date) { return events.filter(event => event.date === key(date)); }
function renderEvents() {
  const list = eventsOn(selected); selectedDateLabel.textContent = formatDate(selected); selectedBadge.textContent = `일정 ${list.length}개`; eventList.innerHTML = '';
  if (!list.length) { eventList.innerHTML = '<li class="empty-event">아직 등록된 일정이 없어요.</li>'; return; }
  list.forEach(event => {
    const item = document.createElement('li'), details = document.createElement('span'); details.className = 'event-text'; details.textContent = event.title;
    const author = document.createElement('small'); author.className = 'author'; author.textContent = `작성자: ${event.author}`; details.append(author); item.append(details);
    if (event.authorUid === currentUser?.uid) { const remove = document.createElement('button'); remove.className = 'delete-event'; remove.type = 'button'; remove.textContent = '삭제'; remove.addEventListener('click', async () => { if (confirm('내 일정을 삭제할까요?')) await deleteDoc(doc(db, 'shared-events', event.id)); }); item.append(remove); }
    else { const note = document.createElement('small'); note.className = 'owner-note'; note.textContent = '다른 사람 일정'; item.append(note); }
    eventList.append(item);
  });
}
function render() {
  const year = shown.getFullYear(), month = shown.getMonth(); monthLabel.textContent = `${year}년 ${month + 1}월`; countLabel.textContent = `공유된 일정 ${events.length}개`; grid.innerHTML = '';
  for (let i = 0; i < new Date(year, month, 1).getDay(); i++) grid.insertAdjacentHTML('beforeend', '<div class="day empty" aria-hidden="true"></div>');
  for (let day = 1, last = new Date(year, month + 1, 0).getDate(); day <= last; day++) {
    const date = new Date(year, month, day), list = eventsOn(date), classes = ['day', date.getDay() === 0 ? 'sunday' : '', date.getDay() === 6 ? 'saturday' : '', sameDay(date, today) ? 'today' : '', sameDay(date, selected) ? 'selected' : ''].filter(Boolean).join(' ');
    const button = document.createElement('button'); button.type = 'button'; button.className = classes; button.innerHTML = `<span class="day-number">${day}</span>${list.length ? `<span class="dots">${list.slice(0, 3).map(() => '<i class="dot"></i>').join('')}</span>` : ''}`;
    button.addEventListener('click', () => { selected = date; render(); }); grid.append(button);
  }
  renderEvents();
}
onSnapshot(collection(db, 'shared-events'), snapshot => { events = snapshot.docs.map(item => ({ id: item.id, ...item.data() })).sort((a, b) => a.createdAt - b.createdAt); render(); }, error => { eventList.innerHTML = `<li class="empty-event">일정 연결 오류: ${error.code}</li>`; });
onAuthStateChanged(auth, user => { if (user) { currentUser = user; loginStatus.textContent = '익명 사용자로 연결되었습니다.'; render(); } else signInAnonymously(auth).catch(() => { loginStatus.textContent = '익명 로그인에 실패했습니다.'; }); });
document.querySelector('#previousButton').addEventListener('click', () => { shown.setMonth(shown.getMonth() - 1); render(); });
document.querySelector('#nextButton').addEventListener('click', () => { shown.setMonth(shown.getMonth() + 1); render(); });
document.querySelector('#todayButton').addEventListener('click', () => { shown = new Date(today.getFullYear(), today.getMonth(), 1); selected = new Date(today.getFullYear(), today.getMonth(), today.getDate()); render(); });
eventForm.addEventListener('submit', async event => { event.preventDefault(); const title = eventInput.value.trim(), author = nameInput.value.trim(); if (!currentUser) return alert('익명 로그인 연결 중입니다. 잠시 후 다시 시도해 주세요.'); if (!title || !author) return; localStorage.setItem('calendar-nickname', author); await addDoc(collection(db, 'shared-events'), { title, author, authorUid: currentUser.uid, date: key(selected), createdAt: Date.now() }); eventInput.value = ''; });
