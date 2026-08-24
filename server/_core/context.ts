import type { CreateExpressContextOptions } from "@trpc/server/adapters/express";
import { eq } from "drizzle-orm";
import { users, type User } from "../../drizzle/schema";
import { getDb } from "../db";

export type TrpcContext = {
  req: CreateExpressContextOptions["req"];
  res: CreateExpressContextOptions["res"];
  user: User | null;
};

export async function createContext(
  opts: CreateExpressContextOptions
): Promise<TrpcContext> {
  let user: User | null = null;

  const suppliedToken = opts.req.get("x-wolvcapital-operator-token");
  const expectedToken = process.env.OPERATOR_ACCESS_TOKEN;
  if (expectedToken && suppliedToken === expectedToken) {
    const db = await getDb();
    if (db) {
      const openId = "wolvcapital-portable-operator";
      const existing = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
      if (existing[0]) user = existing[0];
      else {
        await db.insert(users).values({ openId, name: "Wolvcapital Operator", loginMethod: "portable-token", role: "admin" });
        user = (await db.select().from(users).where(eq(users.openId, openId)).limit(1))[0] ?? null;
      }
    }
  }

  return {
    req: opts.req,
    res: opts.res,
    user,
  };
}
