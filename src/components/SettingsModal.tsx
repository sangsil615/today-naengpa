import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';

interface SettingsModalProps {
  isOpen: boolean;
  apiKey: string;
  onSaveApiKey: (key: string) => void;
  onLoadStarterFridge: () => void;
  onResetAllData: () => void;
  onClose: () => void;
}

export function SettingsModal({
  isOpen,
  apiKey,
  onSaveApiKey,
  onLoadStarterFridge,
  onResetAllData,
  onClose,
}: SettingsModalProps) {
  const [draftKey, setDraftKey] = useState(apiKey);
  const [showKey, setShowKey] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setDraftKey(apiKey);
      setConfirmReset(false);
    }
  }, [isOpen, apiKey]);

  if (!isOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveApiKey(draftKey.trim());
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#4A3B31]/40 backdrop-blur-[2px] p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="AI 설정 및 Gemini API 키"
        className="w-full sm:max-w-md bg-[#FFFDF4] rounded-t-3xl sm:rounded-3xl shadow-xl border-[1.5px] border-[#EFE5D4] max-h-[90vh] overflow-y-auto animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#EFE5D4] flex items-center justify-between sticky top-0 bg-[#FFFDF4] z-10">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              aria-label="뒤로가기"
              className="sm:hidden p-1.5 -ml-1 rounded-xl text-[#6E5B4E] hover:bg-[#F7F1E5] cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <KeyRound className="w-4.5 h-4.5 text-[#E07A5F]" />
            <h2 className="text-base font-bold text-[#4A3B31]">
              AI 설정 · Gemini API 키
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="설정 닫기"
            className="p-1.5 rounded-xl text-[#8D7A6B] hover:bg-[#F7F1E5] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* API Key Form */}
          <form onSubmit={handleSave} className="space-y-3">
            <div className="flex items-center justify-between">
              <label
                htmlFor="gemini-api-key"
                className="text-sm font-bold text-[#4A3B31]"
              >
                개인 Gemini API 키 (BYOK)
              </label>
              {apiKey ? (
                <span className="text-xs font-bold text-[#276E4A] inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  저장됨
                </span>
              ) : (
                <span className="text-xs font-bold text-[#8F5F00]">미설정</span>
              )}
            </div>

            <div className="relative">
              <input
                id="gemini-api-key"
                type={showKey ? 'text' : 'password'}
                value={draftKey}
                onChange={(e) => setDraftKey(e.target.value)}
                placeholder="AIzaSy..."
                autoComplete="off"
                className="w-full h-11 pl-3.5 pr-11 rounded-2xl bg-white border-[1.5px] border-[#EFE5D4] text-sm text-[#4A3B31] placeholder:text-[#A89687] focus:outline-none focus:border-[#4A3B31]"
              />
              <button
                type="button"
                onClick={() => setShowKey((v) => !v)}
                aria-label={showKey ? '키 숨기기' : '키 보기'}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-[#8D7A6B] hover:text-[#4A3B31] cursor-pointer"
              >
                {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="flex-1 h-10 rounded-2xl bg-[#4A3B31] hover:bg-[#3A2D25] text-[#FFFDF4] text-sm font-bold transition-colors cursor-pointer"
              >
                {savedNotice ? '저장되었습니다!' : 'API 키 저장'}
              </button>
              {apiKey && (
                <button
                  type="button"
                  onClick={() => {
                    setDraftKey('');
                    onSaveApiKey('');
                  }}
                  className="h-10 px-3.5 rounded-2xl border-[1.5px] border-[#EFE5D4] bg-white text-xs font-bold text-[#8D7A6B] hover:text-[#B83B24] cursor-pointer"
                >
                  삭제
                </button>
              )}
            </div>

            <div className="flex items-start gap-2 p-3 rounded-2xl bg-white border border-[#EFE5D4] text-xs text-[#6E5B4E]">
              <ShieldCheck className="w-4 h-4 text-[#276E4A] shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                입력한 키는 이 기기의 브라우저(localStorage)에만 저장되며, 별도 서버로 전송되지 않고 Google Gemini API 호출에만 직접 사용됩니다.
              </p>
            </div>
          </form>

          {/* How to get a free Gemini API key */}
          <div className="rounded-2xl bg-white border-[1.5px] border-[#EFE5D4] p-4 space-y-2.5">
            <h3 className="text-xs font-bold text-[#4A3B31]">
              무료 Gemini API 키 1분 발급 방법
            </h3>
            <ol className="text-xs text-[#6E5B4E] space-y-1.5 list-decimal list-inside leading-relaxed">
              <li>아래 버튼을 눌러 Google AI Studio에 구글 계정으로 로그인</li>
              <li>‘Create API key’ 버튼 클릭 후 생성된 키 복사</li>
              <li>위 입력창에 붙여넣고 ‘API 키 저장’ 클릭</li>
            </ol>
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noreferrer"
              className="mt-1 inline-flex items-center gap-1.5 text-xs font-bold text-[#E07A5F] hover:text-[#B83B24]"
            >
              <span>Google AI Studio에서 키 발급받기</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          {/* Data utilities */}
          <div className="pt-2 border-t border-[#EFE5D4] space-y-2">
            <button
              type="button"
              onClick={() => {
                onLoadStarterFridge();
                onClose();
              }}
              className="w-full h-10 px-3.5 rounded-2xl bg-[#FFF6D6] hover:bg-[#FFE484] border border-[#F2DC9B] text-[#4A3B31] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#E07A5F]" />
              <span>자취생 기본 냉장고 예시 재료 채우기</span>
            </button>

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="w-full h-10 px-3.5 rounded-2xl border-[1.5px] border-[#EFE5D4] bg-white hover:bg-[#FFE4DC]/50 hover:border-[#F8C4B4] hover:text-[#B83B24] text-[#8D7A6B] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>로컬 데이터 전체 초기화</span>
              </button>
            ) : (
              <div className="p-3 rounded-2xl bg-[#FFE4DC] border border-[#F8C4B4] flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#B83B24]">
                  재료·보관함을 모두 초기화할까요?
                </span>
                <div className="flex gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="px-2.5 py-1 rounded-xl bg-white text-xs font-bold text-[#6E5B4E] cursor-pointer"
                  >
                    취소
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onResetAllData();
                      setConfirmReset(false);
                      onClose();
                    }}
                    className="px-2.5 py-1 rounded-xl bg-[#E05238] text-white text-xs font-bold cursor-pointer"
                  >
                    초기화
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
