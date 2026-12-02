import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Download, RotateCcw, Trash2, Upload, X } from 'lucide-react';
import type { WorldData } from '../types/world';
import { validateImportWorldData } from '../utils/worldLogic';

interface DataIOModalProps {
  isOpen: boolean;
  world: WorldData;
  onClose: () => void;
  onImportWorld: (next: WorldData) => void;
  onClearCharacters: () => void;
  onResetDefault: () => void;
  onToast: (msg: string) => void;
}

export const DataIOModal: React.FC<DataIOModalProps> = ({
  isOpen,
  world,
  onClose,
  onImportWorld,
  onClearCharacters,
  onResetDefault,
  onToast,
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [importError, setImportError] = useState('');
  const [confirmAction, setConfirmAction] = useState<'none' | 'clearChars' | 'resetAll'>('none');

  useEffect(() => {
    if (!isOpen) return;
    setImportError('');
    setConfirmAction('none');
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(world, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `de-tinh-quang-nao-ngay-${world.chronos.day}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onToast('Đã tải xuống tệp sao lưu JSON của Quang Não.');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError('');
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ''));
        const validated = validateImportWorldData(parsed);
        if (!validated) {
          setImportError('Tệp JSON không đúng cấu trúc dữ liệu Đế Tinh Quang Não.');
          return;
        }
        onImportWorld(validated);
        onClose();
      } catch {
        setImportError('Không thể phân tích cú pháp tệp JSON đã chọn.');
      }
    };
    reader.readAsText(file);
    if (fileRef.current) fileRef.current.value = '';
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="data-io-title"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-[#0a1122] border border-slate-700 rounded-xl shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="px-5 py-3.5 border-b border-slate-800 bg-[#0e172d] flex items-center justify-between">
          <h2 id="data-io-title" className="text-sm font-bold text-cyan-300">
            Quản lý Dữ liệu Quang Não
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng quản lý dữ liệu"
            className="p-1.5 rounded-md border border-slate-700 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-xs text-slate-300 leading-relaxed">
            Mọi thay đổi được tự động lưu vào trình duyệt (<code className="font-mono text-cyan-300">localStorage</code>).
            Bạn có thể xuất file JSON để sao lưu toàn bộ bản đồ 3 tầng, ảnh đại diện, thế lực và hồ sơ nhân vật.
          </p>

          {importError && (
            <div
              role="alert"
              className="p-2.5 rounded-lg bg-rose-950/50 border border-rose-500/60 text-rose-200 text-xs flex items-center gap-2"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{importError}</span>
            </div>
          )}

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handleExport}
              className="px-3.5 py-2 rounded-md bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Tải xuống Sao lưu (.json)</span>
            </button>

            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="px-3.5 py-2 rounded-md border border-slate-700 bg-[#10192e] hover:border-cyan-400 text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Nhập file Sao lưu (.json)</span>
            </button>

            <input
              ref={fileRef}
              type="file"
              accept=".json"
              onChange={handleImportFile}
              className="hidden"
            />
          </div>

          <div className="rounded-lg bg-rose-950/20 border border-rose-500/40 p-4 space-y-3">
            <div className="text-xs font-bold text-rose-300">Vùng Nguy hiểm</div>

            {confirmAction === 'none' ? (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmAction('clearChars')}
                  className="px-3 py-1.5 rounded-md border border-rose-500/50 bg-rose-500/10 hover:bg-rose-500/20 text-rose-200 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Xóa hết Nhân vật mẫu (Giữ Map)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmAction('resetAll')}
                  className="px-3 py-1.5 rounded-md border border-rose-500/50 bg-rose-500/10 hover:bg-rose-500/20 text-rose-200 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Khôi phục Mặc định ban đầu</span>
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                <p className="text-xs text-rose-200">
                  {confirmAction === 'clearChars'
                    ? 'Bạn chắc chắn muốn xóa toàn bộ danh sách nhân vật hiện tại (giữ nguyên bản đồ và thế lực)?'
                    : 'Bạn chắc chắn muốn khôi phục toàn bộ dữ liệu về bản mặc định ban đầu? Mọi chỉnh sửa chưa sao lưu sẽ bị mất.'}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (confirmAction === 'clearChars') onClearCharacters();
                      else onResetDefault();
                      onClose();
                    }}
                    className="px-3 py-1.5 rounded-md bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer"
                  >
                    Xác nhận Thực hiện
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmAction('none')}
                    className="px-3 py-1.5 rounded-md border border-slate-700 text-slate-300 text-xs cursor-pointer"
                  >
                    Hủy
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
