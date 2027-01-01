// Áp dụng lựa chọn trước lần vẽ đầu, kể cả khi trang đang đợi dữ liệu.
window.sknDisplay = (() => {
  const html = document.documentElement;
  const system = matchMedia('(prefers-color-scheme: dark)');
  const palettes = {
    ink: ['Mực xanh', '#2e3eaa'],
    navy: ['Xanh đêm', '#222f7c'],
    forest: ['Xanh rừng', '#1e4a36'],
    ocean: ['Biển sâu', '#20485c'],
    tet: ['Đỏ Tết', '#a91f37'],
    plum: ['Tím mận', '#301a47'],
    coffee: ['Nâu đất', '#442b1f'],
    slate: ['Than chì', '#202532']
  };
  const options = {
    palette: ['tet', ...Object.keys(palettes).filter(key => key !== 'tet')], mode: ['system', 'light', 'dark'],
    borders: ['medium', 'soft', 'bold'], size: ['medium', 'large'],
    clarity: ['normal', 'clear'], holiday: ['on', 'off'], layout: ['full', 'fit']
  };
  const keys = Object.keys(options);
  const storageKey = key => key === 'mode' ? 'skn.theme' : 'skn.display.' + key;

  function apply(key, value) {
    const choice = options[key].includes(value) ? value : options[key][0];
    html.dataset[key] = choice;
    if (key === 'mode') {
      html.dataset.theme = choice === 'system' ? (system.matches ? 'dark' : 'light') : choice;
    }
    if (key === 'palette') html.style.setProperty('--palette-color', palettes[choice][1]);
  }
  function update(key, value) {
    apply(key, value);
    window.dispatchEvent(new CustomEvent('skn:display', { detail: key }));
  }
  function set(key, value) {
    if (!keys.includes(key) || !options[key].includes(value)) return;
    localStorage.setItem(storageKey(key), value);
    update(key, value);
  }
  for (const key of keys) apply(key, localStorage.getItem(storageKey(key)));
  system.addEventListener('change', () => {
    if (html.dataset.mode === 'system') update('mode', 'system');
  });
  window.addEventListener('storage', e => {
    if (e.storageArea !== localStorage) return;
    for (const key of keys) {
      if (e.key === null || storageKey(key) === e.key) update(key, localStorage.getItem(storageKey(key)));
    }
  });
  return { palettes, set };
})();
