import { SajuResult } from '../manse';
import { getShinsalName } from '../twelveShinsal';
import { getTwelveLuckStar } from '../twelveLuckStars';
import { getJijanggan, STEM_HANJA } from '../jijanggan';
import { getNapeum } from '../napeum';
import { PillarInterpretation } from './types';

// 근묘화실 (Geun-Myo-Hwa-Sil) age ranges and meanings
const PILLAR_META = {
    year: {
        korean: '연주',
        age_range: '초년 (0~19세)',
        meaning: '조상, 뿌리, 초년의 환경, 무의식적 기반'
    },
    month: {
        korean: '월주',
        age_range: '청년 (20~39세)',
        meaning: '부모, 형제, 사회적 활동, 직업적 환경'
    },
    day: {
        korean: '일주',
        age_range: '중년 (40~59세)',
        meaning: '자신(본원), 배우자, 전성기, 개인적 내면'
    },
    hour: {
        korean: '시주',
        age_range: '말년 (60세~)',
        meaning: '자녀, 미래, 노년의 결실, 무의식적 욕망'
    }
};

export class PillarInterpreter {

    public analyze(saju: SajuResult, timeUnknown: boolean = false): {
        year: PillarInterpretation;
        month: PillarInterpretation;
        day: PillarInterpretation;
        hour: PillarInterpretation | null;
    } {
        return {
            year: this.createPillarInfo('year', saju),
            month: this.createPillarInfo('month', saju),
            day: this.createPillarInfo('day', saju),
            hour: timeUnknown ? null : this.createPillarInfo('hour', saju)
        };
    }

    private createPillarInfo(
        type: 'year' | 'month' | 'day' | 'hour', 
        saju: SajuResult
    ): PillarInterpretation {
        const pillar = saju[type];
        const meta = PILLAR_META[type];
        const targetBranch = pillar.ji;
        const dayStem = saju.day.gan;

        // 12신살 계산 (연지 기준 / 일지 기준)
        const yearBranch = saju.year.ji;
        const dayBranch = saju.day.ji;

        const yearBasedShinsal = getShinsalName(yearBranch, targetBranch);
        const dayBasedShinsal = getShinsalName(dayBranch, targetBranch);
        
        const standardShinsals: string[] = [];
        if (yearBasedShinsal) standardShinsals.push(`${yearBasedShinsal}(년)`);
        if (dayBasedShinsal) {
             // 중복 제거 (같으면 하나만 표시하되 기준 병기)
             if (yearBasedShinsal === dayBasedShinsal) {
                 standardShinsals.pop(); // Remove standard format
                 standardShinsals.push(`${yearBasedShinsal}(년,일)`);
             } else {
                 standardShinsals.push(`${dayBasedShinsal}(일)`);
             }
        }

        // 12운성 계산
        const twelveLuck = getTwelveLuckStar(dayStem, targetBranch);

        // 지장간 계산
        const jjInfo = getJijanggan(targetBranch);
        const jijanggan = jjInfo ? {
            bongi: jjInfo.bongi,
            junggi: jjInfo.junggi,
            yeogi: jjInfo.yeogi,
            all_hanja: jjInfo.all.map(s => STEM_HANJA[s] || s).join('')
        } : {
            bongi: '',
            junggi: undefined,
            yeogi: undefined,
            all_hanja: ''
        };

        // 납음 계산
        const napeumInfo = getNapeum(pillar.gan, pillar.ji);
        const napeum = napeumInfo ? {
            name: napeumInfo.name,
            element: napeumInfo.element
        } : {
            name: '',
            element: ''
        };

        return {
            korean: meta.korean,
            gan_ji: pillar.gan + pillar.ji,
            age_range: meta.age_range,
            meaning: meta.meaning,
            ten_god: {
                gan: pillar.tenGod || '',
                ji: pillar.jiTenGod || ''
            },
            twelve_luck: twelveLuck,
            jijanggan,
            napeum,
            shinsals: {
                standard_12: standardShinsals,
                special: [] // 기타 귀인 등은 detectAllSinsal 결과를 병합해야 함
            },
            is_me: type === 'day'
        };
    }
}
