// 도움말: 처음 열면 한 번 자동으로 뜨고, ? 버튼이나 H 키로 다시 본다. 열려 있는 동안 게임은 멈춘다.
import { Screens } from '../core/screens.js';
const KEY = 'ashen.helpSeen';
const PC = [
  ['이동', 'W A S D'], ['시점', '마우스 (처음 한 번 화면 클릭)'], ['베기', '마우스 왼쪽 / J'], ['막기', '마우스 오른쪽 / K (타이밍 맞추면 패링)'],
  ['구르기', 'Space'], ['스킬', '1 회전 베기 · 2 돌진 · 3 방어 태세'], ['방패치기', 'E (몹을 기절)'], ['줍기·상자', 'F'], ['가방', 'I (우클릭: 착용, 장비 우클릭: 강화)'], ['이름표', 'Alt'], ['설정', 'O 또는 ⚙'], ['성능 표시', 'F3'],
];
const TOUCH = [
  ['이동', '화면 왼쪽을 누르고 끌기'], ['시점', '화면 오른쪽을 끌기'], ['베기', '베기 버튼 (몹이 가까이 있으면 알아서 그쪽을 봄)'], ['막기', '막기 버튼'],
  ['구르기', '구르기 버튼'], ['스킬', '화면 오른쪽 위의 1·2·3 버튼'], ['방패치기', '방패치기 버튼'], ['줍기·상자', '줍기 버튼'], ['가방', '가방 버튼'],
];
const GOAL = ['붉은 빛줄기가 서 있는 곳이 출구예요. 출구를 지키는 몹들을 쓰러뜨리면 문이 열려요.', '몹과 상자에서 장비가 나와요. 가방에서 입고, 강화로 더 세게 만드세요.', '죽으면 금화의 10%를 잃어요. 강화는 실패하면 내려가거나 사라질 수 있어요.'];
export const HelpPanel = {
  open: false,
  init(isTouch) {
    const el = document.createElement('div'); el.id = 'help'; el.className = 'hidden';
    const rows = (isTouch ? TOUCH : PC).map(([k, v]) => `<div class="hrow"><b>${k}</b><span>${v}</span></div>`).join('');
    el.innerHTML = `<div class="setbox" role="dialog" aria-label="도움말"><div class="invhead"><b>조작법</b><button id="helpClose">닫기</button></div>${rows}
      <div class="hgoal"><b>목표</b>${GOAL.map(t => `<p>${t}</p>`).join('')}</div></div>`;
    document.body.appendChild(el);
    document.getElementById('helpClose').onclick = () => this.toggle(false);
    document.getElementById('helpBtn').onclick = () => this.toggle();
    addEventListener('keydown', e => { if (e.code === 'KeyH') this.toggle(); });
    let seen = false; try { seen = !!localStorage.getItem(KEY); } catch { /* 무시 */ }
    if (!seen) this.toggle(true);
  },
  toggle(force) {
    this.open = force === undefined ? !this.open : force;
    document.getElementById('help').classList.toggle('hidden', !this.open);
    if (this.open) { document.exitPointerLock?.(); Screens.add('help', () => this.toggle(false)); }
    else { Screens.remove('help'); try { localStorage.setItem(KEY, '1'); } catch { /* 무시 */ } }
  },
};
