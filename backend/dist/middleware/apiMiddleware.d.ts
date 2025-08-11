import { Request, Response, NextFunction } from 'express';
declare global {
    namespace Express {
        interface Request {
            startTime?: number;
            requestId?: string;
            apiVersion?: string;
            clientInfo?: {
                userAgent?: string;
                ip?: string;
                language?: string;
            };
        }
    }
}
export declare const apiVersionMiddleware: (req: Request, res: Response, next: NextFunction) => void;
export declare const requestIdMiddleware: (req: Request, res: Response, next: NextFunction) => void;
export declare const performanceMiddleware: (req: Request, res: Response, next: NextFunction) => void;
export declare const clientInfoMiddleware: (req: Request, res: Response, next: NextFunction) => void;
export declare const rateLimitMiddleware: (options?: {
    windowMs?: number;
    maxRequests?: number;
    message?: string;
}) => (req: Request, res: Response, next: NextFunction) => Response<any, Record<string, any>> | undefined;
export declare const responseFormatterMiddleware: (req: Request, res: Response, next: NextFunction) => void;
export declare const securityHeadersMiddleware: (req: Request, res: Response, next: NextFunction) => void;
export declare const healthCheckMiddleware: (req: Request, res: Response, next: NextFunction) => void;
export declare const bodySizeLimitMiddleware: (limit?: string) => (req: Request, res: Response, next: NextFunction) => Response<any, Record<string, any>> | undefined;
export declare const statisticsMiddleware: (req: Request, res: Response, next: NextFunction) => void;
export declare const getApiStatistics: () => {
    totalRequests: number;
    errorCount: number;
    errorRate: string;
    averageResponseTime: string;
    requestsByEndpoint: {
        [k: string]: number;
    };
    requestsByMethod: {
        [k: string]: number;
    };
    uptime: number;
    memoryUsage: NodeJS.MemoryUsage;
    nodeVersion: string;
};
export declare const setupApiMiddleware: (app: any) => void;
//# sourceMappingURL=apiMiddleware.d.ts.map