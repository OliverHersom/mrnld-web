/* Cache busting: every deploy links its scripts and styles as e.g. js/grid.js?v=78f7f18.
   GitHub Pages lets browsers keep these files for 10 minutes; a new version number in the
   link makes them fetch the new file right away instead of running last deploy's code.
   On GitHub Actions the number is the commit; on local builds a timestamp. */
const BUILD = (process.env.GITHUB_SHA ?? '').slice(0, 7) || Date.now().toString(36);

export const asset = (path: string) => `${path}?v=${BUILD}`;
