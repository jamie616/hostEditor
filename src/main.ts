import { HostService, events, type AppState, type Entry, type ParsePreviewItem, type SaveResult } from "./mygo";
import { applyStaticTranslations, getLocale, localizeBackendError, setLocale, t, type Locale } from "./i18n";

const $ = <T extends HTMLElement>(selector: string): T => {
  const el = document.querySelector<T>(selector);
  if (!el) throw new Error(`Missing element: ${selector}`);
  return el;
};

// ---- App UI State ----
let appState: AppState = {
  os: "--",
  arch: "--",
  path: "--",
  canWrite: false,
  customEntries: [],
  systemEntries: [],
  externalEntries: [],
};
let filterMode: "all" | "enabled" | "disabled" = "all";
let searchQuery = "";
let editingId: string | null = null;
let pendingDeleteId: string | null = null;
let deleteConfirmTimer: number | null = null;
let showSystemDrawer = false;
const DUPLICATE_COLOR_COUNT = 6;

let highlightedDuplicateIds = new Set<string>();
let duplicateHighlightTimer: number | null = null;

// ---- Toast Helper ----
function showToast(message: string, type: "info" | "success" | "warn" | "error" = "info") {
  const container = $("#toast-container");
  const toast = document.createElement("div");
  toast.className = `toast ${type === "info" ? "" : type}`;
  toast.textContent = message;
  container.appendChild(toast);
  window.setTimeout(() => {
    toast.remove();
  }, 3200);
}

async function copyText(text: string, label: string) {
  try {
    await navigator.clipboard.writeText(text);
    showToast(t("toastCopied", { label, text }), "success");
  } catch {
    showToast(t("toastCopyFailed"), "error");
  }
}

// ---- Render ----
function render() {
  $("#os-badge").textContent = `${appState.os}/${appState.arch}`;
  $("#path-pill").textContent = appState.path;

  const privBtn = $("#priv-btn");
  const privText = $("#priv-text");
  const readonlyBanner = $("#readonly-banner");
  const errDetail = $("#elevate-err-detail");

  if (appState.canWrite) {
    privBtn.className = "priv-badge priv-writable";
    privBtn.title = t("privWritableTitle");
    privText.textContent = t("privWritable");
    readonlyBanner.classList.add("hidden");
  } else {
    privBtn.className = "priv-badge priv-readonly";
    privBtn.title = t("privReadonlyTitle");
    privText.textContent = t("privReadonly");
    readonlyBanner.classList.remove("hidden");
    errDetail.textContent = appState.elevationError ? `(${appState.elevationError})` : "";
  }

  const custom = appState.customEntries ?? [];
  const system = appState.systemEntries ?? [];
  const external = appState.externalEntries ?? [];
  const enabledCount = custom.filter((e) => e.enabled).length;
  const disabledCount = custom.length - enabledCount;

  $("#count-all").textContent = String(custom.length);
  $("#count-enabled").textContent = String(enabledCount);
  $("#count-disabled").textContent = String(disabledCount);
  $("#count-system").textContent = String(system.length + external.length);

  $("#enable-all-btn").toggleAttribute("disabled", custom.length === 0 || enabledCount === custom.length);
  $("#disable-all-btn").toggleAttribute("disabled", custom.length === 0 || disabledCount === custom.length);

  const q = searchQuery.trim().toLowerCase();
  const filtered = custom.filter((e) => {
    if (filterMode === "enabled" && !e.enabled) return false;
    if (filterMode === "disabled" && e.enabled) return false;
    if (!q) return true;
    return (
      e.ip.toLowerCase().includes(q) ||
      e.domain.toLowerCase().includes(q) ||
      (e.comment && e.comment.toLowerCase().includes(q))
    );
  });

  const listEl = $("#host-list");
  const emptyEl = $("#empty-state");
  listEl.replaceChildren();

  const duplicateColorMap = getDuplicateDomainColorMap(custom);

  if (filtered.length === 0) {
    emptyEl.classList.remove("hidden");
    if (custom.length === 0) {
      $("#empty-title").textContent = t("emptyTitleNoEntries");
      $("#empty-desc").textContent = t("emptyDescNoEntries");
      $("#empty-add-btn").classList.remove("hidden");
    } else {
      $("#empty-title").textContent = t("emptyTitleNoMatch");
      $("#empty-desc").textContent = t("emptyDescNoMatch");
      $("#empty-add-btn").classList.add("hidden");
    }
  } else {
    emptyEl.classList.add("hidden");
    for (const entry of filtered) {
      listEl.appendChild(createHostRow(entry, duplicateColorMap.get(entry.domain.toLowerCase())));
    }
  }

  renderSystemDrawer(system, external);
}

