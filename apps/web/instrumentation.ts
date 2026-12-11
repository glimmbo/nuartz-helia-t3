import { HeliaWithLibp2p } from "@helia/libp2p";
import { registerLibp2pTRPCServer } from "./server/libp2p-tRPC-stream";
import { appRouter, mirror } from "./server/router";
import { multiaddr } from "@multiformats/multiaddr";
import { Key } from "interface-datastore";

async function displayPairingQR(helia: HeliaWithLibp2p) {
  const { generateQR: generatePairingQR } = await import("./server/qr");

  const addrs = helia.libp2p.getMultiaddrs().map((addr) => addr.toString());

  console.log("\n", { addrs }, "\n");

  const pairingUrl = new URL("https://localhost:3000/register-director");
  pairingUrl.searchParams.append("addr", addrs[0]);

  const pairingQR = await generatePairingQR(pairingUrl.toString());

  // WIP: need to send public key for the QR scanner to use in /api/register-director

  console.log(`\n\n`);
  console.log(pairingUrl.toString());
  // console.log(pairingQR);
  console.log(`\n`);
  console.log(`PeerId: ${helia.libp2p.peerId.toString()}`);
}

export async function register() {
  // Helia uses Node APIs, so skip the edge runtime
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { getServerNode } = await import("./server/server-node");

    const helia = await getServerNode();

    console.log({
      status: helia.status,
      other: await helia.datastore.has(new Key("test")),
    });

    await displayPairingQR(helia);

    registerLibp2pTRPCServer(helia, appRouter);
  }
}
