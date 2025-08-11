import { Document } from 'mongoose';
export interface I18nContentDocument extends Document {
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
export declare const I18nContent: import("mongoose").Model<I18nContentDocument, {}, {}, {}, Document<unknown, {}, I18nContentDocument, {}, {}> & I18nContentDocument & Required<{
    _id: unknown;
}> & {
    __v: number;
}, any>;
export default I18nContent;
//# sourceMappingURL=I18nContent.d.ts.map