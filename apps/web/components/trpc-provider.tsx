"use client";

import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createTRPCClient,
  httpBatchLink,
  loggerLink,
  splitLink,
} from "@trpc/client";
import { TRPCProvider } from "@/lib/trpc";
import type { MyAppRouter } from "@/server/router";
import { libp2pStreamLink } from "@/lib/libp2p-tRPC-link";
import { useHelia } from "@/hooks/use-helia";
import { peerIdFromString } from "@libp2p/peer-id";

function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // With SSR, we usually want to set some default staleTime
        // above 0 to avoid refetching immediately on the client
        staleTime: 60 * 1000,
      },
    },
  });
}

let browserQueryClient: QueryClient | undefined = undefined;

function getQueryClient() {
  if (typeof window === "undefined") {
    // Server: always make a new query client
    return makeQueryClient();
  } else {
    // Browser: make a new query client if we don't already have one
    // This is very important, so we don't re-make a new client if React
    // suspends during the initial render. This may not be needed if we
    // have a suspense boundary BELOW the creation of the query client
    if (!browserQueryClient) browserQueryClient = makeQueryClient();
    return browserQueryClient;
  }
}

export function TRPCReactProvider({ children }: { children: React.ReactNode }) {
  const helia = useHelia();

  const queryClient = getQueryClient();

  const [trpcClient] = useState(() => {
    const links = [loggerLink(), httpBatchLink({ url: "/api/trpc" })];

    const stringId = localStorage.getItem("scanned_peer_id");

    if (stringId) {
      links.push(
        libp2pStreamLink({
          node: helia,
          remotePeerId: peerIdFromString(stringId),
        }),
      );
    }

    return createTRPCClient<MyAppRouter>({
      links,
    });
  });

  return (
    <QueryClientProvider client={queryClient}>
      <TRPCProvider trpcClient={trpcClient} queryClient={queryClient}>
        {children}
      </TRPCProvider>
    </QueryClientProvider>
  );
}
