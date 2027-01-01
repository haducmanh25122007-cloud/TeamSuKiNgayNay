// Bảng tùy chỉnh dùng chung cho khách, học sinh, giáo viên và quản trị viên.
import { icon } from './icons.js';

const { palettes, set } = window.sknDisplay;
const display = document.documentElement.dataset;

export function appearanceButton(position) {
  return `<button class="appearance-button appearance-${position}" type="button" popovertarget="appearance-panel"
    aria-haspopup="dialog" aria-controls="appearance-panel" aria-expanded="false"
    title="Cài đặt giao diện" aria-label="Cài đặt giao diện">${icon('palette')}</button>`;
}

function caption(glyph, text) {
  return `<span class="appearance-caption">${icon(glyph)}${text}</span>`;
}

function radio(key, value, label, contents) {
  const id = `display-${key}-${value}`;
  return `<label for="${id}" title="${label}">
    <input id="${id}" name="${key}" type="radio" value="${value}" aria-label="${label}">
    ${contents}
  </label>`;
}

function options(key, title, glyph, choices, compact = false) {
  const controls = choices.map(([value, label, symbol]) =>
    radio(key, value, label, `<span>${icon(symbol)}${label}</span>`)
  ).join('');
  return `<div class="appearance-row${compact ? ' compact' : ''}" role="radiogroup" aria-label="${title}">
    ${caption(glyph, title)}<div class="appearance-segments">${controls}</div>
  </div>`;
}

function panelMarkup() {
  const colors = Object.entries(palettes).map(([value, [name, color]]) =>
    radio('palette', value, name, `<span style="--swatch:${color}">${icon('check')}</span>`)
  ).join('');
  return `<div id="appearance-panel" class="appearance-panel" popover="auto" role="dialog" aria-label="Cài đặt giao diện">
    <div class="appearance-group" role="radiogroup" aria-label="Màu chủ đạo">
      <div class="appearance-line">
        ${caption('palette', 'Màu chủ đạo')}
        <span id="palette-name" aria-live="polite"></span>
        <button class="appearance-close" type="button" aria-label="Đóng cài đặt giao diện"
          popovertarget="appearance-panel" popovertargetaction="hide">${icon('close')}</button>
      </div>
      <div class="appearance-colors">${colors}</div>
    </div>
    <div class="appearance-group">
      ${options('mode', 'Chế độ hiển thị', 'sun', [
        ['light', 'Sáng', 'sun'], ['dark', 'Tối', 'moon'], ['system', 'Hệ thống', 'monitor']
      ])}
    </div>
    <div class="appearance-group appearance-details">
      ${options('borders', 'Độ đậm viền', 'border', [['soft', 'Nhẹ'], ['medium', 'Vừa'], ['bold', 'Đậm']], true)}
      ${options('size', 'Cỡ hiển thị', 'type', [['medium', 'Vừa'], ['large', 'Lớn']], true)}
      ${options('clarity', 'Độ rõ chữ', 'contrast', [['normal', 'Thường'], ['clear', 'Rõ']], true)}
    </div>
    <div class="appearance-group">
      <label class="appearance-line holiday-control" for="display-holiday">
        ${caption('party', 'Giao diện dịp lễ, Tết')}
        <input type="checkbox" role="switch" name="holiday" id="display-holiday">
        <span class="holiday-track" aria-hidden="true"></span>
      </label>
    </div>
    <div class="appearance-group">
      ${options('layout', 'Độ rộng nội dung', 'width', [
        ['full', 'Toàn màn hình', 'wider'], ['fit', 'Vừa khung', 'narrower']
      ])}
    </div>
  </div>`;
}

export function setupAppearance() {
  document.body.insertAdjacentHTML('beforeend', panelMarkup());
  const panel = document.getElementById('appearance-panel');
  const buttons = document.querySelectorAll('.appearance-button');
  const name = document.getElementById('palette-name');
  function sync() {
    name.textContent = palettes[display.palette][0];
    for (const input of panel.querySelectorAll('input')) {
      input.checked = display[input.name] === input.value;
    }
  }
  panel.addEventListener('change', ({ target }) => {
    set(target.name, target.type === 'checkbox' ? (target.checked ? 'on' : 'off') : target.value);
  });
  panel.addEventListener('toggle', e => {
    const open = e.newState === 'open';
    for (const button of buttons) button.setAttribute('aria-expanded', String(open));
    if (open) panel.scrollTop = 0;
  });
  window.addEventListener('skn:display', sync);
  sync();
}
