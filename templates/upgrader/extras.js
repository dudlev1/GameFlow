// ===== extras.js — восстановлен по ссылкам из script.js и index.html =====
// GFSnap.load()/GFSnap.save() вызываются из script.js, кнопка «Пополнить»
// в разметке есть, а её обработчик в script.js не вешается — значит, он был здесь.

// ----- сохранение прогресса между сессиями -----
const GFSnap = {
    key: 'gf_upgrader_state',
    load() {
        try { return JSON.parse(localStorage.getItem(this.key)) } catch (e) { return null }
    },
    save(data) {
        try { localStorage.setItem(this.key, JSON.stringify(data)) } catch (e) { }
    }
};
window.GFSnap = GFSnap;

// ----- разблокировка звука при первом взаимодействии -----
// (браузеры не дают AudioContext звучать до первого касания)
['pointerdown', 'keydown', 'touchstart'].forEach(ev =>
    document.addEventListener(ev, () => {
        if (window.SND && SND.ctx && SND.ctx.state === 'suspended') SND.ctx.resume();
    }, { passive: true })
);

// ----- модалка пополнения -----
function openDeposit() {
    const old = document.getElementById('depOverlay');
    if (old) old.remove();

    const ov = document.createElement('div');
    ov.id = 'depOverlay';
    ov.className = 'pfall';
    ov.innerHTML = `
        <div class="pf" style="max-width:380px">
            <div class="pf-head">
                <div class="pf-id"><b>💰 Пополнить баланс</b><span>демо-режим шаблона</span></div>
                <button class="pf-close" id="depClose">✕</button>
            </div>
            <div class="qrow" style="display:flex;gap:6px;margin:10px 0">
                <button class="dq" data-sum="500">500 ₽</button>
                <button class="dq" data-sum="1000">1000 ₽</button>
                <button class="dq" data-sum="5000">5000 ₽</button>
            </div>
            <input class="stin" id="depInput" type="number" min="1" placeholder="Своя сумма, ₽">
            <button class="wd-btn" id="depGo">Пополнить</button>
        </div>`;
    document.body.appendChild(ov);
    requestAnimationFrame(() => ov.classList.add('show'));

    ov.querySelector('.pf-head').style.justifyContent = 'space-between';
    ov.querySelectorAll('.dq').forEach(b => {
        b.style.cssText = 'flex:1;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);color:#f2f2f2;border-radius:9px;padding:10px;font-weight:700;cursor:pointer';
        b.onclick = () => document.getElementById('depInput').value = b.dataset.sum;
    });
    ov.querySelector('#depClose').onclick = () => ov.remove();
    ov.addEventListener('click', e => { if (e.target === ov) ov.remove() });
    ov.querySelector('#depGo').onclick = () => {
        const v = parseInt(document.getElementById('depInput').value) || 0;
        if (v <= 0) return;
        if (window.GFDeposit) window.GFDeposit(v);
        ov.remove();
    };
}

// кнопка «Пополнить» в шапке
const depBtn = document.querySelector('.deposit');
if (depBtn) depBtn.onclick = openDeposit;
