import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const source=(path:string)=>readFileSync(path,"utf8");
test("home header stays in flow and hero artwork begins under it",()=>{
 const navbar=source("components/Navbar.tsx");
 const css=source("app/cinematic.css");
 assert.match(navbar,/site-nav sticky top-0/);
 assert.doesNotMatch(navbar,/isHeroOverlayRoute/);
 assert.match(css,/\.zoku-hero-artwork\s*\{[^}]*height: var\(--zoku-art-height\)/);
 assert.doesNotMatch(css,/\.hero-copy::before/);
 assert.match(source("app/globals.css"),/overscroll-behavior-y: none/);
 for(const path of ["components/HeroCarousel.tsx","components/anime/CinematicAnimeHero.tsx"]){
  const text=source(path);
  assert.match(text,/zoku-hero-artwork/);
  assert.match(text,/zoku-hero-indicators relative/);
  assert.equal((text.match(/zoku-hero-action inline-flex/g)||[]).length,3);
 }
});
test("mobile dock remains separate from route animations, with measured clearance",()=>{
 const shell=source("components/SiteChrome.tsx");
 assert.match(shell,/ResizeObserver/);
 assert.match(shell,/--zoku-measured-nav-height/);
 assert.match(source("components/MobileTabBar.tsx"),/zoku-mobile-nav fixed inset-x-0 bottom-0/);
 const css=source("app/cinematic.css");
 assert.match(css,/\.zoku-mobile-nav\s*\{[^}]*env\(safe-area-inset-bottom/);
 assert.match(css,/\.zoku-mobile-tabbar\s*\{[^}]*border-radius: 26px/);
 assert.match(css,/grid-template-columns: minmax\(0,1fr\) repeat\(3,44px\)/);
});
