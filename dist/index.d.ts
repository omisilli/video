export declare const VERSION = "1.0.0";
export type VideoState = "idle" | "loading" | "playing" | "paused" | "blocked" | "failed";
/** Every banner and film on the page, those rendered later too. Returns a
 *  function that lets them go. */
export declare function initVideo(): () => void;
