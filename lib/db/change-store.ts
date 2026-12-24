import "server-only";
import { and, eq, gt, sql } from "drizzle-orm";
import type { IdeaLog } from "./idea-store";
import { db } from "./index";
import { gameChanges, type GameChange } from "./schema";

export type NewChange = Omit<GameChange, "emailed" | "createdAt">;

/** Where change requests are logged; works like the idea log. */
export type ChangeLog = Omit<IdeaLog, "add"> & { add(row: NewChange): Promise<void> };

export const dbChangeLog: ChangeLog = {
  saves: true,
  async add(row) {
    await db().insert(gameChanges).values(row);
  },
  async markEmailed(id) {
    await db().update(gameChanges).set({ emailed: true }).where(eq(gameChanges.id, id));
  },
  async count(since, device) {
    const recent = gt(gameChanges.createdAt, since);
    const [row] = await db()
      .select({ n: sql<number>`count(*)::int` })
      .from(gameChanges)
      .where(device ? and(recent, eq(gameChanges.deviceId, device)) : recent);
    return row?.n ?? 0;
  },
};
