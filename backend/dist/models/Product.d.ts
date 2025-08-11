import { Document } from 'mongoose';
export interface ProductDocument extends Document {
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
export declare const Product: import("mongoose").Model<ProductDocument, {}, {}, {}, Document<unknown, {}, ProductDocument, {}, {}> & ProductDocument & Required<{
    _id: unknown;
}> & {
    __v: number;
}, any>;
export default Product;
//# sourceMappingURL=Product.d.ts.map