function getDuplicateDomainColorMap(entries: Entry[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const entry of entries) {
    const key = entry.domain.toLowerCase();
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const colorMap = new Map<string, number>();
  let colorIdx = 0;
  for (const entry of entries) {
    const key = entry.domain.toLowerCase();
    if ((counts.get(key) ?? 0) > 1 && !colorMap.has(key)) {
      colorMap.set(key, colorIdx % DUPLICATE_COLOR_COUNT);
      colorIdx++;
    }
  }
  return colorMap;
}

function createHostRow(entry: Entry, dupColorIndex?: number): HTMLElement {
  const isDup = dupColorIndex !== undefined;
  const isJustSaved = isDup && highlightedDuplicateIds.has(entry.id);
  const row = document.createElement("div");
  row.className = `host-row${entry.enabled ? "" : " is-disabled"}${isDup ? ` is-duplicate dup-color-${dupColorIndex}` : ""}${isJustSaved ? " is-just-saved" : ""}`;
  row.dataset.entryId = entry.id;

  // 0. Drag handle
  const dragHandle = document.createElement("button");
  dragHandle.type = "button";
  dragHandle.className = "drag-handle";
  dragHandle.title = t("dragSortTitle");
  dragHandle.setAttribute("aria-label", t("dragSortTitle"));
  dragHandle.innerHTML = `<svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><circle cx="5.5" cy="3.5" r="1.2"/><circle cx="10.5" cy="3.5" r="1.2"/><circle cx="5.5" cy="8" r="1.2"/><circle cx="10.5" cy="8" r="1.2"/><circle cx="5.5" cy="12.5" r="1.2"/><circle cx="10.5" cy="12.5" r="1.2"/></svg>`;
  dragHandle.addEventListener("pointerdown", (e) => startRowDrag(e, entry.id, row));

  // 1. Toggle switch
  const statusCol = document.createElement("div");
  const label = document.createElement("label");
  label.className = "switch";
  label.title = entry.enabled ? t("toggleDisableTitle") : t("toggleEnableTitle");

  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.checked = entry.enabled;
  checkbox.addEventListener("change", async () => {
    checkbox.disabled = true;
    clearDuplicateHighlights();
    await runMutation(() => HostService.toggleEntry(entry.id, checkbox.checked), checkbox.checked ? t("toastEnabled") : t("toastDisabled"));
  });

  const slider = document.createElement("span");
  slider.className = "slider";
  label.append(checkbox, slider);
  statusCol.appendChild(label);

  // 2. IP
  const ipCol = document.createElement("div");
  const ipSpan = document.createElement("span");
  ipSpan.className = "col-ip-val copyable";
  ipSpan.textContent = entry.ip;
  ipSpan.title = t("copyIpTitle");
  ipSpan.addEventListener("click", () => copyText(entry.ip, t("labelIpShort")));
  ipCol.appendChild(ipSpan);

  // 3. Domain
  const domCol = document.createElement("div");
  const domSpan = document.createElement("span");
  domSpan.className = "col-domain-val copyable";
  domSpan.textContent = entry.domain;
  domSpan.title = t("copyDomainTitle");
  domSpan.addEventListener("click", () => copyText(entry.domain, t("labelDomainShort")));
  domCol.appendChild(domSpan);

  if (isDup) {
    const dupBadge = document.createElement("span");
    dupBadge.className = "dup-badge";
    dupBadge.textContent = t("dupBadge");
    domCol.appendChild(dupBadge);
  }

  // 4. Comment
  const commentCol = document.createElement("div");
  commentCol.className = "col-comment";
  if (entry.comment) {
    const chip = document.createElement("span");
    chip.className = "comment-chip";
    chip.textContent = entry.comment;
    chip.title = entry.comment;
    commentCol.appendChild(chip);
  } else {
    const dash = document.createElement("span");
    dash.className = "muted";
    dash.textContent = "—";
    commentCol.appendChild(dash);
  }

  // 5. Actions
  const actionsCol = document.createElement("div");
  actionsCol.className = "col-actions";

  const editBtn = document.createElement("button");
  editBtn.className = "icon-btn";
  editBtn.title = t("editTitle");
  editBtn.innerHTML = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>`;
  editBtn.addEventListener("click", () => openEditModal(entry));

  actionsCol.appendChild(editBtn);

  if (pendingDeleteId === entry.id) {
    const confirmBtn = document.createElement("button");
    confirmBtn.className = "confirm-del-btn";
    confirmBtn.textContent = t("confirmDelete");
    confirmBtn.addEventListener("click", async () => {
      clearPendingDelete();
      clearDuplicateHighlights();
      await runMutation(() => HostService.deleteEntry(entry.id), t("toastDeleted"));
    });
    actionsCol.appendChild(confirmBtn);
  } else {
    const delBtn = document.createElement("button");
    delBtn.className = "icon-btn danger";
    delBtn.title = t("deleteTitle");
    delBtn.innerHTML = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>`;
    delBtn.addEventListener("click", () => {
      pendingDeleteId = entry.id;
      if (deleteConfirmTimer) window.clearTimeout(deleteConfirmTimer);
      deleteConfirmTimer = window.setTimeout(clearPendingDelete, 3000);
      render();
    });
    actionsCol.appendChild(delBtn);
  }

  row.append(dragHandle, statusCol, ipCol, domCol, commentCol, actionsCol);
  return row;
}

