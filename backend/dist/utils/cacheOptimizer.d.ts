export interface CacheOptimizationConfig {
    maxCacheSize: number;
    defaultTTL: number;
    preloadPopularProducts: boolean;
    preloadRecentFortunes: boolean;
    optimizationInterval: number;
}
export interface CacheStatistics {
    totalEntries: number;
    hitRate: number;
    missRate: number;
    averageResponseTime: number;
    memoryUsage: number;
    lastOptimization: string;
}
export declare class CacheOptimizer {
    private static instance;
    private config;
    private statistics;
    private optimizationTimer?;
    constructor(config?: Partial<CacheOptimizationConfig>);
    static getInstance(config?: Partial<CacheOptimizationConfig>): CacheOptimizer;
    private startOptimizationTimer;
    performOptimization(): Promise<void>;
    private clearExpiredCache;
    private preloadPopularProducts;
    private preloadRecentFortunes;
    private updateStatistics;
    getStatistics(): CacheStatistics;
    getConfig(): CacheOptimizationConfig;
    updateConfig(newConfig: Partial<CacheOptimizationConfig>): void;
    triggerOptimization(): Promise<CacheStatistics>;
    stop(): void;
    restart(): void;
    analyzeCachePerformance(): Promise<{
        recommendations: string[];
        issues: string[];
        metrics: Record<string, number>;
    }>;
    generateCacheReport(): Promise<{
        summary: string;
        statistics: CacheStatistics;
        performance: {
            recommendations: string[];
            issues: string[];
            metrics: Record<string, number>;
        };
        config: CacheOptimizationConfig;
        timestamp: string;
    }>;
}
export declare const cacheOptimizer: CacheOptimizer;
export declare function optimizeCache(): Promise<CacheStatistics>;
export declare function getCacheStatistics(): CacheStatistics;
export declare function generateCacheReport(): Promise<{
    summary: string;
    statistics: CacheStatistics;
    performance: {
        recommendations: string[];
        issues: string[];
        metrics: Record<string, number>;
    };
    config: CacheOptimizationConfig;
    timestamp: string;
}>;
export default CacheOptimizer;
//# sourceMappingURL=cacheOptimizer.d.ts.map