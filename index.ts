/*
 * video — a silent film behind a banner, and a film with sound that waits
 * for a press.
 *
 * The banner:
 *     <section data-pg-video="banner">
 *         <div class="pg-imageGroup">
 *             <picture>
 *                 <source media="(min-width: 48rem)" srcset="banner-wide.jpg" />
 *                 <img src="banner-phone.jpg" alt="" fetchpriority="high" />
 *             </picture>
 *             <video muted loop playsinline preload="none">
 *                 <source media="(min-width: 48rem)" src="banner-wide.mp4" type="video/mp4" />
 *                 <source src="banner-phone.mp4" type="video/mp4" />
 *             </video>
 *         </div>
 *         <div data-pg-video-content>
 *             <h1>…</h1>
 *             <div data-pg-video-controls>
 *                 <button type="button" data-pg-video-sound hidden>…</button>
 *                 <button type="button" data-pg-video-toggle hidden>
 *                     <span data-pg-video-if="paused"><svg …/><span data-pg-video-text>Play video</span></span>
 *                     <span data-pg-video-if="playing"><svg …/><span data-pg-video-text>Pause video</span></span>
 *                 </button>
 *             </div>
 *         </div>
 *     </section>
 *
 * The picture is there at once; the film is asked for after it, plays once
 * the browser has enough to go on without stopping, and fades in over it.
 * It plays only while it is on screen and the tab is shown.
 *
 * data-pg-video-offscreen, on the section — scrolled past:
 *     pause    it stops, and goes on when it is back (the default)
 *     play     once seen, it plays on
 *
 * It does not start by itself when the browser refuses — an iPhone in low
 * power mode —, with reduced motion, with the visitor's data saver on, or
 * on a connection slower than data-pg-video-min-speed (Mbit/s; only
 * Chrome and its kin tell). Then the state is "blocked" and the picture
 * stays; a press on the button plays it all the same.
 *
 * data-pg-video-button, on the section — the play/pause button:
 *     always   there all the time (the default)
 *     blocked  only once the film did not start by itself
 *     never    not at all
 *
 * A screen that changes — a phone turned — to another <source>: that film,
 * from its start.
 *
 * Its file can't be had: the picture stays, the buttons go. The connection
 * back, it is asked for again.
 *
 * The film, pressed to play:
 *     <div class="pg-imageGroup" data-pg-video="film">
 *         <img src="film.jpg" alt="" />
 *         <a data-pg-video-play href="film.mp4" aria-label="Play: our film">▶</a>
 *     </div>
 *
 * The link's address says what plays: a file in the browser's own player, a
 * YouTube or Vimeo page in theirs. Nothing of it is asked for until the
 * press. Files for phone and wide screens: a <video> with its sources in
 * the box, and a <button> for the link. One sound at a time: a film
 * starting holds the others, and the banners go quiet.
 *
 * Till the film plays its picture stays, with a ring around the mark. It
 * couldn't be had: the picture is back, and this shows, in the box:
 *         <div data-pg-video-failed hidden>
 *             Couldn't play. <button type="button" data-pg-video-retry>Try again</button>
 *         </div>
 *
 * On the root, for CSS: data-pg-video-state — idle, loading, playing,
 * paused, blocked, failed —, data-pg-video-shown once the film is in
 * sight, data-pg-video-muted on a banner without sound.
 *
 * Event, on the root, bubbling: pg-video:state — detail: { state }.
 */

export const VERSION = "1.1.0";

export type VideoState = "idle" | "loading" | "playing" | "paused" | "blocked" | "failed";

interface Banner {
    root: HTMLElement;
    video: HTMLVideoElement;
    /** The visitor stopped it: it stays so. */
    held: boolean;
    /** The visitor pressed play: reduced motion and the like no longer count. */
    wanted: boolean;
    inSight: boolean;
    /** It has been on screen: with offscreen="play" it plays on from then. */
    seen: boolean;
    /** The browser said no. */
    refused: boolean;
    failed: boolean;
    /** It did not start by itself, once: the "blocked" button stays. */
    offered: boolean;
    /** Asked for: its file is on the way, or here. */
    begun: boolean;
    /** Between being asked to play and playing. */
    busy: boolean;
    shown: boolean;
    muted: boolean;
    /** Each start its own number: one overtaken by a pause ends quietly. */
    turn: number;
    picked: HTMLSourceElement | null;
    off: (() => void)[];
}

interface Film {
    root: HTMLElement;
    player: HTMLVideoElement | HTMLIFrameElement;
    /** Put there by the press: taken away again. */
    made: boolean;
    /** It plays: in sight, over its picture. */
    shown: boolean;
    off: (() => void)[];
}

