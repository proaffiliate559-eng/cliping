"use client";
// Demo data layer. Swap this provider for Supabase queries + RPCs in production.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { DB, Role, User } from "./types";
import { DEMO_IDS, seed } from "./seed";
import { EngineError } from "./engine";

const KEY = "clipkaro-db-v1";
const ROLE_KEY = "clipkaro-role";

interface Ctx {
  db: DB;
  me: User;
  role: Role;
  setRole: (r: Role) => void;
  /** Run an engine action. Returns an error message or null. */
  act: (fn: (db: DB) => DB) => string | null;
  reset: () => void;
  toast: (msg: string) => void;
}

const StoreCtx = createContext<Ctx | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<DB | null>(null);
  const [role, setRoleState] = useState<Role>("clipper");
  const [toasts, setToasts] = useState<{ id: number; msg: string }[]>([]);

  useEffect(() => {
    let loaded: DB | null = null;
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) loaded = JSON.parse(raw);
      const r = localStorage.getItem(ROLE_KEY) as Role | null;
      if (r) setRoleState(r);
    } catch {}
    setDb(loaded ?? seed());
  }, []);

  useEffect(() => {
    if (!db) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(db));
    } catch {}
  }, [db]);

  const toast = useCallback((msg: string) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, msg }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200);
  }, []);

  const setRole = useCallback((r: Role) => {
    setRoleState(r);
    try {
      localStorage.setItem(ROLE_KEY, r);
    } catch {}
  }, []);

  const act = useCallback(
    (fn: (db: DB) => DB) => {
      if (!db) return "Loading…";
      try {
        setDb(fn(db));
        return null;
      } catch (e) {
        if (e instanceof EngineError) return e.message;
        throw e;
      }
    },
    [db],
  );

  const reset = useCallback(() => {
    setDb(seed());
    toast("Demo data reset ho gaya");
  }, [toast]);

  const value = useMemo(() => {
    if (!db) return null;
    const me = db.users.find((u) => u.id === DEMO_IDS[role])!;
    return { db, me, role, setRole, act, reset, toast };
  }, [db, role, setRole, act, reset, toast]);

  return (
    <StoreCtx.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed bottom-4 left-1/2 z-[100] flex w-[min(92vw,420px)] -translate-x-1/2 flex-col gap-2">
        {toasts.map((t) => (
          <div key={t.id} className="animate-in rounded-xl border border-line bg-surface-2 px-4 py-3 text-sm shadow-2xl">
            {t.msg}
          </div>
        ))}
      </div>
    </StoreCtx.Provider>
  );
}

/** Returns null while localStorage is loading (first client render). */
export function useStoreMaybe() {
  return useContext(StoreCtx);
}

export function useStore() {
  const s = useContext(StoreCtx);
  if (!s) throw new Error("Store not ready");
  return s;
}
