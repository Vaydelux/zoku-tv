#!/usr/bin/env node
// Report actual repository suite results from the Vercel build environment.
// No network tests or credential logging is added here.
import { spawnSync } from "node:child_process";
const npm=process.env.npm_execpath;
const command=npm?process.execPath:(process.platform==="win32"?"npm.cmd":"npm");
const result=spawnSync(command,[...(npm?[npm]:[]),"test"],{encoding:"utf8",timeout:90000,maxBuffer:12*1024*1024,shell:!npm&&process.platform==="win32",windowsHide:true});
const output=result.stdout||"";
const metrics={};
for(const key of ["tests","suites","pass","fail","cancelled","skipped","todo"]){
  const matches=[...output.matchAll(new RegExp("^# "+key+" (\\d+)","gm"))];
  if(matches.length)metrics[key]=Number(matches.at(-1)[1]);
}
const status=result.error||metrics.tests===undefined?"unavailable":result.status===0&&metrics.fail===0?"passed":"failed";
console.log("RELEASE_TEST "+JSON.stringify({status,exitCode:result.status,metrics,reason:result.error?.code}));
if(status==="failed"){
  for(const line of output.split("\n").filter(line=>/^\s*not ok \d+ - /.test(line)).slice(0,30)){
    console.log("RELEASE_TEST_FAILURE "+line.trim().slice(0,240));
  }
}
// Keep known-good production available while evidence is collected.
