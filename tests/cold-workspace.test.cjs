'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const fs=require('node:fs');
const {snapshot,analyze}=require('../index.js').testing;
const workspace='F'+crypto.createHash('sha256').update('local||\0scope\0\0.').digest('hex').slice(0,12);
const api={workspaceRoot:'/workspace'};
const cold503=()=>Object.assign(Error('sensitive backend text not forwarded'),{status:503});
const update={workspace,scope:'ai',reset:true,revision:'Arevision',nodes:[],edges:[]};
function host({responses, policyChanges=false, lockedOnRetry=false}){
 let identity=0,locks=0;
 const reads=[];
 const request=async url=>{
  if(url==='/api/lock-state')return {locked:lockedOnRetry&&locks++>0,gen:1};
  if(url==='/api/config')return {hostLocal:'/'};
  if(url==='/api/workspace-config')return {workspace:{mode:'local',path:'',host:''}};
  if(url.startsWith('/api/knowledge-map/identity?scope=ai&code='))return {workspace,epoch:'1',policy:policyChanges&&identity++>0?'new':'p',scope:'ai'};
  assert.match(url,/^\/api\/knowledge-map\/updates\?scope=ai&background=1&code=[01]$/);
  reads.push(url);
  const value=responses.shift();
  assert.ok(value,'unexpected read retry');
  if(value instanceof Error)throw value;
  return value;
 };
 return {request,reads};
}
test('cold status does not warm the index; default search resumes the same code graph',async t=>{
 t.mock.method(fs,'realpathSync',p=>p);
 const f=host({responses:[cold503(),{...update,nodes:[{id:'F1',kind:'file',name:'nav.py',path:'nav.py'}],edges:null}]});
 assert.equal(analyze('status',await snapshot({}, {_statusOnly:true},api,f.request)).snapshotLoaded,false);
 assert.equal(f.reads.length,0);
 const graph=await snapshot({}, {},api,f.request);
 assert.equal(analyze('search',graph,{query:'nav.py'}).results[0].node.id,'F1');
 assert.equal(graph.codeMode,true);
 assert.deepEqual(f.reads,['/api/knowledge-map/updates?scope=ai&background=1&code=1','/api/knowledge-map/updates?scope=ai&background=1&code=1']);
});
test('an authorized nil-slice reset indicates a real empty graph, not an incompatible host',async t=>{
 t.mock.method(fs,'realpathSync',p=>p);
 const f=host({responses:[{...update,nodes:null,edges:null}]});
 const graph=await snapshot({}, {code:false},api,f.request);
 assert.equal(graph.codeMode,false);
 assert.equal(analyze('summary',graph).nodeCount,0);
 assert.deepEqual(f.reads,['/api/knowledge-map/updates?scope=ai&background=1&code=0']);
});
test('temporary 503 is distinguished from auth and changed identity; no mode or scope fallback',async t=>{
 t.mock.method(fs,'realpathSync',p=>p);
 const busy=host({responses:[cold503(),cold503()]}), revoked=host({responses:[cold503()],policyChanges:true}),
  locked=host({responses:[cold503()],lockedOnRetry:true}), denied=host({responses:[Object.assign(Error('HTTP 401'),{status:401})]});
 await Promise.all([
  assert.rejects(snapshot({}, {code:false},api,busy.request),error=>/资料星图快照暂不可用（HTTP 503）/.test(error.message)&&!/sensitive/.test(error.message)),
  assert.rejects(snapshot({}, {},api,revoked.request),/状态发生变化/),
  assert.rejects(snapshot({}, {},api,locked.request),/状态发生变化/),
  assert.rejects(snapshot({}, {},api,denied.request),/HTTP 401/),
 ]);
 assert.equal(busy.reads.length,2);assert.deepEqual([...new Set(busy.reads)],['/api/knowledge-map/updates?scope=ai&background=1&code=0']);
 for (const f of [revoked,locked,denied])assert.equal(f.reads.length,1);
});
