import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      // === 색상 시스템 ===
      colors: {
        // 기본 배경/전경
        background: "var(--bg-main)",
        foreground: "var(--text-primary)",
        
        // 페이지 배경
        page: {
          main: "#F9FAFB",      // 미색 배경
          card: "#FFFFFF",      // 카드 배경
          muted: "#F3F4F6",     // 음영 배경
        },
        
        // 텍스트 색상
        text: {
          primary: "#1F2937",   // 기본 텍스트 (짙은 회색)
          secondary: "#6B7280", // 보조 텍스트
          muted: "#9CA3AF",     // 흐린 텍스트
          heading: "#111827",   // 제목 텍스트
        },
        
        // 테두리/구분선
        border: {
          DEFAULT: "#E5E7EB",
          light: "#F3F4F6",
          dark: "#1F2937",
        },
        
        // 오행 색상 (포인트 컬러)
        element: {
          wood: "#059669",    // 목 - 에메랄드
          fire: "#DC2626",    // 화 - 레드
          earth: "#CA8A04",   // 토 - 황토색
          metal: "#475569",   // 금 - 슬레이트
          water: "#2563EB",   // 수 - 블루
        },
        
        // 레거시 호환
        saju: {
          bg: "#F9FAFB",
          wood: "#059669",
          fire: "#DC2626",
          earth: "#CA8A04",
          metal: "#475569",
          water: "#2563EB",
          gold: "#B59F67",
        },
      },
      
      // === 폰트 패밀리 ===
      fontFamily: {
        serif: ["'Noto Serif KR'", "Georgia", "serif"],
        sans: ["'Pretendard'", "'Noto Sans KR'", "system-ui", "sans-serif"],
      },
      
      // === 글자 크기 ===
      fontSize: {
        'report-title': ['2rem', { lineHeight: '1.3', fontWeight: '700' }],
        'report-heading': ['1.5rem', { lineHeight: '1.4', fontWeight: '600' }],
        'report-subheading': ['1.25rem', { lineHeight: '1.5', fontWeight: '600' }],
        'report-body': ['1rem', { lineHeight: '1.7' }],
        'report-caption': ['0.875rem', { lineHeight: '1.6' }],
      },
      
      // === 줄 간격 ===
      lineHeight: {
        'report': '1.7',
        'heading': '1.4',
      },
      
      // === 최대 너비 ===
      maxWidth: {
        'report': '48rem',  // 768px - 이상적인 읽기 폭
      },
      
      // === 그림자 (은은한 종이 느낌) ===
      boxShadow: {
        'paper': '0 1px 3px rgba(0, 0, 0, 0.05)',
        'paper-md': '0 4px 6px rgba(0, 0, 0, 0.05), 0 1px 3px rgba(0, 0, 0, 0.03)',
        'paper-lg': '0 10px 15px rgba(0, 0, 0, 0.05), 0 4px 6px rgba(0, 0, 0, 0.02)',
      },
      
      // === 여백 (넉넉한 섹션 간격) ===
      spacing: {
        'section': '3rem',      // 48px
        'section-lg': '4rem',   // 64px
      },
      
      // === 애니메이션 ===
      animation: {
        'fade-in': 'fadeIn 0.5s ease-in-out',
        'fade-in-up': 'fadeInUp 0.6s ease-out',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        fadeInUp: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        }
      }
    },
  },
  plugins: [require('@tailwindcss/typography')],
};

export default config;
