#!/usr/bin/env node
// Read-only vulnerability evidence. Never install, upgrade or force-fix packages.
// Report-only so a registry outage cannot take the known-good release offline.
import { spawnSync } from "node:child_process";

function audit(scope, args) {
  const npm = process.env.npm_execpath;
  const command = npm ? process.execPath : (process.platform === "win32" ? "npm.cmd" : "npm");
  const argv = [...(npm ? [npm] : []), "audit", "--json", "--fetch-retries=0", "--fetch-timeout=10000", ...args];
  const result = spawnSync(command, argv, { encoding:"utf8", timeout:15000, maxBuffer:2*1024*1024, shell:!npm&&process.platform==="win32", windowsHide:true });
  try {
    const report = JSON.parse(result.stdout || "");
    if (!report.metadata?.vulnerabilities || !report.vulnerabilities || report.error || result.error) throw Error("No audit report");
    const findings = Object.values(report.vulnerabilities).map(v=>({
      name:v.name, severity:v.severity, direct:v.isDirect, range:v.range,
      via:(v.via||[]).map(a=>typeof a==="string"?a:{title:a.title,url:a.url,severity:a.severity,range:a.range}),
      fixAvailable:v.fixAvailable
    }));
    console.log("RELEASE_AUDIT " + JSON.stringify({scope,status:"reported",counts:report.metadata.vulnerabilities,findings}));
  } catch {
    // Do not echo raw npm errors, registry URLs or environment data.
    console.log("RELEASE_AUDIT " + JSON.stringify({scope,status:"unavailable",exitCode:result.status,reason:result.error?.code||"invalid or unavailable registry response"}));
  }
}

audit("production",["--omit=dev"]);
audit("all",[]);