function startRowDrag(e: PointerEvent, fromId: string, sourceRow: HTMLElement) {
  if (e.button !== 0) return;
  const rows = Array.from(document.querySelectorAll<HTMLElement>("#host-list .host-row"));
  if (rows.length < 2) return;

  e.preventDefault();
  let targetRow: HTMLElement | null = null;
  let targetId: string | null = null;
  let insertAfter = false;

  document.body.style.cursor = "grabbing";
  document.body.style.userSelect = "none";
  sourceRow.classList.add("is-dragging");

  const clearIndicator = () => {
    if (targetRow) {
      targetRow.classList.remove("drag-over-top", "drag-over-bottom");
    }
  };

  const onPointerMove = (ev: PointerEvent) => {
    clearIndicator();
    targetRow = null;
    targetId = null;

    const firstRow = rows[0];
    const lastRow = rows[rows.length - 1];
    if (!firstRow || !lastRow) return;

    const firstRect = firstRow.getBoundingClientRect();
    const lastRect = lastRow.getBoundingClientRect();

    if (ev.clientY <= firstRect.top) {
      targetRow = firstRow;
      insertAfter = false;
    } else if (ev.clientY >= lastRect.bottom) {
      targetRow = lastRow;
      insertAfter = true;
    } else {
      for (const r of rows) {
        const rect = r.getBoundingClientRect();
        if (ev.clientY >= rect.top && ev.clientY <= rect.bottom) {
          targetRow = r;
          insertAfter = ev.clientY > rect.top + rect.height / 2;
          break;
        }
      }
    }

    if (!targetRow || targetRow === sourceRow) {
      targetRow = null;
      targetId = null;
      return;
    }

    targetId = targetRow.dataset.entryId ?? null;
    targetRow.classList.add(insertAfter ? "drag-over-bottom" : "drag-over-top");
  };

  const cleanup = () => {
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerup", onPointerUp);
    window.removeEventListener("pointercancel", onPointerCancel);
    document.body.style.cursor = "";
    document.body.style.userSelect = "";
    sourceRow.classList.remove("is-dragging");
    clearIndicator();
  };

  const onPointerCancel = () => cleanup();

  const onPointerUp = () => {
    const dropTargetId = targetId;
    const dropAfter = insertAfter;
    cleanup();

    if (!dropTargetId || dropTargetId === fromId) return;

    const entries = [...(appState.customEntries ?? [])];
    const fromIdx = entries.findIndex((item) => item.id === fromId);
    if (fromIdx === -1) return;

    const [moved] = entries.splice(fromIdx, 1);
    if (!moved) return;

    const targetIdx = entries.findIndex((item) => item.id === dropTargetId);
    if (targetIdx === -1) return;

    entries.splice(dropAfter ? targetIdx + 1 : targetIdx, 0, moved);

    const unchanged = entries.every((item, idx) => item.id === appState.customEntries[idx]?.id);
    if (unchanged) return;

    appState = { ...appState, customEntries: entries };
    render();
    void runMutation(
      () => HostService.reorderEntries(entries.map((item) => item.id)),
      t("toastReordered"),
    );
  };

  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp);
  window.addEventListener("pointercancel", onPointerCancel);
}

