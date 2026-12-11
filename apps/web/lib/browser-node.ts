import { createHelia } from "helia";
import type { HeliaWithLibp2p } from "@helia/libp2p";
import { loadOrCreateSelfKey } from "@libp2p/config";
import { PeerId } from "@libp2p/interface";
import { IDBBlockstore } from "blockstore-idb";
import { IDBDatastore } from "datastore-idb";
import qrcode from "qrcode";
import { noise } from "@chainsafe/libp2p-noise";
import { yamux } from "@chainsafe/libp2p-yamux";
import { tcp } from "@libp2p/tcp";
import { mdns } from "@libp2p/mdns";
import { webSockets } from "@libp2p/websockets";
import { webRTCDirect } from "@libp2p/webrtc";

function assertWebCryptoAvailable() {
  if (!globalThis.isSecureContext || globalThis.crypto?.subtle == null) {
    throw new Error(
      "Helia requires Web Crypto, which is only available over HTTPS or on localhost. " +
        "Open this page using HTTPS when connecting from another device on the network.",
    );
  }
}

export async function createBrowserNode(): Promise<HeliaWithLibp2p> {
  assertWebCryptoAvailable();

  const blockstore = new IDBBlockstore("/browser_node/blockstore");
  await blockstore.open();

  const datastore = new IDBDatastore("browser_node/datastore");
  await datastore.open();

  // PeerId persisted to datastore
  const privateKey = await loadOrCreateSelfKey(datastore);

  const helia = createHelia({
    // WIP: connection, listen addrs, pubsub
    blockstore,
    datastore,
    libp2p: {
      privateKey,
      peerDiscovery: [],
      transports: [webRTCDirect(), webSockets()],
      addresses: {},
      connectionGater: {
        denyDialMultiaddr: () => {
          // by default we refuse to dial local addresses from the browser since they
          // are usually sent by remote peers broadcasting undialable multiaddrs but
          // here we are explicitly connecting to a local node so do not deny dialing
          // any discovered address
          return false;
        },
      },
      streamMuxers: [yamux()],
      connectionEncrypters: [noise()],
    },
  });

  await helia.start();

  return helia;
}

export async function generatePairingQR(peerId: PeerId) {
  return qrcode.toString(peerId.toString(), { type: "terminal", small: true });
}
