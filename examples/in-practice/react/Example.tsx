"use client";

import { type CSSProperties, type ReactNode, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { ReactLenis, useLenis } from "lenis/react";
import { initFancybox } from "@plusguard/fancybox";
import { initImage } from "@plusguard/image";
import { initLoadingProgress, startLoading } from "@plusguard/loading-progress";
import { initScrollbar } from "@plusguard/scrollbar";
import { initVideo } from "@plusguard/video";
import "lenis/dist/lenis.css";
import "@plusguard/video/index.css";
import "@plusguard/fancybox/index.css";
import "@plusguard/image/index.css";
import "@plusguard/skeleton/index.css";
import "@plusguard/loading-progress/index.css";
import "@plusguard/scrollbar/index.css";
import "../example.css";
import * as ANSWER from "./data";
import type { Banner, Film, Shot } from "./data";
// Demo only: the box at the top left. On a site, leave both out.
import { DemoWait, readWait } from "./DemoWait";
import "../demo.css";

/*
 * video, in practice: the same page as examples/react, the way we would build it on a
 * site — with our other packages doing their part.
 *
 *   skeleton           grey before the data, as big as what comes: the banners and
 *                      their words, the films, the card — and a shine over each
 *                      picture's box until its file is there
 *   image              each picture's box is grey until its file is there, and stays
 *                      so if it fails
 *   loading-progress   the line along the top until all of it is there, and again for
 *                      a film pressed, until it plays
 *   fancybox           the film on the card, opened large
 *   scrollbar, Lenis   Plus Scroll: the page's scroll and its bar — what we
 *                      recommend; the page works the same without them. Both stand
 *                      still while the film is open
 *
 * The grey is for the pictures: a film on its way keeps its picture, and a pressed one
 * has the package's own ring. On the skeleton every site of ours has:
 * .pg-body > .pg-bodyUp + .pg-bodyDown.
 *
 * Next (App Router). Mount once, high in the tree — the root layout:
 *
 *   <body>
 *       <LoadingLine />
 *       <PlusGuard />
 *       <SmoothScroll />
 *       <Bar />
 *       <div className="pg-body">…</div>
 *   </body>
 *
 * On Next, loading-progress wants to hear of a route change as well:
 * doneLoading(), in its README.
 *
 * video looks for banners as they come: rendered later — a route change, an answer
 * that arrives — they start too, and stop when React takes them away.
 */
export function PlusGuard() {
    // A layout effect: it runs before the page is drawn, so nothing comes in
    // before the packages are there to see it.
    useLayoutEffect(() => {
        const stops = [initLoadingProgress(), initImage(), initVideo(), initFancybox(), initScrollbar()];

        // A film pressed: the line runs again until it plays, or can't be had — the
        // package says so on its box. There at once, no line.
        const onPress = (event: MouseEvent) => {
            // After initVideo: it has begun by now.
            const film = (event.target as Element)
                .closest("[data-pg-video-play], [data-pg-video-retry]")
                ?.closest('[data-pg-video="film"]');
            if (film?.getAttribute("data-pg-video-state") !== "loading") return;
            const done = startLoading({ delay: 200 });
            const onState = () => {
                film.removeEventListener("pg-video:state", onState);
                done();
            };
            film.addEventListener("pg-video:state", onState);
            void holdFilm(film);
        };

        // The film on the card opened: the line runs until it is there. On the top layer,
        // after the dialog: seen above it.
        const onOpen = (event: MouseEvent) => {
            // After initFancybox: it has opened by now.
            if (!event.defaultPrevented || !(event.target as Element).closest("a[data-pg-fancybox]")) return;
            const done = startLoading({ delay: 200 });
            const line = document.querySelector<HTMLElement>("[data-pg-loading-progress].line");
            line?.hidePopover();
            line?.showPopover();
            void hold().then(done);
        };
        document.addEventListener("click", onPress);
        document.addEventListener("click", onOpen);
        return () => {
            document.removeEventListener("click", onPress);
            document.removeEventListener("click", onOpen);
            stops.reverse().forEach((stop) => stop());
        };
    }, []);
    return null;
}

const server = () => new Promise((here) => setTimeout(here, readWait()));

/* Demo only: the made-up server keeps a pressed film as long as it kept the page. On a
   site, leave it out. */
async function holdFilm(film: Element) {
    const player = film.querySelector<HTMLIFrameElement | HTMLVideoElement>("iframe, video")!;
    const wait = (event: Event) => {
        if (event.target !== player) return;
        event.stopImmediatePropagation();
        (player as HTMLVideoElement).pause();
    };
    const frame = player instanceof HTMLIFrameElement;
    if (frame) player.remove();
    else document.addEventListener("playing", wait, true);
    await server();
    document.removeEventListener("playing", wait, true);
    if (film.getAttribute("data-pg-video-state") !== "loading") return;
    if (frame) film.append(player);
    else player.play().catch(() => {});
}

/* Demo only: the made-up server keeps the big one as long as it kept the page's. On a
   site: done() at once, in place of hold().then(done). */
async function hold() {
    const parts = document.querySelectorAll('[data-pg-fancybox-slide][aria-busy="true"] :is(source, [data-pg-fancybox-big], video)');
    const files = [...parts].map((part) => {
        const name = part.matches("source") ? "srcset" : "src";
        const file = part.getAttribute(name) ?? "";
        part.removeAttribute(name);
        if (part instanceof HTMLVideoElement) part.load();
        return [part, name, file] as const;
    });
    await server();
    files.forEach(([part, name, file]) => {
        if (!part.isConnected) return;
        part.setAttribute(name, file);
        if (part instanceof HTMLVideoElement) part.play().catch(() => {});
    });
}

/* Written "loading": it runs from the first paint, and fills once the page has
   loaded and nothing on it is aria-busy any more. A popover: see onClick above. */
export function LoadingLine() {
    return <div className="line" popover="manual" data-pg-loading-progress="" data-pg-loading-progress-state="loading" suppressHydrationWarning />;
}

/* Plus Scroll, recommended: Lenis and our own bar. Either works without the
   other, and there is nothing to hand over: the bar reads the real scroll, which
   Lenis moves. autoToggle stops Lenis while the open film locks the page. */
export function SmoothScroll() {
    return (
        <ReactLenis root options={{ autoRaf: true, autoToggle: true }}>
            <LenisHands />
        </ReactLenis>
    );
}

/* Our own bar taken hold of, a glide still running stops there. */
function LenisHands() {
    const lenis = useLenis();
    useEffect(() => {
        if (!lenis) return;
        const onPress = (e: PointerEvent) => {
            if ((e.target as Element).closest('[data-pg-scrollbar=""]')) lenis.scrollTo(lenis.scroll, { immediate: true });
        };
        addEventListener("pointerdown", onPress, true);
        return () => removeEventListener("pointerdown", onPress, true);
    }, [lenis]);
    return null;
}

/* The page's bar: the strip along the edge, the grip you hold, the thumb you
   see. Left out, the browser's own shows. */
export function Bar() {
    return (
        <div data-pg-scrollbar="">
            <div data-pg-scrollbar-grip="">
                <div data-pg-scrollbar-thumb="" />
            </div>
        </div>
    );
}

/* The server, played by a timer: on a site, a fetch — or the server's own HTML,
   with no wait at all. It takes as long as the box at the top left says. The line
   at the top runs meanwhile. */
function useServer<T>(answer: T): T | null {
    const [here, setHere] = useState<T | null>(null);
    useEffect(() => {
        const done = startLoading();
        const timer = setTimeout(() => {
            setHere(answer);
            done();
        }, readWait());
        return () => {
            clearTimeout(timer);
            done();
        };
    }, [answer]);
    return here;
}

// Where the films and their pictures are: examples/media.
const media = (name: string) => new URL(`../../media/${name}`, import.meta.url).href;

/* ---------- Pictures ---------- */

const srcSet = ({ name, width, smaller }: Shot, ext: string) =>
    [...smaller.map((w) => `${media(`${name}-${w}.${ext}`)} ${w}w`), `${media(`${name}.${ext}`)} ${width}w`].join(", ");

/** `wide` from 48rem. `first`: the page's first picture, asked for at once. */
function Picture({ phone, wide, first = false }: { phone: Shot; wide?: Shot; first?: boolean }) {
    return (
        <picture>
            {wide &&
                ["avif", "jpg"].map((ext) => (
                    <source
                        key={ext}
                        type={ext === "avif" ? "image/avif" : undefined}
                        media="(min-width: 48rem)"
                        srcSet={srcSet(wide, ext)}
                        sizes={wide.sizes}
                        width={wide.width}
                        height={wide.height}
                    />
                ))}
            <source type="image/avif" srcSet={srcSet(phone, "avif")} sizes={phone.sizes} />
            <img
                data-pg-image=""
                src={media(`${phone.name}.jpg`)}
                srcSet={srcSet(phone, "jpg")}
                sizes={phone.sizes}
                width={phone.width}
                height={phone.height}
                alt=""
                loading={first ? undefined : "lazy"}
                fetchPriority={first ? "high" : undefined}
            />
        </picture>
    );
}

/** The film's picture again, small: on the card. */
const Card = () => (
    <picture>
        <source type="image/avif" srcSet={CARD("avif")} sizes={CARD_SIZES} />
        <img data-pg-image="" src={media("film-544.jpg")} srcSet={CARD("jpg")} sizes={CARD_SIZES} width={544} height={306} alt="" loading="lazy" />
    </picture>
);

const CARD = (ext: string) => `${media(`film-320.${ext}`)} 320w, ${media(`film-544.${ext}`)} 544w`;
const CARD_SIZES = "(min-width: 48rem) 17rem, 13.5rem";

/* ---------- Icons ---------- */

const Icon = ({ d }: { d: string }) => (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
        <path d={d} />
    </svg>
);
const PLAY = "M8 5.5v13l10.5-6.5z";
const PAUSE = "M8.5 5.5v13M15.5 5.5v13";
const MUTED = "M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16 9.5l5 5M21 9.5l-5 5";
const SOUND = "M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11";

/* A picture's box has image's and skeleton's marks: grey, and a shine over it, until
   the file is there. */
const BOX = { className: "pg-imageGroup", "data-pg-image-frame": "", "data-pg-skeleton": "" };

/* Lines still to come: how many of them, and how wide the last one is — each from the
   width in its name. */
function Lines({ as: Tag = "p", ...at }: { as?: "h1" | "h2" | "h3" | "p" | "span" } & Record<string, unknown>) {
    const style = Object.fromEntries(Object.entries(at).map(([name, value]) => [`--${name}`, String(value)]));
    return <Tag data-pg-skeleton="text" style={style as CSSProperties} />;
}

/* ---------- The banner ---------- */

export function VideoBanner({
    id,
    className,
    label,
    title,
    text,
    phone,
    wide,
    sound = false,
    button = "always",
    minSpeed,
    offscreen = "pause",
    first = false,
}: Banner & {
    button?: "always" | "blocked" | "never";
    /** Mbit/s: slower, and the picture stays. */
    minSpeed?: number;
    /** Scrolled past: it stops, or plays on. */
    offscreen?: "pause" | "play";
    /** The page's first banner: its picture is asked for at once. */
    first?: boolean;
}) {
    const Title = first ? "h1" : "h2";
    return (
        <section
            id={id}
            className={className}
            aria-label={label}
            data-pg-video="banner"
            data-pg-video-button={button}
            data-pg-video-min-speed={minSpeed}
            data-pg-video-offscreen={offscreen}
        >
            <div {...BOX}>
                <Picture phone={phone.picture} wide={wide?.picture} first={first} />
                <video muted loop playsInline preload="none">
                    {wide && <source media="(min-width: 48rem)" src={media(wide.film)} type="video/mp4" />}
                    <source src={media(phone.film)} type="video/mp4" />
                </video>
            </div>
            <div className="over" data-pg-video-content>
                <Title>{title}</Title>
                <p>{text}</p>
                <div data-pg-video-controls>
                    {sound && (
                        <button type="button" data-pg-video-sound hidden>
                            <span data-pg-video-if="muted">
                                <Icon d={MUTED} />
                                <span data-pg-video-text>Sound on</span>
                            </span>
                            <span data-pg-video-if="sounding">
                                <Icon d={SOUND} />
                                <span data-pg-video-text>Sound off</span>
                            </span>
                        </button>
                    )}
                    <button type="button" data-pg-video-toggle hidden>
                        <span data-pg-video-if="paused">
                            <Icon d={PLAY} />
                            <span data-pg-video-text>Play video</span>
                        </span>
                        <span data-pg-video-if="playing">
                            <Icon d={PAUSE} />
                            <span data-pg-video-text>Pause video</span>
                        </span>
                    </button>
                </div>
            </div>
        </section>
    );
}

/* The grey one: the same box and the same places. */
function BannerWaiting({ className, label, children }: { className?: string; label: string; children: ReactNode }) {
    return (
        <section className={className} data-pg-video="banner" aria-busy="true" aria-label={label}>
            <div className="pg-imageGroup" data-pg-skeleton="" />
            <div className="over" data-pg-video-content>
                {children}
            </div>
        </section>
    );
}

/* ---------- Films, pressed to play ---------- */

/* Shown when the film couldn't be had. */
const Failed = () => (
    <div data-pg-video-failed hidden>
        Couldn&apos;t play{" "}
        <button type="button" data-pg-video-retry>
            Try again
        </button>
    </div>
);

export function VideoFilm(film: Film) {
    const label = `Play: ${film.title}`;
    return (
        <div {...BOX} data-pg-video="film">
            {"href" in film ? (
                <>
                    <Picture phone={film.picture} />
                    <a data-pg-video-play href={film.href} aria-label={label}>
                        <Icon d={PLAY} />
                    </a>
                </>
            ) : (
                <>
                    <Picture phone={film.phone.picture} wide={film.wide.picture} />
                    <video playsInline preload="none">
                        <source media="(min-width: 48rem)" src={media(film.wide.film)} type="video/mp4" />
                        <source src={media(film.phone.film)} type="video/mp4" />
                    </video>
                    <button type="button" data-pg-video-play aria-label={label}>
                        <Icon d={PLAY} />
                    </button>
                </>
            )}
            <Failed />
        </div>
    );
}

export function Films({ films }: { films: Film[] }) {
    return (
        <ul className="films" data-pg-loading-progress="off">
            {films.map((film) => (
                <li key={film.title}>
                    <VideoFilm {...film} />
                    <h3>{film.heading}</h3>
                    <p>{film.text}</p>
                </li>
            ))}
        </ul>
    );
}
function FilmsWaiting() {
    return (
        <ul className="films" aria-busy="true">
            {[0, 1, 2].map((i) => (
                <li key={i}>
                    <div className="pg-imageGroup" data-pg-video="film" data-pg-skeleton="" />
                    <Lines as="h3" last="9rem" />
                    {i ? <Lines last="13rem" /> : <Lines lines={2} lines-40={1} last="30%" last-40="24rem" />}
                </li>
            ))}
        </ul>
    );
}

/* ---------- A picture, and the film on a card ---------- */

export function Still({ label, title, text, phone, wide, card }: typeof ANSWER.STILL) {
    return (
        <section className="still" aria-label={label}>
            <div {...BOX}>
                <Picture phone={phone} wide={wide} />
            </div>
            <div className="over">
                <h2>{title}</h2>
                <p>{text}</p>
            </div>
            <a
                className="card"
                data-pg-loading-progress="off"
                href={media(card.film)}
                data-pg-fancybox="film"
                data-pg-fancybox-width={card.width}
                data-pg-fancybox-height={card.height}
                data-pg-fancybox-caption={card.caption}
            >
                <div {...BOX}>
                    <Card />
                    <Icon d={PLAY} />
                </div>
                <span>
                    <b>{card.name}</b> {card.length}
                </span>
            </a>
        </section>
    );
}
function StillWaiting() {
    return (
        <section className="still" aria-busy="true" aria-label="A picture, and the film on a card">
            <div className="pg-imageGroup" data-pg-skeleton="" />
            <div className="over">
                <Lines as="h2" lines={2} last="70%" />
                <Lines lines={2} lines-64={1} lines-80={2} last="60%" last-64="92%" last-80="15%" />
            </div>
            <div className="card">
                <div className="pg-imageGroup" data-pg-skeleton="" />
                <Lines as="span" last="100%" />
            </div>
        </section>
    );
}

/* ---------- The example's own ---------- */

/* A browser that won't start the film by itself, as an iPhone in low power
   mode, or a slow connection. A press still plays it. */
if (typeof window !== "undefined") {
    const start = new URLSearchParams(location.search).get("start");
    if (start === "refused") {
        const play = HTMLMediaElement.prototype.play;
        HTMLMediaElement.prototype.play = function () {
            return navigator.userActivation?.isActive
                ? play.call(this)
                : Promise.reject(new DOMException("Refused, for the example", "NotAllowedError"));
        };
    }
    if (start === "slow") Object.defineProperty(navigator, "connection", { value: { downlink: 1 }, configurable: true });
}

/* ?files=missing — another name on every film's file; "Try again" puts the right one
   back. */
function loseFilms(page: HTMLElement) {
    page.querySelectorAll("video[src], video source").forEach((part) => {
        const src = part.getAttribute("src")!;
        if (!src.includes("missing-")) part.setAttribute("src", src.replace(/[^/]+$/, "missing-$&"));
    });
    page.querySelectorAll("video").forEach((video) => video.load());
    const again = (event: MouseEvent) =>
        (event.target as Element)
            .closest("[data-pg-video-retry]")
            ?.closest("[data-pg-video]")
            ?.querySelectorAll('[src*="missing-"]')
            .forEach((part) => part.setAttribute("src", part.getAttribute("src")!.replace("missing-", "")));
    document.addEventListener("click", again, true);
    return () => document.removeEventListener("click", again, true);
}

/* These switches load the page again, each keeping the others. */
function reload(name: string, value: string) {
    const query = new URLSearchParams(location.search);
    if (value) query.set(name, value);
    else query.delete(name);
    location.search = query.toString();
}

function Choice<T extends string>({
    label,
    options,
    value,
    onChange,
}: {
    label: string;
    options: [T, string][];
    value: T;
    onChange: (value: T) => void;
}) {
    return (
        <div role="group" aria-label={label}>
            <span>{label}</span>
            <div className="choice">
                {options.map(([key, text]) => (
                    <button key={key} type="button" aria-pressed={key === value} onClick={() => onChange(key)}>
                        {text}
                    </button>
                ))}
            </div>
        </div>
    );
}

type Button = "always" | "blocked" | "never";
type Start = "yes" | "refused" | "slow";
type FilmFiles = "there" | "missing";
type Yes = "1" | "0";

/* The address's settings, read once the page is on screen: it is drawn as nothing is
   changed. */
function useQuery(): URLSearchParams {
    const [query, setQuery] = useState(() => new URLSearchParams());
    useEffect(() => setQuery(new URLSearchParams(location.search)), []);
    return query;
}

export default function InPractice() {
    const query = useQuery();
    const data = useServer(ANSWER);
    const [button, setButton] = useState<Button>("always");
    const [offscreen, setOffscreen] = useState<"pause" | "play">("pause");
    const [height, setHeight] = useState<"100svh" | "100lvh">("100svh");
    const [now, setNow] = useState({ state: "idle", file: "none yet" });
    const page = useRef<HTMLDivElement>(null);
    const start = (query.get("start") as Start) || "yes";
    const files = (query.get("files") as FilmFiles) || "there";
    const lenis = (query.get("lenis") as Yes) || "1";
    const bar = (query.get("bar") as Yes) || "1";

    // What the first banner says: its event comes up through the page.
    useEffect(() => {
        const root = page.current!;
        const read = (event: Event) => {
            const banner = event.target as Element;
            if (banner.id !== "banner") return;
            setNow({
                state: (event as CustomEvent<{ state: string }>).detail.state,
                file: banner.querySelector("video")?.currentSrc.split("/").pop() || "none yet",
            });
        };
        root.addEventListener("pg-video:state", read);
        return () => root.removeEventListener("pg-video:state", read);
    }, []);
    useEffect(() => (data && files === "missing" ? loseFilms(page.current!) : undefined), [data, files]);

    return (
        <>
            {/* Demo only: how long the made-up server takes. */}
            <DemoWait />
            <LoadingLine />
            <PlusGuard />
            {lenis === "1" && <SmoothScroll />}
            {bar === "1" && <Bar />}

            {/* The skeleton: the page in .pg-bodyUp, the footer in .pg-bodyDown. What
                is fixed over the page stands outside it. */}
            <div className="pg-body" ref={page}>
                <div className="pg-bodyUp">
                    {/* The switch stands outside the banner: it is there from the start. */}
                    <div className="first" style={{ "--pg-video-height": height } as CSSProperties}>
                        {data ? (
                            <VideoBanner
                                first
                                {...data.BANNER}
                                button={button}
                                offscreen={offscreen}
                                minSpeed={start === "slow" ? 2 : undefined}
                            />
                        ) : (
                            <BannerWaiting label="Istanbul from the air">
                                <Lines as="h1" last="92%" />
                                <Lines lines={2} lines-40={1} lines-80={2} last="45%" last-40="92%" last-80="15%" />
                            </BannerWaiting>
                        )}
                        <SchemeSwitch />
                    </div>

                    <main>
                        <section className="section">
                            <header>
                                <h2>Try it on the banner above</h2>
                                <p>
                                    When the film can&apos;t start by itself the picture stays, and the button says what it does.
                                    Make the window narrow, or turn a phone: the other film takes over.
                                    Its file can&apos;t be had: the picture stays here too — and a film pressed to play, below,
                                    offers another try.
                                </p>
                            </header>
                            <div className="settings">
                                <Choice
                                    label="Play and pause button"
                                    value={button}
                                    onChange={setButton}
                                    options={[
                                        ["always", "Always"],
                                        ["blocked", "Only if it didn't start"],
                                        ["never", "Never"],
                                    ]}
                                />
                                <Choice
                                    label="Starts by itself"
                                    value={start}
                                    onChange={(value) => reload("start", value === "yes" ? "" : value)}
                                    options={[
                                        ["yes", "Yes"],
                                        ["refused", "Browser refuses"],
                                        ["slow", "Slow connection"],
                                    ]}
                                />
                                <Choice
                                    label="The films' files"
                                    value={files}
                                    onChange={(value) => reload("files", value === "there" ? "" : value)}
                                    options={[
                                        ["there", "There"],
                                        ["missing", "Can't be had at first"],
                                    ]}
                                />
                                <Choice
                                    label="Scrolled past"
                                    value={offscreen}
                                    onChange={setOffscreen}
                                    options={[
                                        ["pause", "It stops"],
                                        ["play", "It plays on"],
                                    ]}
                                />
                                <Choice
                                    label="Height, on a phone"
                                    value={height}
                                    onChange={setHeight}
                                    options={[
                                        ["100svh", "100svh"],
                                        ["100lvh", "100lvh"],
                                    ]}
                                />
                                <Choice
                                    label="Smooth scroll"
                                    value={lenis}
                                    onChange={(value) => reload("lenis", value === "1" ? "" : value)}
                                    options={[
                                        ["1", "With Lenis"],
                                        ["0", "Without"],
                                    ]}
                                />
                                <Choice
                                    label="Scrollbar"
                                    value={bar}
                                    onChange={(value) => reload("bar", value === "1" ? "" : value)}
                                    options={[
                                        ["1", "Ours"],
                                        ["0", "The browser's"],
                                    ]}
                                />
                            </div>
                            <dl className="now">
                                <div>
                                    <dt>State</dt>
                                    <dd>
                                        <code>{now.state}</code>
                                    </dd>
                                </div>
                                <div>
                                    <dt>Film</dt>
                                    <dd>
                                        <code>{now.file}</code>
                                    </dd>
                                </div>
                            </dl>
                        </section>

                        {data ? (
                            <VideoBanner {...data.SEA} />
                        ) : (
                            <BannerWaiting className="lower" label="A film with sound">
                                <Lines as="h2" long="5em" last="100%" />
                                <Lines lines={2} lines-40={1} last="45%" last-40="26rem" />
                            </BannerWaiting>
                        )}

                        <section className="section">
                            <header>
                                <h2>Pressed to play</h2>
                                <p>
                                    With sound, in the player it belongs to. No player of YouTube or Vimeo is loaded before the
                                    press, and the picture is the site&apos;s own. It stays until the film plays, a ring around
                                    the mark.
                                </p>
                            </header>
                            {data ? <Films films={data.FILMS} /> : <FilmsWaiting />}
                        </section>

                        {data ? <Still {...data.STILL} /> : <StillWaiting />}
                    </main>
                </div>
                <div className="pg-bodyDown">
                    <footer className="foot">@plusguard/video</footer>
                </div>
            </div>
        </>
    );
}

/* ---------- The example's own: the colour scheme, one for every example ---- */

function SchemeSwitch() {
    const [choice, setChoice] = useScheme();
    // Before the paint, not after it: no flash of the other one.
    useLayoutEffect(() => {
        const system = matchMedia("(prefers-color-scheme: dark)");
        const apply = () => {
            const dark = choice === "dark" || (choice === "system" && system.matches);
            document.documentElement.dataset.scheme = dark ? "dark" : "light";
        };
        apply();
        system.addEventListener("change", apply);
        return () => system.removeEventListener("change", apply);
    }, [choice]);
    return (
        <div className="scheme" role="group" aria-label="Colour scheme">
            {["system", "light", "dark"].map((c) => (
                <button key={c} type="button" aria-pressed={c === choice} onClick={() => setChoice(c)}>
                    {c[0].toUpperCase() + c.slice(1)}
                </button>
            ))}
        </div>
    );
}

function useScheme() {
    const value = useSyncExternalStore(
        listen,
        () => localStorage.getItem("pg-example-scheme") || "system",
        () => "system",
    );
    const set = (next: string) => {
        localStorage.setItem("pg-example-scheme", next);
        dispatchEvent(new Event("pg-example:kept"));
    };
    return [value, set] as const;
}
function listen(changed: () => void) {
    addEventListener("storage", changed);
    addEventListener("pg-example:kept", changed);
    return () => {
        removeEventListener("storage", changed);
        removeEventListener("pg-example:kept", changed);
    };
}
