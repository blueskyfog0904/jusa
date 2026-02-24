declare module 'korean-lunar-calendar' {
    interface CalendarData {
        year: number;
        month: number;
        day: number;
        intercalation?: boolean;
    }

    interface GapJa {
        year: string;
        month: string;
        day: string;
        intercalation?: string;
    }

    export default class KoreanLunarCalendar {
        constructor();
        setSolarDate(year: number, month: number, day: number): boolean;
        setLunarDate(year: number, month: number, day: number, isIntercalation: boolean): boolean;
        getSolarCalendar(): CalendarData;
        getLunarCalendar(): CalendarData;
        getKoreanGapja(): GapJa;
        getChineseGapja(): GapJa;
    }
}
