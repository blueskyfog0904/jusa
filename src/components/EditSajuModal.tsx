'use client';

import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import KoreanLunarCalendar from 'korean-lunar-calendar';

interface BirthChart {
    id: string;
    name: string;
    birth_date: string;
    birth_time: string | null;
    birth_time_unknown: boolean;
    gender: 'male' | 'female';
    calendar_type: 'solar' | 'lunar';
    is_leap_month?: boolean;
    phone?: string;
    email?: string;
    address?: string;
    memo?: string;
    is_favorite?: boolean;
    created_at: string;
}

interface EditSajuModalProps {
    chart: BirthChart;
    isOpen: boolean;
    onClose: () => void;
    onSave: (updatedChart: BirthChart) => void;
}

export default function EditSajuModal({ chart, isOpen, onClose, onSave }: EditSajuModalProps) {
    const [name, setName] = useState('');
    const [year, setYear] = useState('');
    const [month, setMonth] = useState('');
    const [day, setDay] = useState('');
    const [hour, setHour] = useState('');
    const [minute, setMinute] = useState('');
    const [gender, setGender] = useState<'male' | 'female'>('male');
    const [calendarType, setCalendarType] = useState<'solar' | 'lunar'>('solar');
    const [isTimeUnknown, setIsTimeUnknown] = useState(false);
    const [isLeapMonth, setIsLeapMonth] = useState(false);
    const [phone, setPhone] = useState('');
    const [email, setEmail] = useState('');
    const [address, setAddress] = useState('');
    const [memo, setMemo] = useState('');
    const [saving, setSaving] = useState(false);

    // 차트 데이터로 폼 초기화
    useEffect(() => {
        if (chart && isOpen) {
            setName(chart.name || '');
            setGender(chart.gender || 'male');
            setCalendarType(chart.calendar_type || 'solar');
            setIsTimeUnknown(chart.birth_time_unknown || false);
            setIsLeapMonth(chart.is_leap_month || false);
            setPhone(chart.phone || '');
            setEmail(chart.email || '');
            setAddress(chart.address || '');
            setMemo(chart.memo || '');

            // 날짜 파싱
            if (chart.birth_date) {
                const date = new Date(chart.birth_date);
                setYear(date.getFullYear().toString());
                setMonth((date.getMonth() + 1).toString().padStart(2, '0'));
                setDay(date.getDate().toString().padStart(2, '0'));
            }

            // 시간 파싱
            if (chart.birth_time && !chart.birth_time_unknown) {
                const [h, m] = chart.birth_time.split(':');
                setHour(h || '');
                setMinute(m || '');
            } else {
                setHour('');
                setMinute('');
            }
        }
    }, [chart, isOpen]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        
        if (!name.trim()) {
            alert('성함을 입력해주세요.');
            return;
        }

        if (!year || !month || !day) {
            alert('생년월일을 정확히 입력해주세요.');
            return;
        }

        setSaving(true);

        try {
            let solarYear = parseInt(year);
            let solarMonth = parseInt(month);
            let solarDay = parseInt(day);

            // 음력을 양력으로 변환
            if (calendarType === 'lunar') {
                const calendar = new KoreanLunarCalendar() as any;
                calendar.setLunarDate(solarYear, solarMonth, solarDay, isLeapMonth);
                const solarDate = calendar.getSolarCalendar();
                if (solarDate) {
                    solarYear = solarDate.year;
                    solarMonth = solarDate.month;
                    solarDay = solarDate.day;
                }
            }

            const pad = (n: number) => n.toString().padStart(2, '0');
            const birthDate = `${solarYear}-${pad(solarMonth)}-${pad(solarDay)}`;
            const birthTime = isTimeUnknown ? null : `${pad(parseInt(hour) || 12)}:${pad(parseInt(minute) || 0)}:00`;

            const response = await fetch(`/api/birth-charts/${chart.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name,
                    birth_date: birthDate,
                    birth_time: birthTime,
                    birth_time_unknown: isTimeUnknown,
                    gender,
                    calendar_type: calendarType,
                    is_leap_month: calendarType === 'lunar' ? isLeapMonth : false,
                    phone: phone || null,
                    email: email || null,
                    address: address || null,
                    memo: memo || null
                })
            });

            const result = await response.json();

            if (result.success) {
                onSave(result.data);
                onClose();
            } else {
                alert('저장 중 오류가 발생했습니다.');
            }
        } catch (error) {
            console.error('Save error:', error);
            alert('저장 중 오류가 발생했습니다.');
        } finally {
            setSaving(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div 
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            style={{
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                zIndex: 9999
            }}
        >
            {/* Backdrop */}
            <div 
                className="absolute inset-0 bg-black/70 backdrop-blur-sm"
                style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0
                }}
                onClick={onClose}
            />

            {/* Modal */}
            <div 
                className="relative eastern-card w-full max-w-md max-h-[90vh] overflow-y-auto"
                style={{ position: 'relative', zIndex: 10 }}
            >
                {/* Header */}
                <div className="flex items-center justify-between p-4 border-b border-gray-800">
                    <h2 className="text-xl font-bold gold-text">사주 정보 수정</h2>
                    <button
                        onClick={onClose}
                        className="p-2 rounded-lg hover:bg-gray-800 text-gray-400 transition-colors"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="p-4 space-y-4">
                    {/* Gender Toggle */}
                    <div className="toggle-group">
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

                    {/* Calendar Type */}
                    <div className="flex justify-center items-center gap-4">
                        <span className={`text-sm ${calendarType === 'solar' ? 'text-white' : 'text-gray-500'}`}>
                            양력
                        </span>
                        <div 
                            className={`switch ${calendarType === 'lunar' ? 'active' : ''}`}
                            onClick={() => setCalendarType(calendarType === 'solar' ? 'lunar' : 'solar')}
                        />
                        <span className={`text-sm ${calendarType === 'lunar' ? 'text-white' : 'text-gray-500'}`}>
                            음력
                        </span>
                    </div>

                    {/* Leap Month */}
                    {calendarType === 'lunar' && (
                        <div className="flex justify-center items-center gap-2">
                            <input
                                type="checkbox"
                                checked={isLeapMonth}
                                onChange={(e) => setIsLeapMonth(e.target.checked)}
                                className="w-4 h-4 rounded"
                            />
                            <span className="text-sm text-gray-300">윤달</span>
                        </div>
                    )}

                    {/* Name */}
                    <div>
                        <label className="form-label">성함</label>
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="glass-input w-full"
                        />
                    </div>

                    {/* Birth Date */}
                    <div>
                        <div className="grid grid-cols-3 gap-2 mb-1">
                            <span className="form-label text-center">년</span>
                            <span className="form-label text-center">월</span>
                            <span className="form-label text-center">일</span>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                            <input
                                type="text"
                                maxLength={4}
                                value={year}
                                onChange={(e) => setYear(e.target.value.replace(/[^0-9]/g, ''))}
                                className="glass-input text-center"
                            />
                            <input
                                type="text"
                                maxLength={2}
                                value={month}
                                onChange={(e) => setMonth(e.target.value.replace(/[^0-9]/g, ''))}
                                className="glass-input text-center"
                            />
                            <input
                                type="text"
                                maxLength={2}
                                value={day}
                                onChange={(e) => setDay(e.target.value.replace(/[^0-9]/g, ''))}
                                className="glass-input text-center"
                            />
                        </div>
                    </div>

                    {/* Birth Time */}
                    <div>
                        <div className="grid grid-cols-3 gap-2 items-center">
                            <input
                                type="text"
                                maxLength={2}
                                value={hour}
                                onChange={(e) => setHour(e.target.value.replace(/[^0-9]/g, ''))}
                                placeholder="시"
                                disabled={isTimeUnknown}
                                className={`glass-input text-center ${isTimeUnknown ? 'opacity-40' : ''}`}
                            />
                            <input
                                type="text"
                                maxLength={2}
                                value={minute}
                                onChange={(e) => setMinute(e.target.value.replace(/[^0-9]/g, ''))}
                                placeholder="분"
                                disabled={isTimeUnknown}
                                className={`glass-input text-center ${isTimeUnknown ? 'opacity-40' : ''}`}
                            />
                            <div className="flex items-center gap-2 justify-end">
                                <span className="text-sm text-gray-400">모름</span>
                                <div 
                                    className={`switch ${isTimeUnknown ? 'active' : ''}`}
                                    onClick={() => setIsTimeUnknown(!isTimeUnknown)}
                                />
                            </div>
                        </div>
                    </div>

                    {/* Contact Info (Optional) */}
                    <div className="pt-4 border-t border-gray-800">
                        <p className="text-sm text-gray-500 mb-3">선택 정보</p>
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
                            <textarea
                                value={memo}
                                onChange={(e) => setMemo(e.target.value)}
                                placeholder="메모"
                                rows={2}
                                className="glass-input w-full resize-none"
                            />
                        </div>
                    </div>

                    {/* Buttons */}
                    <div className="flex gap-3 pt-4">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 py-3 rounded-xl bg-gray-700 hover:bg-gray-600 text-gray-300 transition-colors"
                        >
                            취소
                        </button>
                        <button
                            type="submit"
                            disabled={saving}
                            className="flex-1 py-3 rounded-xl btn-premium disabled:opacity-50"
                        >
                            {saving ? '저장 중...' : '저장'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
