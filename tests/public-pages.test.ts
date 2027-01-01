// Interactions of the public pages: menu, languages, photo band, reviews,
// videos, curves and the contact form
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { $, CALM, FakeObserver, fakeApi, fire, html, media, until } from "./dom.ts";
import { startContactForm } from "../src/scripts/contactForm.ts";
import { startLangSwitcher } from "../src/scripts/langSwitcher.ts";
import { startMobileMenu } from "../src/scripts/mobileMenu.ts";
import { startPhotoStrip } from "../src/scripts/photoStrip.ts";
import { startProgressCharts } from "../src/scripts/progressChart.ts";
import { startBeforeAfter } from "../src/scripts/beforeAfter.ts";
import { startReviewsCarousel } from "../src/scripts/reviewsCarousel.ts";
import { startVideoReels } from "../src/scripts/videoReels.ts";

beforeEach(() => {
  media.matching.clear();
  FakeObserver.all = [];
  html("");
});

const menu = () => {
  html(
    `<div data-mobile-menu><button data-menu-open aria-expanded="false"></button><dialog><button data-menu-close></button><i></i></dialog></div>`,
  );
  startMobileMenu();
  const dialog = $<HTMLDialogElement>("dialog");
  const open = () => fire($("[data-menu-open]"), "click");
  const state = () => [dialog.open, $("[data-menu-open]").getAttribute("aria-expanded"), document.documentElement.style.overflow];
  return { dialog, open, state };
};

test("the phone menu opens, blocks the page behind, and gives the focus back", () => {
  const { dialog, open, state } = menu();
  open();
  assert.deepEqual(state(), [true, "true", "hidden"]);
  fire($("[data-menu-close]"), "click");
  // Closes at the end of its own animation, not of a child's
  assert.equal(dialog.hasAttribute("data-closing"), true);
  fire($("i"), "animationend");
  fire($("[data-menu-close]"), "click");
  assert.equal(dialog.open, true);
  fire(dialog, "animationend");
  assert.deepEqual(state(), [false, "false", ""]);
  assert.equal(document.activeElement, $("[data-menu-open]"));
  assert.equal(dialog.hasAttribute("data-closing"), false);
});

test("the phone menu: a link to a section of this page closes it, then scrolls", () => {
  history.replaceState(null, "", "/");
  const { dialog, open } = menu();
  dialog.insertAdjacentHTML("beforeend", `<a href="/#avis"><b>Avis</b></a><a href="/#rien"></a><a href="/methode#x"></a>`);
  document.body.insertAdjacentHTML("beforeend", `<section id="avis"></section>`);
  let scrolled = 0;
  $("#avis").scrollIntoView = () => void scrolled++;
  media.matching.add(CALM);
  open();
  // happy-dom would follow the links: only the menu's own refusal counts
  const refused: boolean[] = [];
  document.addEventListener("click", (event) => (refused.push(event.defaultPrevented), event.preventDefault()));
  fire($("[href='/methode#x']"), "click");
  fire($("[href='/#rien']"), "click");
  assert.equal(dialog.open, true);
  fire($("b"), "click");
  assert.deepEqual([refused.slice(-3), dialog.open, scrolled, location.hash], [[false, false, true], false, 1, "#avis"]);
  open();
  fire($("[data-menu-close]"), "click");
  assert.equal(scrolled, 1);
});

test("the phone menu: Escape, no animation, wider screen", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  window.setTimeout = globalThis.setTimeout as never;
  const { dialog, open, state } = menu();
  // Already closed: nothing to do
  fire($("[data-menu-close]"), "click");
  open();
  assert.equal(fire(dialog, "cancel").defaultPrevented, true);
  assert.equal(dialog.open, true);
  // The animation never ran (hidden tab): closed all the same
  t.mock.timers.tick(600);
  assert.equal(state()[0], false);
  open();
  fire(dialog, "cancel");
  fire(dialog, "animationend");
  open();
  t.mock.timers.tick(600);
  assert.equal(state()[0], true, "an old timer must not close the menu opened since");

  media.matching.add(CALM);
  fire($("[data-menu-close]"), "click");
  assert.equal(state()[0], false);
  const widen = media.listeners.get("(min-width: 64rem)");
  widen?.({ matches: true });
  open();
  widen?.({ matches: false });
  assert.equal(state()[0], true);
  widen?.({ matches: true });
  assert.equal(state()[0], false);
});

test("a page without the menu, or with half of it, does not break", () => {
  startMobileMenu();
  html("<div data-mobile-menu><dialog></dialog></div>");
  startMobileMenu();
});

