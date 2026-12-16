import test from "node:test";
import assert from "node:assert/strict";
import { isTrustedPlayerOrigin, parsePlayerMessage } from "./player-progress";
test("player messages need finite and consistent measured values", () => {
  assert.equal(parsePlayerMessage({type:"PLAYER_EVENT",data:{currentTime:"30",duration:"100"}},"vidlink")?.progressPercent,30);
  for (const data of [{currentTime:30},{currentTime:Infinity,duration:100},{currentTime:-1,duration:100},{currentTime:110,duration:100}]) {
    assert.equal(parsePlayerMessage(data,"vidlink"),null);
  }
  assert.equal(parsePlayerMessage({currentTime:101,duration:100},"vidlink")?.progressPercent,100);
});
test("player origin uses HTTPS and rejects deceptive suffixes", () => {
  assert.equal(isTrustedPlayerOrigin("https://sub.example.com",["example.com"]),true);
  assert.equal(isTrustedPlayerOrigin("http://example.com",["example.com"]),false);
  assert.equal(isTrustedPlayerOrigin("https://example.com.attacker.net",["example.com"]),false);
});
