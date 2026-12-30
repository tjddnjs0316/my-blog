/*
 * 부트캠프 진행률
 * 시작일 0시에 0%, 수료식 날 0시(한국 시간)에 100%가 된다. 화면을 켜 둔 동안 스톱워치처럼 이어서 올라간다.
 * 두 날짜는 _data/special_days.yml의 bootcamp: start와 bootcamp: end에 있다.
 */
(() => {
  const DAY = 24 * 60 * 60 * 1000;
  const box = document.getElementById('bootcamp');
  const percentText = box.querySelector('strong');
  const bar = box.querySelector('[role="progressbar"]');
  const daysText = box.querySelector('.days-left');
  const midnight = (day) => new Date(`${day}T00:00:00+09:00`).getTime();
  const start = midnight(box.dataset.start);
  const end = midnight(box.dataset.end);
  // 움직임 줄이기를 켜 둔 기기에서는 1초에 한 번만 바꾼다
  const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;

  function draw() {
    const now = Date.now();
    const percent = Math.min(100, Math.max(0, ((now - start) / (end - start)) * 100));
    const done = percent === 100;
    // 올림하면 끝나기 전에 100%로 보일 수 있어서 소수 일곱째 자리 아래는 버린다
    percentText.textContent = done ? '100%' : `${(Math.floor(percent * 1e7) / 1e7).toFixed(7)}%`;
    bar.setAttribute('aria-valuenow', Math.floor(percent));
    bar.firstElementChild.style.width = `${percent}%`;
    daysText.textContent = done ? '수료' : `수료까지 ${Math.ceil((end - now) / DAY)}일`;
    if (done) return;
    if (smooth) requestAnimationFrame(draw);
    else setTimeout(draw, 1000);
  }

  draw();
  box.hidden = false;
})();
