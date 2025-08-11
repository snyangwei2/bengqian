import { Language } from '@/types/api';
export declare enum RecommendationStrategy {
    FORTUNE_BASED = "fortune_based",
    COLLABORATIVE = "collaborative",
    CONTENT_BASED = "content_based",
    HYBRID = "hybrid",
    TRENDING = "trending",
    SEASONAL = "seasonal"
}
export interface RecommendationConfig {
    strategy: RecommendationStrategy;
    limit: number;
    minMatchScore: number;
    includeOutOfStock: boolean;
    diversityFactor: number;
    personalizedWeight: number;
    trendingWeight: number;
    language: Language;
}
export interface RecommendationResult {
    productId: string;
    matchScore: number;
    confidenceScore: number;
    reasons: string[];
    strategy: RecommendationStrategy;
    metadata: {
        fortuneAspects?: string[];
        userSimilarities?: number;
        contentSimilarity?: number;
        trendingScore?: number;
        seasonalScore?: number;
    };
}
export interface UserBehavior {
    userId: string;
    productViews: string[];
    productPurchases: string[];
    categoryPreferences: Record<string, number>;
    fortuneHistory: string[];
    averageScores: Record<string, number>;
}
export declare class RecommendationEngine {
    private static instance;
    private cache;
    private userBehaviorCache;
    constructor();
    static getInstance(): RecommendationEngine;
    getRecommendations(fortuneId: string, userId?: string, config?: Partial<RecommendationConfig>): Promise<RecommendationResult[]>;
    private getFortuneBasedRecommendations;
    private getCollaborativeRecommendations;
    private getContentBasedRecommendations;
    private getTrendingRecommendations;
    private getSeasonalRecommendations;
    private getHybridRecommendations;
    private calculateAspectWeights;
    private generateFortuneReasons;
    private generateContentReasons;
    private generateSeasonalReasons;
    private getCurrentSeason;
    private getSeasonalTags;
    private applyDiversityFilter;
    private findSimilarUsers;
    private getUserBehavior;
    private calculateAverageScores;
    private generateCacheKey;
    private getFromCache;
    private setCache;
    clearExpiredCache(): void;
    getStatistics(): {
        cacheSize: number;
        userBehaviorCacheSize: number;
        availableStrategies: RecommendationStrategy[];
        cacheHitRate: number;
    };
    private calculateCacheHitRate;
}
export declare const recommendationEngine: RecommendationEngine;
export declare function getProductRecommendations(fortuneId: string, userId?: string, config?: Partial<RecommendationConfig>): Promise<RecommendationResult[]>;
export default RecommendationEngine;
//# sourceMappingURL=recommendationEngine.d.ts.map