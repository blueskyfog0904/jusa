import TenGodsDistribution, { TenGodsDistributionProps } from '@/components/TenGodsDistribution';

export default function TenGodsDemo() {
    // Mock data matching the reference image
    const mockData: TenGodsDistributionProps = {
        items: [
            { category: 'BiGyeop', count: 1 },   // 비겁: 1개 (1/3 fill, blue)
            { category: 'SikSang', count: 3 },   // 식상: 3개 (full fill, green)
            { category: 'JaeSung', count: 1 },   // 재성: 1개 (1/3 fill, red)
            { category: 'GwanSung', count: 0 },  // 관성: 0개 (gray, no fill)
            { category: 'InSung', count: 2 },    // 인성: 2개 (2/3 fill, orange)
        ],
    };

    return <TenGodsDistribution {...mockData} />;
}
