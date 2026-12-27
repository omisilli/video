# video

A silent film behind a banner, and films with sound that wait for a press.
The picture is there at once, the film comes over it when it can go on
without stopping, and a phone gets a file of its own. Where a film may not
start by itself — an iPhone in low power mode — the picture stays and a
button says so. One that can't be had leaves its picture too, and offers
another try.

No dependencies.

```sh
npm install @plusguard/video
```

```ts
import { initVideo } from "@plusguard/video";
import "@plusguard/video/index.css";

initVideo(); // the whole page, parts rendered later too
```

Without a build step:

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@plusguard/video@1.1.1/index.css" />
<script type="module">
    import { initVideo } from "https://cdn.jsdelivr.net/npm/@plusguard/video@1.1.1/dist/index.js";
    initVideo();
</script>
```

## Which one?

| | What it is | When |
| --- | --- | --- |
| [The banner](#the-banner) | A silent film, round and round, words over it | The film is a mood: a city, a workshop, a kitchen |
| [Pressed to play](#pressed-to-play) | A film with sound in its player; your own file, YouTube or Vimeo | The film says something |
| [A picture, and the film on a card](#a-picture-and-the-film-on-a-card) | No film behind the words; a small card opens it | Nothing may go wrong, or the film is long |

## The banner

```html
<section data-pg-video="banner">
    <div class="pg-imageGroup">
        <picture>
            <source media="(min-width: 48rem)" srcset="banner-wide.jpg" />
            <img src="banner-phone.jpg" alt="" fetchpriority="high" />
        </picture>
        <video muted loop playsinline preload="none">
            <source media="(min-width: 48rem)" src="banner-wide.mp4" type="video/mp4" />
            <source src="banner-phone.mp4" type="video/mp4" />
        </video>
    </div>

    <div data-pg-video-content>
        <h1>Two shores, one city</h1>

        <div data-pg-video-controls>
            <button type="button" data-pg-video-toggle hidden>
                <span data-pg-video-if="paused"><svg>…</svg><span data-pg-video-text>Play video</span></span>
                <span data-pg-video-if="playing"><svg>…</svg><span data-pg-video-text>Pause video</span></span>
            </button>
        </div>
    </div>
</section>
```

No `autoplay` on the `<video>`: the package starts it, so that it can first
see whether it should.

### What happens, in order

1. The picture shows. It is an ordinary `<picture>`: nothing waits for a
   script.
2. Once the picture has come, the film is asked for. It does not take the
   picture's place on the line.
3. The browser gathers enough of it to go on without stopping, and it fades
   in over the picture. It is **not** downloaded whole first: the rest comes
   while it plays. If gathering takes longer than four seconds it plays
   anyway.
4. Off the screen, or in a hidden tab, it stops; back again, it goes on.
   `data-pg-video-offscreen="play"` on the section keeps it playing once it
   has been seen — its sound too, if that was turned on; in a hidden tab it
   still stops. `pause` is the default: a film nobody sees costs battery.

Make the picture the film's **first frame** and nobody sees the change.
Give it in the lighter formats and in the sizes it is shown in — an AVIF
beside the JPEG, `srcset` and `sizes`: it is what the page opens with. The
example's wide one is 87 KB as AVIF, 293 KB as JPEG.
Without a picture there is a plain colour (`--pg-video-ground`) until the
film comes — a frame can't be taken from a film that hasn't arrived.

### One film for a phone, one for a wide screen

The `<source>`s are read from the top; the first whose `media` fits is the
only one downloaded. So the wide one comes first, with its `media`, and the
phone's last, with none. The picture's work the same way.

- A phone turned, or a window made wide: the other film takes over, from its
  start, behind its own picture.
- `srcset` doesn't exist for video, and the choice is by the screen, not by
  the connection.
- Chrome and Safari have always had `media` here; Firefox has it since 120.
  An older one takes the first: the wide film.

### The play and pause button

A small round mark at the bottom corner. When the film didn't start by
itself it grows and says **Play video**; your words, in
`data-pg-video-text`. Read aloud, they are there all the time.

`data-pg-video-button` on the section:

| | |
| --- | --- |
| `always` | There all the time. The default |
| `blocked` | Only once the film didn't start by itself; from then on it stays |
| `never` | Not at all: where the film can't start, the picture is all there is. It must do alone |

`always` is the one to keep if you can: something that moves for more than
five seconds should have a way to stop it
([WCAG 2.2.2](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html)).

### Sound

A banner starts silent; browsers allow nothing else. If the film has sound
worth hearing, put a button beside the other:

```html
<button type="button" data-pg-video-sound hidden>
    <span data-pg-video-if="muted"><svg>…</svg><span data-pg-video-text>Sound on</span></span>
    <span data-pg-video-if="sounding"><svg>…</svg><span data-pg-video-text>Sound off</span></span>
