import { readBodyWithLimit } from '../../../../lib/http-body';
import { z } from 'zod';
import { candidateSession } from '../../../../lib/candidate-session';
import { candidatePool } from '../../../../lib/candidate-db';
import { parseDraft } from '../../../resume/draft-file';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const headers = { 'Cache-Control': 'no-store' };
const reply = (status: number, value: object) => Response.json(value, { status, headers });
const id = z.uuid();
const skill = z.strictObject({
  name: z.string().trim().min(1).max(120),
  category: z.enum(['power', 'work']),
  explanation: z.string().trim().min(1).max(500),
  confirmed: z.literal(true),
});
const save = z.discriminatedUnion('kind', [
  z.strictObject({
    kind: z.literal('resume'),
    id: z.uuid().optional(),
    revision: z.number().int().positive().optional(),
    title: z.string().trim().min(1).max(80),
    draft: z.string().min(1).max(1048576),
  }),
  z.strictObject({ kind: z.literal('skill'), skill }),
  z.strictObject({
    kind: z.literal('skill_update'),
    id: z.uuid(),
    skill,
    expected: z.strictObject({
      name: z.string().max(120),
      category: z.enum(['power', 'work']),
      explanation: z.string().max(500),
    }),
  }),
  z.strictObject({ kind: z.literal('skills'), skills: z.array(skill).min(1).max(30) }),
  z.strictObject({
    kind: z.literal('progress'),
    documentStatus: z.enum(['not_started', 'gathering', 'ready']),
    atsComplete: z.boolean(),
    applicationComplete: z.boolean(),
    interviewComplete: z.boolean(),
    resourcesExplored: z.boolean(),
  }),
]);

async function owner(request: Request) {
  const session = await candidateSession(request.headers);
  return session?.user.id ?? null;
}
function sameOrigin(request: Request) {
  return request.headers.get('origin') === new URL(request.url).origin;
}

