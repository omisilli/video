/*
 * What the made-up server answers with. On a site this comes from your own.
 */

/** A picture in its sizes: name.jpg and name.avif, `width` wide, and a smaller
    name-<w> of each for every width in `smaller`. */
export type Shot = { name: string; width: number; height: number; smaller: number[]; sizes: string };
/** A film and its first frame. */
export type Files = { picture: Shot; film: string };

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

export type Banner = {
    id?: string;
    className?: string;
    label: string;
    title: string;
    text: string;
    /** Its own for a phone; with no `wide`, for every screen. */
    phone: Files;
    /** From 48rem. */
    wide?: Files;
    sound?: boolean;
};

export const BANNER: Banner = {
    id: "banner",
    label: "Istanbul from the air",
    title: "Two shores, one city",
    text: "A picture first, then the film over it. A phone gets its own, upright.",
    phone: { picture: SHOTS.bannerPhone, film: "banner-phone.mp4" },
    wide: { picture: SHOTS.bannerWide, film: "banner-wide.mp4" },
};

export const SEA: Banner = {
    className: "lower",
    label: "A film with sound",
    title: "Hear the sea",
    text: "Silent until asked. It plays only while it is on screen.",
    phone: { picture: SHOTS.sea, film: "sea.mp4" },
    sound: true,
};

/** `href`: a file, a YouTube or a Vimeo address. Or files of your own: one for a phone,
    one from 48rem. */
export type Film = { title: string; heading: string; text: string } & (
    | { href: string; picture: Shot }
    | { phone: Files; wide: Files }
);

export const FILMS: Film[] = [
    {
        title: "Cities by the water",
        heading: "Cities by the water",
        text: "The site's own files: one for a phone, one for a wide screen",
        phone: { picture: SHOTS.filmPhone, film: "film-phone.mp4" },
        wide: { picture: SHOTS.film, film: "film.mp4" },
    },
    {
        title: "Big Buck Bunny",
        heading: "YouTube",
        text: "One starting holds the other",
        href: "https://www.youtube.com/watch?v=aqz-KE-bpKQ",
        picture: SHOTS.youtube,
    },
    {
        title: "a Vimeo video",
        heading: "Vimeo",
        text: "The address's own settings are kept",
        href: "https://vimeo.com/76979871",
        picture: SHOTS.vimeo,
    },
];

export const STILL = {
    label: "A picture, and the film on a card",
    title: "No film behind the words",
    text: "A picture never fails to start. The film waits on a card and opens large.",
    phone: SHOTS.stillPhone,
    wide: SHOTS.stillWide,
    card: {
        film: "film.mp4",
        width: 1280,
        height: 720,
        caption: "Cities by the water",
        name: "Watch the film",
        length: "40 sec",
    },
};
