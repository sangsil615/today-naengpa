import { useState } from 'react';
import {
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

  if (!isOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveApiKey(draftKey.trim());
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-[2px] p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="AI 설정 및 Gemini API 키"
        className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl shadow-xl border border-[#E6ECE9] max-h-[90vh] overflow-y-auto animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#EFF3F1] flex items-center justify-between sticky top-0 bg-white z-10">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4.5 h-4.5 text-emerald-600" />
            <h2 className="text-base font-bold text-[#17201C]">
              AI 설정 · Gemini API 키
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="설정 닫기"
            className="p-1.5 rounded-xl text-[#6A7972] hover:bg-[#F2F5F3] cursor-pointer"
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
                className="text-sm font-semibold text-[#17201C]"
              >
                개인 Gemini API 키 (BYOK)
              </label>
              {apiKey ? (
                <span className="text-xs font-semibold text-emerald-600 inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  저장됨
                </span>
              ) : (
                <span className="text-xs font-medium text-amber-600">미설정</span>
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
                className="w-full h-11 pl-3.5 pr-11 rounded-xl bg-[#F6F8F7] border border-[#DCE4E0] text-sm text-[#17201C] placeholder:text-[#8A9992] focus:outline-none focus:border-emerald-500 focus:bg-white"
              />
              <button
                type="button"
                onClick={() => setShowKey((v) => !v)}
                aria-label={showKey ? '키 숨기기' : '키 보기'}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-[#6A7972] hover:text-[#17201C] cursor-pointer"
              >
                {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="flex-1 h-10 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-semibold transition-colors cursor-pointer"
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
                  className="h-10 px-3.5 rounded-xl border border-[#DCE4E0] text-xs font-semibold text-[#5C6B64] hover:bg-[#F6F8F7] cursor-pointer"
                >
                  삭제
                </button>
              )}
            </div>

            <div className="flex items-start gap-2 p-3 rounded-xl bg-[#F6F8F7] text-xs text-[#5C6B64]">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                입력한 키는 이 기기의 브라우저(localStorage)에만 저장되며, 별도 서버로 전송되지 않고 Google Gemini API 호출에만 직접 사용됩니다.
              </p>
            </div>
          </form>

          {/* How to get a free Gemini API key */}
          <div className="rounded-xl border border-[#E6ECE9] p-4 space-y-2.5">
            <h3 className="text-xs font-bold text-[#17201C]">
              무료 Gemini API 키 1분 발급 방법
            </h3>
            <ol className="text-xs text-[#5C6B64] space-y-1.5 list-decimal list-inside leading-relaxed">
              <li>아래 버튼을 눌러 Google AI Studio에 구글 계정으로 로그인</li>
              <li>‘Create API key’ 버튼 클릭 후 생성된 키 복사</li>
              <li>위 입력창에 붙여넣고 ‘API 키 저장’ 클릭</li>
            </ol>
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noreferrer"
              className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 hover:text-emerald-700"
            >
              <span>Google AI Studio에서 키 발급받기</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          {/* Data utilities */}
          <div className="pt-2 border-t border-[#EFF3F1] space-y-2">
            <button
              type="button"
              onClick={() => {
                onLoadStarterFridge();
                onClose();
              }}
              className="w-full h-10 px-3.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>자취생 기본 냉장고 예시 재료 채우기</span>
            </button>

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="w-full h-10 px-3.5 rounded-xl border border-[#E6ECE9] hover:bg-rose-50 hover:border-rose-200 hover:text-rose-600 text-[#6A7972] text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>로컬 데이터 전체 초기화</span>
              </button>
            ) : (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-rose-700">
                  재료·보관함을 모두 초기화할까요?
                </span>
                <div className="flex gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="px-2.5 py-1 rounded-lg bg-white text-xs font-medium text-[#5C6B64] cursor-pointer"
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
                    className="px-2.5 py-1 rounded-lg bg-rose-500 text-white text-xs font-semibold cursor-pointer"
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