test("the language list closes on Escape and on a click elsewhere", () => {
  html(`<details data-lang-switcher><summary>FR</summary><a></a></details><details data-lang-switcher id="bare"></details><p></p>`);
  startLangSwitcher();
  const list = $<HTMLDetailsElement>("details");
  list.open = true;
  fire($("a"), "click");
  assert.equal(list.open, true);
  fire($("p"), "click");
  assert.equal(list.open, false);
  list.open = true;
  fire(list, "keydown", { key: "a" });
  assert.equal(list.open, true);
  fire(list, "keydown", { key: "Escape" });
  assert.deepEqual([list.open, document.activeElement], [false, $("summary")]);
  const bare = $<HTMLDetailsElement>("#bare");
  bare.open = true;
  fire(bare, "keydown", { key: "Escape" });
  assert.equal(bare.open, false);
});

test("the photo band can be paused; no button when nothing moves", () => {
  const code = `<div data-strip><button data-strip-toggle class="hidden" data-label-play="Lire" data-label-pause="Pause"></button></div><div data-strip id="bare"></div>
    <div data-strip id="mute"><button data-strip-toggle></button></div>`;
  html(code);
  startPhotoStrip();
  const button = $("button");
  assert.equal(button.classList.contains("hidden"), false);
  fire(button, "click");
  assert.deepEqual([$("[data-strip]").hasAttribute("data-paused"), button.getAttribute("aria-label")], [true, "Lire"]);
  fire(button, "click");
  assert.deepEqual([$("[data-strip]").hasAttribute("data-paused"), button.getAttribute("aria-label")], [false, "Pause"]);
  fire($("#mute button"), "click");
  assert.equal($("#mute button").getAttribute("aria-label"), "");
  media.matching.add(CALM);
  html(code);
  startPhotoStrip();
  assert.equal($("button").classList.contains("hidden"), true);
});

test("curves are drawn once seen, and simply shown when nothing should move", () => {
  html("<div data-progress-chart></div>");
  startProgressCharts();
  const chart = $("div");
  assert.equal(chart.dataset.armed, "");
  FakeObserver.see(chart, false);
  assert.equal(chart.dataset.drawn, undefined);
  FakeObserver.see(chart, true);
  assert.equal(chart.dataset.drawn, "");
  assert.equal(FakeObserver.all[0]?.watched.size, 0);
  media.matching.add(CALM);
  html("<div data-progress-chart></div>");
  startProgressCharts();
  assert.equal($("div").dataset.armed, undefined);
});

const size = (el: HTMLElement, values: Record<string, number>) => {
  for (const [name, value] of Object.entries(values)) Object.defineProperty(el, name, { value, configurable: true, writable: true });
};
const carousel = (reviews: number, wide: number) => {
  html(
    `<div data-carousel><ul data-carousel-track>${"<li></li>".repeat(reviews)}</ul><div data-carousel-nav hidden><button data-carousel-prev></button><button data-carousel-next></button><p data-carousel-count></p></div></div>`,
  );
  const track = $("ul");
  size(track, { clientWidth: wide, scrollWidth: reviews * 300, scrollLeft: 0 });
  [...track.children].forEach((item, i) => size(item as HTMLElement, { offsetLeft: i * 300 }));
  const moves: number[] = [];
  track.scrollBy = ((to: { left: number }) => moves.push(to.left)) as never;
  startReviewsCarousel();
  return {
    track,
    moves,
    state: () => [
      $("p").textContent,
      $<HTMLButtonElement>("[data-carousel-prev]").disabled,
      $<HTMLButtonElement>("[data-carousel-next]").disabled,
      $("[data-carousel-nav]").hidden,
    ],
  };
};

test("reviews: the counter and the arrows follow the scroll", async () => {
  const { track, moves, state } = carousel(5, 600);
  assert.deepEqual(state(), ["02 / 05", true, false, false]);
  fire($("[data-carousel-next]"), "click");
  fire($("[data-carousel-prev]"), "click");
  assert.deepEqual(moves, [300, -300]);
  size(track, { scrollLeft: 900 });
  fire(track, "scroll");
  await until(() => state()[0] === "05 / 05");
  assert.deepEqual(state().slice(1), [false, true, false]);
  size(track, { clientWidth: 1600, scrollLeft: 0 });
  FakeObserver.see(track, true);
  assert.equal(state()[3], true);
});

test("a single review needs no arrows; an incomplete block is left alone", () => {
  assert.deepEqual(carousel(1, 600).state(), ["01 / 01", true, true, true]);
  html("<div data-carousel></div>");
  startReviewsCarousel();
});