function clearPendingDelete() {
  pendingDeleteId = null;
  if (deleteConfirmTimer) {
    window.clearTimeout(deleteConfirmTimer);
    deleteConfirmTimer = null;
  }
  render();
}

function clearDuplicateHighlights() {
  if (highlightedDuplicateIds.size === 0) return;
  highlightedDuplicateIds.clear();
  if (duplicateHighlightTimer) {
    window.clearTimeout(duplicateHighlightTimer);
    duplicateHighlightTimer = null;
  }
}

function highlightAndScrollToDuplicates(ids: string[]) {
  clearDuplicateHighlights();
  if (ids.length === 0) return;

  // Ensure the duplicate row is visible by resetting filters and search
  filterMode = "all";
  document.querySelectorAll(".filter-tab").forEach((t) => {
    t.classList.toggle("active", (t as HTMLElement).dataset.filter === "all");
  });
  searchQuery = "";
  $<HTMLInputElement>("#search-input").value = "";
  $("#search-clear").classList.add("hidden");

  highlightedDuplicateIds = new Set(ids);
  render();

  window.requestAnimationFrame(() => {
    const targetId = ids[0];
    if (!targetId) return;
    const firstRow = document.querySelector<HTMLElement>(`.host-row[data-entry-id="${CSS.escape(targetId)}"]`);
    if (firstRow) {
      firstRow.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  });

  duplicateHighlightTimer = window.setTimeout(() => {
    highlightedDuplicateIds.clear();
    render();
  }, 6000);
}

function renderSystemDrawer(systemEntries: Entry[], externalEntries: Entry[]) {
  const drawer = $("#system-drawer");
  const list = $("#system-list");
  if (!showSystemDrawer) {
    drawer.classList.add("hidden");
    return;
  }
  drawer.classList.remove("hidden");
  list.replaceChildren();

  const allProtected = [
    ...externalEntries.map((e) => ({ ...e, tag: t("tagExternal") })),
    ...systemEntries.map((e) => ({ ...e, tag: t("tagSystem") })),
  ];

  if (allProtected.length === 0) {
    const empty = document.createElement("div");
    empty.className = "muted";
    empty.textContent = t("systemDrawerEmpty");
    list.appendChild(empty);
    return;
  }

  for (const s of allProtected) {
    const item = document.createElement("div");
    item.className = "system-item";
    const left = document.createElement("div");
    left.style.display = "flex";
    left.style.alignItems = "center";
    left.style.gap = "8px";
    const ip = document.createElement("code");
    ip.textContent = s.ip;
    const dom = document.createElement("span");
    dom.textContent = s.domain;
    left.append(ip, dom);

    const tag = document.createElement("span");
    tag.className = "badge badge-neutral";
    tag.textContent = s.enabled ? s.tag : `${s.tag} · ${t("tagDisabledSuffix")}`;

    item.append(left, tag);
    list.appendChild(item);
  }
}

// ---- Mutations & Data Loading ----
async function loadState(toastOnSuccess = false) {
  try {
    appState = await HostService.load();
    render();
    if (toastOnSuccess) showToast(t("toastRefreshed"), "success");
  } catch (err) {
    showToast(formatError(err), "error");
  }
}

async function runMutation(fn: () => Promise<AppState>, successMsg: string): Promise<boolean> {
  try {
    appState = await fn();
    render();
    if (successMsg) showToast(successMsg, "success");
    return true;
  } catch (err) {
    showToast(formatError(err), "error");
    await loadState();
    return false;
  }
}

function handleSaveResult(res: SaveResult, successMsg: string, errorEl: HTMLElement): boolean {
  if (res.ok) {
    appState = res.state;
    closeModal();
    if (res.duplicateDomains && res.duplicateDomains.length > 0) {
      const firstDup = res.duplicateDomains[0];
      const msg =
        res.duplicateDomains.length === 1 && firstDup
          ? t("warnDupSingle", { domain: firstDup })
          : t("warnDupBatch", { domains: res.duplicateDomains.join(", ") });
      showToast(msg, "warn");
      if (res.duplicateIds && res.duplicateIds.length > 0) {
        highlightAndScrollToDuplicates(res.duplicateIds);
      } else {
        render();
      }
    } else {
      clearDuplicateHighlights();
      render();
      showToast(successMsg, "success");
    }
    return true;
  }

  if (res.state) {
    appState = res.state;
  }

  const msg = res.error ? localizeBackendError(res.error) : t("toastSaveFailed");
  showToast(msg, "error");
  errorEl.textContent = msg;
  errorEl.classList.remove("hidden");
  return false;
}

async function handleRequestElevation() {
  try {
    appState = await HostService.requestElevation();
    render();
    if (appState.canWrite) {
      showToast(t("toastElevationGranted"), "success");
    }
  } catch (err) {
    showToast(formatError(err), "error");
    await loadState();
  }
}

function formatError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  return localizeBackendError(raw);
}

