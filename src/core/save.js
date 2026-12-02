// 저장: 지금은 브라우저(localStorage). 계정 저장(서버)을 붙일 때는 remote만 채우면 돼요.
const KEY = 'ashen.save.v1';
export const Save = {
  data: null,
  remote: null,   // { load(): Promise<data|null>, save(data): Promise } — L1 계정 저장에서 연결
  load() {
    try { this.data = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { this.data = null; }
    if (!this.data || this.data.v !== 1) this.data = null;
    return this.data;
  },
  set(data) {
    this.data = { v: 1, ...data };
    clearTimeout(this._t);
    this._t = setTimeout(() => this.flush(), 400);   // 잦은 저장은 모아서
  },
  flush() {
    if (!this.data) return;
    try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch {}
    if (this.remote) this.remote.save(this.data).catch(() => {});
  },
};
addEventListener('beforeunload', () => Save.flush());
