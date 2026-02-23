/**
 * 시간 보정 모듈
 * 
 * 썸머타임(서머타임), 표준시 보정, 야자시/조자시 옵션 처리
 */

// ===== 한국 썸머타임 기간 =====
const SUMMER_TIME_PERIODS: { start: Date; end: Date }[] = [
    // 1948년
    { start: new Date(1948, 5, 1, 0, 0), end: new Date(1948, 8, 13, 0, 0) },
    // 1949년
    { start: new Date(1949, 3, 3, 0, 0), end: new Date(1949, 8, 11, 0, 0) },
    // 1950년
    { start: new Date(1950, 3, 1, 0, 0), end: new Date(1950, 8, 10, 0, 0) },
    // 1951년
    { start: new Date(1951, 4, 6, 0, 0), end: new Date(1951, 8, 9, 0, 0) },
    // 1955년
    { start: new Date(1955, 4, 5, 0, 0), end: new Date(1955, 8, 9, 0, 0) },
    // 1956년
    { start: new Date(1956, 4, 20, 0, 0), end: new Date(1956, 8, 30, 0, 0) },
    // 1957년
    { start: new Date(1957, 4, 5, 0, 0), end: new Date(1957, 8, 22, 0, 0) },
    // 1958년
    { start: new Date(1958, 4, 4, 0, 0), end: new Date(1958, 8, 21, 0, 0) },
    // 1959년
    { start: new Date(1959, 4, 3, 0, 0), end: new Date(1959, 8, 20, 0, 0) },
    // 1960년
    { start: new Date(1960, 4, 1, 0, 0), end: new Date(1960, 8, 18, 0, 0) },
    // 1987년
    { start: new Date(1987, 4, 10, 2, 0), end: new Date(1987, 9, 11, 3, 0) },
    // 1988년
    { start: new Date(1988, 4, 8, 2, 0), end: new Date(1988, 9, 9, 3, 0) },
];

/**
 * 시간 보정 옵션
 */
export interface TimeOptions {
    /** 썸머타임 보정 적용 (해당 기간에 -1시간) */
    summerTimeCorrection: boolean;
    
    /** 동경 표준시 보정 (한국 실제 경도 기준 -30분) */
    solarTimeCorrection: boolean;
    
    /** 
     * 야자시(夜子時) / 조자시(早子時) 옵션
     * - 'yajashi': 23:00~24:00를 당일 자시로 봄 (다음날 일주로 변경)
     * - 'jojashi': 23:00~24:00를 당일 자시로 봄 (일주 변경 없음, 기본값)
     */
    nightRatHour: 'yajashi' | 'jojashi';
}

export const DEFAULT_TIME_OPTIONS: TimeOptions = {
    summerTimeCorrection: false,
    solarTimeCorrection: false,
    nightRatHour: 'jojashi',
};

/**
 * 썸머타임 기간인지 확인
 */
export function isInSummerTime(date: Date): boolean {
    for (const period of SUMMER_TIME_PERIODS) {
        if (date >= period.start && date < period.end) {
            return true;
        }
    }
    return false;
}

/**
 * 출생 시간 보정
 * @param birthDate 원본 출생 시간
 * @param options 보정 옵션
 * @returns 보정된 출생 시간
 */
export function correctBirthTime(birthDate: Date, options: Partial<TimeOptions> = {}): Date {
    const opts = { ...DEFAULT_TIME_OPTIONS, ...options };
    let corrected = new Date(birthDate);
    
    // 1. 썸머타임 보정 (-1시간)
    if (opts.summerTimeCorrection && isInSummerTime(corrected)) {
        corrected = new Date(corrected.getTime() - 60 * 60 * 1000);
    }
    
    // 2. 동경 표준시 보정 (-30분)
    // 한국 경도 127.5° vs 표준시 경도 135°, 차이 = 7.5° × 4분 = 30분
    if (opts.solarTimeCorrection) {
        corrected = new Date(corrected.getTime() - 30 * 60 * 1000);
    }
    
    return corrected;
}

/**
 * 야자시 옵션에 따른 일주 조정 여부 확인
 * @param hour 시간 (0-23)
 * @param options 시간 옵션
 * @returns 일주를 다음날로 바꿔야 하는지 여부
 */
export function shouldShiftDayPillar(hour: number, options: Partial<TimeOptions> = {}): boolean {
    const opts = { ...DEFAULT_TIME_OPTIONS, ...options };
    
    // 야자시: 23:00~24:00 출생 시 다음날 일주 적용
    if (opts.nightRatHour === 'yajashi' && hour >= 23) {
        return true;
    }
    
    return false;
}

/**
 * 시간 보정 관련 안내 메시지 생성
 */
export function getTimeCorrectionInfo(birthDate: Date, options: Partial<TimeOptions> = {}): string[] {
    const infos: string[] = [];
    const opts = { ...DEFAULT_TIME_OPTIONS, ...options };
    
    // 썸머타임 해당 여부
    if (isInSummerTime(birthDate)) {
        if (opts.summerTimeCorrection) {
            infos.push('썸머타임 기간이므로 -1시간 보정이 적용되었습니다.');
        } else {
            infos.push('⚠️ 썸머타임 기간 출생입니다. 필요시 보정 옵션을 활성화하세요.');
        }
    }
    
    // 야자시 해당 여부
    const hour = birthDate.getHours();
    if (hour >= 23) {
        if (opts.nightRatHour === 'yajashi') {
            infos.push('야자시(夜子時) 적용: 다음 날 일주로 계산됩니다.');
        } else {
            infos.push('조자시(早子時) 적용: 당일 일주로 계산됩니다.');
        }
    }
    
    return infos;
}
