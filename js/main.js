// частицы на фоне
const cv = document.getElementById('bg'), ctx = cv.getContext('2d');
let W, H, parts = [];
function resize() { W = cv.width = innerWidth; H = cv.height = innerHeight }
resize(); addEventListener('resize', resize);
for (let i = 0; i < 60; i++)parts.push({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 2 + .5, s: Math.random() * .5 + .2, a: Math.random() * .5 + .1 });
(function loop() {
  ctx.clearRect(0, 0, W, H);
  for (const p of parts) {
    p.y -= p.s; if (p.y < -10) { p.y = H + 10; p.x = Math.random() * W }
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fillStyle = `rgba(140,120,255,${p.a})`; ctx.fill()
  }
  requestAnimationFrame(loop);
})();

// параллакс 3D-карточек
const hero3d = document.getElementById('hero3d');
if (hero3d) {
  const cards = hero3d.querySelectorAll('.card3d');
  addEventListener('mousemove', e => {
    const cx = e.clientX / innerWidth - .5, cy = e.clientY / innerHeight - .5;
    cards.forEach((c, i) => {
      const d = (i + 1) * 12;
      c.style.transform = `rotateY(${cx * d * 1.4}deg) rotateX(${-cy * d * 1.4}deg) translateZ(${d * 4}px)`
    });
    hero3d.style.transform = `rotateY(${cx * 8}deg) rotateX(${-cy * 8}deg)`;
  });
}

// выплывание секций
const io = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target) }
}), { threshold: .15 });
document.querySelectorAll('.catalog,.how,.features,.steps,.tpl-card,.feat').forEach(el => { el.classList.add('reveal'); io.observe(el) });

// счётчики
document.querySelectorAll('[data-count]').forEach(el => {
  const target = +el.dataset.count;
  const io2 = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; io2.disconnect();
    let v = 0; const step = target / 60;
    const t = setInterval(() => {
      v += step; if (v >= target) { v = target; clearInterval(t) }
      el.textContent = Math.round(v) + (target >= 1000 ? '+' : '')
    }, 16);
  }), { threshold: .4 });
  io2.observe(el);
});

// бегущая строка
const names = ['AK-47 | Neon Rider', 'AWP | Frost', 'Karambit | Fade', 'M4A1 | Cyber', 'Deagle | Blaze', 'Glock | Neon', 'Butterfly | Doppler', 'USP | Kill'];
const prices = [2200, 1500, 5000, 1400, 800, 560, 7500, 2200];
const tk = document.getElementById('ticker');
if (tk) { const html = names.map((n, i) => `<span>🔥 ${n} — <b>${prices[i]} ₽</b></span>`).join(''); tk.innerHTML = html + html; }
