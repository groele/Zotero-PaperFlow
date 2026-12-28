/**
 * ----------------------------------------------------------------------------------
 * ⚡ AUTO-GENERATED BUNDLE BY ESBUILD - DO NOT EDIT DIRECTLY
 * ----------------------------------------------------------------------------------
 * Source authority: `src/` TypeScript modules (100% strictly <= 360 lines).
 * Target runtime: Gecko 153+ / Firefox 140+ (minify: false for Error Console audit)
 * ----------------------------------------------------------------------------------
 */
"use strict";
(() => {
  // src/modules/item-binding.ts
  function libraryNumber(value) {
    if (typeof value !== "number" && !(typeof value === "string" && /^[1-9]\d*$/.test(value))) return null;
    const id = Number(value);
    return Number.isSafeInteger(id) && id > 0 ? id : null;
  }
  function lookupBoundItem(zotero, key, libraryID) {
    if (!key || typeof zotero?.Items?.getByLibraryAndKey !== "function") return null;
    try {
      const explicit = libraryID != null;
      const ids = /* @__PURE__ */ new Set([libraryNumber(explicit ? libraryID : zotero.Libraries?.userLibraryID ?? 1)]);
      if (!explicit) {
        const libraries = zotero.Libraries?.getAll?.();
        if (!Array.isArray(libraries) || !libraries.length) return null;
        for (const library of libraries) {
          ids.add(libraryNumber(library?.libraryID ?? library?.id));
        }
      }
      let result = null;
      for (const id of ids) {
        if (!id) return null;
        const item = zotero.Items.getByLibraryAndKey(id, key);
        if (!item) continue;
        if (result || item.key !== key || libraryNumber(item.libraryID) !== id) return null;
        result = item;
      }
      return result;
    } catch {
      return null;
    }
  }
  function hostZotero() {
    if (typeof Zotero !== "undefined") return Zotero;
    return typeof window !== "undefined" ? window.Zotero : void 0;
  }
  var normalized = (value) => typeof value === "string" ? value.trim().toLowerCase() : "";
  function matchManuscripts(records, item) {
    const z = hostZotero();
    const personal = libraryNumber(z?.Libraries?.userLibraryID ?? 1);
    const id = libraryNumber(item?.libraryID);
    const key = item?.key;
    const exact = [], legacy = [], byDoi = [];
    if (!id || !key) return { matches: [], needsLink: true };
    const doi = normalized(item.doi ?? item.getField?.("DOI"));
    for (const m of records) {
      if (!m || m.zoteroUnbound) continue;
      const scoped = m.zoteroLibraryID != null;
      if (scoped && libraryNumber(m.zoteroLibraryID) !== id) continue;
      if (m.zoteroItemKey === key) (scoped ? exact : legacy).push(m);
      else if (m.zoteroItemKey === void 0 && (scoped || id === personal) && doi && normalized(m.doi) === doi) {
        byDoi.push(m);
      }
    }
    if (exact.length) return { matches: exact, needsLink: false };
    if (legacy.length) {
      const unique = libraryNumber(lookupBoundItem(z, key)?.libraryID) === id;
      return { matches: unique ? legacy : [], needsLink: !unique };
    }
    return { matches: byDoi, needsLink: false };
  }

  // src/modules/ui-utils/lifecycle.ts
  function createFallbackController() {
    let aborted = false;
    let reason;
    const listeners = /* @__PURE__ */ new Set();
    const signal = {
      get aborted() {
        return aborted;
      },
      get reason() {
        return reason;
      },
      addEventListener(type, listener) {
        if (type !== "abort" || typeof listener !== "function") return;
        if (aborted) {
          try {
            listener({ type: "abort" });
          } catch (_) {
          }
          return;
        }
        listeners.add(listener);
      },
      removeEventListener(type, listener) {
        if (type !== "abort") return;
        listeners.delete(listener);
      }
    };
    return {
      signal,
      abort(nextReason) {
        if (aborted) return;
        aborted = true;
        reason = nextReason;
        const snapshot = Array.from(listeners);
        listeners.clear();
        for (const listener of snapshot) {
          try {
            listener({ type: "abort" });
          } catch (_) {
          }
        }
      }
    };
  }
  function isNativeAbortSignal(signal) {
    return typeof AbortSignal !== "undefined" && signal instanceof AbortSignal;
  }
  function createLifecycleScope(parentSignal) {
    const controller = typeof AbortController !== "undefined" ? new AbortController() : createFallbackController();
    const cleanups = /* @__PURE__ */ new Set();
    let localAborted = false;
    const runCleanups = () => {
      const snapshot = Array.from(cleanups);
      cleanups.clear();
      for (const cleanup of snapshot) {
        try {
          cleanup();
        } catch (_) {
        }
      }
    };
    const abort = (reason) => {
      if (localAborted) return;
      localAborted = true;
      try {
        controller.abort(reason);
      } catch (_) {
      }
      runCleanups();
    };
    if (parentSignal) {
      if (parentSignal.aborted) {
        abort(parentSignal.reason);
      } else if (typeof parentSignal.addEventListener === "function") {
        const onParentAbort = () => abort(parentSignal.reason);
        parentSignal.addEventListener("abort", onParentAbort, { once: true });
        cleanups.add(() => {
          try {
            parentSignal.removeEventListener?.("abort", onParentAbort);
          } catch (_) {
          }
        });
      }
    }
    const scope = {
      signal: controller.signal,
      get aborted() {
        return localAborted || Boolean(controller.signal?.aborted);
      },
      abort,
      onAbort(fn) {
        if (typeof fn !== "function") return () => {
        };
        if (scope.aborted) {
          try {
            fn();
          } catch (_) {
          }
          return () => {
          };
        }
        cleanups.add(fn);
        return () => {
          cleanups.delete(fn);
        };
      },
      on(target, type, listener, options) {
        if (!target || typeof target.addEventListener !== "function" || typeof listener !== "function" || scope.aborted) {
          return () => {
          };
        }
        const capture = typeof options === "boolean" ? options : Boolean(options?.capture);
        const baseOpts = typeof options === "boolean" ? { capture: options } : options ? { ...options } : {};
        const listenerOptions = isNativeAbortSignal(controller.signal) ? { ...baseOpts, signal: controller.signal } : typeof options === "boolean" ? options : options || void 0;
        target.addEventListener(type, listener, listenerOptions);
        const detach = () => {
          cleanups.delete(detach);
          if (typeof target.removeEventListener === "function") {
            try {
              target.removeEventListener(type, listener, capture);
            } catch (_) {
            }
          }
        };
        cleanups.add(detach);
        return detach;
      },
      setTimeout(fn, delay = 0) {
        const st = globalThis.setTimeout;
        const ct = globalThis.clearTimeout;
        if (scope.aborted || typeof st !== "function") return 0;
        let timerId = 0;
        const cancel = () => {
          cleanups.delete(cancel);
          if (timerId && typeof ct === "function") {
            ct(timerId);
            timerId = 0;
          }
        };
        cleanups.add(cancel);
        timerId = st(() => {
          cleanups.delete(cancel);
          timerId = 0;
          if (!scope.aborted) fn();
        }, delay);
        return timerId;
      },
      setInterval(fn, delay = 0) {
        const si = globalThis.setInterval;
        const ci = globalThis.clearInterval;
        if (scope.aborted || typeof si !== "function") return 0;
        let timerId = 0;
        const cancel = () => {
          cleanups.delete(cancel);
          if (timerId && typeof ci === "function") {
            ci(timerId);
            timerId = 0;
          }
        };
        cleanups.add(cancel);
        timerId = si(() => {
          if (!scope.aborted) fn();
        }, delay);
        return timerId;
      },
      raf(fn) {
        const req = globalThis.requestAnimationFrame;
        const can = globalThis.cancelAnimationFrame;
        if (scope.aborted) return 0;
        if (typeof req !== "function") {
          return scope.setTimeout(() => fn(Date.now()), 0);
        }
        let rafId = 0;
        const cancel = () => {
          cleanups.delete(cancel);
          if (rafId && typeof can === "function") {
            can(rafId);
            rafId = 0;
          }
        };
        cleanups.add(cancel);
        rafId = req((ts) => {
          cleanups.delete(cancel);
          rafId = 0;
          if (!scope.aborted) fn(ts);
        });
        return rafId;
      },
      child() {
        return createLifecycleScope(controller.signal);
      }
    };
    return scope;
  }

  // src/modules/item-pane.ts
  function isZhHostLocale(host) {
    const hasPrefTracker = typeof Services !== "undefined" && typeof Services?.prefs?.prefHasUserValue === "function";
    if (!hasPrefTracker || Services.prefs.prefHasUserValue("extensions.researchflow.language")) {
      const prefLang = String(host?.getPref?.("language", "") || "").toLowerCase();
      if (prefLang === "en") return false;
      if (prefLang === "zh") return true;
    }
    const loc = String(typeof Zotero !== "undefined" && Zotero.locale || "").toLowerCase();
    return !loc || loc.startsWith("zh");
  }
  function copyToClipboard(text) {
    if (!text) return;
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(text).catch(() => {
        });
        return;
      }
    } catch (_) {
    }
    try {
      const g = typeof globalThis !== "undefined" ? globalThis : {};
      const comp = typeof Components !== "undefined" ? Components : g.Components;
      const classes = typeof Cc !== "undefined" ? Cc : g.Cc || comp?.["classes"];
      const interfaces = typeof Ci !== "undefined" ? Ci : g.Ci || comp?.["interfaces"];
      const clipboard = classes?.["@mozilla.org/widget/clipboardhelper;1"]?.getService(interfaces?.nsIClipboardHelper);
      if (clipboard) clipboard.copyString(text);
    } catch (_) {
    }
  }
  function registerItemPaneSection(host) {
    if (typeof Zotero === "undefined" || typeof Zotero.ItemPaneManager?.registerSection !== "function") return null;
    try {
      const sectionStates = /* @__PURE__ */ new WeakMap();
      const icon = `${host.CHROME_ROOT || "chrome://researchflow/content/"}icons/researchflow.svg`;
      const ADDON_ID = host.addonId || "zotero-paperflow@groele.org";
      const sectionID = Zotero.ItemPaneManager.registerSection({
        paneID: "researchflow-item-pane",
        pluginID: ADDON_ID,
        header: { l10nID: "researchflow-item-pane-header", icon },
        sidenav: { l10nID: "researchflow-item-pane-sidenav", icon },
        onInit: ({ doc, body, item, refresh }) => {
          const document = doc || body?.ownerDocument;
          if (document) {
            host.ensureLocalization?.(document);
          }
          const target = host.getLiteratureItem?.(item) || item;
          const paneScope = createLifecycleScope();
          const state = {
            itemKey: target?.key || null,
            refresh,
            paneScope,
            renderScope: null,
            onDataChanged: () => {
              if (paneScope.aborted) return;
              Promise.resolve(refresh?.()).catch((err) => {
                if (typeof Zotero !== "undefined") Zotero.logError?.("[PaperFlow] ItemPane refresh failed: " + err);
              });
            }
          };
          host.registerDataListener?.(state.onDataChanged);
          sectionStates.set(body, state);
        },
        onDestroy: ({ body }) => {
          const state = sectionStates.get(body);
          state?.renderScope?.abort("pane-destroy");
          state?.paneScope?.abort("pane-destroy");
          if (state?.onDataChanged) {
            host.unregisterDataListener?.(state.onDataChanged);
          }
          sectionStates.delete(body);
        },
        onItemChange: ({ body, item, setEnabled }) => {
          const target = host.getLiteratureItem?.(item) || item;
          const state = sectionStates.get(body);
          if (state) {
            state.renderScope?.abort("item-changed");
            state.itemKey = target?.key || null;
          }
          setEnabled(Boolean(target));
        },
        onRender: async ({ doc, body, item, setSectionSummary }) => {
          if (!body) return;
          const state = sectionStates.get(body);
          if (state?.paneScope?.aborted) return;
          state?.renderScope?.abort("re-render");
          const renderScope = createLifecycleScope(state?.paneScope?.signal);
          if (state) state.renderScope = renderScope;
          const document = doc || body.ownerDocument;
          body.replaceChildren();
          const target = host.getLiteratureItem?.(item) || item;
          if (!target) return;
          const isReadOnly = Boolean(target.deleted || typeof target.isEditable === "function" && !target.isEditable());
          const db = host._cachedData || await host.loadDatabase();
          if (renderScope.aborted) return;
          const { matches: manuscripts, needsLink } = matchManuscripts(db.manuscripts || [], target);
          const zh = isZhHostLocale(host);
          const count = manuscripts.length;
          setSectionSummary?.(count ? zh ? `${count} 个稿件管线` : `${count} pipeline(s)` : "");
          const wrap = document.createElement("div");
          wrap.style.cssText = 'display:flex; flex-direction:column; gap:8px; padding:6px 2px; font-size:12px; font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif; width:100%; box-sizing:border-box;';
          if (count > 0) {
            manuscripts.forEach((m) => {
              const card = document.createElement("div");
              card.style.cssText = "background:var(--fill-secondary, var(--background-secondary, rgba(127,127,127,0.06))); border:1px solid var(--border-primary, var(--border-color, rgba(127,127,127,0.2))); border-radius:6px; padding:8px 10px; display:flex; flex-direction:column; gap:6px; box-sizing:border-box; color:var(--text-primary, inherit);";
              const header = document.createElement("div");
              header.style.cssText = "display:flex; align-items:center; justify-content:space-between; gap:6px;";
              const titleEl = document.createElement("div");
              titleEl.style.cssText = "font-weight:600; font-size:12px; color:#e11d48; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; flex:1;";
              titleEl.textContent = m.title || (zh ? "未命名稿件" : "Untitled Manuscript");
              const statusStyles = {
                planning: { bg: "rgba(6,182,212,0.12)", color: "#0891b2", label: zh ? "规划中" : "Planning", pct: 15 },
                idea: { bg: "rgba(6,182,212,0.12)", color: "#0891b2", label: zh ? "选题中" : "Idea", pct: 15 },
                in_progress: { bg: "rgba(99,102,241,0.12)", color: "#6366f1", label: zh ? "正在进行" : "In Progress", pct: 40 },
                drafting: { bg: "rgba(99,102,241,0.12)", color: "#6366f1", label: zh ? "初稿撰写" : "Drafting", pct: 40 },
                under_review: { bg: "rgba(99,102,241,0.18)", color: "#4f46e5", label: zh ? "同行审稿" : "Under Review", pct: 65 },
                revision: { bg: "rgba(217,119,6,0.12)", color: "#d97706", label: zh ? "修回修订" : "Revision", pct: 80 },
                accepted: { bg: "rgba(5,150,105,0.12)", color: "#059669", label: zh ? "已录用" : "Accepted", pct: 95 },
                published: { bg: "rgba(225,29,72,0.12)", color: "#e11d48", label: zh ? "已发表" : "Published", pct: 100 }
              };
              const st = statusStyles[m.status] || { bg: "rgba(99,102,241,0.12)", color: "#6366f1", label: m.status || (zh ? "撰写中" : "Drafting"), pct: 50 };
              const badge = document.createElement("span");
              badge.style.cssText = `font-size:10px; padding:2px 7px; border-radius:4px; background:${st.bg}; color:${st.color}; font-weight:600; white-space:nowrap;`;
              badge.textContent = st.label;
              header.append(titleEl, badge);
              const progTrack = document.createElement("div");
              progTrack.style.cssText = "width:100%; height:3px; background:var(--fill-tertiary, rgba(127,127,127,0.15)); border-radius:2px; overflow:hidden;";
              const progFill = document.createElement("div");
              progFill.style.cssText = `width:${st.pct}%; height:100%; background:${st.color}; border-radius:2px; transition:width 0.3s ease;`;
              progTrack.appendChild(progFill);
              const meta = document.createElement("div");
              meta.style.cssText = "font-size:11px; color:var(--text-secondary, #64748b); display:flex; justify-content:space-between;";
              meta.textContent = m.targetJournal ? zh ? `目标期刊: ${m.targetJournal}` : `Target: ${m.targetJournal}` : zh ? "自拟稿件管线" : "Manuscript Pipeline";
              const actionRow = document.createElement("div");
              actionRow.style.cssText = "display:flex; gap:6px; justify-content:flex-end; margin-top:4px; flex-wrap:wrap;";
              const btnView = document.createElement("button");
              btnView.style.cssText = "font-size:11px; padding:3px 8px; border-radius:4px; border:1px solid #e11d48; background:transparent; color:#e11d48; cursor:pointer; font-weight:500;";
              btnView.textContent = zh ? "🔍 查看" : "🔍 Open";
              btnView.title = zh ? "在 Zotero PaperFlow 工作台中打开该稿件" : "Open manuscript in Zotero PaperFlow workspace";
              renderScope.on(btnView, "click", () => {
                host.triggerResearchFlowOpen?.(document.defaultView, { view: "view-manuscripts", manuscriptId: m.id });
              });
              actionRow.appendChild(btnView);
              const btnSyncNote = document.createElement("button");
              btnSyncNote.style.cssText = "font-size:11px; padding:3px 8px; border-radius:4px; border:1px solid var(--border-primary, #cbd5e1); background:var(--fill-secondary, rgba(127,127,127,0.08)); color:var(--text-primary, #334155); font-weight:500;";
              const syncLabel = zh ? "📝 同步笔记" : "📝 Sync Note";
              btnSyncNote.textContent = syncLabel;
              if (count > 1) {
                btnSyncNote.disabled = true;
                btnSyncNote.textContent = zh ? "多个稿件关联，请在工作台核对" : "Multiple links. Review in workspace";
              } else if (isReadOnly) {
                btnSyncNote.disabled = true;
                btnSyncNote.style.opacity = "0.5";
                btnSyncNote.style.cursor = "not-allowed";
                btnSyncNote.title = zh ? "条目处于只读库或回收站，不可同步笔记" : "Item is read-only or in trash";
              } else {
                btnSyncNote.style.cursor = "pointer";
                btnSyncNote.title = zh ? "将稿件进展与审稿矩阵同步为文献子笔记" : "Sync manuscript progress & review matrix to child note";
                renderScope.on(btnSyncNote, "click", async () => {
                  btnSyncNote.textContent = zh ? "⏳ 同步中..." : "⏳ Syncing...";
                  const note = await host.syncManuscriptToChildNote?.(target, m);
                  if (renderScope.aborted) return;
                  if (note) {
                    btnSyncNote.textContent = zh ? "✅ 已同步" : "✅ Synced";
                    renderScope.setTimeout(() => {
                      btnSyncNote.textContent = syncLabel;
                    }, 2e3);
                  } else {
                    btnSyncNote.textContent = zh ? "❌ 失败" : "❌ Failed";
                  }
                });
              }
              actionRow.appendChild(btnSyncNote);
              const metaData = host.serializeLiteratureItem?.(target);
              if (metaData?.pdfUri) {
                const btnPdf = document.createElement("button");
                btnPdf.style.cssText = "font-size:11px; padding:3px 8px; border-radius:4px; border:1px solid #059669; background:transparent; color:#059669; cursor:pointer; font-weight:500;";
                btnPdf.textContent = "📖 PDF";
                btnPdf.title = zh ? "在 Zotero PDF 阅读器中打开" : "Open in Zotero PDF reader";
                renderScope.on(btnPdf, "click", () => {
                  host.openPdfAttachment?.(target);
                });
                actionRow.appendChild(btnPdf);
              }
              const synergyBar = document.createElement("div");
              synergyBar.style.cssText = "display:flex; align-items:center; justify-content:space-between; font-size:11px; color:var(--text-secondary, #475569); background:var(--fill-tertiary, rgba(127,127,127,0.08)); padding:4px 6px; border-radius:4px; margin-top:2px;";
              const citeChip = document.createElement("span");
              citeChip.style.cssText = "cursor:pointer; font-family:monospace; background:rgba(37,99,235,0.08); color:#2563eb; padding:1px 5px; border-radius:3px; font-weight:600;";
              citeChip.textContent = `[@${metaData?.citekey || ""}]`;
              citeChip.title = zh ? "点击复制 Citation Key" : "Copy Citation Key";
              renderScope.on(citeChip, "click", () => {
                copyToClipboard(`[@${metaData?.citekey || ""}]`);
                citeChip.textContent = zh ? "✅ 已复制" : "✅ Copied";
                renderScope.setTimeout(() => {
                  citeChip.textContent = `[@${metaData?.citekey || ""}]`;
                }, 1800);
              });
              const annoInfo = document.createElement("span");
              annoInfo.style.cssText = "font-size:10px; color:var(--text-secondary, #64748b);";
              annoInfo.textContent = metaData?.annotationCount > 0 ? zh ? `📑 ${metaData.annotationCount} 条批注` : `📑 ${metaData.annotationCount} annotation(s)` : zh ? "暂无批注" : "No annotations";
              const notesInfo = document.createElement("span");
              notesInfo.style.cssText = "font-size:10px; color:#2563eb;";
              notesInfo.textContent = metaData?.notesCount > 0 ? zh ? `📝 ${metaData.notesCount} 篇笔记` : `📝 ${metaData.notesCount} note(s)` : "";
              synergyBar.append(citeChip, annoInfo);
              if (metaData?.notesCount > 0) synergyBar.appendChild(notesInfo);
              const btnApa = document.createElement("button");
              btnApa.style.cssText = "font-size:11px; padding:3px 8px; border-radius:4px; border:1px solid var(--border-primary, #cbd5e1); background:var(--fill-secondary, rgba(127,127,127,0.08)); color:var(--text-secondary, #475569); cursor:pointer; font-weight:500;";
              const apaLabel = zh ? "📋 引用" : "📋 Cite";
              btnApa.textContent = apaLabel;
              btnApa.title = zh ? "复制标准引用 (APA)" : "Copy APA Citation";
              renderScope.on(btnApa, "click", () => {
                copyToClipboard(metaData?.citationApa || "");
                btnApa.textContent = zh ? "✅ 已复制" : "✅ Copied";
                renderScope.setTimeout(() => {
                  btnApa.textContent = apaLabel;
                }, 1800);
              });
              const btnBib = document.createElement("button");
              btnBib.style.cssText = "font-size:11px; padding:3px 8px; border-radius:4px; border:1px solid var(--border-primary, #cbd5e1); background:var(--fill-secondary, rgba(127,127,127,0.08)); color:var(--text-secondary, #475569); cursor:pointer; font-weight:500;";
              btnBib.textContent = "📋 BibTeX";
              btnBib.title = zh ? "复制 BibTeX 引用条目" : "Copy BibTeX Entry";
              renderScope.on(btnBib, "click", () => {
                copyToClipboard(metaData?.bibtex || "");
                btnBib.textContent = zh ? "✅ 已复制" : "✅ Copied";
                renderScope.setTimeout(() => {
                  btnBib.textContent = "📋 BibTeX";
                }, 1800);
              });
              actionRow.insertBefore(btnBib, actionRow.firstChild);
              actionRow.insertBefore(btnApa, actionRow.firstChild);
              card.append(header, progTrack, meta, synergyBar, actionRow);
              wrap.appendChild(card);
            });
          } else {
            const emptyCard = document.createElement("div");
            emptyCard.style.cssText = "background:var(--fill-secondary, var(--background-secondary, rgba(127,127,127,0.04))); border:1px dashed var(--border-primary, var(--border-color, rgba(127,127,127,0.25))); border-radius:6px; padding:14px; text-align:center; display:flex; flex-direction:column; align-items:center; gap:8px;";
            const emptyText = document.createElement("div");
            emptyText.style.cssText = "font-size:11px; color:var(--text-secondary, #64748b);";
            emptyText.textContent = needsLink ? zh ? "无法确认旧关联所属的文库，请选择「关联现有稿件」重新绑定。" : "Library unclear. Choose Link Existing to reconnect the manuscript." : zh ? "此文献尚未关联论文稿件管线" : "No manuscript pipelines linked to this item";
            const btnRow = document.createElement("div");
            btnRow.style.cssText = "display:flex; gap:8px;";
            const createBtn = document.createElement("button");
            createBtn.style.cssText = "font-size:11px; padding:5px 12px; border-radius:5px; background:linear-gradient(135deg, #e11d48, #be123c); color:#fff; border:1px solid #be123c; font-weight:500;";
            createBtn.textContent = zh ? "➕ 新建稿件管线" : "➕ New Pipeline";
            const linkBtn = document.createElement("button");
            linkBtn.style.cssText = "font-size:11px; padding:5px 12px; border-radius:5px; background:var(--fill-secondary, rgba(127,127,127,0.1)); color:var(--text-primary, #334155); border:1px solid var(--border-primary, #cbd5e1); font-weight:500;";
            linkBtn.textContent = zh ? "🔗 关联现有稿件" : "🔗 Link Existing";
            if (isReadOnly) {
              createBtn.disabled = true;
              createBtn.style.opacity = "0.5";
              createBtn.style.cursor = "not-allowed";
              createBtn.title = zh ? "条目处于只读库或回收站，不可创建稿件管线" : "Item is read-only or in trash";
              linkBtn.disabled = true;
              linkBtn.style.opacity = "0.5";
              linkBtn.style.cursor = "not-allowed";
              linkBtn.title = zh ? "条目处于只读库或回收站，不可关联稿件" : "Item is read-only or in trash";
            } else {
              createBtn.style.cursor = "pointer";
              renderScope.on(createBtn, "click", () => {
                const serialized = host.serializeLiteratureItem?.(target);
                host.triggerResearchFlowOpen?.(document.defaultView, { action: "create_manuscript_from_item", item: serialized });
              });
              linkBtn.style.cursor = "pointer";
              renderScope.on(linkBtn, "click", () => {
                const serialized = host.serializeLiteratureItem?.(target);
                host.triggerResearchFlowOpen?.(document.defaultView, { action: "link_item_to_manuscript", item: serialized });
              });
            }
            btnRow.append(createBtn, linkBtn);
            emptyCard.append(emptyText, btnRow);
            wrap.appendChild(emptyCard);
          }
          body.appendChild(wrap);
        }
      });
      return sectionID;
    } catch (err) {
      if (typeof Zotero !== "undefined") Zotero.logError?.("[PaperFlow] registerItemPaneSection error: " + err);
      return null;
    }
  }
  var RFItemPaneSection = {
    registerItemPaneSection
  };
  if (typeof globalThis !== "undefined") {
    globalThis.RFItemPaneSection = RFItemPaneSection;
  }
  if (typeof window !== "undefined") {
    window.RFItemPaneSection = RFItemPaneSection;
  }
})();
