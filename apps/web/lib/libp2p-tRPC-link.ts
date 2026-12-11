import { TRPCLink } from "@trpc/client";
import { observable } from "@trpc/server/observable";
import type { PeerId, Stream } from "@libp2p/interface";
import { HeliaWithLibp2p } from "@helia/libp2p";
import { MyAppRouter } from "@/server/router";
import { Multiaddr } from "@multiformats/multiaddr";
import { lpStream } from "@libp2p/utils";
import { TRPC_PROTOCOL } from "@/server/libp2p-tRPC-stream";

/** Client tRPC connection via libp2p stream */
/** Send commands to node */

const encoder = new TextEncoder();
const decoder = new TextDecoder();

interface StreamLinkOptions {
  node: HeliaWithLibp2p;
  remotePeerId: PeerId | Multiaddr | Multiaddr[];
  protocolId?: string;
}

// WIP:
export function libp2pStreamLink({
  node,
  remotePeerId,
}: StreamLinkOptions): TRPCLink<MyAppRouter> {
  return () => {
    return ({ op }) => {
      switch (op.type) {
        case "query":
          return observable((observer) => {
            const abort = new AbortController();

            console.log(op);

            async () => {
              let stream: Stream;

              try {
                // 1. Dial peer and open a dedicated stream for this RPC call
                stream = await node.libp2p.dialProtocol(
                  remotePeerId,
                  TRPC_PROTOCOL,
                );

                // 2. Send request payload down the stream
                const lp = lpStream(stream);
                await lp.write(encoder.encode(JSON.stringify(op)));
                await stream.close().catch(() => {});

                // 3. Read the response from the stream
                const raw = await lp.read({ signal: abort.signal });
                const res = JSON.parse(decoder.decode(raw.subarray()));

                if (!res.ok) {
                  throw new Error(`${res.error.code}: ${res.error.message}`);
                }

                observer.next({ result: { type: "data", data: res.data } });

                observer.complete();
              } catch (error: any) {
                observer.error(error);
              }

              return () => abort.abort();
            };
          });

        case "mutation":
          throw new Error("Not implemented");

        case "subscription":
          throw new Error("Not implemented");
      }
    };
  };
}

export const customLink: TRPCLink<MyAppRouter> = () => {
  return ({ next, op }) => {
    // each link needs to return an observable which propagates results
    return observable((observer) => {
      console.log("performing operation:", op);

      const unsubscribe = next(op).subscribe({
        next(value) {
          console.log("we received value", value);
          observer.next(value);
        },
        error(err) {
          console.log("we received error", err);
          observer.error(err);
        },
        complete() {
          observer.complete();
        },
      });

      return unsubscribe;
    });
  };
};