const P = "data-pg-video";
const at = (name: string) => `[${P}-${name}]`;

/** How long the film may gather before it plays anyway. */
const PATIENCE = 4000;
/** How long the picture may hold the film back. */
const COVER = 3000;

const banners = new Map<HTMLElement, Banner>();
const films = new Map<HTMLElement, Film>();
let running = 0;
let halt: () => void = () => {};
let still: MediaQueryList | null = null;

const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));
const once = (target: EventTarget, names: string[]) =>
    new Promise<void>((done) => {
        const end = () => {
            names.forEach((n) => target.removeEventListener(n, end));
            done();
        };
        names.forEach((n) => target.addEventListener(n, end));
    });

/** None of its files could be had. With <source>s the video has no `error` of
 *  its own, and play() is never answered: this is how it says so. */
const lost = (video: HTMLVideoElement) => Boolean(video.error) || video.networkState === HTMLMediaElement.NETWORK_NO_SOURCE;
/** `error` comes from the <source> before the next one is tried. */
const NEXT = 50;

/** data-pg-video-state, and its event when it is another. */
function say(root: HTMLElement, state: VideoState): void {
    if (root.getAttribute(`${P}-state`) === state) return;
    root.setAttribute(`${P}-state`, state);
    root.dispatchEvent(new CustomEvent("pg-video:state", { bubbles: true, detail: { state } }));
}

/* ---------- The banner ---------- */

/** May it start by itself here? The browser's own answer comes later. */
function welcome(b: Banner): boolean {
    if (still?.matches) return false;
    const net = (navigator as { connection?: { saveData?: boolean; downlink?: number } }).connection;
    if (net?.saveData) return false;
    const least = Number(b.root.getAttribute(`${P}-min-speed`));
    return !(least > 0 && net?.downlink !== undefined && net.downlink < least);
}

function stateOf(b: Banner): VideoState {
    if (b.failed) return "failed";
    if (b.busy) return b.shown ? "playing" : "loading";
    if (!b.video.paused) return "playing";
    if (!b.held && (b.refused || (!b.wanted && !welcome(b)))) return "blocked";
    return b.shown || b.held ? "paused" : "idle";
}

function draw(b: Banner): void {
    const state = stateOf(b);
    if (state === "blocked") b.offered = true;
    b.root.toggleAttribute(`${P}-shown`, b.shown);
    b.root.toggleAttribute(`${P}-muted`, b.muted);
    const when = b.root.getAttribute(`${P}-button`);
    const there = !b.failed && when !== "never" && (when !== "blocked" || b.offered);
    b.root.querySelectorAll<HTMLElement>(at("toggle")).forEach((el) => (el.hidden = !there));
    b.root.querySelectorAll<HTMLElement>(at("sound")).forEach((el) => (el.hidden = !b.shown));
    say(b.root, state);
}

/** The <source> this screen takes: the first whose media fits. */
function pick(video: HTMLVideoElement): HTMLSourceElement | null {
    return [...video.querySelectorAll("source")].find((s) => !s.media || matchMedia(s.media).matches) || null;
}

/** The picture first: the film does not take its place on the line. */
async function cover(root: HTMLElement): Promise<void> {
    const img = root.querySelector("img");
    if (!img || img.complete) return;
    await Promise.race([once(img, ["load", "error"]), wait(COVER)]);
}

/** A frame of it drawn: from then on it can be shown. */
function drawn(video: HTMLVideoElement): Promise<void> {
    if (!video.requestVideoFrameCallback) return Promise.resolve();
    return Promise.race([new Promise<void>((done) => video.requestVideoFrameCallback(() => done())), wait(500)]);
}

