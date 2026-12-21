import type { number } from "astro:schema";

export const DEFAULT_PALETTE_PLOTLY: string[] = [
    '#1f77b4',  // muted blue
    '#ff7f0e',  // safety orange
    '#2ca02c',  // cooked asparagus green
    '#d62728',  // brick red
    '#9467bd',  // muted purple
    '#8c564b',  // chestnut brown
    '#e377c2',  // raspberry yogurt pink
    '#7f7f7f',  // middle gray
    '#bcbd22',  // curry yellow-green
    '#17becf'   // blue-tea
]

export interface OklabColor {
    l: number;
    a: number;
    b: number;
}

export interface RgbColor { 
    r: number;
    g: number;
    b: number;
}

function rgbChannelToLinear(channel: number): number {
    const n = channel / 255;
    return n <= 0.04045 ? n / 12.92 : Math.pow((n + 0.055) / 1.055, 2.4);
}

function linearToRgbChannel(linear: number): number {
    const clamped = Math.min(1, Math.max(0, linear));
    return clamped <= 0.0031308
        ? 12.92 * clamped
        : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
}

/** Convert a color from the sRGB colorspace to the Oklab colorspace
 * 
 * Implementation is converted from the C++ code provided by Björn Ottosson at his blog post introducing the Oklab
 * colorspace, with some adaptation for proper numeric scaling: https://bottosson.github.io/posts/oklab/
 * 
 * @param c The RGB triplet
 * @returns The Oklab triplet
 */
export function rgbToOklab(c: RgbColor): OklabColor {
    const r = rgbChannelToLinear(c.r);
    const g = rgbChannelToLinear(c.g);
    const b = rgbChannelToLinear(c.b);
    const l: number = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
	const m: number = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
	const s: number = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);

    return {
        l: 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
        a: 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
        b: 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s,
    };
}

/** Convert a color from the Oklab colorspace to the sRGB colorspace
 * 
 * Implementation is converted from the C++ code provided by Björn Ottosson at his blog post introducing the Oklab
 * colorspace, with some adaptation for proper numeric scaling: https://bottosson.github.io/posts/oklab/
 * 
 * @param c The Oklab triplet
 * @returns The RGB triplet
 */
export function oklabToRgb(c: OklabColor): RgbColor {
    const l = Math.pow(c.l + 0.3963377774 * c.a + 0.2158037573 * c.b, 3);
    const m = Math.pow(c.l - 0.1055613458 * c.a - 0.0638541728 * c.b, 3);
    const s = Math.pow(c.l - 0.0894841775 * c.a - 1.2914855480 * c.b, 3);

    return {
		r: Math.round(linearToRgbChannel(+4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s) * 255),
		g: Math.round(linearToRgbChannel(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s) * 255),
		b: Math.round(linearToRgbChannel(-0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s) * 255),
    };
}

export function rgbToHex(c: RgbColor): string {
  return "#" + [c.r, c.g, c.b].map((x) => Math.round(x).toString(16).padStart(2, "0")).join("").toUpperCase();
}

export function labToHex(c: OklabColor): string {
    return rgbToHex(oklabToRgb(c));
}

export function hexToRgb(hex: string): RgbColor | null {
    // Source - https://stackoverflow.com/a/5624139
    // Posted by Tim Down, modified by community. See post 'Timeline' for change history
    // Retrieved 2026-12-20, License - CC BY-SA 4.0
    var result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16)
    } : null;
}

export function hexToOklab(hex: string): OklabColor | null {
    const rgb = hexToRgb(hex);
    return rgb != null ? rgbToOklab(rgb) : null;
}

/** Compute the distance between two Oklab colors.
 * 
 * In the Oklab colorspace, the distance is the simple Euclidean distance in 3D space.
 * 
 * @param c1 The first color
 * @param c2 The second color
 * @returns The distance between the two colors. For identical colors, the distance is 0. The "just noticeable distance
 * (JND)" is commonly defined as 0.02, and the distance between white and black is 1.
 */
export function colorDistance(c1: OklabColor, c2: OklabColor) {
    return Math.sqrt(Math.pow(c2.l - c1.l, 2) + Math.pow(c2.a - c1.a, 2) + Math.pow(c2.b - c1.b, 2));
}

export function contrastRatio(c1: RgbColor, c2: RgbColor) {
    function relativeLuminance(c: RgbColor) {
        const [R, G, B] = [c.r, c.g, c.b].map((v) => {
            const s = v / 255;
            return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
        });
        return 0.2126 * R + 0.7152 * G + 0.0722 * B;
    }

    const l1 = relativeLuminance(c1);
    const l2 = relativeLuminance(c2);
    const lighter = Math.max(l1, l2);
    const darker = Math.min(l1, l2);
    return (lighter + 0.05) / (darker + 0.05);
}

