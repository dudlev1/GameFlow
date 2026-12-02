/* SKINUP — загрузка каталога скинов CS2 через CDN с запасными источниками */
(function () {
    var SOURCES = [
        'https://cdn.jsdelivr.net/gh/ByMykel/CSGO-API@main/public/api/en/skins.json',
        'https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/en/skins.json',
        'https://raw.githack.com/ByMykel/CSGO-API/main/public/api/en/skins.json'
    ];

    var PRICES = {
        '#b0c3d9': 50, '#5e98d9': 100, '#4b69ff': 250, '#8847ff': 500,
        '#d32ce6': 1500, '#eb4b4b': 5000, '#e4ae39': 10000
    };

    window.GameSkins = window.GameSkins || {};
    var DB = (window.SKINS_DB = window.SKINS_DB || []);

    function priceOf(color) {
        var c = (color || '#b0c3d9').toLowerCase();
        return PRICES[c] || 250;
    }

    function fill(data) {
        DB.length = 0;
        data.forEach(function (s, idx) {
            if (!s.image) return;
            var color = (s.rarity && s.rarity.color) ? s.rarity.color : '#b0c3d9';
            DB.push({
                id: idx,
                name: s.name,
                price: priceOf(color),
                rc: color,
                img: s.image,
                kn: (s.category === 'Knife' || s.category === 'Gloves' || /^★/.test(s.name))
            });
        });
        DB.sort(function (a, b) { return b.price - a.price; });
        if (typeof window.GameSkins.onReady === 'function') window.GameSkins.onReady();
    }

    function tryLoad(i) {
        if (i >= SOURCES.length) {
            console.warn('Каталог скинов не загрузился — все источники недоступны');
            return;
        }
        fetch(SOURCES[i] + '?v=' + Date.now())
            .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
            .then(fill)
            .catch(function () { tryLoad(i + 1); });
    }

    tryLoad(0);
})();