async function start(b: Banner): Promise<void> {
    if (b.busy || (b.shown && !b.video.paused)) return;
    const { video } = b;
    const turn = ++b.turn;
    const overtaken = () => b.turn !== turn;
    b.busy = true;
    draw(b);
    if (!b.begun) {
        // A press goes straight to play(): Safari counts it only then.
        if (!b.wanted) {
            await cover(b.root);
            if (overtaken()) return;
        }
        b.begun = true;
        b.picked = pick(video);
        // Out of a <template>, it looked for its file before it was on the page.
        if (lost(video)) video.load();
        video.preload = "auto";
    }
    video.muted = b.muted;
    try {
        // Asked to play at once: the answer says whether it may, and an
        // iPhone loads nothing before it. With too little to go on, it holds
        // behind the picture while more comes.
        await video.play();
        if (overtaken()) return;
        if (!b.shown && !b.wanted && video.readyState < HTMLMediaElement.HAVE_ENOUGH_DATA) {
            video.pause();
            await Promise.race([once(video, ["canplaythrough", "error"]), wait(PATIENCE)]);
            if (overtaken()) return;
            await video.play();
            if (overtaken()) return;
        }
        if (!b.shown) await drawn(video);
        if (overtaken()) return;
        b.shown = true;
        b.refused = false;
    } catch (error) {
        if (overtaken()) return;
        const { name } = error as DOMException;
        if (name === "NotAllowedError" && !b.muted) {
            // With sound it may not start again by itself: silent, it may.
            b.muted = true;
            b.busy = false;
            return start(b);
        }
        if (name === "NotAllowedError") b.refused = true;
        else if (name !== "AbortError") b.failed = true;
    }
    b.busy = false;
    draw(b);
}

function stop(b: Banner): void {
    b.turn++;
    b.busy = false;
    if (!b.video.paused) b.video.pause();
}

/** Playing or not: the one place that decides. */
function settle(b: Banner): void {
    const here = b.inSight || (b.seen && b.root.getAttribute(`${P}-offscreen`) === "play");
    const may = !b.failed && !b.held && here && !document.hidden && (b.wanted || (!b.refused && welcome(b)));
    if (may) void start(b);
    else stop(b);
    draw(b);
}

/** Another screen, another file: from its start, behind the picture. */
function swap(b: Banner): void {
    if (!b.begun || pick(b.video) === b.picked) return;
    stop(b);
    b.shown = false;
    b.failed = false;
    b.picked = pick(b.video);
    b.root.removeAttribute(`${P}-shown`);
    b.video.load();
    settle(b);
}

function press(b: Banner): void {
    if (b.busy || !b.video.paused) b.held = true;
    else {
        b.held = false;
        b.wanted = true;
        b.refused = false;
    }
    settle(b);
}

function sound(b: Banner): void {
    b.muted = !b.muted;
    b.video.muted = b.muted;
    if (!b.muted) {
        hush(b.root);
        if (b.video.paused && !b.busy) {
            press(b);
            return;
        }
    }
    draw(b);
}

function take(root: HTMLElement, sight: IntersectionObserver): void {
    const video = root.querySelector("video");
    if (!video || banners.has(root)) return;
    const b: Banner = {
        root,
        video,
        held: false,
        wanted: false,
        inSight: false,
        seen: false,
        refused: false,
        failed: false,
        offered: false,
        begun: false,
        busy: false,
        shown: false,
        muted: true,
        turn: 0,
        picked: null,
        off: [],
    };
    // React leaves the attribute out of its HTML: said here too.
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    banners.set(root, b);

    const listen = (target: EventTarget, name: string, fn: () => void, capture = false) => {
        target.addEventListener(name, fn, capture);
        b.off.push(() => target.removeEventListener(name, fn, capture));
    };
    // Stopped by something else — the system, a call: the button says so.
    listen(video, "pause", () => b.busy || draw(b));
    listen(video, "playing", () => b.busy || draw(b));
    const onError = () =>
        setTimeout(() => {
            if (!lost(video) || banners.get(root) !== b) return;
            stop(b);
            b.failed = true;
            b.shown = false;
            draw(b);
        }, NEXT);
    // The <source>s' too: theirs doesn't bubble.
    listen(video, "error", onError, true);
    new Set([...video.querySelectorAll("source")].map((s) => s.media).filter(Boolean)).forEach((media) =>
        listen(matchMedia(media), "change", () => swap(b)),
    );
    sight.observe(root);
    draw(b);
}

function drop(b: Banner, sight: IntersectionObserver): void {
    stop(b);
    b.off.forEach((off) => off());
    sight.unobserve(b.root);
    banners.delete(b.root);
    [`${P}-state`, `${P}-shown`, `${P}-muted`].forEach((name) => b.root.removeAttribute(name));
    b.root.querySelectorAll<HTMLElement>(`${at("toggle")}, ${at("sound")}`).forEach((el) => (el.hidden = true));
}

/* ---------- The film, pressed to play ---------- */

/* YouTube's t= — 90, 90s, 1m30s — in seconds. */
function seconds(t: string): number {
    if (/^\d+$/.test(t)) return Number(t);
    const m = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.exec(t);
    return m ? Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0) : 0;
}

/** A YouTube or Vimeo page's address, as its player's — playing at once, the
 *  address's own settings kept. Any other: null. */