</button>
```

One sound at a time on a page: another one starting makes this one quiet.

### Its height

`100svh` unless set — the screen as it is when the page opens, a phone's
address bar showing. Everything is in sight: the words, the button.

```css
.hero { --pg-video-height: 100lvh; }                  /* or */
.hero { --pg-video-height: clamp(26rem, 48vw, 40rem); }
```

A phone's address bar shrinks when the page is scrolled, and the screen
grows. That is where the units differ:

| | When the bar goes away |
| --- | --- |
| `100svh` | The banner stays as it was; a strip of the next section shows under it. **Our advice** |
| `100lvh` | The banner fills the larger screen too. When the page opens, its foot is behind the bar; the words and the button are kept above it |
| `100dvh`, or a height measured by script (`--vh`) | The box grows with every step of the bar and the film is scaled anew each time: **it looks as if the film stuck**. Not for a film |

## When a film may not start

**Silent films start by themselves on an iPhone.** They didn't before iOS 10
(2016): every film needed a press, and opened full screen. Since then a film
may start without one if it is `muted` (or has no sound) and `playsinline` —
WebKit's own words: [New \<video\> Policies for iOS](https://webkit.org/blog/6784/new-video-policies-for-ios/).
Scripts of that time, such as `iphone-inline-video`, have nothing left to
do.

**With sound, a press is still needed**, on every browser
([MDN](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Autoplay),
[Chrome](https://developer.chrome.com/blog/autoplay)). Turning the sound on
from a script, without a press, stops the film on an iPhone. Hence the
button.

**And a silent one can be refused too.** No browser tells beforehand; the
answer to `play()` does. The package doesn't start the film, or takes no for
an answer, when:

- the browser refuses: an iPhone in **low power mode**, a browser set never
  to play by itself;
- the visitor asked for less motion (`prefers-reduced-motion`);
- the visitor's data saver is on (Chrome tells, Safari doesn't);
- the connection is slower than `data-pg-video-min-speed="2"`, in Mbit/s, if
  you set it. Only Chrome and its kin tell, and on a first visit it is a
  guess, sometimes too low: the picture may stay where the film could have
  played.

Then `data-pg-video-state` is `blocked`, the picture stays and the button
says what it does. A press plays the film in all four.

**Its file can't be had** — a wrong address, no connection —: the state is
`failed`, the picture stays and the buttons go. When the browser says the
connection is back, the film is asked for again.

## The file

What decides whether people wait is the file. One banner film, 25 seconds
watched, in Chrome with the line held to a speed:

| | 10 Mbit/s | 4 Mbit/s |
| --- | --- | --- |
| As it came from the studio: 1080p, 92 MB, 19 Mbit/s | starts in 1.2 s, plays 12 s of the 25 | starts in 2.8 s, plays 3.6 s of the 25 |
| The example's wide file: 1080p, 5 MB, 2.7 Mbit/s | starts in 0.7 s, no stop | starts in 1.5 s, no stop |
| The example's phone file: 608 × 1080, 2 MB, 1.1 Mbit/s | starts in 0.5 s, no stop | starts in 1.2 s, no stop |

So, for a banner:

- **10 to 16 seconds**, round and round.
- **Wide: 1080p, about 5 MB. Phone: upright, about 2 MB.**
- **No sound track** if there is no sound button.
- **The index at the front** (`faststart`). An mp4 has a table of its
  contents; many programs write it at the end, and the browser has to go and
  fetch the end before it can play the start.

With [FFmpeg](https://ffmpeg.org):

```sh
# wide
ffmpeg -i film.mp4 -an -vf "scale=1920:-2" -c:v libx264 -crf 25 -maxrate 3M -bufsize 6M -pix_fmt yuv420p -movflags +faststart banner-wide.mp4

# phone: the middle, upright
ffmpeg -i film.mp4 -an -vf "crop=ih*9/16:ih,scale=720:-2" -c:v libx264 -crf 27 -maxrate 1300k -bufsize 2600k -pix_fmt yuv420p -movflags +faststart banner-phone.mp4

