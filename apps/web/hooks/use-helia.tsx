// WIP: test connecting to server node, IDB stores
"use client";

import { createBrowserNode } from "@/lib/browser-node";
import type { HeliaWithLibp2p } from "@helia/libp2p";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

const HeliaContext = createContext<HeliaWithLibp2p | null>(null);

export function HeliaProvider({ children }: { children: ReactNode }) {
  const [helia, setHelia] = useState<HeliaWithLibp2p | null>(null);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    let node: HeliaWithLibp2p | null = null;
    let cancelled = false;

    (async () => {
      try {
        node = await createBrowserNode();
        if (cancelled) {
          await node.stop();
          return;
        }
        setHelia(node);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e : new Error(String(e)));
      }
    })();

    return () => {
      cancelled = true;
      void node?.stop();
    };
  }, []);

  if (error) {
    return <p role="alert">Failed to start Helia: {error.message}</p>;
  }

  if (!helia) {
    return <p role="status">Starting Helia...</p>;
  }

  return (
    <HeliaContext.Provider value={helia}>{children}</HeliaContext.Provider>
  );
}

export function useHelia(): HeliaWithLibp2p {
  const helia = useContext(HeliaContext);
  if (helia === null) {
    throw new Error("useHelia must be used within a HeliaProvider");
  }
  return helia;
}
