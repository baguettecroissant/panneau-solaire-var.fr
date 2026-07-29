import assert from 'node:assert/strict';
import {readdirSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {communes} from '../src/data/communes.js';

const blocks=['intro','habitat','urbanisme','solarProfile','budget'];
const words=s=>s.trim().split(/\s+/).filter(Boolean).length;
const norm=s=>s.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'').replace(/[^a-z0-9\s]/g,' ').replace(/\s+/g,' ').trim();
const shingles=(s,n=5)=>{const w=norm(s).split(' '),o=new Set;for(let i=0;i<=w.length-n;i++)o.add(w.slice(i,i+n).join(' '));return o};
const jac=(a,b)=>{const A=shingles(a),B=shingles(b);let x=0;for(const s of A)if(B.has(s))x++;return x/(A.size+B.size-x||1)};

assert.equal(communes.length,85,'85 communes > 2 500 habitants attendues');
assert.equal(new Set(communes.map(c=>c.slug)).size,85,'slugs uniques');
const sentenceCount=new Map;
for(const c of communes){
  assert.match(c.insee,/^83\d{3}$/);
  assert.ok(c.postalCodes.length);
  assert.ok(c.sources.length>=3);
  assert.ok(c.facts.length>=3);
  assert.ok(c.angles.length>=3);
  for(const b of blocks){
    assert.equal(typeof c[b],'string',`${c.slug}/${b}`);
    const n=words(c[b]);
    assert.ok(n>=85&&n<=130,`${c.slug}/${b}: ${n} mots`);
    for(const sentence of c[b].split(/(?<=[.!?])\s+/)){
      const x=norm(sentence);if(x.split(' ').length>=8)sentenceCount.set(x,(sentenceCount.get(x)||0)+1);
    }
  }
}
for(const [s,n] of sentenceCount)assert.ok(n<=3,`phrase répétée ${n} fois: ${s.slice(0,90)}`);
for(const b of blocks){
  let worst={score:0};
  for(let i=0;i<communes.length;i++)for(let j=i+1;j<communes.length;j++){
    const score=jac(communes[i][b],communes[j][b]);
    if(score>worst.score)worst={score,a:communes[i].slug,z:communes[j].slug};
  }
  assert.ok(worst.score<=.40,`${b}: ${worst.score.toFixed(3)} ${worst.a}/${worst.z}`);
}

const guideDir=new URL('../src/content/guides-v2/',import.meta.url);
const guideFiles=readdirSync(guideDir).filter(name=>name.endsWith('.md'));
assert.equal(guideFiles.length,8,'8 guides V2 Markdown attendus');
for(const file of guideFiles){
  const raw=readFileSync(new URL(file,guideDir),'utf8');
  const parsed=raw.match(/^---\s*\n([\s\S]*?)\n---\s*\n([\s\S]*)$/);
  assert.ok(parsed,`${file}: frontmatter illisible`);
  const [,frontmatter,body]=parsed;
  assert.ok(words(body)>=1200,`${file}: guide inférieur à 1 200 mots`);
  assert.match(frontmatter,/^title:/m,`${file}: titre absent`);
  assert.match(frontmatter,/^description:/m,`${file}: description absente`);
  assert.match(frontmatter,/^publishDate:/m,`${file}: date absente`);
  assert.ok((frontmatter.match(/^\s+- title:/gm)||[]).length>=3,`${file}: moins de 3 sources`);
  assert.match(body,/\n\|.+\|/,`${file}: tableau absent`);
  assert.match(body,/> \*\*Vigilance/,`${file}: encadré vigilance absent`);
  assert.ok((body.match(/^## /gm)||[]).length>=5,`${file}: moins de 5 sections H2`);
}
console.log('content V2 ok: 85 communes, 425 blocs locaux, 8 guides de 1 200+ mots');
