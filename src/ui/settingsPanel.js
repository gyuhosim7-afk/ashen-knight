// 설정창: 소리 5개, 화면 흔들림, 깜빡임 줄이기, 글자·UI 크기. 열면 게임이 멈춘다.
import { Settings } from '../core/settings.js';
import { Screens } from '../core/screens.js';
import { sfx } from '../core/sfx.js';

const SLIDERS = [['master', '전체 소리'], ['music', '음악'], ['sfx', '효과음'], ['ui', '화면 소리'], ['ambience', '분위기 소리'], ['shake', '화면 흔들림']];
const SCALES = [[1, '100%'], [1.25, '125%'], [1.5, '150%'], [2, '200%']];

export function applyUiScale(v) { document.documentElement.style.setProperty('--uiz', String(v)); }

export const SettingsPanel = {
  open: false,
  init() {
    const el = document.createElement('div'); el.id = 'settings'; el.className = 'hidden';
    el.innerHTML = `<div class="setbox" role="dialog" aria-label="설정"><div class="invhead"><b>설정</b><button id="setClose">닫기 (Esc)</button></div>
      <div id="setRows"></div>
      <label class="setrow"><span>깜빡임 줄이기</span><input type="checkbox" id="setFlash"></label>
      <div class="setrow"><span>글자·화면 크기</span><div id="setScale"></div></div>
      <div class="invhelp">소리와 흔들림은 0~100%예요. 흔들림을 0으로 하면 화면이 전혀 흔들리지 않아요.</div></div>`;
    document.body.appendChild(el);
    const rows = el.querySelector('#setRows');
    for (const [k, name] of SLIDERS) {
      const r = document.createElement('label'); r.className = 'setrow';
      r.innerHTML = `<span>${name}</span><input type="range" min="0" max="100" step="5" data-k="${k}"><output></output>`;
      rows.appendChild(r);
      const inp = r.querySelector('input'), out = r.querySelector('output');
      inp.oninput = () => { Settings.set({ [k]: inp.value / 100 }); out.textContent = inp.value + '%'; if (k !== 'shake') sfx.ui(); };
    }
    $s('setFlash').onchange = e => Settings.set({ reduceFlash: e.target.checked });
    const sc = $s('setScale');
    for (const [v, t] of SCALES) { const b = document.createElement('button'); b.textContent = t; b.dataset.v = v; b.onclick = () => Settings.set({ uiScale: v }); sc.appendChild(b); }
    $s('setClose').onclick = () => this.toggle(false);
    $s('gear').onclick = () => this.toggle();
    const sync = (s) => {
      el.querySelectorAll('input[type=range]').forEach(i => { i.value = Math.round(s[i.dataset.k] * 100); i.nextElementSibling.textContent = i.value + '%'; });
      $s('setFlash').checked = s.reduceFlash;
      sc.querySelectorAll('button').forEach(b => b.classList.toggle('on', Math.abs(b.dataset.v - s.uiScale) < 0.01));
      applyUiScale(s.uiScale);
    };
    Settings.on(sync); sync(Settings.get());
  },
  toggle(force) {
    this.open = force === undefined ? !this.open : force;
    $s('settings').classList.toggle('hidden', !this.open);
    if (this.open) { document.exitPointerLock?.(); Screens.add('settings', () => this.toggle(false)); } else Screens.remove('settings');
    sfx.ui();
  },
};
const $s = id => document.getElementById(id);
