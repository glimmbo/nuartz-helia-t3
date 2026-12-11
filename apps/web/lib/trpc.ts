import { createTRPCContext } from "@trpc/tanstack-react-query";
import type { MyAppRouter } from "@/server/router";

export const { TRPCProvider, useTRPC } = createTRPCContext<MyAppRouter>();