function embedOf(href: string): string | null {
    const url = new URL(href, location.href);
    const host = url.hostname.replace(/^www\.|^m\./, "");
    const parts = url.pathname.split("/").filter(Boolean);
    if (host === "youtu.be" || /(^|\.)youtube(-nocookie)?\.com$/.test(host)) {
        const id =
            host === "youtu.be"
                ? parts[0]
                : (url.searchParams.get("v") ?? (["embed", "shorts", "live", "v"].includes(parts[0]) ? parts[1] : ""));
        const query = new URLSearchParams();
        url.searchParams.forEach((value, key) => {
            if (key === "t") query.set("start", String(seconds(value)));
            else if (!["v", "si", "feature", "list", "index", "pp"].includes(key)) query.set(key, value);
        });
        query.set("autoplay", "1");
        query.set("playsinline", "1");
        if (!query.has("rel")) query.set("rel", "0");
        return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id ?? "")}?${query}`;
    }
    if (/(^|\.)vimeo\.com$/.test(host)) {
        const n = parts.findIndex((p) => /^\d+$/.test(p));
        const query = new URLSearchParams(url.search);
        // An unlisted video's key: vimeo.com/123/abc.
        const key = n >= 0 ? parts[n + 1] : undefined;
        if (key && /^[0-9a-f]+$/i.test(key) && !query.has("h")) query.set("h", key);
        query.set("autoplay", "1");
        if (!query.has("dnt")) query.set("dnt", "1");
        return `https://player.vimeo.com/video/${n >= 0 ? parts[n] : ""}?${query}${url.hash}`;
    }
    return null;
}

/** One sound at a time: every other film holds, every other banner is quiet.
 *  A player out of reach — YouTube's, Vimeo's — is taken away. */
function hush(root: HTMLElement): void {
    films.forEach((film) => {
        if (film.root === root) return;
        if (film.shown && film.player instanceof HTMLVideoElement) film.player.pause();
        else close(film);
    });
    banners.forEach((b) => {
        if (b.root === root || b.muted) return;
        b.muted = true;
        b.video.muted = true;
        draw(b);
    });
}

function open(root: HTMLElement, button: HTMLElement): void {
    if (films.has(root)) return;
    const name = button.getAttribute("aria-label") || button.textContent?.trim() || "";
    const own = root.querySelector("video");
    const href = button.getAttribute("href");
    const embed = !own && href ? embedOf(href) : null;
    if (!own && !href) return;

    const film: Film = {
        root,
        player: own || document.createElement(embed ? "iframe" : "video"),
        made: !own,
        shown: false,
        off: [],
    };
    const { player } = film;
    films.set(root, film);
    hush(root);
    const listen = (event: string, fn: () => void, capture = false) => {
        player.addEventListener(event, fn, capture);
        film.off.push(() => player.removeEventListener(event, fn, capture));
    };
    // Till then the picture stays, and a ring says that it is on its way.
    const show = () => {
        if (films.get(root) !== film || film.shown) return;
        film.shown = true;
        root.setAttribute(`${P}-shown`, "");
        say(root, player instanceof HTMLVideoElement && player.paused ? "paused" : "playing");
        const at = document.activeElement;
        if (!at || at === document.body || root.contains(at)) player.focus({ preventScroll: true });
    };

    if (player instanceof HTMLVideoElement) {
        player.controls = true;
        player.playsInline = true;
        listen("play", () => {
            hush(root);
            if (film.shown) say(root, "playing");
        });
        listen("playing", () => {
            if (!film.shown && !player.paused) void drawn(player).then(show);
        });
        listen("pause", () => film.shown && say(root, "paused"));
        // Played out: the picture again, and its button.
        listen("ended", () => close(film));
        listen(
            "error",
            () =>
                setTimeout(() => {
                    // Broken off later on, the player says so itself.
                    if (films.get(root) === film && lost(player) && !(film.shown && player.duration)) close(film, "failed");
                }, NEXT),
            true,
        );
        if (film.made) {
            player.src = href!;
            if (name) player.setAttribute("aria-label", name);
        } else if (lost(player)) player.load();
    } else {
        player.allow = "autoplay; fullscreen; encrypted-media; picture-in-picture";
        player.allowFullscreen = true;
        // YouTube plays nothing for a page that does not say who it is.
        player.referrerPolicy = "strict-origin-when-cross-origin";
        player.title = name;
        player.src = embed!;
        // What is in it can't be seen from here: there is a player, or there
        // is what the browser says instead.
        listen("load", show);
    }
    if (film.made) {
        player.setAttribute(`${P}-player`, "");
        root.append(player);
    }
    fails(root, false);
    say(root, "loading");
    // In the press itself. Refused all the same: the player's own button is
    // there.
    if (player instanceof HTMLVideoElement)
        player.play().catch((error: DOMException) => error.name === "NotAllowedError" && show());
}

