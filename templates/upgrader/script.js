// ===== применение конфига покупателя =====
(async function applyConfig() {
    try {
        const res = await fetch('config.json');
        if (!res.ok) return;
        const cfg = await res.json();
        CustomSound.set(cfg.sound);
        const r = document.documentElement.style;
        r.setProperty('--accent', cfg.accent); r.setProperty('--accent2', cfg.accent2);
        r.setProperty('--bg1', cfg.bg1); r.setProperty('--bg2', cfg.bg2);
        r.setProperty('--radius', cfg.radius + 'px');
        r.setProperty('--glow-color', cfg.glowColor);
        r.setProperty('--card-glow', cfg.cardGlow + 'px');
        r.setProperty('--gauge-size', cfg.gauge.size + 'px');
        r.setProperty('--gauge-thick', cfg.gauge.thick + 'px');
        r.setProperty('--gauge-glow', cfg.gauge.glow + 'px');
        r.setProperty('--btn-radius', cfg.btn.radius + 'px');
        r.setProperty('--btn-glow', cfg.btn.glow + 'px');
        r.setProperty('--inv-c', parseInt(cfg.inv.grid));
        r.setProperty('--shop-c', parseInt(cfg.shop.grid));
        r.setProperty('--tgt-c', parseInt(cfg.tgt.grid));
        document.body.className = 'mode-' + cfg.gauge.type + ' anim-' + cfg.gauge.anim + ' inv-glow tgt-glow'
            + (cfg.controls.quick ? ' fast' : '') + (cfg.controls.sound ? '' : ' snd-off');
        [['logoText'], ['pageTitle'], ['tabInv'], ['tabShop'], ['tabTgt'], ['tabFeed'],
        ['stakeLabel'], ['btnText'], ['depText'], ['emptyText'], ['st1'], ['st2'], ['st3']]
            .forEach(([k]) => { const el = document.getElementById(k); if (el && cfg[k]) el.textContent = cfg[k] });
        const sb = document.getElementById('statsBar'); if (sb) sb.style.display = cfg.stats.show ? 'flex' : 'none';
        const av = document.getElementById('avatarBtn'); if (av) av.style.display = cfg.profile.show ? 'flex' : 'none';
        const feed = document.querySelector('[data-edit="feed"]');
        if (feed) feed.style.display = cfg.feed.show ? 'block' : 'none';
        document.title = cfg.logoText;
    } catch (e) { console.warn('config.json не найден — работаем с демо-настройками') }
})();

// ===== кастомные звуки покупателя (URL из config.json) =====
const CustomSound = {
    urls: { win: '', lose: '', spin: '' }, cache: {},
    set(s) {
        if (!s) return;
        ['win', 'lose', 'spin'].forEach(k => {
            this.urls[k] = (s[k] || '').trim(); delete this.cache[k];
        });
    },
    play(name) {
        const url = this.urls[name]; if (!url) return false;
        let a = this.cache[name];
        if (!a) { a = new Audio(url); a.preload = 'auto'; this.cache[name] = a; }
        try { a.currentTime = 0 } catch (e) { }
        const p = a.play(); if (p && p.catch) p.catch(() => delete this.cache[name]);
        return true;
    }
};
window.CustomSound = CustomSound;

// ===== звук =====
const AC = window.AudioContext || window.webkitAudioContext;
const SND = {
    on: true, ctx: null,
    ensure() {
        if (!this.ctx) this.ctx = new AC();
        if (this.ctx.state === 'suspended') this.ctx.resume();
    },
    tone(f, d, type, g) {
        if (!this.on) return; this.ensure(); const t = this.ctx.currentTime;
        const o = this.ctx.createOscillator(), v = this.ctx.createGain();
        o.type = type || 'sine'; o.frequency.value = f;
        v.gain.setValueAtTime(g || .08, t); v.gain.exponentialRampToValueAtTime(.0001, t + (d || .1));
        o.connect(v); v.connect(this.ctx.destination); o.start(t); o.stop(t + (d || .1))
    },
    tick() { this.tone(1400, .03, 'square', .03) },
    click() { this.tone(600, .05, 'sine', .06) },
    coin() { this.tone(880, .08, 'triangle', .08); setTimeout(() => this.tone(1320, .12, 'triangle', .08), 70) },
    win() {
        if (CustomSound.play('win')) return;
        [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, .2, 'triangle', .09), i * 90))
    },
    lose() {
        if (CustomSound.play('lose')) return;
        this.tone(180, .35, 'sawtooth', .07)
    },
    spin() {
        if (CustomSound.play('spin')) return;
        this.tone(180, .3, 'sawtooth', .07)
    }
};
window.SND = SND;

