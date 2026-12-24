import { HttpError, handle, parseJson } from "@/lib/api";
import { changeEmail } from "@/lib/change-email";
import { changeSchema } from "@/lib/change-schema";
import { dbChangeLog, type ChangeLog, type NewChange } from "@/lib/db/change-store";
import { memoryLog } from "@/lib/db/idea-store";
import { env } from "@/lib/env";
import { ALL_PER_HOUR, PER_DEVICE_PER_HOUR } from "@/lib/ideas";
import { getMailer } from "@/lib/mailer";

export const maxDuration = 10;

let memory: ChangeLog | undefined;
function changeLog(): ChangeLog {
  if (env().DATABASE_URL) return dbChangeLog;
  return (memory ??= memoryLog<NewChange>());
}

/** Is the change box open? (The page asks before showing the form.) */
export const GET = handle(async () => Response.json({ open: !!env().DATABASE_URL || !!getMailer() }));

/** A player asks for a change to a game: it's logged, then emailed to a grown-up for review. */
export const POST = handle(async (req: Request) => {
  const mailer = getMailer();
  const log = changeLog();
  if (!mailer && !log.saves) throw new HttpError(503, "The change box opens soon!");
  const change = await parseJson(req, changeSchema);
  // Robots fill in the hidden field; pretend it worked and drop it.
  if (change.website) return Response.json({ ok: true }, { status: 201 });

  const hourAgo = new Date(Date.now() - 3_600_000);
  if ((await log.count(hourAgo, change.device)) >= PER_DEVICE_PER_HOUR) throw new HttpError(429, "You've sent lots of changes! Try again in an hour.");
  if ((await log.count(hourAgo)) >= ALL_PER_HOUR) throw new HttpError(429, "The change box is very full right now. Try again later.");

  const id = crypto.randomUUID();
  await log.add({ id, game: change.game, kind: change.kind, picks: change.picks, details: change.details, deviceId: change.device });
  console.log(`[changes] new change ${id} (${change.game}, ${change.kind})`);

  let emailed = false;
  if (mailer) {
    try {
      await mailer.send({ to: env().IDEAS_EMAIL_TO, ...changeEmail(id, change) });
      emailed = true;
      await log.markEmailed(id);
    } catch (err) {
      console.error(`[changes] email for ${id} failed:`, err);
    }
  }
  if (!emailed && !log.saves) throw new HttpError(502, "Sorry, it didn't send. Please try again.");
  return Response.json({ ok: true }, { status: 201 });
});