const fails = (root: HTMLElement, yes: boolean) =>
    root.querySelectorAll<HTMLElement>(at("failed")).forEach((el) => (el.hidden = !yes));

function close(film: Film, state: "idle" | "failed" = "idle"): void {
    const { root, player } = film;
    if (!films.delete(root)) return;
    const button = root.querySelector<HTMLElement>(at("play"));
    const focused = [player, button].includes(document.activeElement as HTMLElement);
    film.off.forEach((off) => off());
    if (player instanceof HTMLVideoElement) {
        player.pause();
        if (document.fullscreenElement === player) void document.exitFullscreen();
        if (!film.made) {
            player.controls = false;
            player.currentTime = 0;
        }
    }
    if (film.made) player.remove();
    root.removeAttribute(`${P}-shown`);
    fails(root, state === "failed");
    say(root, state);
    if (focused) ((state === "failed" && root.querySelector<HTMLElement>(at("retry"))) || button)?.focus({ preventScroll: true });
}

/* ---------- The page ---------- */

/** Every banner and film on the page, those rendered later too. Returns a
 *  function that lets them go. */
export function initVideo(): () => void {
    if (typeof document === "undefined") return () => {};
    let mine = true;
    const letGo = () => {
        if (!mine) return;
        mine = false;
        if (--running === 0) halt();
    };
    if (running++ > 0) return letGo;

    still = matchMedia("(prefers-reduced-motion: reduce)");
    const sight = new IntersectionObserver((entries) =>
        entries.forEach((entry) => {
            const b = banners.get(entry.target as HTMLElement);
            if (!b) return;
            b.inSight = entry.isIntersecting;
            if (b.inSight) b.seen = true;
            settle(b);
        }),
    );
    const all = () => banners.forEach(settle);
    // The connection is back: what couldn't be had, again.
    const onOnline = () =>
        banners.forEach((b) => {
            if (!b.failed) return;
            b.failed = false;
            b.video.load();
            settle(b);
        });
    const look = () => {
        banners.forEach((b) => (b.root.isConnected && b.root.contains(b.video) ? null : drop(b, sight)));
        films.forEach((film) => (film.root.isConnected ? null : close(film)));
        document.querySelectorAll<HTMLElement>(`[${P}="banner"]`).forEach((root) => take(root, sight));
    };

    const onClick = (event: MouseEvent) => {
        const target = event.target instanceof Element ? event.target : null;
        const el = target?.closest<HTMLElement>(`${at("toggle")}, ${at("sound")}, ${at("play")}, ${at("retry")}`);
        const root = el?.closest<HTMLElement>(`[${P}]`);
        if (!el || !root) return;
        if (el.matches(at("play"))) {
            // A new tab asked for: the link's own.
            if (root.getAttribute(P) !== "film" || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            open(root, el);
            return;
        }
        if (el.matches(at("retry"))) {
            const play = root.querySelector<HTMLElement>(at("play"));
            if (play && root.getAttribute(P) === "film") open(root, play);
            return;
        }
        const b = banners.get(root);
        if (!b) return;
        // A banner that is itself a link is not followed.
        event.preventDefault();
        if (el.matches(at("sound"))) sound(b);
        else press(b);
    };
    const watcher = new MutationObserver((changes) => {
        look();
        // A button's setting changed, or buttons rendered again.
        const touched = new Set<Banner>();
        changes.forEach(({ target }) => {
            const root = (target as Element).closest?.<HTMLElement>(`[${P}]`);
            const b = root && banners.get(root);
            if (b) touched.add(b);
        });
        touched.forEach(settle);
    });

    document.addEventListener("click", onClick);
    document.addEventListener("visibilitychange", all);
    // Back with the back button: iOS left it paused.
    addEventListener("pageshow", all);
    addEventListener("online", onOnline);
    still.addEventListener("change", all);
    watcher.observe(document.documentElement, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: [P, `${P}-button`, `${P}-min-speed`, `${P}-offscreen`],
    });
    look();

    halt = () => {
        watcher.disconnect();
        document.removeEventListener("click", onClick);
        document.removeEventListener("visibilitychange", all);
        removeEventListener("pageshow", all);
        removeEventListener("online", onOnline);
        still?.removeEventListener("change", all);
        films.forEach((film) => close(film));
        banners.forEach((b) => drop(b, sight));
        sight.disconnect();
    };
    return letGo;
}
