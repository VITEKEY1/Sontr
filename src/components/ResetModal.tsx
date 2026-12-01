import React from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

interface ResetModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export const ResetModal: React.FC<ResetModalProps> = ({ open, onClose, onConfirm }) => {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-modal-title"
        >
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.97 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="game-panel w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-6 shadow-2xl"
          >
            <div className="w-10 h-1 bg-[#C8B58D] rounded-full mx-auto mb-4 sm:hidden" aria-hidden="true" />

            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#FEF3C7] border border-[#EED083] text-[#B45309] flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 id="reset-modal-title" className="font-display text-lg font-bold text-[#1B2A1E]">
                    Çiftliği Sıfırla
                  </h2>
                  <p className="text-xs text-[#5A6B5C]">Kayıtlı ilerleme temizlenecek</p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Kapat"
                className="min-w-[44px] min-h-[44px] -mr-2 -mt-2 flex items-center justify-center rounded-xl text-[#5A6B5C] hover:bg-[#EFF4EA]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="mt-4 text-sm text-[#435345] leading-relaxed">
              Mevcut oyun altını, hayvanlar, yem stoğu ve üretim ambarındaki ürünler başlangıç
              değerlerine döndürülecek. Emin misiniz?
            </p>

            <div className="mt-6 flex flex-col-reverse sm:flex-row gap-3 sm:justify-end">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] px-5 py-2.5 rounded-xl border border-[#D4DEC8] bg-white text-sm font-medium text-[#1B2A1E] hover:bg-[#EFF5EB] transition-colors whitespace-nowrap"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={() => {
                  onConfirm();
                  onClose();
                }}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#B42318] text-white text-sm font-semibold hover:bg-[#912018] shadow-[0_3px_0_0_#7A1811] active:translate-y-[1px] transition-all whitespace-nowrap"
              >
                Evet, Sıfırla
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
