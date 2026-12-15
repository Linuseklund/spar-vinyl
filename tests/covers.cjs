const test = require('node:test');
const assert = require('node:assert/strict');
const covers = require('../api/covers.js');

async function search() {
 const res = {
  status(code) { this.code = code; return this },
  setHeader() {},
  json(body) { this.body = body }
 };
 await covers({method:'GET',query:{mode:'search',q:'Example'}},res);
 return res;
}

test('retries one temporary failure',async t=>{
 let calls=0;
 t.mock.method(global,'fetch',async()=>++calls===1
  ? new Response('',{status:503})
  : Response.json({releases:[]}));
 assert.equal((await search()).code,200);
 assert.equal(calls,2);
});
test('respects long retry delays',async t=>{
 const fetchMock=t.mock.method(global,'fetch',async()=>new Response('',{status:429,headers:{'retry-after':'60'}}));
 assert.equal((await search()).code,502);
 assert.equal(fetchMock.mock.callCount(),1);
});
