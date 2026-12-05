import { describe, it, expect, beforeEach } from "vitest";
import { NavHistory } from "./nav-history";

const any = (): boolean => true;

describe("NavHistory", () => {
  let h: NavHistory;
  beforeEach(() => {
    h = new NavHistory();
  });

  it("最初は戻る先も進む先も無い", () => {
    expect(h.target("back", any)).toBeNull();
    expect(h.target("forward", any)).toBeNull();
  });

  it("移動すると離れたメモが戻る先になる", () => {
    h.visit("a", "b");
    h.visit("b", "c");
    expect(h.target("back", any)).toBe("b");
  });

  it("from が null や同じメモなら積まない", () => {
    h.visit(null, "a");
    h.visit("a", "a");
    expect(h.target("back", any)).toBeNull();
  });

  it("戻ったあとは進むで元のメモへ行ける", () => {
    h.visit("a", "b");
    h.commit("back", "a", "b");
    expect(h.target("back", any)).toBeNull();
    expect(h.target("forward", any)).toBe("b");
    h.commit("forward", "b", "a");
    expect(h.target("back", any)).toBe("a");
    expect(h.target("forward", any)).toBeNull();
  });

  it("戻ったあとに別のメモへ移ると進む先は消える", () => {
    h.visit("a", "b");
    h.commit("back", "a", "b");
    h.visit("a", "c");
    expect(h.target("forward", any)).toBeNull();
    expect(h.target("back", any)).toBe("a");
  });

  it("開けないメモは飛ばし、commit で飛ばした分も捨てる", () => {
    h.visit("a", "b");
    h.visit("b", "c");
    h.visit("c", "d");
    const ok = (p: string): boolean => p !== "c";
    expect(h.target("back", ok)).toBe("b");
    h.commit("back", "b", "d");
    expect(h.target("back", any)).toBe("a");
    expect(h.target("forward", any)).toBe("d");
  });

  it("commit の前に target が消えていたら何もしない", () => {
    h.visit("a", "b");
    h.forget("a");
    h.commit("back", "a", "b");
    expect(h.target("forward", any)).toBeNull();
  });

  it("空メモを破棄して from が null なら反対側へ積まない", () => {
    h.visit("a", "b");
    h.commit("back", "a", null);
    expect(h.target("forward", any)).toBeNull();
  });

  it("forget で消したメモを挟んで隣り合った同じメモは 1 つにまとめる", () => {
    h.visit("a", "x");
    h.visit("x", "a");
    h.visit("a", "b");
    // 戻るスタック: a, x, a
    h.forget("x");
    h.commit("back", "a", "b");
    expect(h.target("back", any)).toBeNull();
  });

  it("clear で両方とも空になる", () => {
    h.visit("a", "b");
    h.commit("back", "a", "b");
    h.visit("a", "c");
    h.visit("c", "d");
    h.clear();
    expect(h.target("back", any)).toBeNull();
    expect(h.target("forward", any)).toBeNull();
  });

  it("上限を超えたら古いものから捨てる", () => {
    for (let i = 0; i < 150; i++) h.visit(`n${i}`, `n${i + 1}`);
    let count = 0;
    let to = "n150";
    for (let t = h.target("back", any); t; t = h.target("back", any)) {
      h.commit("back", t, to);
      to = t;
      count++;
    }
    expect(count).toBe(100);
    expect(to).toBe("n50");
  });
});
