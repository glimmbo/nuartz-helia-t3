import { initTRPC } from "@trpc/server";
import { experimental_nextAppDirCaller } from "@trpc/server/adapters/next-app-dir";

const t = initTRPC.create();

export const router = t.router;
export const publicProcedure = t.procedure;

// https://trpc.io/docs/client/nextjs/server-actions#setting-up-server-action-procedures
interface Meta {
  span: string;
}

export const serverActionProcedure = t.procedure.experimental_caller(
  experimental_nextAppDirCaller({
    pathExtractor: ({ meta }) => (meta as Meta)?.span ?? "",
  }),
);
