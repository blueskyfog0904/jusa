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

    // 폼 초기화
    const handleReset = () => {
        // 모든 입력 필드 초기화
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
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        
        if (!name.trim()) {
            alert('성함을 입력해주세요.');
            return;
        }

        if (!gender) {
            alert('성별을 선택해주세요.');
            return;
        }
        
        if (!year || !month || !day) {
            alert('생년월일을 정확히 입력해주세요.');
            return;
        }

        if (!targetYear || targetYear.length !== 4) {
            alert('분석 기준 연도를 올바르게 입력해주세요.');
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
                    alert('유효하지 않은 음력 날짜입니다.');
                    return;
                }
            } catch (err) {
                console.error(err);
                alert('음력 변환 중 오류가 발생했습니다.');
                return;
            }
        }

        let h = 12; // Default to noon if unknown
        let m = 0;
        
        if (!isTimeUnknown) {
            if (!hour || !minute) {
                alert('출생시간을 입력하거나 "모름"을 선택해주세요.');
                return;
            }
            h = parseInt(hour);
            m = parseInt(minute);
            if (h < 0 || h > 23 || m < 0 || m > 59) {
                alert('올바른 시간을 입력해주세요 (00:00 ~ 23:59).');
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
            alert('유효하지 않은 날짜입니다.');
            return;
        }
        
        let spouseData: SajuInputData | undefined;

        if (hasSpouse) {
            if (!spouseName.trim()) {
                alert('배우자 성함을 입력해주세요.');
                return;
            }

            if (!spouseGender) {
                alert('배우자 성별을 선택해주세요.');
                return;
            }

            if (!spouseYear || !spouseMonth || !spouseDay) {
                alert('배우자 생년월일을 정확히 입력해주세요.');
                return;
            }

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
                        alert('유효하지 않은 배우자 음력 날짜입니다.');
                        return;
                    }
                } catch (err) {
                    console.error(err);
                    alert('배우자 음력 변환 중 오류가 발생했습니다.');
                    return;
                }
            }

            let spouseH = 12;
            let spouseM = 0;

            if (!spouseIsTimeUnknown) {
                if (!spouseHour || !spouseMinute) {
                    alert('배우자 출생시간을 입력하거나 "모름"을 선택해주세요.');
                    return;
                }
                spouseH = parseInt(spouseHour);
                spouseM = parseInt(spouseMinute);
                if (spouseH < 0 || spouseH > 23 || spouseM < 0 || spouseM > 59) {
                    alert('배우자 출생시간을 올바르게 입력해주세요 (00:00 ~ 23:59).');
                    return;
                }
            }

            const spouseDateObj = toStrictDate(spouseSolarYear, spouseSolarMonth, spouseSolarDay, spouseH, spouseM);
            if (!spouseDateObj) {
                alert('유효하지 않은 배우자 날짜입니다.');
                return;
            }

            spouseData = {
                name: spouseName,
                birthDate: `${spouseSolarYear}-${pad(spouseSolarMonth)}-${pad(spouseSolarDay)}`,
                birthTime: spouseIsTimeUnknown ? null : `${pad(spouseH)}:${pad(spouseM)}`,
                gender: spouseGender,
                timeUnknown: spouseIsTimeUnknown,
                calendarType: spouseCalendarType,
                isLeapMonth: spouseCalendarType === 'lunar' ? spouseIsLeapMonth : false,
            };
        }

        onSubmit({
            name,
            birthDate: `${solarYear}-${pad(solarMonth)}-${pad(solarDay)}`,
            birthTime: isTimeUnknown ? null : `${pad(h)}:${pad(m)}`,
            gender,
            timeUnknown: isTimeUnknown,
            calendarType,
            isLeapMonth: calendarType === 'lunar' ? isLeapMonth : false,
            targetYear: parseInt(targetYear),
            // 선택적 연락처 정보
            phone: phone || null,
            email: email || null,
            address: address || null,
            spouse: spouseData
        });
    };

    return (
        <form 
            onSubmit={handleSubmit} 
            className="eastern-card w-full mx-auto p-8"
            style={{ maxWidth: hasSpouse ? '900px' : '420px' }}
        >
            {/* Title */}
            <div className="text-center mb-8">
                <h1 className="text-3xl font-bold gold-text mb-2">인생길라잡이</h1>
                <p className="text-sm text-gray-400">당신의 운명을 밝히는 사주 명리학 분석</p>
            </div>

            <div className="mb-6">
                <label className="flex items-center gap-2 cursor-pointer">
                    <input
                        type="checkbox"
                        checked={hasSpouse}
                        onChange={(e) => setHasSpouse(e.target.checked)}
                        className="w-4 h-4 rounded border-gray-600 bg-gray-800 text-amber-500 focus:ring-amber-500"
                    />
                    <span className="text-sm text-gray-300">배우자가 있을 경우 체크해주세요</span>
                </label>
            </div>

            <div className={`${hasSpouse ? 'lg:grid lg:grid-cols-2 lg:gap-6' : ''}`}>
                <div>
                    {/* Gender Toggle */}
                    <div className="toggle-group mb-6">
                        <button
                            type="button"
                            onClick={() => setGender('male')}
                            className={`toggle-btn ${gender === 'male' ? 'active' : ''}`}
                        >
                            남자
                        </button>
                        <button
                            type="button"
                            onClick={() => setGender('female')}
                            className={`toggle-btn ${gender === 'female' ? 'active' : ''}`}
                        >
                            여자
                        </button>
                    </div>

                    {/* Calendar Type Switch */}
                    <div className="flex justify-center items-center gap-4 mb-4">
                        <span className={`text-sm transition-colors ${calendarType === 'solar' ? 'text-white' : 'text-gray-500'}`}>
                            양력
                        </span>
                        <div 
                            className={`switch ${calendarType === 'lunar' ? 'active' : ''}`}
                            onClick={() => {
                                setCalendarType(calendarType === 'solar' ? 'lunar' : 'solar');
                                if (calendarType === 'lunar') setIsLeapMonth(false);
                            }}
                        />
                        <span className={`text-sm transition-colors ${calendarType === 'lunar' ? 'text-white' : 'text-gray-500'}`}>
                            음력
                        </span>
                    </div>

                    {/* Leap Month Toggle (only for Lunar) */}
                    {calendarType === 'lunar' && (
                        <div className="flex justify-center items-center gap-3 mb-6">
                            <label className="flex items-center gap-2 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={isLeapMonth}
                                    onChange={(e) => setIsLeapMonth(e.target.checked)}
                                    className="w-4 h-4 rounded border-gray-600 bg-gray-800 text-amber-500 focus:ring-amber-500"
                                />
                                <span className="text-sm text-gray-300">윤달 (閏月)</span>
                            </label>
                            <span className="text-xs text-gray-500">* 해당 월이 윤달인 경우 체크</span>
                        </div>
                    )}

                    {calendarType === 'solar' && <div className="mb-4" />}

                    {/* Name Input */}
                    <div className="mb-6">
                        <label className="form-label">성함</label>
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="성함을 입력해주세요"
                            className="glass-input w-full"
                        />
                    </div>

                    {/* Birth Date */}
                    <div className="mb-6">
                        <div className="grid grid-cols-3 gap-3 mb-2">
                            <span className="form-label text-center">년</span>
                            <span className="form-label text-center">월</span>
                            <span className="form-label text-center">일</span>
                        </div>
                        <div className="grid grid-cols-3 gap-3">
                            <input
                                type="text"
                                maxLength={4}
                                value={year}
                                onChange={(e) => setYear(e.target.value.replace(/[^0-9]/g, ''))}
                                placeholder="1990"
                                className="glass-input text-center text-lg font-medium"
                            />
                            <input
                                type="text"
                                maxLength={2}
                                value={month}
                                onChange={(e) => setMonth(e.target.value.replace(/[^0-9]/g, ''))}
                                placeholder="01"
                                className="glass-input text-center text-lg font-medium"
                            />
                            <input
                                type="text"
                                maxLength={2}
                                value={day}
                                onChange={(e) => setDay(e.target.value.replace(/[^0-9]/g, ''))}
                                placeholder="01"
                                className="glass-input text-center text-lg font-medium"
                            />
                        </div>
                    </div>

                    {/* Target Year Input */}
                    <div className="mb-6">
                        <label className="form-label">사주분석 기준 연도</label>
                        <div className="relative">
                            <input
                                type="text"
                                maxLength={4}
                                value={targetYear}
                                onChange={(e) => setTargetYear(e.target.value.replace(/[^0-9]/g, ''))}
                                placeholder={new Date().getFullYear().toString()}
                                className="glass-input w-full text-center text-lg font-medium"
                            />
                            <span className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 text-sm">
                                년
                            </span>
                        </div>
                        <p className="text-xs text-gray-500 mt-2 text-center">
                            * 월별 운세와 10년 대운 분석의 기준이 됩니다.
                        </p>
                    </div>

                    {/* Birth Time */}
                    <div className="mb-6">
                        <div className="grid grid-cols-3 gap-3 mb-2">
                            <span className="form-label text-center">출생시간</span>
                            <span className="form-label text-center">분</span>
                            <span className="form-label text-center"></span>
                        </div>
                        <div className="grid grid-cols-3 gap-3 items-center">
                            <input
                                type="text"
                                maxLength={2}
                                value={hour}
                                onChange={(e) => setHour(e.target.value.replace(/[^0-9]/g, ''))}
                                placeholder="시"
                                disabled={isTimeUnknown}
                                className={`glass-input text-center text-lg font-medium ${isTimeUnknown ? 'opacity-40' : ''}`}
                            />
                            <input
                                type="text"
                                maxLength={2}
                                value={minute}
                                onChange={(e) => setMinute(e.target.value.replace(/[^0-9]/g, ''))}
                                placeholder="분"
                                disabled={isTimeUnknown}
                                className={`glass-input text-center text-lg font-medium ${isTimeUnknown ? 'opacity-40' : ''}`}
                            />
                            <div className="switch-container justify-end">
                                <span className="text-sm text-gray-400">모름</span>
                                <div 
                                    className={`switch ${isTimeUnknown ? 'active' : ''}`}
                                    onClick={() => setIsTimeUnknown(!isTimeUnknown)}
                                />
                            </div>
                        </div>
                    </div>
                </div>

                {hasSpouse && (
                    <div className="mb-8 p-4 border border-gray-800 rounded-lg lg:mb-0">
                        <p className="text-sm text-amber-400 mb-4">배우자 정보</p>

                        <div className="mb-4">
                            <label className="form-label">배우자 성함</label>
                            <input
                                type="text"
                                value={spouseName}
                                onChange={(e) => setSpouseName(e.target.value)}
                                placeholder="배우자 성함을 입력해주세요"
                                className="glass-input w-full"
                            />
                        </div>

                        <div className="toggle-group mb-4">
                            <button
                                type="button"
                                onClick={() => setSpouseGender('male')}
                                className={`toggle-btn ${spouseGender === 'male' ? 'active' : ''}`}
                            >
                                남자
                            </button>
                            <button
                                type="button"
                                onClick={() => setSpouseGender('female')}
                                className={`toggle-btn ${spouseGender === 'female' ? 'active' : ''}`}
                            >
                                여자
                            </button>
                        </div>

                        <div className="flex justify-center items-center gap-4 mb-4">
                            <span className={`text-sm transition-colors ${spouseCalendarType === 'solar' ? 'text-white' : 'text-gray-500'}`}>
                                양력
                            </span>
                            <div
                                className={`switch ${spouseCalendarType === 'lunar' ? 'active' : ''}`}
                                onClick={() => {
                                    setSpouseCalendarType(spouseCalendarType === 'solar' ? 'lunar' : 'solar');
                                    if (spouseCalendarType === 'lunar') setSpouseIsLeapMonth(false);
                                }}
                            />
                            <span className={`text-sm transition-colors ${spouseCalendarType === 'lunar' ? 'text-white' : 'text-gray-500'}`}>
                                음력
                            </span>
                        </div>

                        {spouseCalendarType === 'lunar' && (
                            <div className="flex justify-center items-center gap-3 mb-4">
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
                                <span className="form-label text-center">년</span>
                                <span className="form-label text-center">월</span>
                                <span className="form-label text-center">일</span>
                            </div>
                            <div className="grid grid-cols-3 gap-3">
                                <input
                                    type="text"
                                    maxLength={4}
                                    value={spouseYear}
                                    onChange={(e) => setSpouseYear(e.target.value.replace(/[^0-9]/g, ''))}
                                    placeholder="1990"
                                    className="glass-input text-center text-lg font-medium"
                                />
                                <input
                                    type="text"
                                    maxLength={2}
                                    value={spouseMonth}
                                    onChange={(e) => setSpouseMonth(e.target.value.replace(/[^0-9]/g, ''))}
                                    placeholder="01"
                                    className="glass-input text-center text-lg font-medium"
                                />
                                <input
                                    type="text"
                                    maxLength={2}
                                    value={spouseDay}
                                    onChange={(e) => setSpouseDay(e.target.value.replace(/[^0-9]/g, ''))}
                                    placeholder="01"
                                    className="glass-input text-center text-lg font-medium"
                                />
                            </div>
                        </div>

                        <div className="mb-2">
                            <div className="grid grid-cols-3 gap-3 mb-2">
                                <span className="form-label text-center">출생시간</span>
                                <span className="form-label text-center">분</span>
                                <span className="form-label text-center"></span>
                            </div>
                            <div className="grid grid-cols-3 gap-3 items-center">
                                <input
                                    type="text"
                                    maxLength={2}
                                    value={spouseHour}
                                    onChange={(e) => setSpouseHour(e.target.value.replace(/[^0-9]/g, ''))}
                                    placeholder="시"
                                    disabled={spouseIsTimeUnknown}
                                    className={`glass-input text-center text-lg font-medium ${spouseIsTimeUnknown ? 'opacity-40' : ''}`}
                                />
                                <input
                                    type="text"
                                    maxLength={2}
                                    value={spouseMinute}
                                    onChange={(e) => setSpouseMinute(e.target.value.replace(/[^0-9]/g, ''))}
                                    placeholder="분"
                                    disabled={spouseIsTimeUnknown}
                                    className={`glass-input text-center text-lg font-medium ${spouseIsTimeUnknown ? 'opacity-40' : ''}`}
                                />
                                <div className="switch-container justify-end">
                                    <span className="text-sm text-gray-400">모름</span>
                                    <div
                                        className={`switch ${spouseIsTimeUnknown ? 'active' : ''}`}
                                        onClick={() => setSpouseIsTimeUnknown(!spouseIsTimeUnknown)}
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Optional Contact Info */}
            <div className="mb-8 pt-4 border-t border-gray-800">
                <p className="text-sm text-gray-500 mb-3">선택 정보 (입력하지 않아도 됩니다)</p>
                <div className="space-y-3">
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
            </div>

            {/* Submit Button */}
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

            {/* Reset Button */}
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