const isFast = () => document.body.classList.contains('fast');
const dur = ms => isFast() ? Math.round(ms * .2) : ms;
function spinTicks(ms) {
    const iv = setInterval(() => SND.tick(), isFast() ? 60 : 130);
    const t = setTimeout(() => clearInterval(iv), ms); return () => clearInterval(iv)
}

function toast(msg, sub) {
    const t = document.createElement('div'); t.className = 'toast';
    t.innerHTML = `<b>${msg}</b><small>${sub || ''}</small>`;
    document.body.appendChild(t);
    setTimeout(() => t.classList.add('show'), 10);
    setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 350) }, 2400);
}
function confetti() {
    const cv = document.createElement('canvas');
    cv.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:70';
    document.body.appendChild(cv);
    const x = cv.getContext('2d'); cv.width = innerWidth; cv.height = innerHeight;
    const ps = []; for (let i = 0; i < 90; i++)ps.push({
        x: innerWidth / 2, y: innerHeight * .4,
        vx: (Math.random() - .5) * 15, vy: -Math.random() * 13 - 4,
        c: `hsl(${Math.random() * 360},90%,60%)`, s: Math.random() * 6 + 3, r: Math.random() * 6
    });
    let f = 0; (function a() {
        f++; x.clearRect(0, 0, cv.width, cv.height);
        ps.forEach(p => {
            p.vy += .35; p.x += p.vx; p.y += p.vy; p.r += .2;
            x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c;
            x.fillRect(-p.s / 2, -p.s / 2, p.s, p.s); x.restore()
        });
        if (f < 90) requestAnimationFrame(a); else cv.remove()
    })();
}
function fly(sum, neg) {
    const d = document.createElement('div');
    d.className = 'fly' + (neg ? ' neg' : '');
    d.textContent = (neg ? '−' : '+') + sum + ' ₽';
    const z = $('flyZone');
    d.style.left = (40 + Math.random() * 20) + '%'; d.style.top = (30 + Math.random() * 30) + '%';
    z.appendChild(d); setTimeout(() => d.remove(), 1400);
}
// кнопка «в магазин», когда шаблон открыт напрямую, а не в редакторе
if (window.self === window.top) {
    const a = document.createElement('a');
    a.className = 'exit-btn'; a.href = '../../index.html'; a.textContent = '← В магазин';
    document.body.appendChild(a);
}

// ===== данные =====
const SHOP = [
    { id: 101, name: 'P250 | Sand', price: 150, rc: '#4b69ff' },
    { id: 102, name: 'MP9 | Ruby', price: 380, rc: '#4b69ff' },
    { id: 103, name: 'Nova | Wild', price: 520, rc: '#4b69ff' },
    { id: 104, name: 'Glock | Neon', price: 640, rc: '#8847ff' },
    { id: 105, name: 'AK-47 | Slate', price: 950, rc: '#8847ff' },
    { id: 106, name: 'Famas | Roll', price: 1100, rc: '#8847ff' },
    { id: 107, name: 'M4A1 | Cyber', price: 1450, rc: '#eb4b4b' },
    { id: 108, name: 'USP | Kill', price: 1900, rc: '#eb4b4b' },
    { id: 109, name: 'AWP | Atheris', price: 2600, rc: '#eb4b4b' },
    { id: 110, name: 'Deagle | Blaze', price: 3400, rc: '#eb4b4b' },
    { id: 111, name: 'Karambit | Fade', price: 5000, rc: '#eb4b4b', kn: 1 },
    { id: 112, name: 'Butterfly | Doppler', price: 7500, rc: '#eb4b4b', kn: 1 },
];
const MARGIN = 0.9;
const NICKS = ['DarkWolf', 'Neon_77', 'SK1LLER', 'Максон', 'zElot', 'Frostbite', 'KpoT', 'TurboMax', 'NightRider', 'ACE_1337'];
let balance = 2500, busy = false, bonusTaken = false;
let inv = [], stakeId = null, targetId = null, leftTab = 'inv';
let upHistory = [], wdHistory = [], upCount = 0, wins = 0;
const $ = id => document.getElementById(id);
const fmt = n => n.toLocaleString('ru-RU');

