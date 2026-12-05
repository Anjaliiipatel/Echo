// Tiny server: serves /public and runs the Taste Guide agent (Claude + tool calling) at POST /api/agent
const http = require('http'), fs = require('fs'), path = require('path');
const E = require('./public/data.js');
try { fs.readFileSync('.env', 'utf8').split('\n').forEach(l => { const m = l.match(/^(\w+)=(.*)$/); if (m) process.env[m[1]] = m[2]; }); } catch {}
const MODEL = process.env.ECHO_MODEL || 'claude-sonnet-5-5';
const clean = p => {
  if (p && E.USERS[p.id]) return E.USERS[p.id];
  p = p || {};
  const genres = {}; Object.entries(p.genres || {}).slice(0, 30).forEach(([k, v]) => genres[String(k).slice(0, 30).toLowerCase()] = Math.max(0, Math.min(20, +v || 0)));
  return { id:'you', name:String(p.name || 'You').slice(0, 30), emoji:'🎧', city:'', tracks:[], genres,
    artists:(p.artists || []).slice(0, 40).map(a => String(a).slice(0, 60)), vibe:(p.vibe || []).slice(0, 5).map(v => String(v).slice(0, 100)) };
};

const tools = [
  { name:'get_my_stats', description:"Get the current user's top artists, genres, tracks and weekly minutes.", input_schema:{ type:'object', properties:{} } },
  { name:'find_twins', description:'Rank other users by taste match. Optionally require genres/artists they must like.', input_schema:{ type:'object', properties:{ must_like:{ type:'array', items:{ type:'string' } } } } },
  { name:'compare_profiles', description:'Explain overlap and differences between the user and another user.', input_schema:{ type:'object', properties:{ user_id:{ type:'string' } }, required:['user_id'] } },
  { name:'build_blend', description:'Build a shared playlist for the user and another user, with a reason per song.', input_schema:{ type:'object', properties:{ user_id:{ type:'string' } }, required:['user_id'] } }
];
const run = (name, i, me) => {
  if (name === 'get_my_stats') return me;
  if (name === 'find_twins') return E.findTwins(me, i.must_like || []);
  const other = E.USERS[i.user_id]; if (!other) return { error: 'unknown user_id' };
  return name === 'compare_profiles' ? E.compare(me, other) : E.blend(me, other);
};
const SYSTEM = me => `You are the Taste Guide in Echo, a music-taste app. Talk like a warm, funny friend who knows music. Use tools to look up real data; never invent users or stats. Keep replies under 120 words. The current user is ${me.name}; their quiz vibe answers: ${(me.vibe || []).join('; ') || 'none'}.`;

async function agent(messages, me) {
  const used = [];
  for (let step = 0; step < 6; step++) {
    const r = await fetch('https://api.anthropic.com/v1/messages', { method:'POST',
      headers:{ 'content-type':'application/json', 'x-api-key':process.env.ANTHROPIC_API_KEY, 'anthropic-version':'2023-06-01' },
      body: JSON.stringify({ model:MODEL, max_tokens:1000, system:SYSTEM(me), tools, messages }) });
    const d = await r.json(); if (d.error) throw new Error(d.error.message);
    messages.push({ role:'assistant', content:d.content });
    const calls = d.content.filter(b => b.type === 'tool_use');
    if (!calls.length) return { text: d.content.filter(b => b.type === 'text').map(b => b.text).join('\n'), tools: used };
    messages.push({ role:'user', content: calls.map(c => { used.push(c.name); return { type:'tool_result', tool_use_id:c.id, content:JSON.stringify(run(c.name, c.input, me)) }; }) });
  }
  return { text: 'I got lost in the crates. Try again?', tools: used };
}

const types = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css' };
http.createServer(async (req, res) => {
  if (req.method === 'POST' && req.url === '/api/agent') {
    if (!process.env.ANTHROPIC_API_KEY) { res.writeHead(503); return res.end('{"error":"no key"}'); }
    let body = ''; req.on('data', c => body += c);
    req.on('end', async () => {
      try { const out = await (b => agent(b.messages, clean(b.profile)))(JSON.parse(body)); res.writeHead(200, { 'content-type':'application/json' }); res.end(JSON.stringify(out)); }
      catch (e) { res.writeHead(500); res.end(JSON.stringify({ error: e.message })); }
    });
    return;
  }
  const f = path.join(__dirname, 'public', req.url === '/' ? 'index.html' : path.normalize(req.url).replace(/^(\.\.[\/\\])+/, ''));
  fs.readFile(f, (e, b) => e ? (res.writeHead(404), res.end('Not found')) : (res.writeHead(200, { 'content-type': types[path.extname(f)] || 'text/plain' }), res.end(b)));
}).listen(process.env.PORT || 3000, () => console.log('Echo running → http://localhost:' + (process.env.PORT || 3000)));