interface RandomColorGenerationArguments { 
    backgroundColors?: RgbColor[];
    backgroundColorMinimumContrast?: number;
    seedPalette?: OklabColor[];
    discernibilityThreshold?: number;
    guessIterations?: number;
    sorted?: boolean;
}
export function generateRandomColors(
    nColors: number,
    args?: RandomColorGenerationArguments
): RgbColor[] {
    // Establish defaults for any unspecified generation arguments; the expected default values should be spelled out
    // in the documentation above.
    const backgroundColors = args?.backgroundColors ?? [
        { r: 0, g: 0, b: 0 }, // black
        { r: 255, g: 255, b: 255 }, // white
    ];
    const backgroundColorMinimumContrast = args?.backgroundColorMinimumContrast ?? 2;
    const seedPalette = args?.seedPalette ?? DEFAULT_PALETTE_PLOTLY.map(hexToOklab) as OklabColor[];
    const discernibilityThreshold = args?.discernibilityThreshold ?? 0.02;
    const guessIterations = args?.guessIterations ?? 100;
    const sortOutputs = args?.sorted ?? false;

    // Begin the iterative guess-and-check algorithm. I'm not convinced it isn't possible to do this optimally without
    // a guess-and-check approach, but for now, the math needed for such an implementation is beyond me.
    const colors: OklabColor[] = [];
    const distances: number[] = [];
    for (var iColor = 0; iColor < nColors; iColor++) {
        var bestGuess: { color: OklabColor, distance: number } | null = null;
        for (var iGuess = 0; iGuess < guessIterations; iGuess++) {
            // Even when given a seed palette, the colors in the palette may not satisfy the constraints given for
            // discernibility or contrast against a background. Thus, treat even colors from a seed palette as merely a
            // guess and throw them away if needed.
            const seedPaletteColor = seedPalette.shift();
            const guessWasSeedPalette = seedPaletteColor !== undefined;
            const guessRgb: RgbColor = guessWasSeedPalette
                ? oklabToRgb(seedPaletteColor!)
                : {
                    r: Math.floor(Math.random() * 255),
                    g: Math.floor(Math.random() * 255),
                    b: Math.floor(Math.random() * 255),
                };
            const guessOklab: OklabColor = rgbToOklab(guessRgb);
            
            if (Math.min(...backgroundColors.map((c) => contrastRatio(c, guessRgb))) < backgroundColorMinimumContrast) {
                continue;
            }

            const distances = colors.map((c) => colorDistance(c, guessOklab));
            const minDistance = Math.min(...distances);
            if (!bestGuess || minDistance > bestGuess.distance) {
                bestGuess = { color: guessOklab, distance: minDistance };
            }

            // `bestGuess` is an acceptable color!
            //
            // Stop guessing if there's no potential to do better (i.e., it's the first color picked) or if the
            // acceptable color was specifically requested in a seed palette. Otherwise, keep looping and try to improve
            // discernibility.
            if (colors.length === 0 || guessWasSeedPalette) break;
        }

        if (bestGuess && (colors.length === 0 || bestGuess.distance > discernibilityThreshold)) {
            colors.push(bestGuess.color);
            distances.push(bestGuess.distance);
        }
    }

    // Largely intended as a debugging aid, but left behind for external usage. If requested, "sort" the colors such
    // that neighbors in the list are maximally similar. Doesn't take hue into account, so colors of a given "shade" may
    // not all cluster together.
    if (sortOutputs) {
        const nGenerated = colors.length;
        const unsorted = colors.splice(1, nGenerated);
        for (var iColor = 1; iColor < nGenerated; iColor++) {
            const distances = unsorted.map((c) => colorDistance(c, colors.at(-1)!))
            colors.push(unsorted.splice(distances.indexOf(Math.min(...distances)), 1)[0]);
        }
    }

    // Because this is a guess-and-check algorithm, it's impossible to know if it's possible to generate the requested
    // number of colors with the given constraints. In fact, with ill-advised inputs to this function, it's pretty easy
    // to request something that's probably unsatisfiable. Offering this warning is the only real recourse, though.
    if (colors.length < nColors) {
        console.warn(
            `Color generation constraints too strict: generated ${colors.length} of requested ${nColors} colors.`
        )
    }

    console.log(Math.min(...distances));
    return colors.map(oklabToRgb);
}
