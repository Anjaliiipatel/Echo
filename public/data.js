// Mock listening data + matching logic. Works in the browser (window.ECHO) and in Node (require).
(function (root) {
  const USERS = {
    sam:  { id:'sam',  name:'Sam',  emoji:'🦊', city:'West Lafayette', minutes:1284, replay:{track:'Motion Sickness — Phoebe Bridgers',n:14,day:'Tuesday'},
      days:[40,55,90,35,70,80,60], mood:['😌','🌧️','😭','🙂','🔥','🎉','🛋️'],
      artists:['Phoebe Bridgers','Big Thief','Boygenius','Japanese Breakfast','Mitski','Khruangbin','Bon Iver'],
      genres:{indie:9,folk:6,'sad-girl':7,'dream-pop':3,psychedelic:2,jazz:1},
      tracks:['Motion Sickness — Phoebe Bridgers','Not — Big Thief','Souvenir — Japanese Breakfast','Texas Sun — Khruangbin','Francis Forever — Mitski','Skinny Love — Bon Iver'] },
    maya: { id:'maya', name:'Maya', emoji:'🌙', city:'Chicago', minutes:1710,
      artists:['Phoebe Bridgers','Slowdive','Mitski','Big Thief','Beach House','Cocteau Twins'],
      genres:{indie:7,shoegaze:9,'dream-pop':8,'sad-girl':6,folk:2},
      tracks:['Motion Sickness — Phoebe Bridgers','When the Sun Hits — Slowdive','Working for the Knife — Mitski','Space Song — Beach House','Cherry-coloured Funk — Cocteau Twins','Not — Big Thief'] },
    jonah:{ id:'jonah',name:'Jonah',emoji:'🎷', city:'Indianapolis', minutes:990,
      artists:['Khruangbin','Kamasi Washington','Tom Misch','Anderson .Paak','Kendrick Lamar','Bon Iver'],
      genres:{jazz:9,'hip-hop':7,funk:6,psychedelic:5,indie:2},
      tracks:['Texas Sun — Khruangbin','Truth — Kamasi Washington','Movie — Tom Misch','Come Down — Anderson .Paak','Alright — Kendrick Lamar','Holocene — Bon Iver'] },
    priya:{ id:'priya',name:'Priya',emoji:'🪩', city:'Chicago', minutes:2100,
      artists:['Charli XCX','Caroline Polachek','Rosalía','Japanese Breakfast','Robyn'],
      genres:{pop:9,hyperpop:7,electronic:6,indie:3,'dream-pop':2},
      tracks:['Von dutch — Charli XCX','Bunny Is a Rider — Caroline Polachek','Saoko — Rosalía','Be Sweet — Japanese Breakfast','Dancing On My Own — Robyn'] },
    leo:  { id:'leo',  name:'Leo',  emoji:'🎸', city:'Columbus', minutes:1450,
      artists:['Big Thief','Fleet Foxes','Bon Iver','Adrianne Lenker','Boygenius','Wilco'],
      genres:{folk:9,indie:8,americana:6,'sad-girl':3},
      tracks:['Not — Big Thief','White Winter Hymnal — Fleet Foxes','Skinny Love — Bon Iver','Anything — Adrianne Lenker','Not Strong Enough — Boygenius','Jesus, Etc. — Wilco'] },
    zoe:  { id:'zoe',  name:'Zoe',  emoji:'⚡', city:'Austin', minutes:1800,
      artists:['Kendrick Lamar','Tyler, the Creator','Little Simz','Anderson .Paak','JPEGMAFIA'],
      genres:{'hip-hop':10,rap:8,funk:3,electronic:2},
      tracks:['Alright — Kendrick Lamar','See You Again — Tyler, the Creator','Gorilla — Little Simz','Come Down — Anderson .Paak','Hazard Duty Pay! — JPEGMAFIA'] }
  };
  const ME = 'sam';
  const keys = (o) => Object.keys(o);
  function cosine(a, b) {
    let d = 0, na = 0, nb = 0;
    new Set([...keys(a), ...keys(b)]).forEach(k => { const x = a[k] || 0, y = b[k] || 0; d += x*y; na += x*x; nb += y*y; });
    return na && nb ? d / Math.sqrt(na * nb) : 0;
  }
  function jaccard(a, b) {
    const A = new Set(a), B = new Set(b), i = [...A].filter(x => B.has(x)).length;
    return i / (A.size + B.size - i || 1);
  }
  const score = (a, b) => Math.round(100 * Math.min(1, 0.5 * cosine(a.genres, b.genres) + 0.5 * Math.min(1, jaccard(a.artists, b.artists) * 2.2)));
  function compare(a, b) {
    return { score: score(a, b),
      sharedArtists: a.artists.filter(x => b.artists.includes(x)),
      sharedGenres: keys(a.genres).filter(g => b.genres[g]),
      newToMe: b.artists.filter(x => !a.artists.includes(x)),
      newToThem: a.artists.filter(x => !b.artists.includes(x)) };
  }
  // Best twin = high overlap AND something new to learn: score peaks near ~70% overlap.
  function findTwins(me, mustLike = []) {
    return Object.values(USERS).filter(u => u.id !== me.id)
      .filter(u => mustLike.every(g => u.genres[g.toLowerCase()] || u.artists.some(a => a.toLowerCase() === g.toLowerCase())))
      .map(u => { const c = compare(me, u); return { id:u.id, name:u.name, city:u.city, match:c.score, sharedArtists:c.sharedArtists, newToMe:c.newToMe.slice(0,3),
        sweet: c.score - Math.abs(c.score - 70) * 0.4 + Math.min(c.newToMe.length, 4) }; })
      .sort((x, y) => y.sweet - x.sweet);
  }
  function blend(a, b) {
    const shared = a.tracks.filter(t => b.tracks.includes(t));
    const out = shared.map(t => ({ t, why: 'You both play this' }));
    for (let i = 0; i < 4; i++) {
      if (b.tracks[i] && !shared.includes(b.tracks[i]) && !a.tracks.includes(b.tracks[i])) out.push({ t: b.tracks[i], why: `${b.name}'s pick for you` });
      if (a.tracks[i] && !shared.includes(a.tracks[i]) && !b.tracks.includes(a.tracks[i])) out.push({ t: a.tracks[i], why: `Your pick for ${b.name}` });
    }
    return out.slice(0, 8);
  }
  const api = { USERS, ME, score, compare, findTwins, blend };
  if (typeof module !== 'undefined') module.exports = api; else root.ECHO = api;
})(this);