// ---- Modal Logic ----
function openAddModal() {
  editingId = null;
  $("#modal-title").textContent = t("modalAddTitle");
  $("#modal-tabs").classList.remove("hidden");
  $<HTMLInputElement>("#input-ip").value = "";
  $<HTMLInputElement>("#input-domain").value = "";
  $<HTMLInputElement>("#input-comment").value = "";
  $<HTMLTextAreaElement>("#batch-textarea").value = "";
  $("#single-error").classList.add("hidden");
  $("#batch-error").classList.add("hidden");
  setAddMode("single");
  $("#modal-backdrop").classList.remove("hidden");
  window.setTimeout(() => $<HTMLInputElement>("#input-ip").focus(), 30);
}

function openEditModal(entry: Entry) {
  editingId = entry.id;
  $("#modal-title").textContent = t("modalEditTitle");
  $("#modal-tabs").classList.add("hidden");
  $<HTMLInputElement>("#input-ip").value = entry.ip;
  $<HTMLInputElement>("#input-domain").value = entry.domain;
  $<HTMLInputElement>("#input-comment").value = entry.comment ?? "";
  $("#single-error").classList.add("hidden");
  setAddMode("single");
  $("#modal-backdrop").classList.remove("hidden");
  window.setTimeout(() => $<HTMLInputElement>("#input-ip").focus(), 30);
}

function closeModal() {
  $("#modal-backdrop").classList.add("hidden");
  editingId = null;
}

function setAddMode(mode: "single" | "batch") {
  document.querySelectorAll<HTMLButtonElement>(".modal-tab").forEach((tab) => {
    tab.classList.toggle("active", tab.dataset.mode === mode);
  });
  if (mode === "single") {
    $("#single-form").classList.remove("hidden");
    $("#batch-form").classList.add("hidden");
    window.setTimeout(() => $<HTMLInputElement>("#input-ip").focus(), 20);
  } else {
    $("#single-form").classList.add("hidden");
    $("#batch-form").classList.remove("hidden");
    updateBatchPreview();
    window.setTimeout(() => $<HTMLTextAreaElement>("#batch-textarea").focus(), 20);
  }
}

