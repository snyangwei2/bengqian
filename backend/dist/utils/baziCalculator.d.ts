export interface BaziInfo {
    year: string;
    month: string;
    day: string;
    hour: string;
    elements: {
        year: string;
        month: string;
        day: string;
        hour: string;
    };
    wuxing: {
        jin: number;
        mu: number;
        shui: number;
        huo: number;
        tu: number;
    };
    strength: number;
    favorableElements: string[];
}
export interface BaziScores {
    overall: number;
    love: number;
    career: number;
    wealth: number;
    health: number;
}
export declare function calculateBazi(birthday: string, birthtime?: string): BaziInfo;
export declare function calculateBaziScores(baziInfo: BaziInfo, seed: number): BaziScores;
//# sourceMappingURL=baziCalculator.d.ts.map