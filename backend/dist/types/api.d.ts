export type Language = 'zh-CN' | 'zh-TW' | 'en-US';
export type Gender = 'male' | 'female';
export interface BaseResponse<T = any> {
    code: number;
    message: string;
    data?: T;
    timestamp?: string;
}
export interface ErrorResponse {
    code: number;
    message: string;
    error?: {
        type: string;
        details: string;
        field?: string;
    };
    timestamp?: string;
}
export interface FortuneCalculateRequest {
    name: string;
    birthday: string;
    gender: Gender;
    language?: Language;
}
export interface FortuneCalculateResponse {
    code: number;
    message: string;
    data: {
        fortuneId: string;
        userId: string;
        userInfo: {
            name: string;
            birthday: string;
            gender: string;
            language: string;
            zodiacSign: string;
        };
        scores: {
            overall: number;
            love: number;
            career: number;
            wealth: number;
            health: number;
        };
        luckyElements: {
            color: {
                name: string;
                hex: string;
            };
            numbers: number[];
            direction: string;
            time: string;
        };
        suggestions: {
            overall: string;
            love: string;
            career: string;
            wealth: string;
            health: string;
            avoid: string[];
            recommend: string[];
        };
        calculationMeta: {
            seed: number;
            date: string;
            algorithm: string;
        };
        createdAt: string;
        expiresAt: string;
    };
}
export interface ProductImages {
    thumbnail: string;
    medium: string;
    large: string;
}
export interface ProductSeller {
    name: string;
    rating: number;
    location: string;
}
export interface Product {
    id: string;
    name: string;
    category: string;
    price: number;
    originalPrice?: number;
    currency: string;
    images: ProductImages;
    description: string;
    tags: string[];
    seller: ProductSeller;
    stock: number;
    sales: number;
    fortuneAspects: string[];
    matchScore: number;
    recommendReason?: string;
}
export interface ProductRecommendResponse {
    code: number;
    message: string;
    data: {
        fortuneId: string;
        recommendations: Product[];
        total: number;
        recommendationMeta: {
            algorithm: string;
            version: string;
            calculatedAt: string;
        };
    };
}
export interface TranslationResponse {
    code: number;
    message: string;
    data: {
        language: Language;
        translations: Record<string, any>;
        version: string;
        lastUpdated: string;
    };
}
export interface FortuneHistoryResponse {
    code: number;
    message: string;
    data: {
        userId: string;
        history: Array<{
            fortuneId: string;
            date: string;
            scores: {
                overall: number;
                love: number;
                career: number;
                wealth: number;
                health: number;
            };
            summary: string;
        }>;
        pagination: {
            page: number;
            limit: number;
            total: number;
            totalPages: number;
        };
    };
}
export interface AdminReloadResponse {
    code: number;
    message: string;
    data: {
        reloadedAt: string;
        affectedResources: string[];
        status: 'success' | 'partial' | 'failed';
    };
}
export interface FortuneDocument {
    _id?: string;
    fortuneId: string;
    userId: string;
    userInfo: {
        name: string;
        birthday: string;
        gender: Gender;
        language: Language;
        zodiacSign: string;
    };
    scores: {
        overall: number;
        love: number;
        career: number;
        wealth: number;
        health: number;
    };
    luckyElements: {
        color: {
            name: string;
            hex: string;
        };
        numbers: number[];
        direction: string;
        time: string;
    };
    suggestions: {
        overall: string;
        love: string;
        career: string;
        wealth: string;
        health: string;
        avoid: string[];
        recommend: string[];
    };
    calculationMeta: {
        seed: number;
        date: string;
        algorithm: string;
    };
    createdAt: Date;
    expiresAt: Date;
}
export interface UserDocument {
    _id?: string;
    userId: string;
    profile: {
        name: string;
        birthday: string;
        gender: Gender;
        language: Language;
    };
    preferences: {
        language: Language;
        notifications: boolean;
        theme: 'light' | 'dark';
    };
    statistics: {
        fortuneCount: number;
        lastFortuneDate?: Date;
        favoriteProducts: string[];
    };
    createdAt: Date;
    updatedAt: Date;
}
export interface ProductDocument {
    _id?: string;
    productId: string;
    category: string;
    status: 'active' | 'inactive' | 'sold_out';
    name: {
        'zh-CN': string;
        'zh-TW': string;
        'en-US': string;
    };
    description: {
        'zh-CN': string;
        'zh-TW': string;
        'en-US': string;
    };
    pricing: {
        price: number;
        originalPrice?: number;
        currency: string;
        discount?: number;
    };
    images: {
        thumbnail: string;
        medium: string;
        large: string;
        gallery?: string[];
    };
    seller: {
        name: string;
        rating: number;
        location: string;
    };
    inventory: {
        stock: number;
        sales: number;
        reserved: number;
    };
    recommendation: {
        fortuneAspects: string[];
        matchScore: number;
        minScores: {
            overall?: number;
            love?: number;
            career?: number;
            wealth?: number;
            health?: number;
        };
        tags: string[];
    };
    createdAt: Date;
    updatedAt: Date;
}
export interface I18nContentDocument {
    _id?: string;
    contentId: string;
    namespace: string;
    version: string;
    translations: {
        'zh-CN': Record<string, any>;
        'zh-TW': Record<string, any>;
        'en-US': Record<string, any>;
    };
    metadata: {
        lastEditor: string;
        changeNote: string;
        isActive: boolean;
    };
    createdAt: Date;
    updatedAt: Date;
}
export interface SystemConfigDocument {
    _id?: string;
    configKey: string;
    configValue: any;
    dataType: 'string' | 'number' | 'boolean' | 'object' | 'array';
    description: string;
    category: string;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}
//# sourceMappingURL=api.d.ts.map