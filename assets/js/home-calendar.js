/*
 * 홈 캘린더
 * 글이 있는 날을 누르면 왼쪽 목록이 그날 글로 바뀐다.
 * 글 정보는 홈 목록(li[data-day])에서 읽으므로 새 글을 올리면 저절로 들어간다.
 */
(() => {
  const LATEST = 5;
  const section = document.getElementById('home-posts');
  const heading = section.querySelector('.list-head h2');
  const backButton = section.querySelector('.list-head button');
  const list = section.querySelector('.post-rows');
  const calendar = document.getElementById('calendar');
  const monthTitle = calendar.querySelector('.cal-head strong');
  const [prevButton, nextButton] = calendar.querySelectorAll('.cal-head button');
  const grid = calendar.querySelector('.cal-grid');

  const rows = [...list.children]; // 최신 글부터
  if (rows.length === 0) return;
  rows.forEach((row) => row.removeAttribute('hidden'));

  const rowsByDay = {};
  rows.forEach((row) => {
    (rowsByDay[row.dataset.day] ??= []).unshift(row); // 같은 날은 먼저 쓴 글부터
  });

  const firstMonth = rows.at(-1).dataset.day.slice(0, 7);
  const lastMonth = rows[0].dataset.day.slice(0, 7);
  let month = lastMonth;
  let selected = '';

  const pad = (n) => String(n).padStart(2, '0');

  function cell(tag, text, className) {
    const el = document.createElement(tag);
    if (text !== undefined) el.textContent = text;
    if (className) el.className = className;
    return el;
  }

  function drawCalendar() {
    const [y, m] = month.split('-').map(Number);
    monthTitle.textContent = `${y}년 ${m}월`;
    prevButton.disabled = month <= firstMonth;
    nextButton.disabled = month >= lastMonth;

    const cells = ['일', '월', '화', '수', '목', '금', '토'].map((w) => cell('span', w, 'cal-week'));
    const blanks = new Date(y, m - 1, 1).getDay();
    const days = new Date(y, m, 0).getDate();
    for (let i = 0; i < blanks; i++) cells.push(cell('span'));

    for (let d = 1; d <= days; d++) {
      const day = `${month}-${pad(d)}`;
      const posts = rowsByDay[day];
      if (!posts) {
        cells.push(cell('span', d));
        continue;
      }
      const button = cell('button', d);
      button.type = 'button';
      button.dataset.day = day;
      button.setAttribute('aria-pressed', String(day === selected));
      button.setAttribute('aria-label', `${m}월 ${d}일, 글 ${posts.length}편`);
      if (posts.length > 1) {
        const dots = cell('span', undefined, 'cal-dots');
        posts.forEach(() => dots.append(cell('i')));
        button.append(dots);
      }
      cells.push(button);
    }
    grid.replaceChildren(...cells);
  }

  function select(day) {
    selected = day;
    section.classList.toggle('is-day', day !== '');
    backButton.hidden = day === '';
    if (day) {
      const [, m, d] = day.split('-').map(Number);
      month = day.slice(0, 7);
      heading.textContent = `${m}월 ${d}일 글`;
      list.replaceChildren(...rowsByDay[day]);
    } else {
      heading.textContent = '최신 글';
      list.replaceChildren(...rows.slice(0, LATEST));
    }
    drawCalendar();
    // 글을 읽고 뒤로 왔을 때 고른 날짜가 남아 있게 주소에 적어 둔다
    history.replaceState(null, '', day ? `#${day}` : location.pathname + location.search);
  }

  function moveMonth(step) {
    const [y, m] = month.split('-').map(Number);
    const next = new Date(y, m - 1 + step, 1);
    month = `${next.getFullYear()}-${pad(next.getMonth() + 1)}`;
    drawCalendar();
  }

  grid.addEventListener('click', (e) => {
    const button = e.target.closest('button');
    if (!button) return;
    const { day } = button.dataset;
    select(day === selected ? '' : day);
    grid.querySelector(`[data-day="${day}"]`)?.focus({ preventScroll: true });
  });
  prevButton.addEventListener('click', () => moveMonth(-1));
  nextButton.addEventListener('click', () => moveMonth(1));
  backButton.addEventListener('click', () => {
    select('');
    heading.focus({ preventScroll: true });
  });

  calendar.hidden = false;
  const fromUrl = location.hash.slice(1);
  if (rowsByDay[fromUrl]) {
    select(fromUrl);
  } else {
    list.replaceChildren(...rows.slice(0, LATEST));
    drawCalendar();
  }
})();
