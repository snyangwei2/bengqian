export interface AstrologyInfo {
    zodiacSign: string;
    element: string;
    quality: string;
    rulingPlanet: string;
    luckyNumbers: number[];
    luckyColors: string[];
    compatibleSigns: string[];
}
export interface AstrologyScores {
    overall: number;
    love: number;
    career: number;
    wealth: number;
    health: number;
}
export declare function getZodiacSign(birthday: string): string;
export declare function getAstrologyInfo(zodiacSign: string): AstrologyInfo;
export declare function calculateAstrologyScores(astrologyInfo: AstrologyInfo, currentDate: Date, seed: number): AstrologyScores;
export declare function generateAstrologyLuckyElements(astrologyInfo: AstrologyInfo, seed: number): {
    color: string;
    numbers: number[];
    direction: string;
};
//# sourceMappingURL=astrologyCalculator.d.ts.map