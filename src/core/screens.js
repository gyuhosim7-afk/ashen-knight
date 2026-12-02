// 열린 창 쌓기(화면 라이브러리 없이 쓰는 모듈): Esc는 맨 위 창부터 하나씩 닫는다. 창이 열려 있으면 게임은 멈춘다.
export function makeScreens() {
  const st = [];
  return {
    add(name, close) { const i = st.findIndex(s => s.name === name); if (i >= 0) st.splice(i, 1); st.push({ name, close }); },
    remove(name) { const i = st.findIndex(s => s.name === name); if (i >= 0) st.splice(i, 1); },
    back() { const t = st[st.length - 1]; if (!t) return false; t.close(); return true; },   // 닫을 창이 있었으면 true
    has(name) { return st.some(s => s.name === name); },
    get top() { return st.length ? st[st.length - 1].name : null; },
    get paused() { return st.length > 0; },
    get size() { return st.length; },
  };
}
export const Screens = makeScreens();