test("before / after: the handle, or a click on the photo, uncovers the other one", () => {
  html(`<div data-compare><img /><input type="range" min="0" max="100" value="50" /></div><div data-compare></div>`);
  const root = $("[data-compare]");
  root.getBoundingClientRect = () => ({ left: 100, width: 200 }) as DOMRect;
  startBeforeAfter();
  const range = $<HTMLInputElement>("input");
  const pos = () => root.style.getPropertyValue("--pos");
  assert.equal(pos(), "50%");
  range.value = "30";
  fire(range, "input");
  assert.equal(pos(), "30%");
  // The end of a drag is a click on the handle: it stays where it is
  fire(range, "click", { clientX: 300 });
  assert.equal(pos(), "30%");
  fire($("img"), "click", { clientX: 250 });
  assert.equal(pos(), "75%");
  assert.equal(document.activeElement, range);
});

const reels = (count: number, code = "") => {
  html(
    Array.from(
      { length: count },
      (
        _,
        i,
      ) => `<div data-reel id="r${i}"><video controls></video><button data-reel-toggle class="hidden" data-label-play="Lire" data-label-pause="Pause"></button>
      <button data-reel-sound class="hidden" data-label-mute="Couper" data-label-unmute="Activer"></button></div>`,
    ).join("") + code,
  );
  let refused = false;
  for (const video of document.querySelectorAll("video")) {
    let paused = true;
    Object.defineProperty(video, "paused", { get: () => paused, configurable: true });
    video.muted = true;
    video.play = async () => {
      if (refused) throw new Error("not allowed");
      paused = false;
      fire(video, "play");
    };
    video.pause = () => {
      paused = true;
      fire(video, "pause");
    };
  }
  startVideoReels();
  const reel = (i: number) => {
    const root = $(`#r${i}`);
    const video = $<HTMLVideoElement>("video", root);
    return { root, video, toggle: $("[data-reel-toggle]", root), sound: $("[data-reel-sound]", root), playing: () => !video.paused };
  };
  return { reel, refuse: () => (refused = true) };
};

test("videos play on screen and stop out of it; the visitor's pause wins", () => {
  const { root, video, toggle, playing } = reels(1).reel(0);
  assert.deepEqual([video.controls, toggle.classList.contains("hidden")], [false, false]);
  FakeObserver.see(root, false);
  FakeObserver.see(root, true);
  assert.deepEqual([playing(), toggle.getAttribute("aria-label"), root.hasAttribute("data-paused")], [true, "Pause", false]);
  FakeObserver.see(root, false);
  assert.deepEqual([playing(), toggle.getAttribute("aria-label")], [false, "Lire"]);
  FakeObserver.see(root, true);
  fire(toggle, "click");
  FakeObserver.see(root, false);
  FakeObserver.see(root, true);
  assert.equal(playing(), false);
  fire(toggle, "click");
  assert.equal(playing(), true);
});

test("one video speaks at a time, and comes back muted", () => {
  const { reel } = reels(2);
  const [a, b] = [reel(0), reel(1)];
  fire(a.sound, "click");
  assert.deepEqual(
    [a.video.muted, a.playing(), a.sound.getAttribute("aria-label"), a.sound.getAttribute("aria-pressed")],
    [false, true, "Couper", "true"],
  );
  fire(b.sound, "click");
  assert.deepEqual(
    [a.video.muted, b.video.muted, a.root.hasAttribute("data-sound"), b.root.hasAttribute("data-sound")],
    [true, false, false, true],
  );
  fire(b.sound, "click");
  assert.deepEqual([b.video.muted, b.playing(), b.sound.getAttribute("aria-label")], [true, true, "Activer"]);
  fire(b.sound, "click");
  FakeObserver.see(b.root, false);
  assert.equal(b.video.muted, true);
});

test("videos: calm visitors, refused autoplay, silent or broken blocks", async () => {
  media.matching.add(CALM);
  const calm = reels(1).reel(0);
  FakeObserver.see(calm.root, true);
  assert.equal(calm.playing(), false);
  media.matching.clear();
  const { reel, refuse } = reels(
    1,
    `<div data-reel></div><div data-reel id="silent"><video></video><button data-reel-toggle></button></div><div data-reel id="wordless"><video></video><button data-reel-toggle></button><button data-reel-sound></button></div>`,
  );
  refuse();
  FakeObserver.see(reel(0).root, true);
  await until(() => reel(0).root.hasAttribute("data-paused"));
  const silent = $<HTMLVideoElement>("#silent video");
  fire(silent, "pause");
  assert.equal($("#silent button").getAttribute("aria-label"), "");
  fire($("#wordless [data-reel-sound]"), "click");
  assert.equal($("#wordless [data-reel-sound]").getAttribute("aria-label"), "");
  FakeObserver.see($("#wordless"), false);
  // Without a sound button, leaving the screen still mutes
  Object.defineProperty(silent, "paused", { value: false });
  silent.muted = false;
  FakeObserver.see($("#silent"), false);
  assert.equal(silent.muted, true);
  FakeObserver.all.at(-1)?.notify([]);
});

