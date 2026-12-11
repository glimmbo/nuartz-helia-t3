// lib/helia.ts
import { createHelia } from "helia";
import type { HeliaWithLibp2p } from "@helia/libp2p";
import { loadOrCreateSelfKey } from "@libp2p/config";
import { PeerId } from "@libp2p/interface";
import { FsBlockstore } from "blockstore-fs";
import { FsDatastore } from "datastore-fs";
import { noise } from "@chainsafe/libp2p-noise";
import { yamux } from "@chainsafe/libp2p-yamux";
import { tcp } from "@libp2p/tcp";
import { mdns } from "@libp2p/mdns";
import { webSockets } from "@libp2p/websockets";
import { circuitRelayServer } from "@libp2p/circuit-relay-v2";
import { webRTCDirect } from "@libp2p/webrtc";
import { identify } from "@libp2p/identify";
import { keychain } from "@libp2p/keychain";
import { Key } from "interface-datastore";

// Ensure global type safety for TypeScript
interface CustomNodeJSGlobal {
  helia?: HeliaWithLibp2p;
}

declare const globalThis: CustomNodeJSGlobal;

let heliaInstance: HeliaWithLibp2p;

export async function getServerNode(): Promise<HeliaWithLibp2p> {
  // Reuse existing instance in development or production if it exists
  if (globalThis.helia) {
    return globalThis.helia;
  }

  // If no instance exists, create a new one
  if (!heliaInstance) {
    const blockstore = new FsBlockstore("./server/blockstore");
    const datastore = new FsDatastore("./server/datastore");

    // Server PeerId persisted to datastore
    const privateKey = await loadOrCreateSelfKey(datastore);

    const helia = createHelia({
      // WIP: connection, listen addrs, pubsub
      blockstore,
      datastore,
      libp2p: {
        privateKey,
        // Discover the user locally running the nuartz app, or any same-network browser users using it
        // peerDiscovery: [mdns()],
        transports: [webRTCDirect(), tcp(), webSockets()],
        addresses: {
          listen: [
            // 0 = random port assigned
            "/ip4/0.0.0.0/udp/9090/webrtc-direct",
            "/ip4/0.0.0.0/tcp/0", // raw TCP, for non-browser peers
            "/ip4/0.0.0.0/tcp/4000/ws", // WebSocket, for browser peers
          ],
        },
        connectionGater: {
          denyDialMultiaddr: (multiaddr) => {
            return false;
            // Just browser node for now
            return !multiaddr
              .toString()
              .includes("12D3KooWPdc5K5EiJosMnVoYAjobUpDSQiJwFFqrfQqMeomQT2KV");
            // by default we refuse to dial local addresses from the browser since they
            // are usually sent by remote peers broadcasting undialable multiaddrs but
            // here we are explicitly connecting to a local node so do not deny dialing
            // any discovered address
            return false;
          },
        },
        streamMuxers: [yamux()],
        connectionEncrypters: [noise()],
        services: {
          // To serve as WebRTC relay for Agents
          relay: circuitRelayServer(),
          // identity: identify(), // adds randos?
          keychain: keychain(),
        },
      },
    });

    // Must start the node before adding event listeners
    await helia.start();

    // Event Management
    helia.libp2p.addEventListener("peer:connect", (event) => {
      const peerId = event.detail;

      console.log("\npeer:connect:");
      console.log(peerId.toString());
    });

    heliaInstance = helia;

    // Save to globalThis in development to persist across Hot Module Replacements (HMR)
    if (process.env.NODE_ENV !== "production") {
      globalThis.helia = heliaInstance;
    }
  }

  return heliaInstance;
}