let batchPreviewTimer: number | null = null;
function scheduleBatchPreview() {
  if (batchPreviewTimer) window.clearTimeout(batchPreviewTimer);
  batchPreviewTimer = window.setTimeout(updateBatchPreview, 120);
}

async function updateBatchPreview() {
  const raw = $<HTMLTextAreaElement>("#batch-textarea").value;
  const listEl = $("#preview-list");
  const summaryEl = $("#preview-summary");
  const submitBtn = $<HTMLButtonElement>("#batch-submit");

  if (!raw.trim()) {
    listEl.replaceChildren();
    summaryEl.textContent = t("previewWaiting");
    submitBtn.disabled = true;
    submitBtn.textContent = t("importRules");
    return;
  }

  try {
    const items: ParsePreviewItem[] = await HostService.parseBatch(raw);
    const existingDomains = new Set((appState.customEntries ?? []).map((e) => e.domain.toLowerCase()));
    const seenInBatch = new Set<string>();

    let validCount = 0;
    let invalidCount = 0;
    let dupCount = 0;

    listEl.replaceChildren();
    for (const item of items) {
      const lowDom = item.domain.toLowerCase();
      const isDup = item.valid && (existingDomains.has(lowDom) || seenInBatch.has(lowDom));
      if (item.valid) {
        seenInBatch.add(lowDom);
        if (isDup) dupCount++;
        else validCount++;
      } else {
        invalidCount++;
      }

      const row = document.createElement("div");
      row.className = `preview-item${!item.valid ? " invalid" : isDup ? " warn" : ""}`;

      const left = document.createElement("div");
      left.className = "preview-mono";
      if (item.valid) {
        left.textContent = `${item.ip} → ${item.domain}${item.comment ? ` (${item.comment})` : ""}`;
      } else {
        left.textContent = t("previewLine", { line: item.line, raw: item.raw });
      }

      const tag = document.createElement("span");
      if (!item.valid) {
        tag.className = "preview-tag err";
        tag.textContent = t("previewInvalid");
      } else if (isDup) {
        tag.className = "preview-tag warn";
        tag.textContent = t("previewDuplicate");
      } else if (!item.enabled) {
        tag.className = "preview-tag disabled";
        tag.textContent = t("previewDisabled");
      } else {
        tag.className = "preview-tag ok";
        tag.textContent = t("previewValid");
      }

      row.append(left, tag);
      listEl.appendChild(row);
    }

    const parts = [t("previewSummaryValid", { count: validCount })];
    if (dupCount > 0) parts.push(t("previewSummaryDup", { count: dupCount }));
    if (invalidCount > 0) parts.push(t("previewSummaryInvalid", { count: invalidCount }));
    summaryEl.textContent = parts.join(" · ");

    const totalValid = validCount + dupCount;
    submitBtn.disabled = totalValid === 0;
    submitBtn.textContent = totalValid > 0 ? t("importRulesCount", { count: totalValid }) : t("importRules");
  } catch (err) {
    summaryEl.textContent = formatError(err);
    submitBtn.disabled = true;
  }
}

// ---- Event Listeners ----
const langSelect = $<HTMLSelectElement>("#lang-select");
langSelect.value = getLocale();
langSelect.addEventListener("change", () => {
  setLocale(langSelect.value as Locale);
  render();
  if (!$("#modal-backdrop").classList.contains("hidden")) {
    $("#modal-title").textContent = editingId ? t("modalEditTitle") : t("modalAddTitle");
    if (!$("#batch-form").classList.contains("hidden")) {
      updateBatchPreview();
    }
  }
});

