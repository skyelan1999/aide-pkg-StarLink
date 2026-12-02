'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {createHash}=require('node:crypto');
const {snapshot,analyze}=require('../index').testing;

function fixture(hostLocal, workspace, options={}) {
  const workspaceID='F'+createHash('sha256').update(['local',workspace,''].join('|')+'\0scope\0\0.').digest('hex').slice(0,12);
  const state={updates:0,requests:0};
  const request=async route=>{
    state.requests++;
    if(route==='/api/lock-state')return {locked:false,gen:1};
    if(route==='/api/config')return {hostLocal};
    if(route==='/api/workspace-config')return {workspace:{mode:'local',path:workspace,host:''}};
    if(route.startsWith('/api/knowledge-map/identity?scope=ai&code='))return {scope:'ai',workspace:options.badIdentity?'wrong':workspaceID,epoch:'1',policy:'p'};
    if(route.startsWith('/api/knowledge-map/updates?scope=ai&background=1&code=')){
      state.updates++;
      return {scope:'ai',workspace:workspaceID,revision:'r1',reset:true,nodes:[{id:'F1',kind:'file',name:'launch.py',path:'launch.py'}],edges:[],sources:[],warnings:[]};
    }
    throw Error('unexpected '+route);
  };
  return {request,state};
}

test('Windows drive, configured host subdirectory, and mount root query the matching AI graph',async t=>{
  t.mock.method(fs,'realpathSync',x=>x);
  for(const [host,workspace,workspaceRoot] of [
    ['C:\\','c:/workstation/robot/AMR','/local/workstation/robot/AMR'],
    ['D:\\Shared Projects\\','d:/shared projects/Robot Alpha','/local/Robot Alpha'],
    ['D:\\Shared Projects','d:/shared projects','/local'],
    ['c:/data','C:\\data\\mixed\\中文','/local/mixed/中文'],
  ]){
    const probe=fixture(host,workspace),api={workspaceRoot};
    const status=analyze('status',await snapshot({}, {_statusOnly:true},api,probe.request));
    assert.equal(status.available,true);
    assert.equal(status.snapshotLoaded,false);
    assert.equal(probe.state.updates,0);
    const graph=await snapshot({}, {},api,probe.request);
    assert.equal(analyze('search',graph,{query:'launch',kind:'file'}).results[0].node.id,'F1');
    assert.equal(probe.state.updates,1);
  }
});

test('Windows workspace matching fails closed before graph reads for unmapped or stale roots',async t=>{
  t.mock.method(fs,'realpathSync',x=>x);
  for(const [host,workspace,workspaceRoot] of [
    ['C:\\data','D:\\data\\repo','/local/repo'],
    ['C:\\data','C:\\data-other\\repo','/local/repo'],
    ['C:\\data','C:\\data\\..\\archive','/local/archive'],
    ['C:\\data','C:repo','/local/repo'],
    ['C:\\data','\\\\server\\share\\repo','/local/repo'],
    ['C:\\data','C:\\data\\repo:stream','/local/repo'],
    ['/Users/test','C:\\data\\repo','/local/repo'],
    ['C:\\data','C:\\data\\repo','/local/stale'],
    ['C:\\data','C:\\data\\repo','/mounts/other/repo'],
  ]){
    const probe=fixture(host,workspace);
    await assert.rejects(snapshot({}, {},{workspaceRoot},probe.request),/工作区|映射范围/,workspace);
    assert.equal(probe.state.updates,0);
  }
  const stale=fixture('C:\\data','C:\\data\\repo',{badIdentity:true});
  await assert.rejects(snapshot({}, {},{workspaceRoot:'/local/repo'},stale.request),/身份/);
  assert.equal(stale.state.updates,0);
});

test('resolved Windows path must remain under the real container bind',async t=>{
  t.mock.method(fs,'realpathSync',x=>x==='/local'?'/real/local':x==='/local/repo'?'/real/outside':x);
  const probe=fixture('C:\\data','C:\\data\\repo');
  await assert.rejects(snapshot({}, {},{workspaceRoot:'/local/repo'},probe.request),/工作区/);
  assert.equal(probe.state.updates,0);
});