const contact = ({ messages = true, success = true } = {}) => {
  html(`<div><form data-contact action="https://example.test/api/messages" ${messages ? 'data-msg-required="Requis" data-msg-email="E-mail ?" data-msg-failed="Raté" data-msg-sending="Envoi" data-msg-too-many="Trop"' : ""}>
    <input id="name" name="name" required class="border-graphite" aria-describedby="help" />
    <div class="relative"><input id="email" name="email" type="email" required class="border-graphite" /></div>
    <input type="radio" name="goal" value="Force" checked /><input name="website" /><textarea id="message" name="message"></textarea>
    <p data-form-status></p><button type="submit"></button></form>${success ? "<div data-form-success hidden><h2 data-success-title tabindex='-1'></h2></div>" : ""}</div>`);
  startContactForm();
  const field = (id: string) => $<HTMLInputElement>(`#${id}`);
  const error = (id: string) => document.getElementById(`${id}-error`)?.textContent;
  const send = () => fire($("form"), "submit");
  return { field, error, send, status: () => $("[data-form-status]").textContent, submit: $<HTMLButtonElement>("button") };
};

test("contact form: mistakes are named, tied to their field, and go as they are fixed", () => {
  const calls = fakeApi(() => Response.json({}));
  const { field, error, send } = contact();
  // Nothing is flagged before the first try
  fire(field("name"), "blur");
  fire(field("name"), "input");
  assert.equal(error("name"), undefined);
  field("email").value = "pas un e-mail";
  send();
  assert.deepEqual([error("name"), error("email"), calls.length], ["Requis", "E-mail ?", 0]);
  assert.equal(document.activeElement, field("name"));
  assert.deepEqual(
    [field("name").getAttribute("aria-describedby"), field("name").getAttribute("aria-invalid")],
    ["name-error help", "true"],
  );
  assert.equal($(".relative").nextElementSibling?.id, "email-error");
  send();
  assert.equal(document.querySelectorAll("#name-error").length, 1);

  field("name").value = "Léa";
  fire(field("name"), "input");
  assert.deepEqual(
    [error("name"), field("name").getAttribute("aria-describedby"), field("name").className],
    [undefined, "help", "border-graphite"],
  );
  field("email").value = "lea@example.test";
  fire(field("email"), "blur");
  assert.deepEqual([error("email"), field("email").hasAttribute("aria-describedby")], [undefined, false]);
});

const filled = (options = {}) => {
  const form = contact(options);
  form.field("name").value = "Léa";
  form.field("email").value = "lea@example.test";
  return form;
};

test("contact form: sent, then the thank-you panel takes the focus", async () => {
  const calls = fakeApi(() => Response.json({ ok: true }, { status: 201 }));
  const { send, status, submit } = filled();
  send();
  assert.deepEqual([status(), submit.disabled], ["Envoi", true]);
  await until(() => $("form").hidden);
  assert.deepEqual(calls[0]?.body, { name: "Léa", email: "lea@example.test", goal: "Force", website: "", message: "" });
  assert.deepEqual([$("[data-form-success]").hidden, document.activeElement, status()], [false, $("h2"), ""]);
  await until(() => !submit.disabled);

  const bare = filled({ success: false });
  bare.send();
  await until(() => !bare.submit.disabled);
  assert.deepEqual([bare.status(), bare.field("name").value], ["", ""]);
});

test("contact form: a failure says so and keeps what was typed", async () => {
  const { field, send, status, submit } = filled();
  for (const [answer, message] of [
    [() => new Response("", { status: 429 }), "Trop"],
    [() => new Response("", { status: 500 }), "Raté"],
    [
      () => {
        throw new TypeError("fetch failed");
      },
      "Raté",
    ],
  ] as const) {
    fakeApi(answer);
    send();
    await until(() => !submit.disabled);
    assert.equal(status(), message);
  }
  assert.equal(field("name").value, "Léa");
  const { error, send: sendBare } = contact({ messages: false });
  sendBare();
  assert.equal(error("name"), undefined);
});