// восстановление прогресса покупателя (после объявления balance!)
const snap = window.GFSnap && GFSnap.load();
if (snap) { balance = snap.balance || balance; inv = Array.isArray(snap.inv) ? snap.inv : []; }

window.GFDeposit = sum => {
    balance += sum; SND.coin(); fly(sum);
    toast('Баланс пополнен', `+${fmt(sum)} ₽`);
    GFSnap.save({ balance, inv });
    render();
};

// лента чужих апгрейдов
function feedRow(own, from, to, ok) {
    const d = document.createElement('div'); d.className = 'frow';
    d.innerHTML = `<span>${own ? 'Вы' : NICKS[Math.floor(Math.random() * NICKS.length)]}: ${from} → <b>${to}</b></span><small class="${ok ? 'w' : ''}" style="color:${ok ? '#00d67e' : '#eb4b4b'}">${ok ? 'успех' : 'мимо'}</small>`;
    const F = $('feed'); F.prepend(d);
    while (F.children.length > 6) F.lastChild.remove();
}
function fakeFeed() {
    const a = SHOP[Math.floor(Math.random() * SHOP.length)], b = SHOP[Math.floor(Math.random() * SHOP.length)];
    feedRow(false, a.name, b.name, Math.random() < .4);
}
for (let i = 0; i < 4; i++)fakeFeed();
setInterval(fakeFeed, 6000);

