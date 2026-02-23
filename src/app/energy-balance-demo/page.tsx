import EnergyBalance, { EnergyBalanceProps } from '@/components/EnergyBalance';

export default function EnergyBalanceDemo() {
    // Mock data matching the reference image (page-0005.jpg)
    const mockData: EnergyBalanceProps = {
        yinYang: {
            yang: 6,  // 75%
            yin: 2,   // 25%
        },
        elements: [
            { element: 'Wood', count: 2, percentage: 50 },
            { element: 'Fire', count: 2, percentage: 50 },
            { element: 'Earth', count: 3, percentage: 75 },
            { element: 'Metal', count: 1, percentage: 25 },
            { element: 'Water', count: 0, percentage: 0 },
        ],
    };

    return <EnergyBalance {...mockData} />;
}
