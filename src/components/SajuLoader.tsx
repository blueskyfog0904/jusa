export default function SajuLoader() {
    return (
        <div className="flex flex-col items-center justify-center space-y-8 animate-fade-in">
            <div className="relative w-32 h-32">
                <div className="absolute inset-0 border-4 border-slate-700 rounded-full"></div>
                <div className="absolute inset-0 border-4 border-amber-500 rounded-full border-t-transparent animate-spin"></div>
                <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-4xl">🔮</span>
                </div>
            </div>
            <div className="text-center space-y-2">
                <h3 className="text-2xl font-bold text-white">사주 명식을 분석하고 있습니다...</h3>
                <p className="text-slate-400">당신의 생년월일시 속에 숨겨진 우주의 원리를 탐색중입니다.</p>
            </div>
        </div>
    );
}
