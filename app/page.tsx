"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CakeCanvas } from "@/components/CakeCanvas";
import { InspectorPanel } from "@/components/InspectorPanel";
import { Toast } from "@/components/Toast";
import { TopBar } from "@/components/TopBar";
import { createStick, defaultCakeState } from "@/lib/defaultState";
import { decodeFromHash, encodeToHash } from "@/lib/stateCodec";
import { CakeState, Stick, SyncMode } from "@/lib/types";

const MAX_STICKS = 30;
const HISTORY_LIMIT = 150;

type ApplyOptions = {
  history?: boolean;
  sync?: SyncMode;
};

export default function Home() {
  const [state, setState] = useState<CakeState>(() => defaultCakeState());
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [warning, setWarning] = useState<string | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const latestStateRef = useRef(state);

  const undoStackRef = useRef<CakeState[]>([]);
  const redoStackRef = useRef<CakeState[]>([]);
  const dragStartSnapshotRef = useRef<CakeState | null>(null);
  const debounceRef = useRef<number | null>(null);
  const syncTokenRef = useRef(0);
  const pendingSyncModeRef = useRef<SyncMode>("immediate");
  const skipNextSyncRef = useRef(false);
  const mountedRef = useRef(false);

  const clearDebounce = () => {
    if (debounceRef.current) {
      window.clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }
  };

  const commitUrl = useCallback(async (nextState: CakeState) => {
    const token = ++syncTokenRef.current;
    const hash = await encodeToHash(nextState);
    if (token !== syncTokenRef.current) return;
    if (window.location.hash === hash) return;
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}${window.location.search}${hash}`,
    );
  }, []);

  const syncUrl = useCallback(
    (nextState: CakeState, mode: SyncMode) => {
      if (mode === "immediate") {
        clearDebounce();
        void commitUrl(nextState);
        return;
      }

      clearDebounce();
      debounceRef.current = window.setTimeout(() => {
        void commitUrl(nextState);
      }, 200);
    },
    [commitUrl],
  );

  const applyState = useCallback(
    (
      updater: (previous: CakeState) => CakeState,
      options: ApplyOptions = {},
    ) => {
      const { history = true, sync = "immediate" } = options;
      setState((previous) => {
        const next = updater(previous);
        if (next === previous) return previous;

        if (history) {
          undoStackRef.current.push(previous);
          if (undoStackRef.current.length > HISTORY_LIMIT) {
            undoStackRef.current.shift();
          }
          redoStackRef.current = [];
        }

        pendingSyncModeRef.current = sync;
        return next;
      });
    },
    [],
  );

  useEffect(() => {
    latestStateRef.current = state;
  }, [state]);

  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      return;
    }

    if (skipNextSyncRef.current) {
      skipNextSyncRef.current = false;
      return;
    }

    const mode = pendingSyncModeRef.current;
    pendingSyncModeRef.current = "immediate";
    syncUrl(state, mode);
  }, [state, syncUrl]);

  useEffect(() => {
    const onMedia = () => {
      setIsMobile(window.matchMedia("(max-width: 960px)").matches);
    };
    onMedia();
    const query = window.matchMedia("(max-width: 960px)");
    const legacyQuery = query as MediaQueryList & {
      addListener?: (listener: (event: MediaQueryListEvent) => void) => void;
      removeListener?: (listener: (event: MediaQueryListEvent) => void) => void;
    };
    if ("addEventListener" in query) {
      query.addEventListener("change", onMedia);
      return () => query.removeEventListener("change", onMedia);
    }
    legacyQuery.addListener?.(onMedia);
    return () => legacyQuery.removeListener?.(onMedia);
  }, []);

  useEffect(() => {
    const loadFromHash = async () => {
      const decoded = await decodeFromHash(window.location.hash);
      if (decoded) {
        skipNextSyncRef.current = true;
        setState(decoded);
        setWarning(null);
        return;
      }

      if (window.location.hash.includes("s=")) {
        const fresh = defaultCakeState();
        skipNextSyncRef.current = true;
        setState(fresh);
        setWarning("This link looks broken. Starting a fresh cake.");
        setToast("Starting a fresh cake");
        void commitUrl(fresh);
      }
    };

    void loadFromHash();

    const handleHashChange = () => {
      void loadFromHash();
    };

    window.addEventListener("hashchange", handleHashChange);
    return () => {
      window.removeEventListener("hashchange", handleHashChange);
      clearDebounce();
    };
  }, [commitUrl]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      const inputFocused =
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable;

      if (event.key === "Escape") {
        setSelectedId(null);
      }

      if (
        (event.key === "Backspace" || event.key === "Delete") &&
        selectedId &&
        !inputFocused
      ) {
        event.preventDefault();
        applyState(
          (previous) => ({
            ...previous,
            sticks: previous.sticks.filter((stick) => stick.id !== selectedId),
          }),
          { sync: "immediate" },
        );
        setSelectedId(null);
        setToast("Stick removed");
      }

      const mod = event.metaKey || event.ctrlKey;
      if (!mod) return;

      if (event.key.toLowerCase() === "z" && !event.shiftKey) {
        event.preventDefault();
        setState((previous) => {
          const snapshot = undoStackRef.current.pop();
          if (!snapshot) return previous;
          redoStackRef.current.push(previous);
          pendingSyncModeRef.current = "immediate";
          return snapshot;
        });
        setSelectedId(null);
      }

      if (
        (event.key.toLowerCase() === "z" && event.shiftKey) ||
        event.key.toLowerCase() === "y"
      ) {
        event.preventDefault();
        setState((previous) => {
          const snapshot = redoStackRef.current.pop();
          if (!snapshot) return previous;
          undoStackRef.current.push(previous);
          pendingSyncModeRef.current = "immediate";
          return snapshot;
        });
        setSelectedId(null);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [applyState, selectedId]);

  const selectedStick = useMemo(
    () => state.sticks.find((stick) => stick.id === selectedId) ?? null,
    [state.sticks, selectedId],
  );

  const addStick = () => {
    const stick = createStick({
      x: 0.5 + (Math.random() - 0.5) * 0.2,
      y: 0.5 + (Math.random() - 0.5) * 0.2,
      rot: (Math.random() - 0.5) * 10,
    });

    let added = false;
    applyState(
      (previous) => {
        if (previous.sticks.length >= MAX_STICKS) {
          return previous;
        }
        added = true;
        return {
          ...previous,
          sticks: [...previous.sticks, stick],
        };
      },
      { sync: "immediate" },
    );
    if (!added) {
      setToast("Max 30 sticks reached");
      return;
    }
    setSelectedId(stick.id);
    setToast("Stick added");
  };

  const updateSelectedStick = (patch: Partial<Stick>) => {
    if (!selectedId) return;

    const softUpdate = patch.text !== undefined || patch.rot !== undefined;

    applyState(
      (previous) => ({
        ...previous,
        sticks: previous.sticks.map((stick) =>
          stick.id === selectedId
            ? {
                ...stick,
                ...patch,
                text:
                  patch.text !== undefined
                    ? patch.text.slice(0, 60)
                    : stick.text,
              }
            : stick,
        ),
      }),
      {
        history: !softUpdate,
        sync: softUpdate ? "debounced" : "immediate",
      },
    );
  };

  const duplicateSelected = () => {
    if (!selectedStick) return;

    const copy = createStick({
      ...selectedStick,
      id: undefined,
      x: Math.min(1, selectedStick.x + 0.04),
      y: Math.min(1, selectedStick.y + 0.04),
      createdAt: Date.now(),
    });

    let added = false;
    applyState(
      (previous) => {
        if (previous.sticks.length >= MAX_STICKS) {
          return previous;
        }
        added = true;
        return {
          ...previous,
          sticks: [...previous.sticks, copy],
        };
      },
      { sync: "immediate" },
    );
    if (!added) {
      setToast("Max 30 sticks reached");
      return;
    }
    setSelectedId(copy.id);
  };

  const deleteSelected = () => {
    if (!selectedId) return;
    applyState(
      (previous) => ({
        ...previous,
        sticks: previous.sticks.filter((stick) => stick.id !== selectedId),
      }),
      { sync: "immediate" },
    );
    setSelectedId(null);
    setToast("Stick removed");
  };

  const moveStick = (id: string, x: number, y: number) => {
    applyState(
      (previous) => ({
        ...previous,
        sticks: previous.sticks.map((stick) =>
          stick.id === id
            ? {
                ...stick,
                x,
                y,
              }
            : stick,
        ),
      }),
      { history: false, sync: "debounced" },
    );
  };

  const onDragStart = () => {
    if (!dragStartSnapshotRef.current) {
      dragStartSnapshotRef.current = state;
    }
  };

  const onDragEnd = (id: string, x: number, y: number) => {
    const snapshot = dragStartSnapshotRef.current;
    dragStartSnapshotRef.current = null;
    const source = latestStateRef.current;
    const startStick = snapshot?.sticks.find((stick) => stick.id === id);
    const moved =
      !!startStick &&
      (Math.abs(startStick.x - x) > 0.0001 || Math.abs(startStick.y - y) > 0.0001);

    if (snapshot && moved) {
      undoStackRef.current.push(snapshot);
      if (undoStackRef.current.length > HISTORY_LIMIT) {
        undoStackRef.current.shift();
      }
      redoStackRef.current = [];
    }

    applyState(
      (previous) => {
        let changed = false;
        const sticks = previous.sticks.map((stick) => {
          if (stick.id !== id) return stick;
          if (stick.x === x && stick.y === y) return stick;
          changed = true;
          return {
            ...stick,
            x,
            y,
          };
        });

        return changed ? { ...previous, sticks } : previous;
      },
      { history: false, sync: "immediate" },
    );

    if (!snapshot) {
      syncUrl(source, "immediate");
    }
  };

  const commitTextEdits = () => {
    clearDebounce();
    window.setTimeout(() => {
      void commitUrl(latestStateRef.current);
    }, 0);
  };

  const onCopy = async () => {
    try {
      const hash = await encodeToHash(latestStateRef.current);
      if (window.location.hash !== hash) {
        window.history.replaceState(
          null,
          "",
          `${window.location.pathname}${window.location.search}${hash}`,
        );
      }
      const url = `${window.location.origin}${window.location.pathname}${window.location.search}${hash}`;
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setToast("Link copied");
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setToast("Copy failed");
    }
  };

  return (
    <div className="app-shell">
      <TopBar
        copied={copied}
        onCopy={onCopy}
        onAddStick={addStick}
        theme={state.cake.theme}
        onThemeChange={(theme) => {
          applyState(
            (previous) => ({
              ...previous,
              cake: {
                ...previous.cake,
                theme,
              },
            }),
            { sync: "immediate" },
          );
        }}
      />

      <main className="main-layout">
        <section className="cake-card">
          {warning ? <div className="warning-banner">{warning}</div> : null}
          <CakeCanvas
            sticks={state.sticks}
            selectedId={selectedId}
            theme={state.cake.theme}
            frosting={state.cake.frosting}
            sprinkles={state.cake.sprinkles}
            onSelect={setSelectedId}
            onMoveStick={moveStick}
            onDragStart={onDragStart}
            onDragEnd={onDragEnd}
          />
        </section>

        <div className="desktop-panel">
          <InspectorPanel
            stick={selectedStick}
            mobile={false}
            onClose={() => setSelectedId(null)}
            onDelete={deleteSelected}
            onDuplicate={duplicateSelected}
            onUpdate={updateSelectedStick}
            onCommitText={commitTextEdits}
          />
        </div>
      </main>

      {isMobile && selectedStick ? (
        <>
          <button
            className="sheet-overlay"
            onClick={() => setSelectedId(null)}
            aria-label="Close editor"
          />
          <InspectorPanel
            stick={selectedStick}
            mobile
            onClose={() => setSelectedId(null)}
            onDelete={deleteSelected}
            onDuplicate={duplicateSelected}
            onUpdate={updateSelectedStick}
            onCommitText={commitTextEdits}
          />
        </>
      ) : null}

      <Toast message={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
