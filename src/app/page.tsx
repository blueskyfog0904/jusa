'use client';

import React, { useState } from 'react';
import InputForm from '@/components/InputForm';
import SajuLoader from '@/components/SajuLoader';
import FullReportView from '@/components/FullReportView';
import BottomTabBar from '@/components/BottomTabBar';
import SajuList from '@/components/SajuList';
import EditSajuModal from '@/components/EditSajuModal';
import { SajuResult } from '@/lib/manse';

interface BirthData {
  name: string;
  birthDate: string;
  birthTime: string;
  gender: 'male' | 'female';
}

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

export default function Home() {
  // 탭 상태
  const [activeTab, setActiveTab] = useState<'input' | 'list'>('input');
  
  // 분석 단계 상태
  const [step, setStep] = useState<'input' | 'loading' | 'report'>('input');
  const [report, setReport] = useState('');
  const [sajuData, setSajuData] = useState<SajuResult | undefined>(undefined);
  const [birthData, setBirthData] = useState<BirthData | null>(null);
  const [birthChartId, setBirthChartId] = useState<string | undefined>(undefined);
  
  // 챕터 컨텐츠 상태
  const [chapters, setChapters] = useState<Record<string, string>>({});
  const [tocItems, setTocItems] = useState<{id: string; title: string; promptId?: string}[]>([]);

  // 수정 모달 상태
  const [editingChart, setEditingChart] = useState<BirthChart | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  // 사주 분석 핸들러
  const handleAnalyze = async (data: any) => {
    setStep('loading');
    setReport('');
    setSajuData(undefined);
    setBirthChartId(undefined);
    setChapters({});
    setTocItems([]);

    // Store birth data for part-specific API calls
    setBirthData({
      name: data.name || '사용자',
      birthDate: data.birthDate,
      birthTime: data.birthTime || 'unknown',
      gender: data.gender,
    });

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      // API 에러 응답 처리
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        
        // 429 Too Many Requests (API 할당량 초과)
        if (response.status === 429) {
          const retryAfter = errorData.retryAfter || 60;
          alert(`⚠️ AI 분석 API 할당량 초과\n\n${errorData.message || `${retryAfter}초 후에 다시 시도해주세요.`}\n\n(무료 티어: 하루 20회 제한)`);
          setStep('input');
          return;
        }
        
        // 기타 에러
        alert(`분석 중 오류가 발생했습니다.\n${errorData.error || response.statusText}`);
        setStep('input');
        return;
      }

      // API가 JSON 응답을 반환
      const result = await response.json();
      
      if (result.success && result.data) {
        setSajuData(result.data.saju);
        
        // 챕터 컨텐츠 설정
        if (result.data.chapters) {
          setChapters(result.data.chapters);
        }
        
        // 목차 항목 설정
        if (result.data.tocItems) {
          setTocItems(result.data.tocItems);
        }
        
        // birthChartId가 있으면 설정
        if (result.data.birthChartId) {
          setBirthChartId(result.data.birthChartId);
        }
        
        setStep('report');
      } else {
        throw new Error(result.error || '분석 실패');
      }
      
    } catch (error) {
      console.error(error);
      alert('분석 중 오류가 발생했습니다. 네트워크 연결을 확인해주세요.');
      setStep('input');
    }
  };

  // 목록에서 사주 분석 요청
  const handleAnalyzeFromList = (chart: BirthChart) => {
    // 분석 시작 시 input 탭으로 전환
    setActiveTab('input');

    handleAnalyze({
      name: chart.name,
      birthDate: chart.birth_date,  // 로컬 날짜 그대로 사용 (UTC 변환 없음)
      birthTime: chart.birth_time_unknown ? null : chart.birth_time,
      gender: chart.gender,
      timeUnknown: chart.birth_time_unknown,
      calendarType: chart.calendar_type,
      isLeapMonth: chart.is_leap_month || false
    });
  };

  // 수정 모달 열기
  const handleEdit = (chart: BirthChart) => {
    console.log('[handleEdit] Opening edit modal for:', chart.name);
    setEditingChart(chart);
    setIsEditModalOpen(true);
  };

  // 수정 완료 핸들러
  const handleSaveEdit = (updatedChart: BirthChart) => {
    // 필요시 목록 새로고침 등
    setEditingChart(null);
  };

  // 탭 변경 핸들러
  const handleTabChange = (tab: 'input' | 'list') => {
    // 분석 화면에서 탭 변경 시 입력 단계로 리셋
    if (step === 'report' || step === 'loading') {
      if (confirm('현재 분석 결과를 닫고 탭을 이동하시겠습니까?')) {
        setStep('input');
        setReport('');
        setSajuData(undefined);
        setActiveTab(tab);
      }
    } else {
      setActiveTab(tab);
    }
  };

  // 리포트 화면에서는 탭바 숨김
  const showTabBar = step === 'input';

  return (
    <>
      {/* Zen Background */}
      <div className="zen-background" />
      
      <main className={`min-h-screen flex flex-col items-center justify-center px-4 py-12 ${showTabBar ? 'pb-24' : ''}`}>
        {/* 사주 입력 탭 */}
        {activeTab === 'input' && (
          <>
            {step === 'input' && <InputForm onSubmit={handleAnalyze} isLoading={false} />}
            {step === 'loading' && <SajuLoader />}
            {step === 'report' && sajuData && birthData && (
              <FullReportView 
                sajuData={sajuData} 
                initialReport={report} 
                birthData={birthData}
                birthChartId={birthChartId}
                chapters={chapters}
                apiTocItems={tocItems}
              />
            )}
          </>
        )}

        {/* 사주 목록 탭 */}
        {activeTab === 'list' && step === 'input' && (
          <SajuList 
            onAnalyze={handleAnalyzeFromList}
            onEdit={handleEdit}
          />
        )}
        
        {/* Footer */}
        {step === 'input' && (
          <footer className="mt-8 text-center text-gray-600 text-xs">
            © 2026 인생길라잡이. All rights reserved.
          </footer>
        )}
      </main>

      {/* 하단 탭 바 */}
      {showTabBar && (
        <BottomTabBar 
          activeTab={activeTab} 
          onTabChange={handleTabChange}
        />
      )}

      {/* 수정 모달 */}
      {editingChart && (
        <EditSajuModal
          chart={editingChart}
          isOpen={isEditModalOpen}
          onClose={() => {
            setIsEditModalOpen(false);
            setEditingChart(null);
          }}
          onSave={handleSaveEdit}
        />
      )}
    </>
  );
}

