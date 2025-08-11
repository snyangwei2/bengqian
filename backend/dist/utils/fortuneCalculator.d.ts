import { BaziInfo } from './baziCalculator';
import { AstrologyInfo } from './astrologyCalculator';
import { NumerologyInfo } from './numerologyCalculator';
export interface FortuneRequest {
    name: string;
    birthday: string;
    birthtime?: string;
    gender: string;
    language: string;
}
export interface FortuneResult {
    id: string;
    calculationMeta: {
        seed: number;
        date: string;
        algorithm: string;
    };
    request: FortuneRequest;
    scores: {
        overall: number;
        love: number;
        career: number;
        wealth: number;
        health: number;
    };
    luckyElements: {
        color: string;
        numbers: number[];
        direction: string;
    };
    advice: {
        overall: string;
        love: string;
        career: string;
        wealth: string;
        health: string;
    };
    summary: string;
    timestamp: string;
    analysis: {
        bazi: BaziInfo;
        astrology: AstrologyInfo;
        numerology: NumerologyInfo;
        weights: {
            bazi: number;
            astrology: number;
            numerology: number;
        };
    };
    fortuneId: string;
    userId: string;
    userInfo: {
        name: string;
        birthday: string;
        gender: string;
        language: string;
        zodiacSign: string;
    };
    createdAt: string;
    expiresAt: string;
}
export declare function generateSeed(name: string, birthday: string, gender: string): number;
export declare function generateFortune(request: FortuneRequest): Promise<FortuneResult>;
//# sourceMappingURL=fortuneCalculator.d.ts.map