export async function GET(request: Request) {
  const userId = await owner(request);
  if (!userId) return reply(401, { error: 'Sign in with a verified account.' });
  try {
    const db = candidatePool();
    const [resumes, skills, progress] = await Promise.all([
      db.query(
        'SELECT id,title,draft,revision,updated_at FROM pondroot_candidate.candidate_resume WHERE user_id=$1 ORDER BY updated_at DESC LIMIT 20',
        [userId]
      ),
      db.query(
        'SELECT id,name,category,explanation FROM pondroot_candidate.candidate_skill WHERE user_id=$1 ORDER BY created_at DESC LIMIT 100',
        [userId]
      ),
      db.query(
        'SELECT document_status,ats_complete,application_complete,interview_complete,resources_explored FROM pondroot_candidate.candidate_progress WHERE user_id=$1',
        [userId]
      ),
    ]);
    return reply(200, {
      resumes: resumes.rows,
      skills: skills.rows,
      progress: progress.rows[0] ?? {
        document_status: 'not_started',
        ats_complete: false,
        application_complete: false,
        interview_complete: false,
        resources_explored: false,
      },
    });
  } catch {
    return reply(503, { error: 'Saved work is temporarily unavailable.' });
  }
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return reply(403, { error: 'Request not allowed.' });
  const userId = await owner(request);
  if (!userId) return reply(401, { error: 'Sign in with a verified account.' });
  if (!request.headers.get('content-type')?.startsWith('application/json'))
    return reply(415, { error: 'Use JSON.' });
  const body = await readBodyWithLimit(request, 1050000);
  if (!body.ok) return reply(413, { error: 'Request too large.' });
  const raw = new TextDecoder().decode(body.bytes);
  if (raw.length > 1050000) return reply(413, { error: 'Saved work is too large.' });
  let parsed;
  try {
    parsed = save.safeParse(JSON.parse(raw));
  } catch {
    return reply(400, { error: 'Check the information and try again.' });
  }
  if (!parsed.success) return reply(400, { error: 'Check the information and try again.' });
  const data = parsed.data;
  try {
    const db = candidatePool();
    if (data.kind === 'resume') {
      try {
        parseDraft(data.draft);
      } catch {
        return reply(400, { error: 'This résumé could not be validated.' });
      }
      if (data.id) {
        if (!data.revision) return reply(400, { error: 'The saved résumé version is missing.' });
        const result = await db.query(
          'UPDATE pondroot_candidate.candidate_resume SET title=$1,draft=$2,revision=revision+1,updated_at=now() WHERE id=$3 AND user_id=$4 AND revision=$5 RETURNING id,revision',
          [data.title, data.draft, data.id, userId, data.revision]
        );
        if (result.rowCount)
          return reply(200, { id: result.rows[0].id, revision: result.rows[0].revision });
        const owned = await db.query(
          'SELECT 1 FROM pondroot_candidate.candidate_resume WHERE id=$1 AND user_id=$2',
          [data.id, userId]
        );
        return reply(owned.rowCount ? 409 : 404, {
          error: owned.rowCount
            ? 'A newer saved version exists. Your current work remains in this tab.'
            : 'Saved résumé not found.',
        });
      }
      const client = await db.connect();
      try {
        await client.query('BEGIN');
        await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [userId]);
        const count = await client.query(
          'SELECT count(*)::int AS count FROM pondroot_candidate.candidate_resume WHERE user_id=$1',
          [userId]
        );
        if (count.rows[0].count >= 20) {
          await client.query('ROLLBACK');
          return reply(409, { error: 'Delete an older saved résumé before adding another.' });
        }
        const result = await client.query(
          'INSERT INTO pondroot_candidate.candidate_resume(id,user_id,title,draft) VALUES($1,$2,$3,$4) RETURNING id,revision',
          [crypto.randomUUID(), userId, data.title, data.draft]
        );
        await client.query('COMMIT');
        return reply(201, { id: result.rows[0].id, revision: result.rows[0].revision });
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
    }
    if (data.kind === 'skill_update') {
      const result = await db.query(
        'UPDATE pondroot_candidate.candidate_skill SET name=$1,category=$2,explanation=$3 WHERE id=$4 AND user_id=$5 AND name=$6 AND category=$7 AND explanation=$8 RETURNING id',
        [
          data.skill.name,
          data.skill.category,
          data.skill.explanation,
          data.id,
          userId,
          data.expected.name,
          data.expected.category,
          data.expected.explanation,
        ]
      );
      return reply(
        result.rowCount ? 200 : 409,
        result.rowCount
          ? { saved: true }
          : { error: 'This skill changed or is no longer available. Reload before editing.' }
      );
    }
    if (data.kind === 'skill' || data.kind === 'skills') {
      const items = data.kind === 'skill' ? [data.skill] : data.skills;
      const client = await db.connect();
      let saved = 0;
      try {
        await client.query('BEGIN');
        await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [userId]);
        const existing = await client.query(
          'SELECT category,lower(name) AS name FROM pondroot_candidate.candidate_skill WHERE user_id=$1',
          [userId]
        );
        const known = new Set(existing.rows.map((row) => `${row.category}:${row.name}`));
        const fresh = items.filter((item) => {
          const key = `${item.category}:${item.name.toLocaleLowerCase()}`;
          if (known.has(key)) return false;
          known.add(key);
          return true;
        });
        if ((existing.rowCount ?? 0) + fresh.length > 100) {
          await client.query('ROLLBACK');
          return reply(409, { error: 'Delete older skills before saving more.' });
        }
        for (const item of fresh) {
          const result = await client.query(
            'INSERT INTO pondroot_candidate.candidate_skill(id,user_id,name,category,explanation) VALUES($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING RETURNING id',
            [crypto.randomUUID(), userId, item.name, item.category, item.explanation]
          );
          saved += result.rowCount ?? 0;
        }
        await client.query('COMMIT');
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
      return reply(saved ? 201 : 200, { saved });
    }
    await db.query(
      `INSERT INTO pondroot_candidate.candidate_progress(user_id,document_status,ats_complete,application_complete,interview_complete,resources_explored,updated_at)
      VALUES($1,$2,$3,$4,$5,$6,now()) ON CONFLICT(user_id) DO UPDATE SET document_status=EXCLUDED.document_status,ats_complete=EXCLUDED.ats_complete,application_complete=EXCLUDED.application_complete,interview_complete=EXCLUDED.interview_complete,resources_explored=EXCLUDED.resources_explored,updated_at=now()`,
      [
        userId,
        data.documentStatus,
        data.atsComplete,
        data.applicationComplete,
        data.interviewComplete,
        data.resourcesExplored,
      ]
    );
    return reply(200, { saved: true });
  } catch {
    return reply(503, { error: 'Could not save right now. Your work is still here.' });
  }
}

export async function DELETE(request: Request) {
  if (!sameOrigin(request)) return reply(403, { error: 'Request not allowed.' });
  const userId = await owner(request);
  if (!userId) return reply(401, { error: 'Sign in with a verified account.' });
  const url = new URL(request.url);
  const kind = url.searchParams.get('kind');
  const itemId = id.safeParse(url.searchParams.get('id'));
  if (!itemId.success || !['resume', 'skill'].includes(kind ?? ''))
    return reply(400, { error: 'Choose saved work to delete.' });
  try {
    const table = kind === 'resume' ? 'candidate_resume' : 'candidate_skill';
    const result = await candidatePool().query(
      `DELETE FROM pondroot_candidate.${table} WHERE id=$1 AND user_id=$2`,
      [itemId.data, userId]
    );
    return reply(result.rowCount ? 200 : 404, { deleted: Boolean(result.rowCount) });
  } catch {
    return reply(503, { error: 'Could not delete right now.' });
  }
}