# their first frames
ffmpeg -i banner-wide.mp4 -frames:v 1 -q:v 3 banner-wide.jpg
ffmpeg -i banner-phone.mp4 -frames:v 1 -q:v 3 banner-phone.jpg

# a good file already, only its index moved
ffmpeg -i film.mp4 -c copy -movflags +faststart film-web.mp4
```

In HandBrake the last one is the **Web Optimized** box. The server must
answer byte ranges (`206 Partial Content`); Safari plays nothing without
them.

## Pressed to play

```html
<div class="pg-imageGroup" data-pg-video="film">
    <img src="film.jpg" alt="" loading="lazy" />
    <a data-pg-video-play href="film.mp4" aria-label="Play: our workshop"><svg>…</svg></a>
    <div data-pg-video-failed hidden>Couldn't play <button type="button" data-pg-video-retry>Try again</button></div>
</div>
```

The link's address says what plays:

| `href` | |
| --- | --- |
| `film.mp4` | The browser's own player: time, sound, full screen |
| `youtube.com/watch?v=…`, `youtu.be/…`, `/shorts/…` | YouTube's, from `youtube-nocookie.com` |
| `vimeo.com/…` (an unlisted one's key too) | Vimeo's, with `dnt=1` |

- **Nothing is asked for before the press**: no player, no cookie, only your
  picture. Their own settings in the address are kept (`?t=90`).
- **The picture stays until the film plays**, a ring turning around the mark:
  no black box while it is on its way.
- **It couldn't be had:** the picture is back, and `data-pg-video-failed`
  shows — your words, with a button that tries again. Left out, the play
  button is there again and does the same. What goes wrong inside YouTube's or
  Vimeo's player can't be seen from outside; they say it themselves.
- **Without scripts the link is a link**, and opens the film.
- **One at a time:** a film starting holds the others, and the banners go
  quiet. A YouTube or Vimeo player can't be held from outside: it is taken
  away and its picture comes back.
- **Played out**, your own film gives way to its picture again.
- On an iPhone, YouTube and Vimeo may ask for a second press, on their own
  button. That is theirs to decide.
- Another shape: `--pg-video-ratio: 9 / 16`.

A film of your own in two files: put the `<video>` in the box, and a
`<button>` for the link.

```html
<div class="pg-imageGroup" data-pg-video="film">
    <img src="film.jpg" alt="" loading="lazy" />
    <video playsinline preload="none">
        <source media="(min-width: 48rem)" src="film-wide.mp4" type="video/mp4" />
        <source src="film-phone.mp4" type="video/mp4" />
        <track kind="captions" srclang="en" label="English" src="film.en.vtt" />
    </video>
    <button type="button" data-pg-video-play aria-label="Play: our workshop"><svg>…</svg></button>
    <div data-pg-video-failed hidden>Couldn't play <button type="button" data-pg-video-retry>Try again</button></div>
</div>
```

YouTube behind a banner is left out on purpose: its player comes with its
own scripts, marks and cookies, can't be cut to fill the box without hiding
its buttons, and has no file for a phone.

## A picture, and the film on a card

The surest way past every rule above: the banner is a picture — or a slider
of pictures — and the film waits on a small card in its corner. Nothing
starts by itself, so nothing can be refused, and the film is watched large,
with sound.

That needs nothing from this package. The card is a link of
[fancybox](https://github.com/omisilli/fancybox), which opens it in a
window:

```html
<a class="card" href="film.mp4" data-pg-fancybox="film" data-pg-fancybox-width="1280" data-pg-fancybox-height="720">
    <div class="pg-imageGroup"><img src="film-small.jpg" alt="" /></div>
    Watch the film · 40 sec
</a>
```

The example has one, at its foot.

## CSS

On the element, or anywhere above it:

| | | |
| --- | --- | --- |
| `--pg-video-height` | A banner's height | `100svh` |
| `--pg-video-position` | Which part stays when the sides are cut | `50% 50%` |
| `--pg-video-fit` | How the film fills its box | `cover` |
| `--pg-video-shade` | How dark a banner is under its words, 0 to 1 | `0.3` |
| `--pg-video-ground` | The colour before the picture | `#1a1c20` |
| `--pg-video-fade` | How long the film takes to come over the picture | `700ms` |
| `--pg-video-ratio` | A film's shape | `16 / 9` |
| `--pg-video-ink` | The buttons' colour | `#fff` |
| `--pg-video-glass` | Their ground | `rgb(0 0 0 / 0.42)` |
| `--pg-video-edge` | Their room from the banner's edges | `1rem`, from 64rem `2rem` |

