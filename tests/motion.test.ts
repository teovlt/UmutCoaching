// Reveals on scroll and pointer tilt of the public pages
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { $, fire, html } from "./dom.ts";
import { startMotion } from "../src/lib/motion.ts";

type Entry = { target: Element; isIntersecting: boolean; boundingClientRect: { top: number } };
let notify: (entries: Entry[]) => void = () => {};
let watched: Element[] = [];
class Observer {
  constructor(run: typeof notify) {
    notify = run;
  }
  observe(el: Element) {
    watched.push(el);
  }
  unobserve(el: Element) {
    watched = watched.filter((other) => other !== el);
  }
}
const root = document.documentElement;
let finePointer = true;
const place = (id: string, top: number) =>
  Object.assign($(id), { getBoundingClientRect: () => ({ top, left: 0, width: 100, height: 200 }) });

beforeEach(() => {
  watched = [];
  root.className = "motion";
  Object.assign(window, { IntersectionObserver: Observer });
  Object.assign(globalThis, { IntersectionObserver: Observer, matchMedia: () => ({ matches: finePointer }) });
  delete window.__motion;
  html(
    '<main><div data-stagger id="top"></div><div data-stagger id="low"></div><div data-stagger id="far"></div></main><div data-tilt id="card"></div>',
  );
  place("#top", 0);
  place("#low", 5000);
  place("#far", 9000);
  place("#card", 0);
});
const shown = (id: string) => $(id).classList.contains("is-in");

test("nothing moves when the page asks for calm", () => {
  root.className = "";
  startMotion();
  assert.deepEqual([window.__motion, shown("#top"), root.classList.contains("reveal")], [undefined, false, false]);
});

test("what is on screen shows at once, the rest when it comes", () => {
  startMotion();
  assert.deepEqual([window.__motion, shown("#top"), shown("#low"), root.classList.contains("reveal")], [true, true, false, true]);
  assert.deepEqual(watched, [$("#low"), $("#far")]);
  notify([{ target: $("#low"), isIntersecting: false, boundingClientRect: { top: 800 } }]);
  assert.equal(shown("#low"), false);
  notify([{ target: $("#low"), isIntersecting: true, boundingClientRect: { top: 800 } }]);
  // Scrolled past too fast to be seen: shown all the same
  notify([{ target: $("#far"), isIntersecting: false, boundingClientRect: { top: -50 } }]);
  assert.deepEqual([shown("#low"), shown("#far"), watched.length], [true, true, 0]);
});

test("an old browser shows everything", () => {
  delete (window as unknown as Record<string, unknown>).IntersectionObserver;
  startMotion();
  assert.deepEqual([shown("#top"), shown("#low"), root.classList.contains("reveal")], [true, true, false]);
});

test("cards lean towards a mouse, not a finger", async () => {
  const card = $("#card");
  const frame = () => new Promise((resolve) => setTimeout(resolve, 5));
  startMotion();
  fire(card, "pointermove", { clientX: 100, clientY: 0 });
  await frame();
  assert.deepEqual(
    [card.style.getPropertyValue("--ry"), card.style.getPropertyValue("--rx"), card.dataset.tilting],
    ["7.00deg", "7.00deg", ""],
  );
  fire(card, "pointerleave");
  assert.deepEqual([card.style.getPropertyValue("--ry"), card.dataset.tilting], ["", undefined]);

  finePointer = false;
  html('<div data-tilt id="card"></div>');
  startMotion();
  fire($("#card"), "pointermove", { clientX: 100, clientY: 0 });
  await frame();
  assert.equal($("#card").dataset.tilting, undefined);
});
