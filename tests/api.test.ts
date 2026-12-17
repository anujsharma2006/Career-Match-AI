import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import type { Server } from 'node:http';

process.env.AIC_NO_LISTEN = '1';

let server: Server;
let baseUrl = '';
const createdSkillIds: number[] = [];
const createdDocIds: number[] = [];
let studentCookie = '';
let priyaCookie = '';
let institutionCookie = '';

async function demoLogin(role: 'student' | 'academician' | 'industry' | 'institution') {
  const res = await fetch(`${baseUrl}/api/auth/demo`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ role }),
  });
  assert.equal(res.status, 200);
  const rawCookie = res.headers.get('set-cookie');
  assert.ok(rawCookie, 'Expected session cookie');
  return { cookie: rawCookie.split(';')[0], body: (await res.json()) as { user: { id: number; role: string } } };
}

before(async () => {
  const { app } = await import('../server/index.ts');
  await new Promise<void>((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      if (addr && typeof addr === 'object') {
        baseUrl = `http://127.0.0.1:${addr.port}`;
      }
      resolve();
    });
  });

  studentCookie = (await demoLogin('student')).cookie;
  institutionCookie = (await demoLogin('institution')).cookie;

  const pRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'priya@aic.edu', password: 'Demo@2026' }),
  });
  assert.equal(pRes.status, 200);
  priyaCookie = pRes.headers.get('set-cookie')!.split(';')[0];
});

after(async () => {
  for (const sid of createdSkillIds) {
    await fetch(`${baseUrl}/api/skills/${sid}`, {
      method: 'DELETE',
      headers: { Cookie: studentCookie },
    }).catch(() => {});
  }
  for (const did of createdDocIds) {
    await fetch(`${baseUrl}/api/documents/${did}`, {
      method: 'DELETE',
      headers: { Cookie: studentCookie },
    }).catch(() => {});
  }
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

test('health endpoint returns ok=true', async () => {
  const res = await fetch(`${baseUrl}/api/health`);
  assert.equal(res.status, 200);
  const data = (await res.json()) as { ok: boolean; service: string };
  assert.equal(data.ok, true);
  assert.equal(data.service, 'career-match-ai');
});

test('unauthenticated access to protected endpoints returns 401', async () => {
  const res = await fetch(`${baseUrl}/api/skills`);
  assert.equal(res.status, 401);
});

test('student cannot access institution-only verification queue (403)', async () => {
  const res = await fetch(`${baseUrl}/api/skills/verification-queue`, {
    headers: { Cookie: studentCookie },
  });
  assert.equal(res.status, 403);
});

test('profile validation rejects out-of-range CGPA and updates valid profile', async () => {
  const bad = await fetch(`${baseUrl}/api/profile`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: studentCookie },
    body: JSON.stringify({ cgpa: 12.5 }),
  });
  assert.equal(bad.status, 400);

  const good = await fetch(`${baseUrl}/api/profile`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: studentCookie },
    body: JSON.stringify({ degree: 'B.Tech' }),
  });
  assert.equal(good.status, 200);
  const data = (await good.json()) as { user: { profile_completion: number } };
  assert.ok(data.user.profile_completion >= 50);
});

test('my skills CRUD enforces Self-declared creation, per-skill quiz verification, and ownership isolation', async () => {
  const createRes = await fetch(`${baseUrl}/api/skills`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: studentCookie },
    body: JSON.stringify({
      name: 'Rust Integration Test',
      category: 'Programming Languages',
      proficiency_level: 'Intermediate',
      verification_status: 'Certificate verified', // Must be ignored server-side
    }),
  });
  assert.equal(createRes.status, 201);
  const created = (await createRes.json()) as { skill: { id: number; verification_status: string } };
  createdSkillIds.push(created.skill.id);
  assert.equal(created.skill.verification_status, 'Self-declared');

  // Cross-student delete must fail
  const hijack = await fetch(`${baseUrl}/api/skills/${created.skill.id}`, {
    method: 'DELETE',
    headers: { Cookie: priyaCookie },
  });
  assert.equal(hijack.status, 404);

  // Per-skill quiz verification
  const quizRes = await fetch(`${baseUrl}/api/skills/${created.skill.id}/quiz`, {
    headers: { Cookie: studentCookie },
  });
  assert.equal(quizRes.status, 200);
  const quizData = (await quizRes.json()) as { questions: Array<{ id: string }> };
  assert.equal(quizData.questions.length, 3);

  const verifyRes = await fetch(`${baseUrl}/api/skills/${created.skill.id}/verify-quiz`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: studentCookie },
    body: JSON.stringify({ answers: { q1: 1, q2: 2, q3: 1 } }),
  });
  assert.equal(verifyRes.status, 200);
  const verified = (await verifyRes.json()) as { passed: boolean; skill: { verification_status: string } };
  assert.equal(verified.passed, true);
  assert.equal(verified.skill.verification_status, 'Assessment verified');
});

