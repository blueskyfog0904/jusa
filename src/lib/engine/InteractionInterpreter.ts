import { RelationsAnalysis, RelationResult } from '../relations';
import { InteractionResult } from './types';

export class InteractionInterpreter {

    public analyze(relations: RelationsAnalysis): {
        hap: InteractionResult[];
        chung: InteractionResult[];
        hyeong: InteractionResult[];
        pa: InteractionResult[];
        hae: InteractionResult[];
    } {
        const hap: InteractionResult[] = [
            ...this.mapRelation(relations.yukHap, 'hap'),
            ...this.mapRelation(relations.samHap, 'hap'),
            ...this.mapRelation(relations.banHap, 'hap'),
            ...this.mapRelation(relations.bangHap, 'hap')
        ];

        const chung = this.mapRelation(relations.yukChung, 'chung');
        
        const hyeong: InteractionResult[] = [
            ...this.mapRelation(relations.samHyung, 'hyeong'),
            ...this.mapRelation(relations.jaHyung, 'hyeong')
        ];

        const pa = this.mapRelation(relations.pa, 'pa');
        const hae = this.mapRelation(relations.hae, 'hae');

        return { hap, chung, hyeong, pa, hae };
    }

    private mapRelation(results: RelationResult[], category: 'hap' | 'chung' | 'hyeong' | 'pa' | 'hae'): InteractionResult[] {
        return results.map(r => {
            const base: InteractionResult = {
                type: r.type, // 예: "육합", "자오충"
                pillars: r.positions.map(p => this.mapPositionToKey(p)), // ['year', 'day']
                interpretation: r.description // 기본 설명
            };

            if (category === 'hap') {
                base.result_element = r.element; // 합화 오행
                base.effect = `${r.element}(${this.getElementEnglish(r.element || '')}) 기운 강화`;
                base.interpretation = `${r.description}. 지지가 합을 이루어 ${r.element} 기운이 강해지고, 해당 십성 관련 결속력이 좋아집니다.`;
            } else if (category === 'chung') {
                base.effect = '충돌, 변동, 깨짐';
                base.interpretation = `${r.description}. 지지가 서로 충돌하여 해당 십성의 기운이 불안정해지고 이동이나 변화수가 발생할 수 있습니다.`;
            } else if (category === 'hyeong') {
                base.effect = '조정, 형벌, 수술';
                base.interpretation = `${r.description}. 지지 간의 형살로 인해 강제적인 조정이나 갈등, 혹은 의료/사법 계통의 일이 발생할 수 있습니다.`;
            } else if (category === 'pa') {
                base.effect = '파괴, 재조정';
                base.interpretation = `${r.description}. 내부적인 불화나 파손, 일이 지연되거나 수정될 수 있습니다.`;
            } else if (category === 'hae') {
                base.effect = '방해, 배신';
                base.interpretation = `${r.description}. 서로 방해하거나 배신하는 기운으로, 인간관계나 건강에서의 주의가 필요합니다.`;
            }

            return base;
        });
    }

    private mapPositionToKey(koreanPos: string): string {
        switch (koreanPos) {
            case '년': return 'year';
            case '월': return 'month';
            case '일': return 'day';
            case '시': return 'hour';
            default: return 'unknown';
        }
    }

    private getElementEnglish(korean: string): string {
        const map: Record<string, string> = { '목': 'Wood', '화': 'Fire', '토': 'Earth', '금': 'Metal', '수': 'Water' };
        return map[korean] || '';
    }
}
