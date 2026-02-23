declare module 'korean-lunar-calendar' {
    interface GapJa {
        year: string;
        month: string;
        day: string;
        intercalation?: string;
    }

    export default class KoreanLunarCalendar {
        constructor();
        setSolarDate(year: number, month: number, day: number): void;
        getKoreanGapja(): GapJa;
        getChineseGapja(): GapJa;
        // Add other methods if needed
    }
}
