// ============================================================================
// メモの移動履歴（戻る / 進む）
// ============================================================================
// ブラウザと同じく「戻る」「進む」の 2 本のスタックで持つ。今開いているメモは
// どちらにも入れない（state.currentPath が持っている）。
// 中身は絶対パスだけで、DOM にもファイルにも触らない。開けるかどうかの判定は
// 呼び出し側が ok として渡す（削除・外部での削除・今開いているメモを飛ばすため）。

export type NavDir = "back" | "forward";

// 行き来しない古い履歴まで抱え続けないよう、片側ずつ上限を設ける。
const MAX_ENTRIES = 100;

export class NavHistory {
  private backStack: string[] = [];
  private forwardStack: string[] = [];

  private stack(dir: NavDir): string[] {
    return dir === "back" ? this.backStack : this.forwardStack;
  }

  // 戻る / 進む以外での移動。離れるメモ from を「戻る」へ積み、「進む」は捨てる。
  // from が null（空メモを破棄した直後やワークスペースを開いた直後）なら何も積まない。
  visit(from: string | null, to: string): void {
    if (from === null || from === to) return;
    pushCapped(this.backStack, from);
    this.forwardStack = [];
  }

  // dir 方向で次に開くメモ。ok を満たさないものは飛ばす（スタックは変えない）。
  target(dir: NavDir, ok: (path: string) => boolean): string | null {
    const s = this.stack(dir);
    for (let i = s.length - 1; i >= 0; i--) if (ok(s[i])) return s[i];
    return null;
  }

  // target で選んだメモを実際に開けたあとに呼ぶ。target より上（飛ばした分）も
  // 一緒に捨て、離れるメモ from を反対側へ積む。開くのを待つ間に target が
  // 消えていた（forget された）ら何もしない。
  commit(dir: NavDir, target: string, from: string | null): void {
    const s = this.stack(dir);
    const i = s.lastIndexOf(target);
    if (i < 0) return;
    s.splice(i);
    if (from !== null && from !== target) {
      pushCapped(this.stack(dir === "back" ? "forward" : "back"), from);
    }
  }

  // 削除したメモを履歴から消す。消した結果、同じメモが隣り合ったら 1 つにまとめる
  // （戻るを押しても同じメモのままになる空振りを作らない）。
  forget(path: string): void {
    this.backStack = dedupeAdjacent(this.backStack.filter((p) => p !== path));
    this.forwardStack = dedupeAdjacent(this.forwardStack.filter((p) => p !== path));
  }

  clear(): void {
    this.backStack = [];
    this.forwardStack = [];
  }
}

function pushCapped(s: string[], path: string): void {
  if (s[s.length - 1] === path) return;
  s.push(path);
  if (s.length > MAX_ENTRIES) s.splice(0, s.length - MAX_ENTRIES);
}

const dedupeAdjacent = (s: string[]): string[] => s.filter((p, i) => p !== s[i - 1]);
