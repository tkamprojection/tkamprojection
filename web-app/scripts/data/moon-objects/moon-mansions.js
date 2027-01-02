/**
 * @file scripts/data/moon-objects/moon-mansions.js
 * @description TKAM.PROJECTION / Levanah Tzevaot - 28 Arabic Lunar Mansions (Picatrix)
 *
 * PURPOSE AND RESPONSIBILITIES:
 * - Define the 28 Arabic lunar mansions (Manazil al-Qamar) following Picatrix naming.
 * - Count mansions starting from 0° tropical ecliptic longitude (Spring Equinox / 0° Aries).
 * - Map a normalized ecliptic longitude [0, 360) to its lunar mansion with starting and ending degrees.
 */

const MANSION_COUNT = 28;
const MANSION_SPAN_DEGREES = 360 / MANSION_COUNT;

const PICATRIX_MANSION_NAMES = Object.freeze([
    ["Alnath", "Al-Naṭḥ"],
    ["Albotayn", "Al-Buṭayn"],
    ["Althoraya", "Al-Thurayyā"],
    ["Aldebaran", "Al-Dabarān"],
    ["Alhachaa", "Al-Haqʿah"],
    ["Alhanaa", "Al-Hanʿah"],
    ["Aldirah", "Al-Dhirāʿ"],
    ["Alnathra", "Al-Nathrah"],
    ["Altarf", "Al-Ṭarf"],
    ["Algebha", "Al-Jabhah"],
    ["Azobra", "Al-Zubrah"],
    ["Alzarfa", "Al-Ṣarfah"],
    ["Alahue", "Al-ʿAwwāʾ"],
    ["Alsimach", "Al-Simāk"],
    ["Algafra", "Al-Ghafr"],
    ["Alzubana", "Al-Zubānā"],
    ["Alichil", "Al-Iklīl"],
    ["Alcalb", "Al-Qalb"],
    ["Exaula", "Al-Shaulah"],
    ["Alnahaym", "Al-Naʿāʾim"],
    ["Albelda", "Al-Baldah"],
    ["Caad Alzabeh", "Saʿd al-Dhābiḥ"],
    ["Caad Bola", "Saʿd Bulaʿ"],
    ["Caad Alzoad", "Saʿd al-Suʿūd"],
    ["Caad Alachbia", "Saʿd al-Akhbiyah"],
    ["Alfargh Almugadam", "Al-Fargh al-Muqaddam"],
    ["Alfargh Almuahar", "Al-Fargh al-Muʾakhkhar"],
    ["Albotn Alhot", "Baṭn al-Ḥūt"]
]);

function formatDegreesMinutes(decimalDegrees) {
    const totalMinutes = Math.round(decimalDegrees * 60);
    const degrees = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return `${degrees}°${String(minutes).padStart(2, "0")}'`;
}

export const ARABIC_LUNAR_MANSIONS = Object.freeze(
    PICATRIX_MANSION_NAMES.map(([name, arabicName], index) => {
        const startDegree = index * MANSION_SPAN_DEGREES;
        const endDegree = (index + 1) * MANSION_SPAN_DEGREES;
        return Object.freeze({
            number: index + 1,
            name,
            arabicName,
            startDegree,
            endDegree,
            startDms: formatDegreesMinutes(startDegree),
            endDms: formatDegreesMinutes(endDegree)
        });
    })
);

/**
 * Object-oriented model for the 28 Arabic Lunar Mansions starting at the Spring Equinox (0° Aries).
 */
export class MoonMansionModel {
    constructor(mansions = ARABIC_LUNAR_MANSIONS) {
        this.mansions = mansions;
        this.spanDegrees = 360 / mansions.length;
    }

    /**
     * Normalizes an ecliptic longitude in degrees to [0, 360).
     * @param {number} longitudeDegrees
     * @returns {number}
     */
    normalizeLongitude(longitudeDegrees) {
        if (typeof longitudeDegrees !== "number" || !Number.isFinite(longitudeDegrees)) {
            throw new RangeError("TKAM.PROJECTION: Kuun ekliptinen pituusaste on oltava äärellinen numero.");
        }
        let norm = longitudeDegrees % 360;
        if (norm < 0) norm += 360;
        return norm;
    }

    /**
     * Returns the lunar mansion for a given tropical ecliptic longitude (0° = Spring Equinox).
     * @param {number} longitudeDegrees
     * @returns {Object}
     */
    getMansionForLongitude(longitudeDegrees) {
        const normalizedLon = this.normalizeLongitude(longitudeDegrees);
        const index = Math.min(this.mansions.length - 1, Math.floor(normalizedLon / this.spanDegrees));
        const mansion = this.mansions[index];
        return {
            ...mansion,
            longitude: normalizedLon,
            degreeInMansion: normalizedLon - mansion.startDegree,
            spanDegrees: this.spanDegrees
        };
    }

    /**
     * Returns all 28 mansion definitions.
     * @returns {ReadonlyArray<Object>}
     */
    getAllMansions() {
        return this.mansions;
    }
}

export const moonMansionModel = new MoonMansionModel();

export function getMoonMansionForLongitude(longitudeDegrees) {
    return moonMansionModel.getMansionForLongitude(longitudeDegrees);
}
