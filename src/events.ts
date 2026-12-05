import { appWindow } from "./app-window";
import {
  btnBack,
  btnForward,
  btnNew,
  btnSearch,
  btnSettings,
  btnSidebar,
  btnTheme,
  btnToggle,
  searchInputEl,
  titlebarEl,
  winClose,
  winMax,
  winMin,
  wsBtn,
} from "./dom";
import { state, notify, subscribe } from "./store";
import { newNote, openNoteByName, navigate, canNavigate } from "./notes";
import { setNoteLinkHandler } from "./preview";
import { flushSave, scheduleSave } from "./autosave";
import { setMode, toggleMode, toggleSearch, toggleSidebar } from "./view-modes";
import { toggleTheme } from "./theme";
import { toggleWsMenu } from "./workspace-menu";
import {
  setDocChangeHandler,
  setImagePasteHandler,
  openEditorSearch,
  openEditorReplace,
} from "./editor";
import { insertPastedImage } from "./images";
import { toggleSettings, closeSettings, settingsOpen } from "./settings";
import { closeContextMenu } from "./context-menu";
import { closeDiagramZoom, diagramZoomOpen } from "./diagram-zoom";
import { closePreviewSearch, openPreviewSearch, previewSearchOpen } from "./preview-search";

// ============================================================================
// イベント配線
// ============================================================================

// エディタ由来のイベントに処理を接続（循環参照回避のためここで配線）。
setDocChangeHandler(scheduleSave);
setImagePasteHandler(insertPastedImage);
setNoteLinkHandler(openNoteByName);

btnNew.addEventListener("click", () => void newNote());
wsBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  toggleWsMenu();
});
btnSidebar.addEventListener("click", () => toggleSidebar());
btnSearch.addEventListener("click", () => toggleSearch());
btnSettings.addEventListener("click", () => {
  closeContextMenu();
  toggleSettings();
});
btnToggle.addEventListener("click", () => toggleMode());
btnBack.addEventListener("click", () => void navigate("back"));
btnForward.addEventListener("click", () => void navigate("forward"));
// メモの切り替え・削除・一覧の更新はどれも notify を通るので、そのたびに押せるかを見直す。
subscribe(() => {
  btnBack.disabled = !canNavigate("back");
  btnForward.disabled = !canNavigate("forward");
});
btnTheme.addEventListener("click", () => toggleTheme());

// ウィンドウ操作（自作タイトルバー）
winMin.addEventListener("click", () => void appWindow.minimize());
winMax.addEventListener("click", () => void appWindow.toggleMaximize());
winClose.addEventListener("click", () => void appWindow.close());

// タイトルバーの空き領域をダブルクリックで最大化トグル
titlebarEl.addEventListener("dblclick", (e) => {
  const t = e.target as HTMLElement;
  if (t.closest("button")) return; // ボタン上は無視
  void appWindow.toggleMaximize();
});

// 検索入力
searchInputEl.addEventListener("input", () => {
  state.searchQuery = searchInputEl.value.trim().toLowerCase();
  notify();
});
searchInputEl.addEventListener("keydown", (e) => {
  if (e.key === "Escape") toggleSearch(false);
});

// メニュー外クリックで閉じる
document.addEventListener("click", () => toggleWsMenu(false));

// Ctrl / Cmd と組み合わせるショートカット（一覧は shortcuts.ts、ここは動作）。
const MOD_KEYS: Record<string, (e: KeyboardEvent) => void> = {
  n: () => void newNote(),
  b: () => toggleSidebar(),
  s: () => void flushSave(),
  e: () => toggleMode(),
  h: () => openFindInEditor(true),
  f: (e) => {
    // Shift 付きはメモ一覧の絞り込み。付いていなければ、いま見ている側で探す
    // （プレビューならプレビュー内検索、エディタならエディタ内検索）。
    // メモを開いていなければ一覧の絞り込みへ落とす。
    if (e.shiftKey || !openFindInCurrentView()) toggleSearch(true);
  },
};

// キーボードショートカット
window.addEventListener("keydown", (e) => {
  // 図のズーム表示が開いていれば Esc で閉じる。後から開いた方が手前にあるので
  // 設定ダイアログより先に判定する。
  if (e.key === "Escape" && diagramZoomOpen()) {
    closeDiagramZoom();
    return;
  }
  // 設定ダイアログが開いていれば Esc で閉じる。
  if (e.key === "Escape" && settingsOpen()) {
    closeSettings();
    return;
  }
  // プレビュー内検索は入力欄自身でも Esc を見ているが、本文をクリックして
  // フォーカスが外れた後でも閉じられるようにここでも受ける。
  if (e.key === "Escape" && previewSearchOpen()) {
    closePreviewSearch();
    return;
  }
  // 入力中でなければ「?」で設定ダイアログを開閉。
  if (e.key === "?" && !isTypingTarget(e.target)) {
    e.preventDefault();
    closeContextMenu();
    toggleSettings();
    return;
  }
  if (!e.ctrlKey && !e.metaKey) return;
  const run = MOD_KEYS[e.key.toLowerCase()];
  if (!run) return;
  e.preventDefault();
  run(e);
});

// いま見ている側で検索を開く。メモを開いていないときは false を返す。
// プレビュー内検索が使えない環境（CSS Custom Highlight API 非対応）では、
// 従来どおり編集モードへ戻してエディタ内検索を開く。
function openFindInCurrentView(): boolean {
  if (!state.currentPath) return false;
  if (state.mode === "preview" && openPreviewSearch()) return true;
  return openFindInEditor(false);
}

// エディタ内の検索パネルを開く。withReplace で置換の行を出すか決める。
// プレビュー中は編集モードへ戻す。メモを開いていないときは何もせず false を返す。
function openFindInEditor(withReplace: boolean): boolean {
  if (!state.currentPath) return false;
  if (state.mode === "preview") setMode("edit");
  if (withReplace) openEditorReplace();
  else openEditorSearch();
  return true;
}

// 入力欄やエディタ（contenteditable）、設定ダイアログの選択欄に
// フォーカスがあるかを判定する。
function isTypingTarget(t: EventTarget | null): boolean {
  const el = t as HTMLElement | null;
  if (!el) return false;
  if (el.isContentEditable) return true;
  return el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT";
}

// フォーカスが外れたら保存（安全策）
window.addEventListener("blur", () => void flushSave());
// 閉じる前に保存を完了させる。保存失敗でウィンドウが閉じなくならないよう握りつぶす。
appWindow.onCloseRequested(async () => {
  try {
    await flushSave();
  } catch {
    /* 保存に失敗しても閉じる処理は続行 */
  }
});