function render() {
    $('bal').textContent = fmt(balance);
    // XP-бар
    const lvl = 3 + Math.floor(upCount / 5), xp = upCount % 5;
    $('xpFill').style.width = (xp * 20) + '%';
    $('xpText').textContent = `LVL ${lvl} · ${xp}/5`;
    $('pfLvl').textContent = `уровень ${lvl} · демо-аккаунт`;
    document.querySelectorAll('.lpt[data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === leftTab));
    $('lpInv').hidden = leftTab !== 'inv';
    $('lpShop').hidden = leftTab !== 'shop';
    $('lpInv').innerHTML = inv.length
        ? `<div class="items">${inv.map(i => itemCard(i, stakeId === i.id, 's')).join('')}</div><div class="shop-foot">Скинов: ${inv.length}</div>`
        : `<div class="empty"><div class="empty-ic">📦</div><p>${$('emptyText').textContent}</p><button class="mini-btn" id="goShop2">Перейти в магазин</button></div>`;
    $('lpInv').querySelectorAll('.item').forEach(el => el.onclick = () => pick('s', +el.dataset.id));
    const g = $('goShop2'); if (g) g.onclick = () => { leftTab = 'shop'; render() };
    const mn = parseFloat($('pMin').value) || 0, mx = parseFloat($('pMax').value) || Infinity;
    const q = ($('sName').value || '').toLowerCase();
    const list = SHOP.filter(i => i.price >= mn && i.price <= mx && i.name.toLowerCase().includes(q));
    $('shopList').innerHTML = list.length
        ? list.map(i => itemCard(i, false, 'b')).join('')
        : `<div class="empty"><p>Ничего не найдено<br>в этом ценовом диапазоне</p></div>`;
    $('shopList').querySelectorAll('.item').forEach(el => el.onclick = () => buy(+el.dataset.id));
    $('shopCnt').textContent = `Найдено: ${list.length} · от ${fmt(mn)} до ${mx === Infinity ? '∞' : fmt(mx)} ₽`;
    $('tgt').innerHTML = SHOP.map(i => itemCard(i, targetId === i.id, 't')).join('');
    $('tgt').querySelectorAll('.item').forEach(el => el.onclick = () => pick('t', +el.dataset.id));
    const s = inv.find(i => i.id === stakeId), t = SHOP.find(i => i.id === targetId);
    $('underSum').textContent = s ? fmt(s.price) + ' ₽' : '—';
    $('goBtn').disabled = !(s && t) || busy;
    const c = (s && t) ? Math.min(85, s.price / t.price * 100 * MARGIN) : null;
    $('chanceText').textContent = c == null ? '—%' : c.toFixed(2) + '%';
    $('chanceSub').textContent = c == null ? 'выберите скины' : 'шанс апгрейда';
    $('sector').style.setProperty('--span', (c == null ? 0 : c * 3.6) + 'deg');
}
function itemCard(i, sel, side) {
    return `<div class="item ${sel ? 'sel' : ''} ${side === 's' ? 'owned' : ''}" style="--rc:${i.rc}" data-id="${i.id}"><span class="ic"><i class="${i.kn ? 'kn' : ''}"></i></span><span class="nm">${i.name}</span><span class="pr">${fmt(i.price)} ₽</span></div>`;
}
function pick(side, id) {
    if (busy) return;
    if (side === 's') { stakeId = (stakeId === id ? null : id) } else { targetId = (targetId === id ? null : id) }
    SND.click(); render();
}
document.querySelectorAll('.lpt[data-tab]').forEach(b => b.onclick = () => { leftTab = b.dataset.tab; render() });
['pMin', 'pMax', 'sName'].forEach(id => $(id).oninput = render);
$('goShop').onclick = () => { leftTab = 'shop'; render() };

// ежедневный бонус
$('bonusBtn').onclick = () => {
    if (bonusTaken) return;
    bonusTaken = true; $('bonusBtn').classList.add('done'); $('bonusBtn').textContent = '🎁 Бонус получен';
    balance += 500; SND.coin(); fly(500); toast('Бонус активирован', '+500 ₽ на баланс'); render();
};

function buy(id) {
    const it = SHOP.find(i => i.id === id); if (!it) return;
    if (balance < it.price) {
        SND.lose();
        toast('Не хватает баланса', `Нужно ${fmt(it.price)} ₽, у вас ${fmt(balance)} ₽`); return
    }
    balance -= it.price; inv.push({ ...it }); SND.click(); fly(it.price, true);
    toast('Куплено', `${it.name} теперь в вашем инвентаре`);
    render();
}

document.querySelectorAll('.m').forEach(b => b.onclick = () => {
    if (busy || !stakeId) return;
    const s = inv.find(i => i.id === stakeId);
    const want = b.dataset.mult ? s.price * (+b.dataset.mult) : s.price * 100 * MARGIN / (+b.dataset.ch);
    let best = null; for (const t of SHOP) if (!best || Math.abs(t.price - want) < Math.abs(best.price - want)) best = t;
    targetId = best.id; SND.click(); render();
});

function updSndBtn() { $('sndBtn').textContent = SND.on ? '🔊 Звук' : '🔇 Без звука' }
function updQuickBtn() { $('quickBtn').textContent = isFast() ? '⚡ Быстро: вкл' : '⚡ Быстро: выкл' }
$('sndBtn').onclick = () => { SND.on = !SND.on; document.body.classList.toggle('snd-off', !SND.on); updSndBtn(); SND.click() };
$('quickBtn').onclick = () => { document.body.classList.toggle('fast'); updQuickBtn(); SND.click() };
window.syncSndState = () => { SND.on = !document.body.classList.contains('snd-off'); updSndBtn(); updQuickBtn() };
updSndBtn(); updQuickBtn();

$('goBtn').onclick = () => {
    if (busy) return; const s = inv.find(i => i.id === stakeId), t = SHOP.find(i => i.id === targetId);
    if (!s || !t) return;
    const c = Math.min(85, s.price / t.price * 100 * MARGIN);
    busy = true; $('goBtn').disabled = true; SND.spin();

    const win = Math.random() * 100 < c;
    const finish = () => {
        busy = false; upCount++;
        if (win) {
            balance += t.price; inv.push({ ...t }); wins++;
            SND.win(); confetti(); fly(t.price);
            toast('Апгрейд удачный!', `${s.name} → ${t.name}. +${fmt(t.price)} ₽`);
            feedRow(true, s.name, t.name, true)
        }
        else {
            inv = inv.filter(i => i.id !== s.id); SND.lose(); fly(s.price, true);
            toast('Апгрейд не удался', `${s.name} потерян`);
            feedRow(true, s.name, t.name, false)
        }
        upHistory.unshift({ from: s.name, to: t.name, ok: win });
        stakeId = null; render();
        GFSnap.save({ balance, inv });
    };
    if (document.body.classList.contains('mode-square')) runArena(c, win, finish);
    else if (document.body.classList.contains('anim-spin')) runSectorSpin(c, win, finish);
    else runArrow(c, win, finish);
};

function flash(win, done) {
    document.body.classList.add(win ? 'res-win' : 'res-lose');
    win ? SND.win() : SND.lose();
    setTimeout(() => { document.body.classList.remove('res-win', 'res-lose'); done() }, 900);
}
function runArrow(c, win, done) {
    const arm = $('arm'), span = c * 3.6; let a;
    if (win) a = Math.random() * (span - 8) - (span - 8) / 2;
    else { do { a = Math.random() * 360 - 180 } while (Math.abs(a) < span / 2 + 6) }
    const total = dur(4500);
    arm.style.transition = 'none'; arm.style.setProperty('--nrot', '0deg'); void arm.offsetWidth;
    arm.style.transition = `transform ${total / 1000}s cubic-bezier(.12,.85,.15,1)`;
    arm.style.setProperty('--nrot', (2160 + a) + 'deg');
    const stop = spinTicks(total);
    setTimeout(() => { stop(); arm.style.transition = 'none'; arm.style.setProperty('--nrot', '0deg'); flash(win, done) }, total + 150);
}
function runSectorSpin(c, win, done) {
    const sector = $('sector'), span = c * 3.6; let a;
    if (win) a = Math.random() * (span - 8) - (span - 8) / 2;
    else { do { a = Math.random() * 360 - 180 } while (Math.abs(a) < span / 2 + 6) }
    const total = dur(4500);
    sector.style.transition = 'none'; sector.style.setProperty('--srot', '0deg'); void sector.offsetWidth;
    sector.style.transition = `transform ${total / 1000}s cubic-bezier(.12,.85,.15,1)`;
    sector.style.setProperty('--srot', (2160 + a) + 'deg');
    const stop = spinTicks(total);
    setTimeout(() => { stop(); sector.style.transition = 'none'; sector.style.setProperty('--srot', '0deg'); flash(win, done) }, total + 150);
}
function runArena(c, win, done) {
    const ov = $('arenaOverlay'), box = $('arenaBox'), zone = $('zone'), ball = $('ball');
    ov.classList.add('show');
    const W = box.clientWidth, H = box.clientHeight, r = 7;
    const zw = W * Math.sqrt(c / 100), zh = H * Math.sqrt(c / 100);
    Object.assign(zone.style, { width: zw + 'px', height: zh + 'px' });
    zone.textContent = c.toFixed(0) + '%';
    let x = W * .15, y = H * .55;
    const ang = Math.random() * Math.PI * 2, sp = (W + H) * 1.1;
    let vx = Math.cos(ang) * sp, vy = Math.sin(ang) * sp * .6;
    const durMs = dur(3800), t0 = performance.now(); let last = t0;
    (function step(now) {
        const dt = Math.min(.033, (now - last) / 1000); last = now;
        if (now - t0 < durMs) {
            vx *= (1 - .32 * dt); vy *= (1 - .32 * dt);
            const spd = Math.hypot(vx, vy) || 1, min = sp * .25;
            if (spd < min) { vx *= min / spd; vy *= min / spd }
            x += vx * dt; y += vy * dt;
            if (x < r) { x = r; vx = Math.abs(vx) } if (x > W - r) { x = W - r; vx = -Math.abs(vx) }
            if (y < r) { y = r; vy = Math.abs(vy) } if (y > H - r) { y = H - r; vy = -Math.abs(vy) }
            ball.style.left = x + 'px'; ball.style.top = y + 'px';
            requestAnimationFrame(step);
        } else {
            let tx, ty;
            if (win) { tx = W - zw * (.2 + Math.random() * .6) - r; ty = zh * (.2 + Math.random() * .6) + r }
            else { do { tx = r + Math.random() * (W - 2 * r); ty = r + Math.random() * (H - 2 * r) } while (tx > W - zw && ty < zh) }
            ball.style.transition = 'left .5s ease-out,top .5s ease-out';
            ball.style.left = tx + 'px'; ball.style.top = ty + 'px';
            setTimeout(() => { ov.classList.remove('show'); ball.style.transition = ''; flash(win, done) }, 700);
        }
    })(t0);
}

// ===== профиль =====
$('avatarBtn').onclick = () => openProfile('stats');
$('pfClose').onclick = () => $('profOverlay').classList.remove('show');
$('profOverlay').addEventListener('click', e => { if (e.target === $('profOverlay')) $('profOverlay').classList.remove('show') });
document.querySelectorAll('.pft').forEach(b => b.onclick = () => {
    document.querySelectorAll('.pft').forEach(x => x.classList.toggle('on', x === b));
    openProfile(b.dataset.pf);
});
function openProfile(tab) {
    $('profOverlay').classList.add('show');
    const B = $('pfBody');
    if (tab === 'stats') {
        const wr = upCount ? Math.round(wins / upCount * 100) : 0;
        B.innerHTML = `<div class="big-num">
      <div class="bn"><b>${fmt(balance)} ₽</b><span>баланс</span></div>
      <div class="bn"><b>${upCount}</b><span>апгрейдов</span></div>
      <div class="bn"><b>${wr}%</b><span>винрейт</span></div>
      <div class="bn"><b>${inv.length}</b><span>скинов</span></div></div>
    <div class="hrow"><span>Уровень</span><b>${3 + Math.floor(upCount / 5)} · XP ${(upCount % 5)}/5</b></div>
    <button class="wd-btn" id="wdGo">↗ Вывести скины в Steam</button>`;
        $('wdGo').onclick = withdraw;
    }
    if (tab === 'hist') {
        B.innerHTML = upHistory.length
            ? upHistory.map(h => `<div class="hrow"><span>${h.from} → ${h.to}</span><b class="${h.ok ? 'win' : 'lose'}">${h.ok ? 'выигрыш' : 'проигрыш'}</b></div>`).join('')
            : '<div class="empty"><p>Апгрейдов пока не было</p></div>';
    }
    if (tab === 'steam') {
        B.innerHTML = (wdHistory.length
            ? wdHistory.map(h => `<div class="hrow"><span>${h.name}</span><small>${h.date}</small><b class="win">отправлено</b></div>`).join('')
            : '<div class="empty"><p>Заявок на вывод пока нет</p></div>')
            + `<button class="wd-btn" id="wdGo2">↗ Вывести скины в Steam</button>`;
        $('wdGo2').onclick = withdraw;
    }
}
function withdraw() {
    if (!inv.length) { SND.lose(); toast('Инвентарь пуст', 'Купите скины, чтобы их вывести'); return }
    const it = inv.shift();
    wdHistory.unshift({ name: it.name, date: new Date().toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) });
    toast('Заявка отправлена', `${it.name} → трейд-оффер Steam (демо)`);
    render();
}
render();