test('upload filter rejects unsafe extensions and resume extraction detects skills', async () => {
  const badFd = new FormData();
  badFd.append('file', new Blob(['#!/bin/sh'], { type: 'application/x-sh' }), 'script.sh');
  badFd.append('doc_type', 'resume');
  const badRes = await fetch(`${baseUrl}/api/documents`, {
    method: 'POST',
    headers: { Cookie: studentCookie },
    body: badFd,
  });
  assert.equal(badRes.status, 400);

  const goodFd = new FormData();
  goodFd.append(
    'file',
    new Blob(['Experience with TypeScript, Python, Docker, Kubernetes, and MongoDB.'], { type: 'text/plain' }),
    'resume_test.txt'
  );
  goodFd.append('doc_type', 'resume');
  goodFd.append('title', 'Test Resume');
  const goodRes = await fetch(`${baseUrl}/api/documents`, {
    method: 'POST',
    headers: { Cookie: studentCookie },
    body: goodFd,
  });
  assert.equal(goodRes.status, 201);
  const { id: docId } = (await goodRes.json()) as { id: number };
  createdDocIds.push(docId);

  const extractRes = await fetch(`${baseUrl}/api/documents/${docId}/extract-skills`, {
    method: 'POST',
    headers: { Cookie: studentCookie },
  });
  assert.equal(extractRes.status, 200);
  const extracted = (await extractRes.json()) as { detectedSkills: Array<{ name: string }> };
  const names = extracted.detectedSkills.map((s) => s.name);
  assert.ok(names.includes('Python'));
  assert.ok(names.includes('Docker'));
  assert.ok(names.includes('MongoDB'));
});

test('certificate review workflow upgrades Pending review to Certificate verified', async () => {
  const skRes = await fetch(`${baseUrl}/api/skills`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: studentCookie },
    body: JSON.stringify({ name: 'Terraform Test', category: 'Cloud Computing', proficiency_level: 'Beginner' }),
  });
  const { skill } = (await skRes.json()) as { skill: { id: number } };
  createdSkillIds.push(skill.id);

  const fd = new FormData();
  fd.append('file', new Blob(['HashiCorp Cert'], { type: 'text/plain' }), 'tf_cert.txt');
  fd.append('title', 'Terraform Associate');
  const sub = await fetch(`${baseUrl}/api/skills/${skill.id}/submit-certificate`, {
    method: 'POST',
    headers: { Cookie: studentCookie },
    body: fd,
  });
  assert.equal(sub.status, 200);
  const subBody = (await sub.json()) as { skill: { verification_status: string; certificate_doc_id: number } };
  assert.equal(subBody.skill.verification_status, 'Pending review');
  if (subBody.skill.certificate_doc_id) createdDocIds.push(subBody.skill.certificate_doc_id);

  const rev = await fetch(`${baseUrl}/api/skills/${skill.id}/review`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: institutionCookie },
    body: JSON.stringify({ decision: 'approve' }),
  });
  assert.equal(rev.status, 200);

  const list = await fetch(`${baseUrl}/api/skills`, { headers: { Cookie: studentCookie } });
  const listData = (await list.json()) as { skills: Array<{ id: number; verification_status: string }> };
  const found = listData.skills.find((x) => x.id === skill.id);
  assert.equal(found?.verification_status, 'Certificate verified');
});

test('public portfolio hides private email/phone from non-owners', async () => {
  const res = await fetch(`${baseUrl}/api/portfolio?studentId=1`, {
    headers: { Cookie: priyaCookie },
  });
  assert.equal(res.status, 200);
  const data = (await res.json()) as { student: { email: string; phone: string } };
  assert.equal(data.student.email, '');
  assert.equal(data.student.phone, '');
});

test('skill gap analysis and student dashboard analytics reflect live DB state', async () => {
  const gapRes = await fetch(`${baseUrl}/api/skill-gap/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: studentCookie },
    body: JSON.stringify({ targetRole: 'Full Stack Developer' }),
  });
  assert.equal(gapRes.status, 201);
  const gap = (await gapRes.json()) as { report: { targetRole: string; comparisons: unknown[] } };
  assert.equal(gap.report.targetRole, 'Full Stack Developer');
  assert.ok(gap.report.comparisons.length >= 5);

  const dashRes = await fetch(`${baseUrl}/api/analytics/student`, {
    headers: { Cookie: studentCookie },
  });
  assert.equal(dashRes.status, 200);
  const dash = (await dashRes.json()) as { totalSkills: number; skillChartData: unknown[] };
  assert.ok(dash.totalSkills > 0);
  assert.ok(dash.skillChartData.length > 0);
});
