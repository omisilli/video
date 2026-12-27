"use client";

import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from "react";
import { initFancybox } from "@plusguard/fancybox";
import { initVideo } from "@plusguard/video";
import "@plusguard/fancybox/index.css";
import "@plusguard/video/index.css";
import "../static/example.css";

/* Mount once, high in the tree: banners and films rendered later are seen. */
export function VideoInit() {
    useEffect(() => initVideo(), []);
    useEffect(() => initFancybox(), []);
    return null;
}

// Where the films and their pictures are.
const media = (name: string) => new URL(`../media/${name}`, import.meta.url).href;

/* ---------- Pictures ---------- */

/** A picture in its sizes: name.jpg and name.avif, `width` wide, and a smaller
    name-<w> of each for every width in `smaller`. */
export type Shot = { name: string; width: number; height: number; smaller: number[]; sizes: string };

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
        <img src={media("film-544.jpg")} srcSet={CARD("jpg")} sizes={CARD_SIZES} width={544} height={306} alt="" loading="lazy" />
    </picture>
);
const CARD = (ext: string) => `${media(`film-320.${ext}`)} 320w, ${media(`film-544.${ext}`)} 544w`;
const CARD_SIZES = "(min-width: 48rem) 17rem, 13.5rem";

// A whole screen, filled: as wide as the screen, or as its height asks for.
const WIDE = { width: 1920, height: 1080, smaller: [1280], sizes: "max(100vw, 177.8vh)" };
const TALL = { width: 608, height: 1080, smaller: [405], sizes: "max(100vw, 56.3vh)" };
const COVER = {
    width: 800,
    height: 450,
    smaller: [480],
    sizes: "(min-width: 80rem) 36.75rem, (min-width: 48rem) 50vw, 100vw",
};
const SHOTS = {
    bannerWide: { name: "banner-wide", ...WIDE },
    bannerPhone: { name: "banner-phone", ...TALL },
    sea: { name: "sea", width: 1280, height: 720, smaller: [800], sizes: "max(100vw, 46.25rem)" },
    film: { name: "film", width: 1280, height: 720, smaller: [960], sizes: "(min-width: 80rem) 75rem, 100vw" },
    filmPhone: { name: "film-phone", width: 720, height: 900, smaller: [480], sizes: "100vw" },
    youtube: { name: "cover-youtube", ...COVER },
    vimeo: { name: "cover-vimeo", ...COVER },
    stillWide: { name: "still-wide", ...WIDE },
    stillPhone: { name: "still-phone", ...TALL },
};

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

/* ---------- The banner ---------- */

type Files = { picture: Shot; film: string };

