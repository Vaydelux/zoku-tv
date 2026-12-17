import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolveIndicatorRect, revealIndicatorX } from "./motion-geometry";
test("indicator geometry handles unequal tabs, scroll and second row",()=>{
 const track={left:10,top:20,width:300,height:100,scrollLeft:60,scrollTop:0,clientLeft:1,clientTop:1};
 assert.deepEqual(resolveIndicatorRect(track,{left:100,top:70,width:90,height:44}),{x:149,y:49,width:90,height:44});
 assert.equal(resolveIndicatorRect(track,{left:0,top:0,width:0,height:44}),null);
 assert.equal(resolveIndicatorRect(track,{left:NaN,top:0,width:44,height:44}),null);
});
test("offscreen selection reveals only the horizontal track",()=>{
 assert.equal(revealIndicatorX(0,300,900,410,90),200);
 assert.equal(revealIndicatorX(200,300,900,80,90),80);
 assert.equal(revealIndicatorX(200,300,900,250,90),200);
 assert.equal(revealIndicatorX(0,300,900,880,90),600);
});
test("motion modes and persistent selection are source contracts",()=>{
 const css=readFileSync("app/motion.css","utf8");
 assert.match(css,/--zoku-motion-slide: 450ms/);
 assert.match(css,/--zoku-motion-slide: 200ms/);
 assert.match(css,/prefers-reduced-motion:reduce/);
 assert.match(css,/transition: transform var\(--zoku-motion-slide\)/);
 const component=readFileSync("components/ui/motion/SlidingIndicator.tsx","utf8");
 assert.match(component,/ResizeObserver/);
 assert.doesNotMatch(component,/requestAnimationFrame|setInterval/);
 for(const path of ["components/MobileTabBar.tsx","components/HomeBrowseShell.tsx","app/search/page.tsx","app/watchlist/page.tsx","app/settings/page.tsx","components/settings/ThemeStudioSection.tsx","components/Navbar.tsx"]) assert.match(readFileSync(path,"utf8"),/<SlidingIndicator selected=/,path);
});

test("flow distinguishes selection motion from geometry recovery and preserves focus",()=>{
 const css=readFileSync("app/motion.css","utf8");
 const component=readFileSync("components/ui/motion/SlidingIndicator.tsx","utf8");
 assert.match(component,/selectionChanged && selectionEffect/);
 assert.match(component,/previous.current = null/);
 assert.match(component,/root.tvWebview === "true"/);
 assert.match(css,/\[data-flow-animate="true"\] > \.zoku-flow-indicator/);
 assert.match(css,/outline-color: currentColor/);
 assert.match(css,/not\(:disabled\)/);
});