$("#path-pill").addEventListener("click", () => copyText(appState.path, t("labelPath")));
$("#priv-btn").addEventListener("click", () => {
  if (!appState.canWrite) handleRequestElevation();
});
$("#banner-elevate-btn").addEventListener("click", handleRequestElevation);
$("#refresh-btn").addEventListener("click", () => {
  clearDuplicateHighlights();
  loadState(true);
});
$("#add-btn").addEventListener("click", openAddModal);
$("#empty-add-btn").addEventListener("click", openAddModal);

$("#search-input").addEventListener("input", (e) => {
  searchQuery = (e.target as HTMLInputElement).value;
  $("#search-clear").classList.toggle("hidden", searchQuery.length === 0);
  render();
});

$("#search-clear").addEventListener("click", () => {
  searchQuery = "";
  $<HTMLInputElement>("#search-input").value = "";
  $("#search-clear").classList.add("hidden");
  render();
});

document.querySelectorAll<HTMLButtonElement>(".filter-tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    filterMode = (tab.dataset.filter as typeof filterMode) || "all";
    document.querySelectorAll(".filter-tab").forEach((t) => t.classList.remove("active"));
    tab.classList.add("active");
    render();
  });
});

$("#enable-all-btn").addEventListener("click", () => {
  clearDuplicateHighlights();
  runMutation(() => HostService.toggleAll(true), t("toastEnabledAll"));
});
$("#disable-all-btn").addEventListener("click", () => {
  clearDuplicateHighlights();
  runMutation(() => HostService.toggleAll(false), t("toastDisabledAll"));
});

$("#toggle-system-btn").addEventListener("click", () => {
  showSystemDrawer = !showSystemDrawer;
  renderSystemDrawer(appState.systemEntries ?? [], appState.externalEntries ?? []);
});
$("#close-system-btn").addEventListener("click", () => {
  showSystemDrawer = false;
  renderSystemDrawer(appState.systemEntries ?? [], appState.externalEntries ?? []);
});

// Modal listeners (only explicit close/cancel buttons close the modal)
$("#modal-close").addEventListener("click", closeModal);
$("#single-cancel").addEventListener("click", closeModal);
$("#batch-cancel").addEventListener("click", closeModal);

document.querySelectorAll<HTMLButtonElement>(".modal-tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    const mode = tab.dataset.mode as "single" | "batch";
    if (mode) setAddMode(mode);
  });
});

$("#single-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const ip = $<HTMLInputElement>("#input-ip").value.trim();
  const domain = $<HTMLInputElement>("#input-domain").value.trim();
  const comment = $<HTMLInputElement>("#input-comment").value.trim();
  const errEl = $("#single-error");
  errEl.classList.add("hidden");

  try {
    const res = editingId
      ? await HostService.updateEntry(editingId, ip, domain, comment)
      : await HostService.addSingle(ip, domain, comment);
    handleSaveResult(res, editingId ? t("toastUpdated") : t("toastAdded"), errEl);
  } catch (err) {
    errEl.textContent = formatError(err);
    errEl.classList.remove("hidden");
  }
});

$("#batch-textarea").addEventListener("input", scheduleBatchPreview);

$("#batch-submit").addEventListener("click", async () => {
  const raw = $<HTMLTextAreaElement>("#batch-textarea").value;
  const errEl = $("#batch-error");
  errEl.classList.add("hidden");

  try {
    const res = await HostService.addBatch(raw);
    handleSaveResult(res, t("toastBatchSuccess"), errEl);
  } catch (err) {
    errEl.textContent = formatError(err);
    errEl.classList.remove("hidden");
  }
});

// Keyboard shortcuts
window.addEventListener("keydown", (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    $<HTMLInputElement>("#search-input").focus();
  } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "n") {
    e.preventDefault();
    openAddModal();
  } else if (e.key === "Escape" && !$("#modal-backdrop").classList.contains("hidden")) {
    closeModal();
  }
});

// Subscribe to background state changes (e.g. startup privilege elevation)
events.stateChanged.on((newState) => {
  appState = newState;
  render();
  if (newState.canWrite) {
    showToast(t("toastAdminGranted"), "success");
  }
});

// Initial i18n & load
applyStaticTranslations();
loadState();
