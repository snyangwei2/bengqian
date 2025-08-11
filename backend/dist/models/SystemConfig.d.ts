import { Document } from 'mongoose';
export interface SystemConfigDocument extends Document {
    configKey: string;
    configValue: any;
    dataType: 'string' | 'number' | 'boolean' | 'object' | 'array';
    description: string;
    category: string;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}
export declare const SystemConfig: import("mongoose").Model<SystemConfigDocument, {}, {}, {}, Document<unknown, {}, SystemConfigDocument, {}, {}> & SystemConfigDocument & Required<{
    _id: unknown;
}> & {
    __v: number;
}, any>;
export default SystemConfig;
//# sourceMappingURL=SystemConfig.d.ts.map