## Attributes

| | On | |
| --- | --- | --- |
| `data-pg-video` | the root | `banner` · `film` |
| `data-pg-video-button` | a banner | `always` · `blocked` · `never` |
| `data-pg-video-offscreen` | a banner | Scrolled past: `pause` · `play` |
| `data-pg-video-min-speed` | a banner | Mbit/s; on a slower line the picture stays |
| `data-pg-video-content` | in a banner | The words; kept clear of a phone's address bar |
| `data-pg-video-controls` | in a banner | The buttons' place, at the bottom corner |
| `data-pg-video-toggle` | a button | Plays and pauses. `hidden` in your HTML: the package shows it |
| `data-pg-video-sound` | a button | Sound on and off. `hidden` too; shown once the film is |
| `data-pg-video-if` | in a button | `paused` · `playing` · `muted` · `sounding`: shown then |
| `data-pg-video-text` | in a button | Its words |
| `data-pg-video-play` | in a film | The link or button that plays it |
| `data-pg-video-failed` | in a film | Shown when it couldn't be had. `hidden` in your HTML |
| `data-pg-video-retry` | a button in it | Tries again |

Written by the package, on the root, for your CSS:

| | |
| --- | --- |
| `data-pg-video-state` | `idle` · `loading` · `playing` · `paused` · `blocked` · `failed` (the file couldn't be had: the picture stays) |
| `data-pg-video-shown` | The film is in sight |
| `data-pg-video-muted` | A banner without sound |

```js
document.addEventListener("pg-video:state", (event) => {
    event.target; // the banner or the film
    event.detail.state; // "playing"
});
```

## React (Next)

```tsx
"use client";

import { useEffect } from "react";
import { initVideo } from "@plusguard/video";
import "@plusguard/video/index.css";

/* Once, in the layout: banners rendered later are seen. */
export function VideoInit() {
    useEffect(() => initVideo(), []);
    return null;
}
```

The markup is the one above; [the example](examples/react/Example.tsx) has
it as two components, `VideoBanner` and `VideoFilm`. React leaves `muted`
out of the HTML it sends, and a film without it is refused: the package sets
it itself.

## In practice

[`examples/in-practice`](examples/in-practice/static/index.html) is the same
page the way we would build it on a site, with our other packages:

- [skeleton](https://github.com/omisilli/skeleton) — grey for the banners,
  their words, the films and the card before the data is there;
- [image](https://github.com/omisilli/image) — each picture's box shines until
  its file is there. Only the picture is waited for in grey: a film on its way
  keeps its picture;
- [loading-progress](https://github.com/omisilli/loading-progress) — the line
  at the top, for the page and again for a film pressed:

```js
document.addEventListener("click", (event) => {
    // After initVideo(): it has begun by now.
    const film = event.target.closest("[data-pg-video-play], [data-pg-video-retry]")?.closest('[data-pg-video="film"]');
    if (film?.getAttribute("data-pg-video-state") !== "loading") return;
    film.addEventListener("pg-video:state", startLoading({ delay: 200 }), { once: true });
});
```

- [fancybox](https://github.com/omisilli/fancybox) — the film on the card;
- Lenis with our [scrollbar](https://github.com/omisilli/scrollbar).

A skeleton's grey, or a ground of your own, on a film's box shows in place of
`--pg-video-ground`.

## Accessibility

- The words of the buttons are read aloud; they say what a press does.
- `prefers-reduced-motion`: a banner waits for a press, nothing fades, and the
  ring comes and goes instead of turning.
- A film that couldn't be had: the focus goes to "Try again".
- A banner's film is a picture that moves: give the section an
  `aria-label`, not the film.
- A film that speaks needs captions: a `<track>` in your own `<video>`.

## Example

[`examples/static`](examples/static/index.html), [`examples/react`](examples/react/Example.tsx):
a full-screen banner with every setting to try — a browser that refuses, a
slow line, a file that can't be had, the three buttons —, one with sound, three films to press, and a
picture with its card. [`examples/in-practice`](examples/in-practice/static/index.html)
is the same page with our other packages. The films are ours; please don't take them for your
own site.

## Licence

MIT
