'use client';

import React, { useState } from 'react';
import KoreanLunarCalendar from 'korean-lunar-calendar';
import { RotateCcw } from 'lucide-react';

interface InputFormProps {
    onSubmit: (data: FormSubmitData) => void;
    isLoading: boolean;
}

type Gender = 'male' | 'female';

interface SajuInputData {
    name: string;
    birthDate: string;
    birthTime: string | null;
    gender: Gender;
    timeUnknown: boolean;
    calendarType: 'solar' | 'lunar';
    isLeapMonth: boolean;
}

interface FormSubmitData extends SajuInputData {
    targetYear: number;
    phone: string | null;
    email: string | null;
    address: string | null;
    spouse?: SajuInputData;
}

export default function InputForm({ onSubmit, isLoading }: InputFormProps) {
    const [name, setName] = useState('');
    const [year, setYear] = useState('');
    const [month, setMonth] = useState('');
    const [day, setDay] = useState('');
    const [hour, setHour] = useState('');
    const [minute, setMinute] = useState('');

    const [gender, setGender] = useState<Gender | null>(null);
    const [calendarType, setCalendarType] = useState<'solar' | 'lunar'>('solar');
    const [isTimeUnknown, setIsTimeUnknown] = useState(false);
    const [isLeapMonth, setIsLeapMonth] = useState(false);
    const [hasSpouse, setHasSpouse] = useState(false);

    const [spouseName, setSpouseName] = useState('');
    const [spouseYear, setSpouseYear] = useState('');
    const [spouseMonth, setSpouseMonth] = useState('');
    const [spouseDay, setSpouseDay] = useState('');
    const [spouseHour, setSpouseHour] = useState('');
    const [spouseMinute, setSpouseMinute] = useState('');
    const [spouseGender, setSpouseGender] = useState<Gender | null>(null);
    const [spouseCalendarType, setSpouseCalendarType] = useState<'solar' | 'lunar'>('solar');
    const [spouseIsTimeUnknown, setSpouseIsTimeUnknown] = useState(false);
    const [spouseIsLeapMonth, setSpouseIsLeapMonth] = useState(false);

    const [targetYear, setTargetYear] = useState(new Date().getFullYear().toString());

    // 선택적 연락처 정보
    const [phone, setPhone] = useState('');
    const [email, setEmail] = useState('');
    const [address, setAddress] = useState('');

    const [errors, setErrors] = useState<Record<string, string>>({});

    const clearError = (field: string) => {
        setErrors((prev) => {
            if (!prev[field]) return prev;
            const next = { ...prev };
            delete next[field];
            return next;
        });
    };

    // 폼 초기화
    const resetForm = () => {
        setName('');
        setYear('');
        setMonth('');
        setDay('');
        setHour('');
        setMinute('');
        setTargetYear(new Date().getFullYear().toString());
        setGender(null);
        setCalendarType('solar');
        setIsTimeUnknown(false);
        setIsLeapMonth(false);
        setHasSpouse(false);
        setSpouseName('');
        setSpouseYear('');
        setSpouseMonth('');
        setSpouseDay('');
        setSpouseHour('');
        setSpouseMinute('');
        setSpouseGender(null);
        setSpouseCalendarType('solar');
        setSpouseIsTimeUnknown(false);
        setSpouseIsLeapMonth(false);
        setPhone('');
        setEmail('');
        setAddress('');
        setErrors({});
    };

    const handleReset = () => {
        const hasAnyInput = Boolean(
            name.trim() ||
                year ||
                month ||
                day ||
                hour ||
                minute ||
                gender ||
                calendarType !== 'solar' ||
                isTimeUnknown ||
                isLeapMonth ||
                hasSpouse ||
                spouseName.trim() ||
                spouseYear ||
                spouseMonth ||
                spouseDay ||
                spouseHour ||
                spouseMinute ||
                spouseGender ||
                spouseCalendarType !== 'solar' ||
                spouseIsTimeUnknown ||
                spouseIsLeapMonth ||
                phone.trim() ||
                email.trim() ||
                address.trim() ||
                targetYear !== new Date().getFullYear().toString()
        );

        if (!hasAnyInput || window.confirm('입력한 내용을 초기화할까요?')) {
            resetForm();
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        const nextErrors: Record<string, string> = {};
        const addError = (field: string, message: string) => {
            if (!nextErrors[field]) nextErrors[field] = message;
        };

        if (!name.trim()) {
            addError('name', '성함을 입력해주세요.');
        }

        if (!gender) {
            addError('gender', '성별을 선택해주세요.');
        }

        if (!year || !month || !day) {
            addError('birthDate', '생년월일을 정확히 입력해주세요.');
        }

        if (!targetYear || targetYear.length !== 4) {
            addError('targetYear', '분석 기준 연도를 올바르게 입력해주세요.');
        }

        if (!isTimeUnknown && (!hour || !minute)) {
            addError('birthTime', '출생시간을 입력하거나 "모름"을 선택해주세요.');
        }

        if (hasSpouse) {
            if (!spouseName.trim()) {
                addError('spouseName', '배우자 성함을 입력해주세요.');
            }
            if (!spouseGender) {
                addError('spouseGender', '배우자 성별을 선택해주세요.');
            }
            if (!spouseYear || !spouseMonth || !spouseDay) {
                addError('spouseBirthDate', '배우자 생년월일을 정확히 입력해주세요.');
            }
            if (!spouseIsTimeUnknown && (!spouseHour || !spouseMinute)) {
                addError('spouseBirthTime', '배우자 출생시간을 입력하거나 "모름"을 선택해주세요.');
            }
        }

        if (Object.keys(nextErrors).length > 0) {
            setErrors(nextErrors);
            return;
        }

        let solarYear = parseInt(year);
        let solarMonth = parseInt(month);
        let solarDay = parseInt(day);

        // Convert Lunar to Solar if needed
        if (calendarType === 'lunar') {
            try {
                const calendar = new KoreanLunarCalendar();
                calendar.setLunarDate(solarYear, solarMonth, solarDay, isLeapMonth);
                const solarDate = calendar.getSolarCalendar();
                if (solarDate) {
                    solarYear = solarDate.year;
                    solarMonth = solarDate.month;
                    solarDay = solarDate.day;
                } else {
                    setErrors({ birthDate: '유효하지 않은 음력 날짜입니다.' });
                    return;
                }
            } catch (err) {
                console.error(err);
                setErrors({ birthDate: '음력 변환 중 오류가 발생했습니다.' });
                return;
            }
        }

        let h = 12; // Default to noon if unknown
        let m = 0;

        if (!isTimeUnknown) {
            h = parseInt(hour);
            m = parseInt(minute);
            if (h < 0 || h > 23 || m < 0 || m > 59) {
                setErrors({ birthTime: '올바른 시간을 입력해주세요 (00:00 ~ 23:59).' });
                return;
            }
        }

        const pad = (n: number) => n.toString().padStart(2, '0');
        const toStrictDate = (yearValue: number, monthValue: number, dayValue: number, hourValue: number, minuteValue: number): Date | null => {
            if (
                monthValue < 1 || monthValue > 12 ||
                dayValue < 1 || dayValue > 31 ||
                hourValue < 0 || hourValue > 23 ||
                minuteValue < 0 || minuteValue > 59
            ) {
                return null;
            }

            const date = new Date(`${yearValue}-${pad(monthValue)}-${pad(dayValue)}T${pad(hourValue)}:${pad(minuteValue)}:00`);
            if (isNaN(date.getTime())) return null;

            if (
                date.getFullYear() !== yearValue ||
                date.getMonth() + 1 !== monthValue ||
                date.getDate() !== dayValue ||
                date.getHours() !== hourValue ||
                date.getMinutes() !== minuteValue
            ) {
                return null;
            }

            return date;
        };

        const dateObj = toStrictDate(solarYear, solarMonth, solarDay, h, m);

        if (!dateObj) {
            setErrors({ birthDate: '유효하지 않은 날짜입니다.' });
            return;
        }

        let spouseData: SajuInputData | undefined;

        if (hasSpouse) {
            let spouseSolarYear = parseInt(spouseYear);
            let spouseSolarMonth = parseInt(spouseMonth);
            let spouseSolarDay = parseInt(spouseDay);

            if (spouseCalendarType === 'lunar') {
                try {
                    const spouseCalendar = new KoreanLunarCalendar();
                    spouseCalendar.setLunarDate(spouseSolarYear, spouseSolarMonth, spouseSolarDay, spouseIsLeapMonth);
                    const spouseSolarDate = spouseCalendar.getSolarCalendar();
                    if (spouseSolarDate) {
                        spouseSolarYear = spouseSolarDate.year;
                        spouseSolarMonth = spouseSolarDate.month;
                        spouseSolarDay = spouseSolarDate.day;
                    } else {
                        setErrors({ spouseBirthDate: '유효하지 않은 배우자 음력 날짜입니다.' });
                        return;
                    }
                } catch (err) {
                    console.error(err);
                    setErrors({ spouseBirthDate: '배우자 음력 변환 중 오류가 발생했습니다.' });
                    return;
                }
            }

            let spouseH = 12;
            let spouseM = 0;

            if (!spouseIsTimeUnknown) {
                spouseH = parseInt(spouseHour);
                spouseM = parseInt(spouseMinute);
                if (spouseH < 0 || spouseH > 23 || spouseM < 0 || spouseM > 59) {
                    setErrors({ spouseBirthTime: '배우자 출생시간을 올바르게 입력해주세요 (00:00 ~ 23:59).' });
                    return;
                }
            }

            const spouseDateObj = toStrictDate(spouseSolarYear, spouseSolarMonth, spouseSolarDay, spouseH, spouseM);
            if (!spouseDateObj) {
                setErrors({ spouseBirthDate: '유효하지 않은 배우자 날짜입니다.' });
                return;
            }

            spouseData = {
                name: spouseName,
                birthDate: `${spouseSolarYear}-${pad(spouseSolarMonth)}-${pad(spouseSolarDay)}`,
                birthTime: spouseIsTimeUnknown ? null : `${pad(spouseH)}:${pad(spouseM)}`,
                gender: spouseGender as Gender,
                timeUnknown: spouseIsTimeUnknown,
                calendarType: spouseCalendarType,
                isLeapMonth: spouseCalendarType === 'lunar' ? spouseIsLeapMonth : false,
            };
        }

        setErrors({});

        onSubmit({
            name,
            birthDate: `${solarYear}-${pad(solarMonth)}-${pad(solarDay)}`,
            birthTime: isTimeUnknown ? null : `${pad(h)}:${pad(m)}`,
            gender: gender as Gender,
            timeUnknown: isTimeUnknown,
            calendarType,
            isLeapMonth: calendarType === 'lunar' ? isLeapMonth : false,
            targetYear: parseInt(targetYear),
            phone: phone || null,
            email: email || null,
            address: address || null,
            spouse: spouseData,
        });
    };

    const errorSummary = Object.values(errors);

    return (
        <form onSubmit={handleSubmit} className="eastern-card w-full mx-auto max-w-[900px] p-8">
            {/* Title */}
            <div className="text-center mb-8">
                <h1 className="text-3xl font-bold gold-text mb-2">인생길라잡이</h1>
                <p className="text-sm text-gray-400">당신의 운명을 밝히는 사주 명리학 분석</p>
            </div>

            {errorSummary.length > 0 && (
                <div className="mb-6 rounded-lg border border-red-700 bg-red-950/40 p-4" role="alert" aria-live="assertive">
                    <p className="text-sm font-semibold text-red-300 mb-2">입력 항목을 확인해주세요.</p>
                    <ul className="list-disc pl-5 text-sm text-red-200 space-y-1">
                        {errorSummary.map((message, idx) => (
                            <li key={`${message}-${idx}`}>{message}</li>
                        ))}
                    </ul>
                </div>
            )}

            <section className="mb-8">
                <h2 className="text-sm text-amber-400 mb-4">기본 정보</h2>

                <fieldset className="mb-6">
                    <legend className="form-label mb-2">성별</legend>
                    <div className="grid grid-cols-2 gap-3">
                        <label className="glass-input flex items-center gap-2 cursor-pointer">
                            <input
                                type="radio"
                                name="gender"
                                value="male"
                                checked={gender === 'male'}
                                onChange={() => {
                                    setGender('male');
                                    clearError('gender');
                                }}
                                className="w-4 h-4"
                            />
                            <span>남자</span>
                        </label>
                        <label className="glass-input flex items-center gap-2 cursor-pointer">
                            <input
                                type="radio"
                                name="gender"
                                value="female"
                                checked={gender === 'female'}
                                onChange={() => {
                                    setGender('female');
                                    clearError('gender');
                                }}
                                className="w-4 h-4"
                            />
                            <span>여자</span>
                        </label>
                    </div>
                    {errors.gender && <p className="text-xs text-red-300 mt-2">{errors.gender}</p>}
                </fieldset>

                <fieldset className="mb-6">
                    <legend className="form-label mb-2">달력 유형</legend>
                    <div className="grid grid-cols-2 gap-3">
                        <label className="glass-input flex items-center gap-2 cursor-pointer">
                            <input
                                type="radio"
                                name="calendarType"
                                value="solar"
                                checked={calendarType === 'solar'}
                                onChange={() => {
                                    setCalendarType('solar');
                                    setIsLeapMonth(false);
                                }}
                                className="w-4 h-4"
                            />
                            <span>양력</span>
                        </label>
                        <label className="glass-input flex items-center gap-2 cursor-pointer">
                            <input
                                type="radio"
                                name="calendarType"
                                value="lunar"
                                checked={calendarType === 'lunar'}
                                onChange={() => setCalendarType('lunar')}
                                className="w-4 h-4"
                            />
                            <span>음력</span>
                        </label>
                    </div>
                </fieldset>

                {calendarType === 'lunar' && (
                    <div className="mb-6">
                        <label className="flex items-center gap-2 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={isLeapMonth}
                                onChange={(e) => setIsLeapMonth(e.target.checked)}
                                className="w-4 h-4 rounded border-gray-600 bg-gray-800 text-amber-500 focus:ring-amber-500"
                            />
                            <span className="text-sm text-gray-300">윤달 (閏月)</span>
                        </label>
                    </div>
                )}

                <div className="mb-6">
                    <label htmlFor="name" className="form-label">성함</label>
                    <input
                        id="name"
                        type="text"
                        value={name}
                        onChange={(e) => {
                            setName(e.target.value);
                            clearError('name');
                        }}
                        placeholder="성함을 입력해주세요"
                        className="glass-input w-full"
                        aria-invalid={Boolean(errors.name)}
                        aria-describedby={errors.name ? 'name-error' : undefined}
                    />
                    {errors.name && (
                        <p id="name-error" className="text-xs text-red-300 mt-2">{errors.name}</p>
                    )}
                </div>

                <div className="mb-6">
                    <div className="grid grid-cols-3 gap-3 mb-2">
                        <label htmlFor="year" className="form-label text-center">년</label>
                        <label htmlFor="month" className="form-label text-center">월</label>
                        <label htmlFor="day" className="form-label text-center">일</label>
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                        <input
                            id="year"
                            type="text"
                            maxLength={4}
                            value={year}
                            onChange={(e) => {
                                setYear(e.target.value.replace(/[^0-9]/g, ''));
                                clearError('birthDate');
                            }}
                            placeholder="1990"
                            className="glass-input text-center text-lg font-medium"
                            aria-invalid={Boolean(errors.birthDate)}
                            aria-describedby={errors.birthDate ? 'birthDate-error' : undefined}
                        />
                        <input
                            id="month"
                            type="text"
                            maxLength={2}
                            value={month}
                            onChange={(e) => {
                                setMonth(e.target.value.replace(/[^0-9]/g, ''));
                                clearError('birthDate');
                            }}
                            placeholder="01"
                            className="glass-input text-center text-lg font-medium"
                            aria-invalid={Boolean(errors.birthDate)}
                            aria-describedby={errors.birthDate ? 'birthDate-error' : undefined}
                        />
                        <input
                            id="day"
                            type="text"
                            maxLength={2}
                            value={day}
                            onChange={(e) => {
                                setDay(e.target.value.replace(/[^0-9]/g, ''));
                                clearError('birthDate');
                            }}
                            placeholder="01"
                            className="glass-input text-center text-lg font-medium"
                            aria-invalid={Boolean(errors.birthDate)}
                            aria-describedby={errors.birthDate ? 'birthDate-error' : undefined}
                        />
                    </div>
                    {errors.birthDate && (
                        <p id="birthDate-error" className="text-xs text-red-300 mt-2">{errors.birthDate}</p>
                    )}
                </div>

                <div className="mb-6">
                    <label htmlFor="targetYear" className="form-label">사주분석 기준 연도</label>
                    <div className="relative">
                        <input
                            id="targetYear"
                            type="text"
                            maxLength={4}
                            value={targetYear}
                            onChange={(e) => {
                                setTargetYear(e.target.value.replace(/[^0-9]/g, ''));
                                clearError('targetYear');
                            }}
                            placeholder={new Date().getFullYear().toString()}
                            className="glass-input w-full text-center text-lg font-medium"
                            aria-invalid={Boolean(errors.targetYear)}
                            aria-describedby={errors.targetYear ? 'targetYear-error' : undefined}
                        />
                        <span className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 text-sm">년</span>
                    </div>
                    <p className="text-xs text-gray-500 mt-2 text-center">* 월별 운세와 10년 대운 분석의 기준이 됩니다.</p>
                    {errors.targetYear && (
                        <p id="targetYear-error" className="text-xs text-red-300 mt-2">{errors.targetYear}</p>
                    )}
                </div>

                <div className="mb-2">
                    <div className="grid grid-cols-2 gap-3 mb-2">
                        <label htmlFor="hour" className="form-label text-center">출생 시</label>
                        <label htmlFor="minute" className="form-label text-center">출생 분</label>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <input
                            id="hour"
                            type="text"
                            maxLength={2}
                            value={hour}
                            onChange={(e) => {
                                setHour(e.target.value.replace(/[^0-9]/g, ''));
                                clearError('birthTime');
                            }}
                            placeholder="시"
                            disabled={isTimeUnknown}
                            className={`glass-input text-center text-lg font-medium ${isTimeUnknown ? 'opacity-40' : ''}`}
                            aria-invalid={Boolean(errors.birthTime)}
                            aria-describedby={errors.birthTime ? 'birthTime-error' : undefined}
                        />
                        <input
                            id="minute"
                            type="text"
                            maxLength={2}
                            value={minute}
                            onChange={(e) => {
                                setMinute(e.target.value.replace(/[^0-9]/g, ''));
                                clearError('birthTime');
                            }}
                            placeholder="분"
                            disabled={isTimeUnknown}
                            className={`glass-input text-center text-lg font-medium ${isTimeUnknown ? 'opacity-40' : ''}`}
                            aria-invalid={Boolean(errors.birthTime)}
                            aria-describedby={errors.birthTime ? 'birthTime-error' : undefined}
                        />
                    </div>
                    <label className="mt-3 flex items-center gap-2 cursor-pointer">
                        <input
                            type="checkbox"
                            checked={isTimeUnknown}
                            onChange={(e) => {
                                setIsTimeUnknown(e.target.checked);
                                clearError('birthTime');
                            }}
                            className="w-4 h-4 rounded border-gray-600 bg-gray-800 text-amber-500 focus:ring-amber-500"
                        />
                        <span className="text-sm text-gray-300">출생시간 모름</span>
                    </label>
                    {errors.birthTime && (
                        <p id="birthTime-error" className="text-xs text-red-300 mt-2">{errors.birthTime}</p>
                    )}
                </div>
            </section>

            <section className="mb-8 pt-4 border-t border-gray-800">
                <label className="flex items-center gap-2 cursor-pointer mb-4">
                    <input
                        type="checkbox"
                        checked={hasSpouse}
                        onChange={(e) => {
                            setHasSpouse(e.target.checked);
                            clearError('spouseName');
                            clearError('spouseGender');
                            clearError('spouseBirthDate');
                            clearError('spouseBirthTime');
                        }}
                        className="w-4 h-4 rounded border-gray-600 bg-gray-800 text-amber-500 focus:ring-amber-500"
                        aria-controls="spouse-section"
                        aria-expanded={hasSpouse}
                    />
                    <span className="text-sm text-gray-300">배우자가 있을 경우 체크해주세요</span>
                </label>

                {hasSpouse && (
                    <div id="spouse-section" className="p-4 border border-gray-800 rounded-lg">
                        <p className="text-sm text-amber-400 mb-4">배우자 정보</p>

                        <div className="mb-4">
                            <label htmlFor="spouseName" className="form-label">배우자 성함</label>
                            <input
                                id="spouseName"
                                type="text"
                                value={spouseName}
                                onChange={(e) => {
                                    setSpouseName(e.target.value);
                                    clearError('spouseName');
                                }}
                                placeholder="배우자 성함을 입력해주세요"
                                className="glass-input w-full"
                                aria-invalid={Boolean(errors.spouseName)}
                                aria-describedby={errors.spouseName ? 'spouseName-error' : undefined}
                            />
                            {errors.spouseName && (
                                <p id="spouseName-error" className="text-xs text-red-300 mt-2">{errors.spouseName}</p>
                            )}
                        </div>

                        <fieldset className="mb-4">
                            <legend className="form-label mb-2">배우자 성별</legend>
                            <div className="grid grid-cols-2 gap-3">
                                <label className="glass-input flex items-center gap-2 cursor-pointer">
                                    <input
                                        type="radio"
                                        name="spouseGender"
                                        value="male"
                                        checked={spouseGender === 'male'}
                                        onChange={() => {
                                            setSpouseGender('male');
                                            clearError('spouseGender');
                                        }}
                                        className="w-4 h-4"
                                    />
                                    <span>남자</span>
                                </label>
                                <label className="glass-input flex items-center gap-2 cursor-pointer">
                                    <input
                                        type="radio"
                                        name="spouseGender"
                                        value="female"
                                        checked={spouseGender === 'female'}
                                        onChange={() => {
                                            setSpouseGender('female');
                                            clearError('spouseGender');
                                        }}
                                        className="w-4 h-4"
                                    />
                                    <span>여자</span>
                                </label>
                            </div>
                            {errors.spouseGender && <p className="text-xs text-red-300 mt-2">{errors.spouseGender}</p>}
                        </fieldset>

                        <fieldset className="mb-4">
                            <legend className="form-label mb-2">배우자 달력 유형</legend>
                            <div className="grid grid-cols-2 gap-3">
                                <label className="glass-input flex items-center gap-2 cursor-pointer">
                                    <input
                                        type="radio"
                                        name="spouseCalendarType"
                                        value="solar"
                                        checked={spouseCalendarType === 'solar'}
                                        onChange={() => {
                                            setSpouseCalendarType('solar');
                                            setSpouseIsLeapMonth(false);
                                        }}
                                        className="w-4 h-4"
                                    />
                                    <span>양력</span>
                                </label>
                                <label className="glass-input flex items-center gap-2 cursor-pointer">
                                    <input
                                        type="radio"
                                        name="spouseCalendarType"
                                        value="lunar"
                                        checked={spouseCalendarType === 'lunar'}
                                        onChange={() => setSpouseCalendarType('lunar')}
                                        className="w-4 h-4"
                                    />
                                    <span>음력</span>
                                </label>
                            </div>
                        </fieldset>

                        {spouseCalendarType === 'lunar' && (
                            <div className="mb-4">
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={spouseIsLeapMonth}
                                        onChange={(e) => setSpouseIsLeapMonth(e.target.checked)}
                                        className="w-4 h-4 rounded border-gray-600 bg-gray-800 text-amber-500 focus:ring-amber-500"
                                    />
                                    <span className="text-sm text-gray-300">윤달 (閏月)</span>
                                </label>
                            </div>
                        )}

                        <div className="mb-4">
                            <div className="grid grid-cols-3 gap-3 mb-2">
                                <label htmlFor="spouseYear" className="form-label text-center">년</label>
                                <label htmlFor="spouseMonth" className="form-label text-center">월</label>
                                <label htmlFor="spouseDay" className="form-label text-center">일</label>
                            </div>
                            <div className="grid grid-cols-3 gap-3">
                                <input
                                    id="spouseYear"
                                    type="text"
                                    maxLength={4}
                                    value={spouseYear}
                                    onChange={(e) => {
                                        setSpouseYear(e.target.value.replace(/[^0-9]/g, ''));
                                        clearError('spouseBirthDate');
                                    }}
                                    placeholder="1990"
                                    className="glass-input text-center text-lg font-medium"
                                    aria-invalid={Boolean(errors.spouseBirthDate)}
                                    aria-describedby={errors.spouseBirthDate ? 'spouseBirthDate-error' : undefined}
                                />
                                <input
                                    id="spouseMonth"
                                    type="text"
                                    maxLength={2}
                                    value={spouseMonth}
                                    onChange={(e) => {
                                        setSpouseMonth(e.target.value.replace(/[^0-9]/g, ''));
                                        clearError('spouseBirthDate');
                                    }}
                                    placeholder="01"
                                    className="glass-input text-center text-lg font-medium"
                                    aria-invalid={Boolean(errors.spouseBirthDate)}
                                    aria-describedby={errors.spouseBirthDate ? 'spouseBirthDate-error' : undefined}
                                />
                                <input
                                    id="spouseDay"
                                    type="text"
                                    maxLength={2}
                                    value={spouseDay}
                                    onChange={(e) => {
                                        setSpouseDay(e.target.value.replace(/[^0-9]/g, ''));
                                        clearError('spouseBirthDate');
                                    }}
                                    placeholder="01"
                                    className="glass-input text-center text-lg font-medium"
                                    aria-invalid={Boolean(errors.spouseBirthDate)}
                                    aria-describedby={errors.spouseBirthDate ? 'spouseBirthDate-error' : undefined}
                                />
                            </div>
                            {errors.spouseBirthDate && (
                                <p id="spouseBirthDate-error" className="text-xs text-red-300 mt-2">{errors.spouseBirthDate}</p>
                            )}
                        </div>

                        <div className="mb-2">
                            <div className="grid grid-cols-2 gap-3 mb-2">
                                <label htmlFor="spouseHour" className="form-label text-center">출생 시</label>
                                <label htmlFor="spouseMinute" className="form-label text-center">출생 분</label>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <input
                                    id="spouseHour"
                                    type="text"
                                    maxLength={2}
                                    value={spouseHour}
                                    onChange={(e) => {
                                        setSpouseHour(e.target.value.replace(/[^0-9]/g, ''));
                                        clearError('spouseBirthTime');
                                    }}
                                    placeholder="시"
                                    disabled={spouseIsTimeUnknown}
                                    className={`glass-input text-center text-lg font-medium ${spouseIsTimeUnknown ? 'opacity-40' : ''}`}
                                    aria-invalid={Boolean(errors.spouseBirthTime)}
                                    aria-describedby={errors.spouseBirthTime ? 'spouseBirthTime-error' : undefined}
                                />
                                <input
                                    id="spouseMinute"
                                    type="text"
                                    maxLength={2}
                                    value={spouseMinute}
                                    onChange={(e) => {
                                        setSpouseMinute(e.target.value.replace(/[^0-9]/g, ''));
                                        clearError('spouseBirthTime');
                                    }}
                                    placeholder="분"
                                    disabled={spouseIsTimeUnknown}
                                    className={`glass-input text-center text-lg font-medium ${spouseIsTimeUnknown ? 'opacity-40' : ''}`}
                                    aria-invalid={Boolean(errors.spouseBirthTime)}
                                    aria-describedby={errors.spouseBirthTime ? 'spouseBirthTime-error' : undefined}
                                />
                            </div>
                            <label className="mt-3 flex items-center gap-2 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={spouseIsTimeUnknown}
                                    onChange={(e) => {
                                        setSpouseIsTimeUnknown(e.target.checked);
                                        clearError('spouseBirthTime');
                                    }}
                                    className="w-4 h-4 rounded border-gray-600 bg-gray-800 text-amber-500 focus:ring-amber-500"
                                />
                                <span className="text-sm text-gray-300">배우자 출생시간 모름</span>
                            </label>
                            {errors.spouseBirthTime && (
                                <p id="spouseBirthTime-error" className="text-xs text-red-300 mt-2">{errors.spouseBirthTime}</p>
                            )}
                        </div>
                    </div>
                )}
            </section>

            <details className="mb-8 pt-4 border-t border-gray-800">
                <summary className="text-sm text-gray-400 cursor-pointer">선택 정보 (연락처) - 필요 시만 입력</summary>
                <div className="space-y-3 mt-3">
                    <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="연락처"
                        className="glass-input w-full"
                    />
                    <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="이메일"
                        className="glass-input w-full"
                    />
                    <input
                        type="text"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="주소"
                        className="glass-input w-full"
                    />
                </div>
            </details>

            <button
                type="submit"
                disabled={isLoading}
                className="btn-premium w-full text-center text-lg flex items-center justify-center gap-2 disabled:opacity-50"
            >
                {isLoading ? (
                    <>
                        <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                        </svg>
                        분석 중...
                    </>
                ) : (
                    '사주 분석하기'
                )}
            </button>

            <button
                type="button"
                onClick={handleReset}
                className="btn-secondary w-full mt-3 flex items-center justify-center gap-2"
            >
                <RotateCcw size={18} />
                새로 입력
            </button>
        </form>
    );
}
