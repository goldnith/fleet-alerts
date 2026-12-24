// Runs every 5 minutes on Netlify's scheduler and wakes the GitHub Actions
// alert sender. GitHub's own cron is best-effort and can skip hours; this
// trigger keeps closed-app alerts arriving on time.
const REPO = process.env.GITHUB_REPO || 'goldnith/fleet-alerts';
const WORKFLOW = process.env.GITHUB_WORKFLOW || 'notify.yml';
const REF = process.env.GITHUB_REF || 'main';

export default async () => {
  const token = process.env.GITHUB_DISPATCH_TOKEN;
  if (!token) {
    console.error('Missing GITHUB_DISPATCH_TOKEN environment variable');
    return new Response('missing token', { status: 500 });
  }

  const url = `https://api.github.com/repos/${REPO}/actions/workflows/${encodeURIComponent(WORKFLOW)}/dispatches`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'Content-Type': 'application/json',
      'User-Agent': 'fleet-console-alert-scheduler',
    },
    body: JSON.stringify({ ref: REF }),
  });

  const text = await res.text();
  if (!res.ok) {
    console.error(`GitHub dispatch failed: ${res.status} ${text.slice(0, 300)}`);
    throw new Error(`GitHub dispatch failed: ${res.status}`);
  }
  console.log(`Dispatched ${REPO}/${WORKFLOW}@${REF}: ${res.status}`);
  return new Response('dispatched', { status: 200 });
};

export const config = {
  schedule: '*/5 * * * *',
};
