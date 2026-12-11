import { lpStream } from "@libp2p/utils";
import { HeliaWithLibp2p } from "@helia/libp2p";
import { appRouter, MyAppRouter } from "./router";
import { Operation } from "@trpc/client";
import { callTRPCProcedure, TRPCError } from "@trpc/server";
import z from "zod";
import { HeliaProvider } from "@/hooks/use-helia";

/** Server tRPC connection via libp2p stream */
/** Receives commands from registered Director */

export const TRPC_PROTOCOL = "/myapp/trpc/1.0.0";

export function registerLibp2pTRPCServer(
  node: HeliaWithLibp2p,
  router: MyAppRouter,
  protocolId = TRPC_PROTOCOL,
) {
  node.libp2p.handle(protocolId, (stream, connection) => {
    Promise.resolve()
      .then(async () => {
        // read/write in a predetermined order
        const lp = lpStream(stream);

        // read the incoming request
        const req = await lp.read();

        const requestSchema = z.object({
          id: z.union([z.string(), z.number()]),
          type: z.enum(["query", "mutation"]), // WIP: subscriptions tbd
          path: z.string().min(1),
          input: z.unknown().optional(),
        });

        const parsedOperation = requestSchema.safeParse(
          JSON.parse(new TextDecoder().decode(req.subarray())),
        );

        if (!parsedOperation.success) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Invalid RPC request",
          });
        }

        const { id, type, path, input } = parsedOperation.data;

        const data = await callTRPCProcedure({
          router,
          path,
          type,
          getRawInput: async () => input,
          ctx: { peerId: connection.remotePeer.toString() },
          signal: undefined,
          batchIndex: 0,
        });

        await lp.write(
          new TextEncoder().encode(JSON.stringify({ id, ok: true, data })),
        );
      })
      .catch((err) => {
        stream.abort(err);
      });
  });

  console.log("Listening on:\n");
  const addrs = node.libp2p.getMultiaddrs();
  console.log(addrs.map((addr) => addr.toJSON()));
}
