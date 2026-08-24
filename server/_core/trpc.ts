import { NOT_ADMIN_ERR_MSG, UNAUTHED_ERR_MSG } from '@shared/const';
import { timingSafeEqual } from "crypto";
import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import type { TrpcContext } from "./context";

const t = initTRPC.context<TrpcContext>().create({
  transformer: superjson,
});

export const router = t.router;
export const publicProcedure = t.procedure;

const requireUser = t.middleware(async opts => {
  const { ctx, next } = opts;

  if (!ctx.user) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: UNAUTHED_ERR_MSG });
  }

  return next({
    ctx: {
      ...ctx,
      user: ctx.user,
    },
  });
});

export const protectedProcedure = t.procedure.use(requireUser);

export function isPortableOperatorRequest(req: Pick<TrpcContext["req"], "headers">) {
  const configured = process.env.OPERATOR_ACCESS_TOKEN;
  const received = req.headers["x-wolvcapital-operator-token"];
  const candidate = Array.isArray(received) ? received[0] : received;
  if (!configured || !candidate) return false;
  const configuredBuffer = Buffer.from(configured);
  const candidateBuffer = Buffer.from(candidate);
  return configuredBuffer.length === candidateBuffer.length && timingSafeEqual(configuredBuffer, candidateBuffer);
}

export const operatorProcedure = t.procedure.use(
  t.middleware(async opts => {
    if (opts.ctx.user || isPortableOperatorRequest(opts.ctx.req)) return opts.next({ ctx: opts.ctx });
    throw new TRPCError({ code: "UNAUTHORIZED", message: UNAUTHED_ERR_MSG });
  }),
);

export const adminProcedure = t.procedure.use(
  t.middleware(async opts => {
    const { ctx, next } = opts;

    if (!ctx.user || ctx.user.role !== 'admin') {
      throw new TRPCError({ code: "FORBIDDEN", message: NOT_ADMIN_ERR_MSG });
    }

    return next({
      ctx: {
        ...ctx,
        user: ctx.user,
      },
    });
  }),
);
