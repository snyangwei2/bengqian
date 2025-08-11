"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.calculateBazi = calculateBazi;
exports.calculateBaziScores = calculateBaziScores;
const TIANGAN = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
const DIZHI = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
const WUXING_MAP = {
    '甲': '木', '乙': '木', '丙': '火', '丁': '火', '戊': '土',
    '己': '土', '庚': '金', '辛': '金', '壬': '水', '癸': '水',
    '子': '水', '丑': '土', '寅': '木', '卯': '木', '辰': '土',
    '巳': '火', '午': '火', '未': '土', '申': '金', '酉': '金',
    '戌': '土', '亥': '水'
};
const WUXING_RELATIONS = {
    sheng: {
        '木': '火',
        '火': '土',
        '土': '金',
        '金': '水',
        '水': '木'
    },
    ke: {
        '木': '土',
        '火': '金',
        '土': '水',
        '金': '木',
        '水': '火'
    }
};
function calculateBazi(birthday, birthtime = '12:00') {
    const birthDate = new Date(`${birthday}T${birthtime}:00`);
    const year = birthDate.getFullYear();
    const month = birthDate.getMonth() + 1;
    const day = birthDate.getDate();
    const hour = birthDate.getHours();
    const yearGanZhi = getYearGanZhi(year);
    const monthGanZhi = getMonthGanZhi(year, month);
    const dayGanZhi = getDayGanZhi(year, month, day);
    const hourGanZhi = getHourGanZhi(dayGanZhi.charAt(0), hour);
    const wuxing = countWuxing([yearGanZhi, monthGanZhi, dayGanZhi, hourGanZhi]);
    const strength = calculateBaziStrength(dayGanZhi.charAt(0), wuxing);
    const favorableElements = getFavorableElements(dayGanZhi.charAt(0), wuxing, strength);
    return {
        year: yearGanZhi,
        month: monthGanZhi,
        day: dayGanZhi,
        hour: hourGanZhi,
        elements: {
            year: WUXING_MAP[yearGanZhi.charAt(0)] + WUXING_MAP[yearGanZhi.charAt(1)],
            month: WUXING_MAP[monthGanZhi.charAt(0)] + WUXING_MAP[monthGanZhi.charAt(1)],
            day: WUXING_MAP[dayGanZhi.charAt(0)] + WUXING_MAP[dayGanZhi.charAt(1)],
            hour: WUXING_MAP[hourGanZhi.charAt(0)] + WUXING_MAP[hourGanZhi.charAt(1)]
        },
        wuxing,
        strength,
        favorableElements
    };
}
function calculateBaziScores(baziInfo, seed) {
    const rng = new SeededRandom(seed);
    const baseScore = Math.max(30, Math.min(90, 50 + baziInfo.strength));
    const balanceScore = calculateWuxingBalance(baziInfo.wuxing);
    const favorableBonus = baziInfo.favorableElements.length * 5;
    const scores = {
        overall: Math.round(baseScore + balanceScore + favorableBonus + rng.nextInt(-10, 10)),
        love: Math.round(baseScore + getElementInfluence('love', baziInfo) + rng.nextInt(-15, 15)),
        career: Math.round(baseScore + getElementInfluence('career', baziInfo) + rng.nextInt(-15, 15)),
        wealth: Math.round(baseScore + getElementInfluence('wealth', baziInfo) + rng.nextInt(-15, 15)),
        health: Math.round(baseScore + getElementInfluence('health', baziInfo) + rng.nextInt(-15, 15))
    };
    Object.keys(scores).forEach(key => {
        scores[key] = Math.max(20, Math.min(100, scores[key]));
    });
    return scores;
}
function getYearGanZhi(year) {
    const baseYear = 1984;
    const offset = (year - baseYear) % 60;
    const ganIndex = offset % 10;
    const zhiIndex = offset % 12;
    return TIANGAN[ganIndex] + DIZHI[zhiIndex];
}
function getMonthGanZhi(year, month) {
    const yearGan = getYearGanZhi(year).charAt(0);
    const yearGanIndex = TIANGAN.indexOf(yearGan);
    const monthGanIndex = (yearGanIndex * 2 + month + 1) % 10;
    const monthZhiIndex = (month + 1) % 12;
    return TIANGAN[monthGanIndex] + DIZHI[monthZhiIndex];
}
function getDayGanZhi(year, month, day) {
    const date = new Date(year, month - 1, day);
    const dayOffset = Math.floor(date.getTime() / (1000 * 60 * 60 * 24)) % 60;
    const ganIndex = dayOffset % 10;
    const zhiIndex = dayOffset % 12;
    return TIANGAN[ganIndex] + DIZHI[zhiIndex];
}
function getHourGanZhi(dayGan, hour) {
    const dayGanIndex = TIANGAN.indexOf(dayGan);
    const hourZhiIndex = Math.floor((hour + 1) / 2) % 12;
    const hourGanIndex = (dayGanIndex * 2 + hourZhiIndex) % 10;
    return TIANGAN[hourGanIndex] + DIZHI[hourZhiIndex];
}
function countWuxing(ganzhiList) {
    const count = { jin: 0, mu: 0, shui: 0, huo: 0, tu: 0 };
    ganzhiList.forEach(ganzhi => {
        for (let char of ganzhi) {
            const element = WUXING_MAP[char];
            switch (element) {
                case '金':
                    count.jin++;
                    break;
                case '木':
                    count.mu++;
                    break;
                case '水':
                    count.shui++;
                    break;
                case '火':
                    count.huo++;
                    break;
                case '土':
                    count.tu++;
                    break;
            }
        }
    });
    return count;
}
function calculateBaziStrength(dayGan, wuxing) {
    const dayElement = WUXING_MAP[dayGan];
    let strength = 0;
    switch (dayElement) {
        case '金':
            strength += wuxing.jin * 10;
            break;
        case '木':
            strength += wuxing.mu * 10;
            break;
        case '水':
            strength += wuxing.shui * 10;
            break;
        case '火':
            strength += wuxing.huo * 10;
            break;
        case '土':
            strength += wuxing.tu * 10;
            break;
    }
    const shengElement = Object.keys(WUXING_RELATIONS.sheng).find(key => WUXING_RELATIONS.sheng[key] === dayElement);
    if (shengElement) {
        switch (shengElement) {
            case '金':
                strength += wuxing.jin * 5;
                break;
            case '木':
                strength += wuxing.mu * 5;
                break;
            case '水':
                strength += wuxing.shui * 5;
                break;
            case '火':
                strength += wuxing.huo * 5;
                break;
            case '土':
                strength += wuxing.tu * 5;
                break;
        }
    }
    return Math.max(-50, Math.min(50, strength - 40));
}
function calculateWuxingBalance(wuxing) {
    const total = Object.values(wuxing).reduce((sum, count) => sum + count, 0);
    const average = total / 5;
    const variance = Object.values(wuxing).reduce((sum, count) => {
        return sum + Math.pow(count - average, 2);
    }, 0) / 5;
    return Math.max(0, 20 - variance * 5);
}
function getFavorableElements(dayGan, wuxing, strength) {
    const dayElement = WUXING_MAP[dayGan];
    const favorable = [];
    if (strength > 0) {
        const keElement = WUXING_RELATIONS.ke[dayElement];
        if (keElement)
            favorable.push(keElement);
        const xieElement = WUXING_RELATIONS.sheng[dayElement];
        if (xieElement)
            favorable.push(xieElement);
    }
    else {
        favorable.push(dayElement);
        const shengElement = Object.keys(WUXING_RELATIONS.sheng).find(key => WUXING_RELATIONS.sheng[key] === dayElement);
        if (shengElement)
            favorable.push(shengElement);
    }
    return [...new Set(favorable)];
}
function getElementInfluence(aspect, baziInfo) {
    const influences = {
        love: { '火': 10, '水': 8, '木': 5, '土': 3, '金': 0 },
        career: { '金': 10, '土': 8, '火': 5, '木': 3, '水': 0 },
        wealth: { '土': 10, '金': 8, '水': 5, '火': 3, '木': 0 },
        health: { '木': 10, '水': 8, '土': 5, '金': 3, '火': 0 }
    };
    let totalInfluence = 0;
    const aspectInfluences = influences[aspect] || {};
    Object.entries(baziInfo.wuxing).forEach(([element, count]) => {
        const elementName = { jin: '金', mu: '木', shui: '水', huo: '火', tu: '土' }[element];
        if (elementName && aspectInfluences[elementName]) {
            totalInfluence += aspectInfluences[elementName] * count;
        }
    });
    return Math.min(15, totalInfluence);
}
class SeededRandom {
    constructor(seed) {
        this.seed = seed;
    }
    next() {
        this.seed = (this.seed * 9301 + 49297) % 233280;
        return this.seed / 233280;
    }
    nextInt(min, max) {
        return Math.floor(this.next() * (max - min + 1)) + min;
    }
}
//# sourceMappingURL=baziCalculator.js.map