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
 assert.match(css,/--zoku-mobile-nav-bottom: max\(6px, env\(safe-area-inset-bottom, 0px\)\)/);
 assert.match(css,/\.zoku-mobile-nav\s*\{[^}]*var\(--zoku-mobile-nav-bottom\)/);
 assert.match(css,/\.zoku-mobile-tabbar\s*\{[^}]*border-radius: 999px/);
 assert.match(css,/grid-template-columns: minmax\(0,1fr\) repeat\(3,44px\)/);
});

test("compact dock reserves one safe area and retains 44px touch height",()=>{
 const css=source("app/cinematic.css");
 assert.match(css,/--zoku-mobile-nav-height: 48px/);
 assert.match(css,/--zoku-mobile-nav-height: 44px/);
 assert.match(css,/\.zoku-mobile-tab-active\s*\{[^}]*color: var\(--primary-contrast\)[^}]*background: var\(--button-gradient\)/);
 assert.match(css,/padding-bottom: calc\(var\(--zoku-measured-nav-height, var\(--zoku-mobile-nav-clearance\)\) \+ 6px\)/);
 assert.doesNotMatch(css,/env\(safe-area-inset-bottom,0px\) \+ 6px/);
});
