#!/usr/bin/env node
// Execute repository tests in an isolated local-demo environment, never with
// deployment credentials or production Firebase configuration.
import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";

const files=readdirSync("lib").filter(name=>name.endsWith(".test.ts")).sort().map(name=>"lib/"+name);
// Deliberate allowlist, not a copy of the build environment. Tests set their own
// mocked provider configuration. No NODE_OPTIONS or production secrets passed.
const env={NODE_ENV:"test",TZ:"UTC",FORCE_COLOR:"0"};
for(const key of ["PATH","Path","HOME","USERPROFILE","SystemRoot","SYSTEMROOT","TMP","TEMP","TMPDIR","LANG"]){
  if(process.env[key]!==undefined)env[key]=process.env[key];
}
const result=spawnSync(process.execPath,["--import","tsx","--test","--test-reporter=tap","--test-concurrency=2","--test-timeout=15000",...files],{
  env,encoding:"utf8",timeout:120000,maxBuffer:12*1024*1024,windowsHide:true
});
const output=result.stdout||"";
const metrics={};
for(const key of ["tests","suites","pass","fail","cancelled","skipped","todo"]){
  const matches=[...output.matchAll(new RegExp("^# "+key+" (\\d+)","gm"))];
  if(matches.length)metrics[key]=Number(matches.at(-1)[1]);
}
const status=result.error||metrics.tests===undefined?"unavailable":result.status===0&&metrics.fail===0&&metrics.cancelled===0?"passed":"failed";
console.log("RELEASE_TEST "+JSON.stringify({status,exitCode:result.status,files:files.length,metrics,reason:result.error?.code,isolatedEnvironment:true}));
if(status!=="passed"){
  for(const line of output.split("\n").filter(line=>/^\s*not ok \d+ - /.test(line)).slice(0,30)){
    console.log("RELEASE_TEST_FAILURE "+line.trim().slice(0,240));
  }
  console.log("RELEASE_TEST_PARTIAL "+JSON.stringify({tapOk:output.split("\n").filter(line=>/^\s*ok \d+ - /.test(line)).length,tapNotOk:output.split("\n").filter(line=>/^\s*not ok \d+ - /.test(line)).length}));
}
// Report-only: an unavailable test run is not an acceptance pass.
