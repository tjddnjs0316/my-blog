/*
 * 홈 캘린더
 * 첫 글을 쓴 달부터 펼쳐지고, 옆 목록에는 펼친 달의 글이 나온다.
 * 글이 있는 날을 누르면 목록이 그날 글로 바뀌고, 달을 바꾸면 종이 달력처럼 한 장이 넘어간다.
 * 글 정보는 홈 목록(li[data-day])에서 읽으므로 새 글을 올리면 저절로 들어간다.
 */
(() => {
  const section = document.getElementById('home-posts');
  const heading = section.querySelector('.list-head h2');
  const backButton = section.querySelector('.list-head button');
  const list = section.querySelector('.post-rows');
  const calendar = document.getElementById('calendar');
  const scene = calendar.querySelector('.cal-scene');
  const page = calendar.querySelector('.cal-page');
  const yearText = calendar.querySelector('.cal-year');
  const monthText = calendar.querySelector('.cal-title strong');
  const [prevButton, nextButton] = calendar.querySelectorAll('.cal-head button');
  const grid = calendar.querySelector('.cal-grid');

  const rows = [...list.children]; // 먼저 쓴 글부터
  if (rows.length === 0) return;
  rows.forEach((row) => row.removeAttribute('hidden'));

  const rowsByDay = {};
  rows.forEach((row) => {
    (rowsByDay[row.dataset.day] ??= []).push(row);
  });

  const specialDays = {};
  JSON.parse(document.getElementById('special-days').textContent).forEach((day) => {
    specialDays[day.date.slice(0, 10)] = day;
  });

  const firstMonth = rows[0].dataset.day.slice(0, 7);
  // 아직 글이 없는 달도 special_days.yml에 적힌 마지막 날의 달까지는 미리 넘겨 볼 수 있다
  const lastMonth = [rows.at(-1).dataset.day, ...Object.keys(specialDays)].sort().at(-1).slice(0, 7);
  let month = firstMonth;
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
    yearText.textContent = `${y}년`;
    monthText.textContent = m;
    prevButton.disabled = month <= firstMonth;
    nextButton.disabled = month >= lastMonth;

    const cells = [];
    const blanks = new Date(y, m - 1, 1).getDay();
    const days = new Date(y, m, 0).getDate();
    for (let i = 0; i < blanks; i++) cells.push(cell('span'));

    for (let d = 1; d <= days; d++) {
      const day = `${month}-${pad(d)}`;
      const posts = rowsByDay[day];
      const special = specialDays[day];
      const button = cell(posts ? 'button' : 'span', d);
      if (special) {
        button.append(cell('span', special.name, 'cal-name'));
        button.classList.toggle('cal-off', special.holiday === true);
      }
      cells.push(button);
      if (!posts) continue;
      button.type = 'button';
      button.dataset.day = day;
      button.setAttribute('aria-pressed', String(day === selected));
      button.setAttribute('aria-label', `${m}월 ${d}일${special ? ` ${special.name}` : ''}, 글 ${posts.length}편`);
      if (posts.length > 1) {
        button.append(cell('span', posts.length, 'cal-count'));
      }
    }
    while (cells.length % 7) cells.push(cell('span'));
    grid.replaceChildren(...cells);
  }

  // 고른 날이 있으면 그날 글, 없으면 펼친 달의 글을 보여 준다
  function drawList() {
    const [, m, d] = (selected || month).split('-').map(Number);
    heading.textContent = selected ? `${m}월 ${d}일 글` : `${m}월 글`;
    backButton.textContent = `${m}월 글 보기`;
    backButton.hidden = selected === '';
    list.replaceChildren(...(rowsByDay[selected] ?? rows.filter((row) => row.dataset.day.startsWith(month))));
    // 글을 읽고 뒤로 왔을 때 보던 날짜나 달이 남아 있게 주소에 적어 둔다
    const place = selected || (month === firstMonth ? '' : month);
    history.replaceState(null, '', place ? `#${place}` : location.pathname + location.search);
  }

  function select(day) {
    finishFlip();
    selected = day;
    if (day) month = day.slice(0, 7);
    drawCalendar();
    drawList();
  }

  function moveMonth(step) {
    const [y, m] = month.split('-').map(Number);
    const next = new Date(y, m - 1 + step, 1);
    const target = `${next.getFullYear()}-${pad(next.getMonth() + 1)}`;
    if (target < firstMonth || target > lastMonth) return;

    finishFlip();
    const before = copyPage();
    month = target;
    selected = '';
    drawCalendar();
    drawList();
    if (!reduceMotion.matches) flip(before, step);
  }

  /* ---------- 종이 넘기기 ---------- */
  const STRIPS = 18; // 종이를 가로로 나누는 수. 많을수록 부드럽게 휜다
  const FLIP_MS = 850;
  const LEAD = 0.5; // 종이 아래쪽 끝이 위쪽보다 얼마나 먼저 움직이는지. 클수록 둥글게 말린다
  const HIDDEN = 0.8; // 종이가 스프링 뒤로 다 숨는 때. 그 뒤는 보이지 않으니 여기까지만 움직인다
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let finishFlip = () => {};

  function copyPage() {
    const copy = page.cloneNode(true);
    copy.inert = true;
    copy.setAttribute('aria-hidden', 'true');
    copy.querySelector('[aria-live]').removeAttribute('aria-live');
    return copy;
  }

  // 다음 달: 지금 장이 아래부터 들려 스프링 뒤로 넘어간다. 이전 달: 넘겼던 장이 되돌아와 덮는다.
  function flip(before, step) {
    const height = page.offsetHeight;
    const stripHeight = height / STRIPS;
    const sheet = step > 0 ? before : copyPage();
    const flying = cell('div', undefined, 'cal-flip');
    const cast = cell('div', undefined, 'cal-cast');
    const added = [flying, cast];
    flying.setAttribute('aria-hidden', 'true');

    if (step < 0) {
      before.classList.add('cal-cover'); // 새 장이 덮을 때까지 지금 장을 보여 준다
      added.push(before);
    }

    const strips = [];
    let parent = flying;
    for (let i = 0; i < STRIPS; i++) {
      const strip = cell('div', undefined, 'cal-strip');
      const front = cell('div', undefined, 'cal-front');
      const back = cell('div', undefined, 'cal-back');
      const shades = [cell('div', undefined, 'cal-shade'), cell('div', undefined, 'cal-shade')];
      const copy = i === 0 ? sheet : sheet.cloneNode(true);
      strip.style.top = i === 0 ? '0' : `${stripHeight}px`;
      strip.style.height = `${stripHeight}px`;
      copy.style.top = `${-i * stripHeight}px`;
      copy.style.height = `${height}px`;
      front.append(copy, shades[0]);
      back.append(shades[1]);
      strip.append(front, back);
      parent.append(strip);
      parent = strip;
      strips.push({ strip, shades });
    }

    const ease = (x) => (1 - Math.cos(Math.PI * Math.min(1, Math.max(0, x)))) / 2;

    const angleAt = (progress, fromTop) => 352 * ease(progress * (1 + LEAD) - LEAD * (1 - fromTop));
    const darkness = (angle) => Math.abs(Math.sin((angle * Math.PI) / 180));
    const shadeFrom = (top, bottom, amount, direction) =>
      `linear-gradient(${direction}, rgb(0 0 0 / ${top * amount}), rgb(0 0 0 / ${bottom * amount}))`;

    // turned 0은 펼쳐진 상태, 1은 스프링 뒤로 다 넘어간 상태
    function pose(turned) {
      const progress = turned * HIDDEN;
      let previous = 0;
      strips.forEach(({ strip, shades }, i) => {
        const angle = angleAt(progress, (i + 0.5) / STRIPS);
        const top = darkness(angleAt(progress, i / STRIPS));
        const bottom = darkness(angleAt(progress, (i + 1) / STRIPS));
        strip.style.transform = `rotateX(${angle - previous}deg)`;
        shades[0].style.background = shadeFrom(top, bottom, 0.16, 'to bottom');
        shades[1].style.background = shadeFrom(top, bottom, 0.12, 'to top');
        previous = angle;
      });
      cast.style.opacity = Math.max(0, 1 - turned * 1.4);
    }

    let frame;
    let start;
    function tick(now) {
      start ??= now;
      const t = Math.min(1, (now - start) / FLIP_MS);
      pose(step > 0 ? t : 1 - t);
      if (t < 1) frame = requestAnimationFrame(tick);
      else finishFlip();
    }

    finishFlip = () => {
      cancelAnimationFrame(frame);
      added.forEach((el) => el.remove());
      finishFlip = () => {};
    };

    pose(step > 0 ? 0 : 1);
    scene.append(...added);
    frame = requestAnimationFrame(tick);
  }

  // 휴대폰에서는 손가락으로 밀어서 넘긴다
  let touch = null;
  calendar.addEventListener(
    'touchstart',
    (e) => {
      touch = e.touches.length === 1 ? e.touches[0] : null;
    },
    { passive: true }
  );
  calendar.addEventListener('touchend', (e) => {
    if (!touch) return;
    const dx = e.changedTouches[0].clientX - touch.clientX;
    const dy = e.changedTouches[0].clientY - touch.clientY;
    touch = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) moveMonth(dx < 0 ? 1 : -1);
  });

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
  if (/^\d{4}-\d{2}$/.test(fromUrl) && fromUrl >= firstMonth && fromUrl <= lastMonth) month = fromUrl;
  select(rowsByDay[fromUrl] ? fromUrl : '');
})();
