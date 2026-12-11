"use client";
import { Button } from "@/components/ui/button";
import { useHelia } from "@/hooks/use-helia";
import { useTRPC } from "@/lib/trpc";
import { multiaddr } from "@multiformats/multiaddr";
import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Peer } from "@libp2p/interface";

/**
 * This will be the page the QR code brings you to, pulling the WebRTC direct multiaddr
 * from the server-node, and
 */

export default function RegisterDirectorPage() {
  const helia = useHelia();
  const trpc = useTRPC();
  const searchParams = useSearchParams();

  async function dialServerNode() {
    const addr = searchParams.get("addr");
    const webrtcDirectAddr = addr?.toString();
    console.log({ webrtcDirectAddr });

    if (webrtcDirectAddr) {
      const address = multiaddr(webrtcDirectAddr);
      const isDialable = await helia.libp2p.isDialable(address);

      console.log({ isDialable });

      if (isDialable) {
        try {
          console.log("Attempting to dial:", address.toString());
          const startTime = Date.now();

          const connection = await helia.libp2p.dial(address, {
            signal: AbortSignal.timeout(5_000),
          });

          console.log("Dial succeeded in", Date.now() - startTime, "ms");
          const addr = connection.remoteAddr.toJSON();
          const serverPeerId = connection.remotePeer.toString();
          console.log({ addr, serverPeerId });
        } catch (error) {
          console.error("Dial failed:", {
            error: error instanceof Error ? error.message : String(error),
            address: address.toString(),
            isDialable,
          });

          throw error;
        }
      }
    }
  }

  const { data: mirror } = useQuery(trpc.mirror.status.queryOptions());
  const { data: has_director, isLoading } = useQuery(
    trpc.director.has_director.queryOptions(),
  );

  if (isLoading) return "Loading...";

  return (
    <div className="px-6 py-8 max-w-6xl mx-auto w-full">
      <h2>My PeerID: {helia.libp2p.peerId.toString()}</h2>

      <pre>{JSON.stringify({ mirror: mirror?.peerId })}</pre>
      <pre>{JSON.stringify({ has_director })}</pre>

      <Button
        onClick={async () => {
          console.log("onClick");
          try {
            if (mirror?.peerId) await dialServerNode();
          } catch (error) {
            console.error(error);
            throw error;
          }
        }}
      >
        Dial Server
      </Button>
    </div>
  );
}
