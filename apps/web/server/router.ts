import { z } from "zod";
import { publicProcedure, router } from "./trpc";
import { getServerNode } from "./server-node";
import { Key } from "interface-datastore";
import { createBrowserNode } from "@/lib/browser-node";

/** These routes will send helia.mfs, remote-pinning CIDs
 * for all Agents in Agency and re-providing to IPFS */
export const mirror = router({
  status: publicProcedure.query(async () => {
    const helia = await getServerNode();

    const peers = helia.libp2p.getPeers();
    const peerCIDs = peers.map((peer) => peer.toString());

    const peerId = helia.libp2p.peerId.toString();

    return { status: helia.status, peerCIDs, peerId };
  }),
  // WIP:
  // pin: publicProcedure.mutation(({input }:{input: }) => {}),
});

/** Director node (local browser, http only), Invite Agency */
const director = router({
  has_director: publicProcedure.query(async () => {
    const helia = await getServerNode();

    return helia.datastore.has(new Key("director"));
  }),

  register_director: publicProcedure
    .input(z.object({ browserPeerId: z.string() }).strict())
    .query(({ input: { browserPeerId } }) => {
      console.log({ browserPeerId });

      return { registered: false };
    }),
  // manage Agents
  // view node logs
  // etc
});

// WIP: needs to be called directly in React, this is server context

/** Intel CRUD, Join/Leave Agency */
// const agent = router({
//   // - Take md+media inputs from Agent, post to IPFS.
//   // - Broadcast status, location, audio, video
// });

/** Generic helia actions to perform on self */
// const browser_node = router({
//   action: publicProcedure.query(async () => {
//     try {
//       const helia = await createBrowserNode();
//       await helia.start();

//       return helia.status;
//     } catch (error) {
//       console.error(error);
//       return "ERROR";
//     }
//   }),
// });

export const appRouter = router({
  mirror,
  director,
});

export type MyAppRouter = typeof appRouter;