export function VideoBanner({
    phone,
    wide,
    sound = false,
    button = "always",
    minSpeed,
    offscreen = "pause",
    height,
    label,
    id,
    className,
    first,
    children,
}: {
    /** Its own for a phone; with no `wide`, for every screen. */
    phone: Files;
    /** From 48rem. */
    wide?: Files;
    sound?: boolean;
    button?: "always" | "blocked" | "never";
    /** Mbit/s: slower, and the picture stays. */
    minSpeed?: number;
    /** Scrolled past: it stops, or plays on. */
    offscreen?: "pause" | "play";
    /** 100svh unless set. */
    height?: string;
    label: string;
    id?: string;
    className?: string;
    /** The page's first banner: its picture is asked for at once. */
    first?: boolean;
    children?: ReactNode;
}) {
    return (
        <section
            id={id}
            className={className}
            aria-label={label}
            data-pg-video="banner"
            data-pg-video-button={button}
            data-pg-video-min-speed={minSpeed}
            data-pg-video-offscreen={offscreen}
            style={height ? ({ "--pg-video-height": height } as CSSProperties) : undefined}
        >
            <div className="pg-imageGroup">
                <Picture phone={phone.picture} wide={wide?.picture} first={first} />
                <video muted loop playsInline preload="none">
                    {wide && <source media="(min-width: 48rem)" src={wide.film} type="video/mp4" />}
                    <source src={phone.film} type="video/mp4" />
                </video>
            </div>
            <div className="over" data-pg-video-content>
                {children}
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

/* ---------- A film, pressed to play ---------- */

/* Shown when the film couldn't be had. */
const Failed = () => (
    <div data-pg-video-failed hidden>
        Couldn&apos;t play{" "}
        <button type="button" data-pg-video-retry>
            Try again
        </button>
    </div>
);

/** `href`: a file, a YouTube or a Vimeo address. */
export function VideoFilm({ href, picture, title }: { href: string; picture: Shot; title: string }) {
    return (
        <div className="pg-imageGroup" data-pg-video="film">
            <Picture phone={picture} />
            <a data-pg-video-play href={href} aria-label={`Play: ${title}`}>
                <Icon d={PLAY} />
            </a>
            <Failed />
        </div>
    );
}

/** Files of your own: one for a phone, one from 48rem. */
export function VideoFilmFiles({ phone, wide, title }: { phone: Files; wide: Files; title: string }) {
    return (
        <div className="pg-imageGroup" data-pg-video="film">
            <Picture phone={phone.picture} wide={wide.picture} />
            <video playsInline preload="none">
                <source media="(min-width: 48rem)" src={wide.film} type="video/mp4" />
                <source src={phone.film} type="video/mp4" />
            </video>
            <button type="button" data-pg-video-play aria-label={`Play: ${title}`}>
                <Icon d={PLAY} />
            </button>
            <Failed />
        </div>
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

/* These switches load the page again, each keeping the other. */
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

/* One choice for every example, kept in this browser. */
function SchemeSwitch() {
    const [choice, setChoice] = useState<string | null>(null);
    useEffect(() => {
        let kept = "system";
        try {
            kept = localStorage.getItem("pg-example-scheme") || "system";
        } catch {}
        setChoice(kept);
    }, []);
    useEffect(() => {
        if (!choice) return;
        const system = matchMedia("(prefers-color-scheme: dark)");
        const apply = () => {
            const dark = choice === "dark" || (choice === "system" && system.matches);
            document.documentElement.dataset.scheme = dark ? "dark" : "light";
        };
        apply();
        try {
            localStorage.setItem("pg-example-scheme", choice);
        } catch {}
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

type Button = "always" | "blocked" | "never";
type Start = "yes" | "refused" | "slow";
type FilmFiles = "there" | "missing";

export default function Example() {
    const [button, setButton] = useState<Button>("always");
    const [offscreen, setOffscreen] = useState<"pause" | "play">("pause");
    const [height, setHeight] = useState<"100svh" | "100lvh">("100svh");
    const [start, setStart] = useState<Start>("yes");
    const [files, setFiles] = useState<FilmFiles>("there");
    const [now, setNow] = useState({ state: "idle", file: "none yet" });
    const page = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const query = new URLSearchParams(location.search);
        setStart((query.get("start") as Start) || "yes");
        setFiles((query.get("files") as FilmFiles) || "there");
        const banner = page.current?.querySelector("#banner");
        const read = (event: Event) =>
            setNow({
                state: (event as CustomEvent<{ state: string }>).detail.state,
                file: banner?.querySelector("video")?.currentSrc.split("/").pop() || "none yet",
            });
        banner?.addEventListener("pg-video:state", read);
        return () => banner?.removeEventListener("pg-video:state", read);
    }, []);
    useEffect(() => (files === "missing" ? loseFilms(page.current!) : undefined), [files]);

    return (
        <div ref={page}>
            <VideoInit />
            <VideoBanner
                id="banner"
                label="Istanbul from the air"
                first
                phone={{ picture: SHOTS.bannerPhone, film: media("banner-phone.mp4") }}
                wide={{ picture: SHOTS.bannerWide, film: media("banner-wide.mp4") }}
                button={button}
                offscreen={offscreen}
                height={height}
                minSpeed={start === "slow" ? 2 : undefined}
            >
                <SchemeSwitch />
                <h1>Two shores, one city</h1>
                <p>A picture first, then the film over it. A phone gets its own, upright.</p>
            </VideoBanner>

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

                <VideoBanner
                    className="lower"
                    label="A film with sound"
                    phone={{ picture: SHOTS.sea, film: media("sea.mp4") }}
                    sound
                >
                    <h2>Hear the sea</h2>
                    <p>Silent until asked. It plays only while it is on screen.</p>
                </VideoBanner>

                <section className="section">
                    <header>
                        <h2>Pressed to play</h2>
                        <p>
                            With sound, in the player it belongs to. No player of YouTube or Vimeo is loaded before the
                            press, and the picture is the site&apos;s own. It stays until the film plays, a ring around
                            the mark.
                        </p>
                    </header>
                    <ul className="films">
                        <li>
                            <VideoFilmFiles
                                phone={{ picture: SHOTS.filmPhone, film: media("film-phone.mp4") }}
                                wide={{ picture: SHOTS.film, film: media("film.mp4") }}
                                title="Cities by the water"
                            />
                            <h3>Cities by the water</h3>
                            <p>The site&apos;s own files: one for a phone, one for a wide screen</p>
                        </li>
                        <li>
                            <VideoFilm
                                href="https://www.youtube.com/watch?v=aqz-KE-bpKQ"
                                picture={SHOTS.youtube}
                                title="Big Buck Bunny"
                            />
                            <h3>YouTube</h3>
                            <p>One starting holds the other</p>
                        </li>
                        <li>
                            <VideoFilm
                                href="https://vimeo.com/76979871"
                                picture={SHOTS.vimeo}
                                title="a Vimeo video"
                            />
                            <h3>Vimeo</h3>
                            <p>The address&apos;s own settings are kept</p>
                        </li>
                    </ul>
                </section>

                <section className="still" aria-label="A picture, and the film on a card">
                    <div className="pg-imageGroup">
                        <Picture phone={SHOTS.stillPhone} wide={SHOTS.stillWide} />
                    </div>
                    <div className="over">
                        <h2>No film behind the words</h2>
                        <p>A picture never fails to start. The film waits on a card and opens large.</p>
                    </div>
                    <a
                        className="card"
                        href={media("film.mp4")}
                        data-pg-fancybox="film"
                        data-pg-fancybox-width="1280"
                        data-pg-fancybox-height="720"
                        data-pg-fancybox-caption="Cities by the water"
                    >
                        <div className="pg-imageGroup">
                            <Card />
                            <Icon d={PLAY} />
                        </div>
                        <span>
                            <b>Watch the film</b> 40 sec
                        </span>
                    </a>
                </section>
            </main>
        </div>
    );
}
