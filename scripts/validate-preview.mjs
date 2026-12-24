import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

const demoHtml = readFileSync(new URL('../design-preview.html', import.meta.url), 'utf8');
const errors = [];
const pass = (name) => console.log('PASS  ' + name);
const fail = (name, detail) => errors.push(name + (detail ? ': ' + detail : ''));

if (!/^<!doctype html>/i.test(html.trimStart())) fail('HTML doctype missing'); else pass('HTML doctype');
if (!/<html[\s>]/i.test(html) || !/<\/html>/i.test(html)) fail('HTML document wrapper'); else pass('HTML document wrapper');

const ids = [...html.matchAll(/\bid=["']([^"']+)["']/g)].map(m => m[1]);
const seen = new Set();
const duplicates = new Set();
for (const id of ids) { if (seen.has(id)) duplicates.add(id); seen.add(id); }
if (duplicates.size) fail('Duplicate DOM IDs', [...duplicates].join(', ')); else pass('No duplicate DOM IDs');

const refs = [...html.matchAll(/\$\(['"]([^'"]+)['"]\)/g)].map(m => m[1]);
const missing = [...new Set(refs.filter(id => !seen.has(id)))];
if (missing.length) fail('Static DOM references resolve', missing.join(', ')); else pass('All static DOM references resolve');

const scripts = [...html.matchAll(/<script\b[^>]*type=["']module["'][^>]*>([\s\S]*?)<\/script>/gi)];
if (scripts.length !== 1) fail('Exactly one module script found', String(scripts.length));
else {
  const syntax = spawnSync(process.execPath, ['--check', '--input-type=module'], { input: scripts[0][1], encoding: 'utf8' });
  if (syntax.status !== 0) fail('JavaScript module syntax', syntax.stderr || syntax.stdout);
  else pass('JavaScript module syntax');
}

if (/service_role|SUPABASE_SERVICE_ROLE_KEY|eyJ[a-zA-Z0-9_-]{20,}\.[a-zA-Z0-9_-]{20,}\./i.test(html)) fail('No privileged key/token pattern in client HTML');
else pass('No obvious privileged key/token pattern in client HTML');

if (/\.innerHTML\s*=|document\.write\s*\(|\beval\s*\(|new Function\s*\(/.test(html)) fail('No unsafe HTML/eval sinks found');
else pass('No obvious unsafe HTML/eval sinks');

if (!html.includes('function canCurrentUserPost()') || !html.includes('!canCurrentUserPost())return;')) fail('Channel send permission guard');
else pass('Channel send permission guard');

if (!html.includes('async function loadMessages(conversationId=selectedConversation)') || !html.includes('if(selectedConversation!==conversationId)return;')) fail('Conversation-switch stale response guard');
else pass('Conversation-switch stale response guard');

if (!html.includes('supabase.auth.getSession()') || !html.includes('supabase.auth.onAuthStateChange')) fail('Session restoration and auth-state listener');
else pass('Session restoration and auth-state listener');

if (!html.includes("try{await loadPeople()}catch(error){profiles=[];renderPeople();setConnectionError(new Error('فهرست مخاطبان بارگذاری نشد؛ گفت‌وگوهای قبلی همچنان قابل استفاده‌اند.'))}")) fail('Optional contact-list failure does not block app startup');
else pass('Optional contact-list failure does not block app startup');


if (!demoHtml.trimStart().toLowerCase().startsWith('<!doctype html>') || !demoHtml.includes('<html') || !demoHtml.includes('</html>')) fail('Design preview HTML document wrapper');
else pass('Design preview HTML document wrapper');

if (/supabase|createClient|service_role|SUPABASE_SERVICE_ROLE_KEY/i.test(demoHtml)) fail('Design preview has no backend or Supabase integration');
else pass('Design preview is isolated from Supabase');

if (!demoHtml.includes('id="demoSend"') || !demoHtml.includes("getElementById('demoSend').addEventListener('submit'")) fail('Design preview local demo message interaction');
else pass('Design preview local demo message interaction');

if (!demoHtml.includes('data-view="chats"') || !demoHtml.includes("addEventListener('click',()=>go(b.dataset.view))")) fail('Design preview navigation interaction');
else pass('Design preview navigation interaction');

if (!demoHtml.includes("document.getElementById('themeBtn').addEventListener('click'")) fail('Design preview theme interaction');
else pass('Design preview theme interaction');

if (demoHtml.includes('.innerHTML =') || demoHtml.includes('document.write(') || demoHtml.includes('eval(') || demoHtml.includes('new Function(')) fail('Design preview has no unsafe HTML/eval sinks');
else pass('Design preview has no obvious unsafe HTML/eval sinks');


if (!demoHtml.includes("getElementById('createDemoGroup').addEventListener('click'")) fail('Offline demo group creation interaction');
else pass('Offline demo group creation interaction');
if (!demoHtml.includes("getElementById('createDemoChannel').addEventListener('click'")) fail('Offline demo channel creation interaction');
else pass('Offline demo channel creation interaction');
if (!demoHtml.includes("getElementById('createDemoPoll').addEventListener('click'")) fail('Offline demo poll creation and voting interaction');
else pass('Offline demo poll creation and voting interaction');
if (errors.length) {
  console.error('\nVALIDATION FAILED');
  for (const error of errors) console.error('FAIL  ' + error);
  process.exit(1);
}
console.log('\nVALIDATION PASSED — static checks only; no live backend/security penetration tests were run.');
