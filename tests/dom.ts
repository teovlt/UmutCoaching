// A browser page for the scripts of /admin and of the public site: happy-dom's
// window laid over Node's globals. Import it before the script under test.
import { Window } from "happy-dom";

const NodeEvent = globalThis.Event;
/** Node's own, which takes the files of a Response (happy-dom's only takes its own) */
export const NodeFormData = globalThis.FormData;

export const page = new Window({ url: "https://example.test/admin/faq", settings: { fetch: { disableSameOriginPolicy: true } } });

const names = [
  "window",
  "document",
  "localStorage",
  "location",
  "CSS",
  "FormData",
  "Element",
  "HTMLElement",
  "HTMLSelectElement",
  "Event",
  "KeyboardEvent",
  "MouseEvent",
  "CustomEvent",
  "history",
] as const;
for (const name of names) {
  const value = name === "window" ? page : (page as unknown as Record<string, unknown>)[name];
  Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
}
globalThis.requestAnimationFrame = ((run: () => void) => setTimeout(run, 0)) as never;
globalThis.cancelAnimationFrame = ((id: number) => clearTimeout(id)) as never;

/** Where the page was sent, instead of leaving it */
export const visited: string[] = [];
page.location.assign = (url: string | URL) => void visited.push(String(url));
page.location.replace = (url: string | URL) => void visited.push(String(url));
page.location.reload = () => void visited.push("reload");

/** Opens another address, without loading anything */
export const goTo = (path: string) => page.happyDOM.setURL(new URL(path, "https://example.test").href);

/** What the screen and the visitor's settings answer to matchMedia: the queries listed here match */
export const media = { matching: new Set<string>(), listeners: new Map<string, (event: { matches: boolean }) => void>() };
const matchMedia = (query: string) => ({
  get matches() {
    return media.matching.has(query);
  },
  addEventListener: (_type: string, run: (event: { matches: boolean }) => void) => void media.listeners.set(query, run),
});
export const CALM = "(prefers-reduced-motion: reduce)";

type Entry = { target: Element; isIntersecting: boolean; boundingClientRect?: { top: number } };
/** Stands for IntersectionObserver and ResizeObserver: the test says what is seen */
export class FakeObserver {
  static all: FakeObserver[] = [];
  watched = new Set<Element>();
  notify: (entries: Entry[]) => void;
  constructor(notify: (entries: Entry[]) => void) {
    this.notify = notify;
    FakeObserver.all.push(this);
  }
  observe(el: Element) {
    this.watched.add(el);
  }
  unobserve(el: Element) {
    this.watched.delete(el);
  }
  /** Tells everyone watching `target` whether it is on screen */
  static see(target: Element, isIntersecting: boolean) {
    for (const observer of FakeObserver.all) if (observer.watched.has(target)) observer.notify([{ target, isIntersecting }]);
  }
}
for (const where of [page, globalThis])
  Object.assign(where, { matchMedia, IntersectionObserver: FakeObserver, ResizeObserver: FakeObserver });

export const html = (code: string) => {
  document.body.innerHTML = code;
  return document.body;
};
export const $ = <T extends HTMLElement = HTMLElement>(selector: string, from: ParentNode = document) => {
  const found = from.querySelector<T>(selector);
  if (!found) throw new Error(`Nothing matches ${selector}`);
  return found;
};
export const fire = (target: EventTarget, type: string, more: object = {}) => {
  const event = Object.assign(new Event(type, { bubbles: true, cancelable: true }), more);
  target.dispatchEvent(event);
  return event;
};
export const until = async (check: () => unknown) => {
  for (let i = 0; i < 200; i++) {
    if (check()) return;
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
  throw new Error("Never happened");
};

export interface Call {
  method: string;
  path: string;
  body: unknown;
  headers: Headers;
}
/** Replaces fetch: `answer` gives the response, or throws like a cut network. Returns the calls made. */
export const fakeApi = (answer: (call: Call) => Response | Promise<Response>) => {
  const calls: Call[] = [];
  globalThis.fetch = (async (url: string, init: RequestInit = {}) => {
    const call = {
      method: init.method ?? "GET",
      path: String(url),
      body: typeof init.body === "string" ? JSON.parse(init.body) : init.body,
      headers: new Headers(init.headers),
    };
    calls.push(call);
    return answer(call);
  }) as typeof fetch;
  return calls;
};

/** Stands for XMLHttpRequest: each upload waits for the test to answer it */
export class FakeUpload {
  static all: FakeUpload[] = [];
  static get last() {
    return FakeUpload.all.at(-1) as FakeUpload;
  }
  upload = new EventTarget();
  events = new EventTarget();
  headers: Record<string, string> = {};
  status = 0;
  statusText = "";
  responseText = "";
  path = "";
  body: unknown;
  constructor() {
    FakeUpload.all.push(this);
  }
  open(_method: string, path: string) {
    this.path = path;
  }
  setRequestHeader(name: string, value: string) {
    this.headers[name] = value;
  }
  addEventListener(type: string, run: () => void) {
    this.events.addEventListener(type, run);
  }
  send(body: unknown) {
    this.body = body;
  }
  progress(more: object) {
    this.upload.dispatchEvent(Object.assign(new NodeEvent("progress"), more));
  }
  sent() {
    this.upload.dispatchEvent(new NodeEvent("load"));
  }
  answer(status: number, responseText: string, statusText = "") {
    Object.assign(this, { status, responseText, statusText });
    this.events.dispatchEvent(new NodeEvent("load"));
  }
  fail() {
    this.events.dispatchEvent(new NodeEvent("error"));
  }
}
globalThis.XMLHttpRequest = FakeUpload as never;

/** Puts a file in a file input, as if it had been chosen */
export const choose = (input: HTMLElement, file: { size: number } | undefined) => {
  Object.defineProperty(input, "files", { value: file ? [file] : [], configurable: true });
  Object.defineProperty(input, "value", { value: "", configurable: true, writable: true });
  fire(input, "change");
};
