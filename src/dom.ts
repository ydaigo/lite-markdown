// ============================================================================
// DOM 要素の参照
// ============================================================================
// index.html の id はここだけに書く。各モジュールは名前で受け取るため、
// id を変えても直す箇所は 1 つで済む。

// 必須要素を ID で取得する。存在しなければ明示的にエラーにする（無言の null 参照を防ぐ）。
const $ = <T extends HTMLElement>(id: string): T => {
  const el = document.getElementById(id);
  if (!el) throw new Error(`要素 #${id} が見つかりません`);
  return el as T;
};

export const appEl = $<HTMLDivElement>("app");
export const titlebarEl = $<HTMLElement>("titlebar");

// タイトルバー
export const btnSidebar = $<HTMLButtonElement>("btn-sidebar");
export const btnSearch = $<HTMLButtonElement>("btn-search");
export const btnSettings = $<HTMLButtonElement>("btn-settings");
export const btnBack = $<HTMLButtonElement>("btn-back");
export const btnForward = $<HTMLButtonElement>("btn-forward");
export const btnToggle = $<HTMLButtonElement>("btn-toggle");
export const btnTheme = $<HTMLButtonElement>("btn-theme");
// 更新が見つかるまで hidden。表示と操作は updater.ts が持つ。
export const btnUpdate = $<HTMLButtonElement>("btn-update");
export const btnUpdateLabel = $<HTMLSpanElement>("btn-update-label");
export const winMin = $<HTMLButtonElement>("win-min");
export const winMax = $<HTMLButtonElement>("win-max");
export const winClose = $<HTMLButtonElement>("win-close");

// サイドバー
export const wsBtn = $<HTMLButtonElement>("ws-btn");
export const wsNameEl = $<HTMLSpanElement>("ws-name");
export const wsMenuEl = $<HTMLDivElement>("ws-menu");
export const searchBarEl = $<HTMLDivElement>("search-bar");
export const searchInputEl = $<HTMLInputElement>("search-input");
export const btnNew = $<HTMLButtonElement>("btn-new");
export const btnNewLabel = $<HTMLSpanElement>("btn-new-label");
export const listEl = $<HTMLDivElement>("note-list");

// 本文エリア
export const editorAreaEl = $<HTMLElement>("editor-area");
export const editorEl = $<HTMLDivElement>("editor");
export const previewEl = $<HTMLElement>("preview");
export const emptyEl = $<HTMLDivElement>("empty-state");

// プレビュー本文の幅を変えるつまみ
export const pvResizeEl = $<HTMLDivElement>("pv-resize");
export const pvResizeHandle = $<HTMLDivElement>("pv-resize-handle");

// プレビュー内検索バー
export const pvFindEl = $<HTMLDivElement>("pv-find");
export const pvFindInput = $<HTMLInputElement>("pv-find-input");
export const pvFindCount = $<HTMLSpanElement>("pv-find-count");
export const pvFindPrev = $<HTMLButtonElement>("pv-find-prev");
export const pvFindNext = $<HTMLButtonElement>("pv-find-next");
export const pvFindClose = $<HTMLButtonElement>("pv-find-close");

// ============================================================================
// 要素の組み立て
// ============================================================================
// 動的に作る UI（メニュー・設定ダイアログ・一覧）はこの 1 行で作る。
// テキストは textContent で入れるため、パスや文言をそのまま渡してよい。
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
