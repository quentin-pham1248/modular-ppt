import { arrayMove } from '@dnd-kit/sortable';
import { useEffect, useState } from 'react';
import type { BrandKit, LayoutId, Module, Slide, WorkspaceState } from './types/deck';
import {
  loadWorkspaceState,
  parseImportJson,
  saveWorkspaceState,
  serializeWorkspaceJson,
} from './core/storage';
import {
  applyLayoutSwitch,
  cloneSubModuleTree,
  createEmptyModule,
  createId,
  updateNodeById,
} from './core/layoutSwitch';
import { exportDeckToPptx } from './core/pptxExporter';
import { TopBar } from './components/TopBar';
import { SlideSidebar } from './components/SlideSidebar';
import { SlideCanvas } from './components/SlideCanvas';
import { InspectorPanel } from './components/InspectorPanel';
import { BrandKitModal } from './components/BrandKitModal';
import { SlideShowModal } from './components/SlideShowModal';

interface ToastMessage {
  id: number;
  type: 'info' | 'success' | 'error';
  text: string;
}

export default function App() {
  const [workspace, setWorkspace] = useState<WorkspaceState>(() => loadWorkspaceState());
  const activeDeck =
    workspace.decks.find((d) => d.id === workspace.activeDeckId) ?? workspace.decks[0];
  const activeBrandKit: BrandKit =
    workspace.brandKits.find((b) => b.id === activeDeck.brandKitId) ?? workspace.brandKits[0];

  const [activeSlideId, setActiveSlideId] = useState<string>(activeDeck.slides[0]?.id ?? '');
  const activeSlideIndex = Math.max(
    0,
    activeDeck.slides.findIndex((s) => s.id === activeSlideId)
  );
  const activeSlide = activeDeck.slides[activeSlideIndex] ?? activeDeck.slides[0];

  const [selectedModuleId, setSelectedModuleId] = useState<string | null>(
    activeSlide?.modules[0]?.id ?? null
  );
  const [selectedSubModuleId, setSelectedSubModuleId] = useState<string | null>(null);
  const [focusTarget, setFocusTarget] = useState<{
    kind: 'cell' | 'component';
    id: string;
    seq: number;
  } | null>(null);
  const [showBrandKitModal, setShowBrandKitModal] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [showLeftPanel, setShowLeftPanel] = useState(true);
  const [showRightPanel, setShowRightPanel] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  function showToast(text: string, type: ToastMessage['type'] = 'info') {
    const id = Date.now();
    setToast({ id, type, text });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3500);
  }

  // Keep selected module synced when changing slides
  useEffect(() => {
    if (!activeSlide) return;
    if (!activeSlide.modules.some((m) => m.id === selectedModuleId)) {
      setSelectedModuleId(activeSlide.modules[0]?.id ?? null);
    }
  }, [activeSlide, selectedModuleId]);

  // Debounced auto-save to browser localStorage
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const res = saveWorkspaceState(workspace);
      if (!res.ok && res.reason === 'quota') {
        showToast(
          'Browser storage is nearly full. Use smaller images or click "Save" to back up JSON.',
          'error'
        );
      }
    }, 300);
    return () => window.clearTimeout(timer);
  }, [workspace]);

  function updateActiveDeck(updater: (deck: typeof activeDeck) => typeof activeDeck) {
    setWorkspace((prev) => ({
      ...prev,
      decks: prev.decks.map((d) =>
        d.id === activeDeck.id
          ? { ...updater(d), updatedAt: new Date().toISOString() }
          : d
      ),
    }));
  }

  function updateActiveSlide(patch: Partial<Slide>) {
    updateActiveDeck((deck) => ({
      ...deck,
      slides: deck.slides.map((s) => (s.id === activeSlide.id ? { ...s, ...patch } : s)),
    }));
  }

  function handleUpdateModule(moduleId: string, patch: Partial<Module>) {
    updateActiveDeck((deck) => ({
      ...deck,
      slides: deck.slides.map((s) =>
        s.id === activeSlide.id
          ? {
              ...s,
              modules: s.modules.map((m) => (m.id === moduleId ? { ...m, ...patch } : m)),
            }
          : s
      ),
    }));
  }

  function handleSwitchLayout(targetLayoutId: LayoutId) {
    updateActiveDeck((deck) => ({
      ...deck,
      slides: deck.slides.map((s) =>
        s.id === activeSlide.id ? applyLayoutSwitch(s, targetLayoutId) : s
      ),
    }));
  }

  function handleReorderModules(activeId: string, overId: string) {
    const oldIndex = activeSlide.modules.findIndex((m) => m.id === activeId);
    const newIndex = activeSlide.modules.findIndex((m) => m.id === overId);
    if (oldIndex < 0 || newIndex < 0) return;
    updateActiveSlide({ modules: arrayMove(activeSlide.modules, oldIndex, newIndex) });
  }

  function handleReorderSubModules(
    moduleId: string,
    parentId: string,
    activeId: string,
    overId: string
  ) {
    updateActiveDeck((deck) => ({
      ...deck,
      slides: deck.slides.map((s) =>
        s.id === activeSlide.id
          ? {
              ...s,
              modules: s.modules.map((m) => {
                if (m.id !== moduleId) return m;
                return updateNodeById(m, parentId, (parent) => {
                  const list = parent.subModules ?? [];
                  const oldIndex = list.findIndex((sm) => sm.id === activeId);
                  const newIndex = list.findIndex((sm) => sm.id === overId);
                  if (oldIndex < 0 || newIndex < 0 || oldIndex === newIndex) return parent;
                  return {
                    ...parent,
                    subModules: arrayMove(list, oldIndex, newIndex),
                  };
                });
              }),
            }
          : s
      ),
    }));
  }

  function handleAddSlide() {
    const newSlide: Slide = {
      id: createId('slide'),
      kicker: 'NEW SECTION',
      actionTitle: 'Key takeaway for this slide',
      subtitle: '',
      layoutId: 'single',
      source: '',
      modules: [
        {
          ...createEmptyModule(0),
          title: 'Main Content',
          showTitle: false,
        },
      ],
    };
    updateActiveDeck((deck) => ({ ...deck, slides: [...deck.slides, newSlide] }));
    setActiveSlideId(newSlide.id);
    setSelectedModuleId(newSlide.modules[0].id);
    setSelectedSubModuleId(null);
  }

  function handleDuplicateSlide(slideId: string) {
    const source = activeDeck.slides.find((s) => s.id === slideId);
    if (!source) return;
    const copy: Slide = {
      ...structuredClone(source),
      id: createId('slide'),
      modules: source.modules.map((m) => ({
        ...structuredClone(m),
        id: createId('mod'),
        components: m.components.map((c) => ({ ...structuredClone(c), id: createId('cmp') })),
        subModules: m.subModules?.map((sm) => cloneSubModuleTree(sm)),
      })),
    };
    const idx = activeDeck.slides.findIndex((s) => s.id === slideId);
    const nextSlides = [...activeDeck.slides];
    nextSlides.splice(idx + 1, 0, copy);
    updateActiveDeck((deck) => ({ ...deck, slides: nextSlides }));
    setActiveSlideId(copy.id);
    showToast('Slide duplicated.', 'success');
  }

  function handleDeleteSlide(slideId: string) {
    if (activeDeck.slides.length <= 1) return;
    const idx = activeDeck.slides.findIndex((s) => s.id === slideId);
    const nextSlides = activeDeck.slides.filter((s) => s.id !== slideId);
    updateActiveDeck((deck) => ({ ...deck, slides: nextSlides }));
    if (activeSlideId === slideId) {
      setActiveSlideId(nextSlides[Math.max(0, idx - 1)].id);
    }
  }

  function handleReorderSlides(activeId: string, overId: string) {
    const oldIndex = activeDeck.slides.findIndex((s) => s.id === activeId);
    const newIndex = activeDeck.slides.findIndex((s) => s.id === overId);
    if (oldIndex < 0 || newIndex < 0) return;
    updateActiveDeck((deck) => ({
      ...deck,
      slides: arrayMove(deck.slides, oldIndex, newIndex),
    }));
  }

  function handleExportJson() {
    const json = serializeWorkspaceJson(workspace);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `modular-deck-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Workspace saved to JSON.', 'success');
  }

  async function handleImportJson(file: File) {
    const text = await file.text();
    const res = parseImportJson(text, activeBrandKit.id);
    if (!res.ok) {
      showToast(res.error, 'error');
      return;
    }

    if (res.kind === 'workspace') {
      setWorkspace(res.state);
      const nextDeck =
        res.state.decks.find((d) => d.id === res.state.activeDeckId) ?? res.state.decks[0];
      setActiveSlideId(nextDeck.slides[0]?.id ?? '');
      showToast('Workspace restored from JSON.', 'success');
      return;
    }

    if (res.kind === 'deck') {
      const safeBrandKitId = workspace.brandKits.some((bk) => bk.id === res.deck.brandKitId)
        ? res.deck.brandKitId
        : activeBrandKit.id;
      const importedDeck = { ...res.deck, brandKitId: safeBrandKitId };
      setWorkspace((prev) => ({
        ...prev,
        activeDeckId: importedDeck.id,
        decks: [...prev.decks, importedDeck],
      }));
      setActiveSlideId(importedDeck.slides[0]?.id ?? '');
      setSelectedSubModuleId(null);
      showToast(`Imported deck "${importedDeck.title}" (${importedDeck.slides.length} slides).`, 'success');
      return;
    }

    // Single slide import -> append into current deck & select for immediate editing
    updateActiveDeck((deck) => ({
      ...deck,
      slides: [...deck.slides, res.slide],
    }));
    setActiveSlideId(res.slide.id);
    setSelectedModuleId(res.slide.modules[0]?.id ?? null);
    setSelectedSubModuleId(null);
    showToast(`Added slide "${res.slide.actionTitle || 'Untitled'}".`, 'success');
  }

  async function handleExportPptx(scope: 'deck' | 'current-slide') {
    setIsExporting(true);
    try {
      const res = await exportDeckToPptx(activeDeck, activeBrandKit, {
        scope,
        activeSlideId: activeSlide.id,
      });
      showToast(`Exported "${res.fileName}" (${res.slideCount} slide${res.slideCount > 1 ? 's' : ''}).`, 'success');
    } catch {
      showToast('Failed to export PowerPoint. Please check slide data.', 'error');
    } finally {
      setIsExporting(false);
    }
  }

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-slate-100">
      <TopBar
        deckTitle={activeDeck.title}
        brandKits={workspace.brandKits}
        activeBrandKitId={activeBrandKit.id}
        isExporting={isExporting}
        showLeftPanel={showLeftPanel}
        showRightPanel={showRightPanel}
        onToggleLeftPanel={() => setShowLeftPanel((v) => !v)}
        onToggleRightPanel={() => setShowRightPanel((v) => !v)}
        onChangeDeckTitle={(title) => updateActiveDeck((d) => ({ ...d, title }))}
        onChangeBrandKit={(brandKitId) => {
          updateActiveDeck((d) => ({ ...d, brandKitId }));
          showToast('Brand kit applied to deck.', 'info');
        }}
        onOpenBrandKitModal={() => setShowBrandKitModal(true)}
        onExportJson={handleExportJson}
        onImportJson={handleImportJson}
        onPreviewFullScreen={() => setShowPreviewModal(true)}
        onExportPptx={handleExportPptx}
      />

      <main className="flex min-h-0 flex-1 overflow-hidden">
        {showLeftPanel && (
          <SlideSidebar
            slides={activeDeck.slides}
            activeSlideId={activeSlide.id}
            brandKit={activeBrandKit}
            onSelectSlide={setActiveSlideId}
            onAddSlide={handleAddSlide}
            onDuplicateSlide={handleDuplicateSlide}
            onDeleteSlide={handleDeleteSlide}
            onReorderSlides={handleReorderSlides}
          />
        )}

        <section className="flex min-w-0 flex-1 items-center justify-center overflow-auto bg-slate-200/70">
          <SlideCanvas
            slide={activeSlide}
            pageNumber={activeSlideIndex + 1}
            totalPages={activeDeck.slides.length}
            brandKit={activeBrandKit}
            selectedModuleId={selectedModuleId}
            selectedSubModuleId={selectedSubModuleId}
            onSelectModule={(modId) => {
              setSelectedModuleId(modId);
              if (modId) {
                setShowRightPanel(true);
                setFocusTarget((prev) => ({ kind: 'cell', id: modId, seq: (prev?.seq ?? 0) + 1 }));
              }
            }}
            onSelectSubModule={(subId) => {
              setSelectedSubModuleId(subId);
              if (subId) {
                setShowRightPanel(true);
                setFocusTarget((prev) => ({ kind: 'cell', id: subId, seq: (prev?.seq ?? 0) + 1 }));
              }
            }}
            onSelectComponent={(modId, subId, cmpId) => {
              setSelectedModuleId(modId);
              setSelectedSubModuleId(subId);
              setShowRightPanel(true);
              setFocusTarget((prev) => ({
                kind: 'component',
                id: cmpId,
                seq: (prev?.seq ?? 0) + 1,
              }));
            }}
            onReorderModules={handleReorderModules}
            onReorderSubModules={handleReorderSubModules}
          />
        </section>

        {showRightPanel && (
          <InspectorPanel
            slide={activeSlide}
            selectedModuleId={selectedModuleId}
            selectedSubModuleId={selectedSubModuleId}
            onSelectModule={setSelectedModuleId}
            onSelectSubModule={setSelectedSubModuleId}
            onUpdateSlide={updateActiveSlide}
            onSwitchLayout={handleSwitchLayout}
            onUpdateModule={handleUpdateModule}
            onError={(msg) => showToast(msg, 'error')}
            focusTarget={focusTarget}
          />
        )}
      </main>

      {showBrandKitModal && (
        <BrandKitModal
          brandKits={workspace.brandKits}
          activeBrandKitId={activeBrandKit.id}
          onClose={() => setShowBrandKitModal(false)}
          onSaveBrandKits={(nextKits, nextActiveId) => {
            setWorkspace((prev) => ({
              ...prev,
              brandKits: nextKits,
              decks: prev.decks.map((d) =>
                d.id === activeDeck.id
                  ? { ...d, brandKitId: nextActiveId }
                  : nextKits.some((bk) => bk.id === d.brandKitId)
                    ? d
                    : { ...d, brandKitId: nextKits[0].id }
              ),
            }));
            showToast('Brand kit saved and applied.', 'success');
          }}
          onError={(msg) => showToast(msg, 'error')}
        />
      )}

      {showPreviewModal && (
        <SlideShowModal
          slides={activeDeck.slides}
          currentIndex={activeSlideIndex}
          brandKit={activeBrandKit}
          isExporting={isExporting}
          onChangeIndex={(nextIdx) => {
            const target = activeDeck.slides[nextIdx];
            if (target) setActiveSlideId(target.id);
          }}
          onExportPptx={() => handleExportPptx('deck')}
          onClose={() => setShowPreviewModal(false)}
        />
      )}

      {toast && (
        <div
          className={`fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-lg px-4 py-2 text-xs font-medium shadow-lg ${
            toast.type === 'error'
              ? 'bg-red-600 text-white'
              : toast.type === 'success'
                ? 'bg-emerald-700 text-white'
                : 'bg-slate-900 text-white'
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}
