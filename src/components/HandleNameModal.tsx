"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, X, Check } from "lucide-react";

const AVATAR_EMOJIS = [
  "",
  "🦊",
  "🐱",
  "🐶",
  "🐼",
  "🦁",
  "🐧",
  "🦉",
  "🧭",
  "🏯",
  "🚀",
  "⭐",
];

interface HandleNameModalProps {
  isOpen: boolean;
  isFirstTime: boolean;
  currentHandleName?: string;
  currentAvatarEmoji?: string;
  googlePhotoURL?: string | null;
  onSave: (handleName: string, avatarEmoji?: string) => Promise<void>;
  onClose: () => void;
}

export default function HandleNameModal({
  isOpen,
  isFirstTime,
  currentHandleName = "",
  currentAvatarEmoji = "",
  googlePhotoURL,
  onSave,
  onClose,
}: HandleNameModalProps) {
  const [name, setName] = useState(currentHandleName);
  const [selectedEmoji, setSelectedEmoji] = useState(currentAvatarEmoji);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setName(currentHandleName);
      setSelectedEmoji(currentAvatarEmoji);
      setError(null);
    }
  }, [isOpen, currentHandleName, currentAvatarEmoji]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError("ハンドルネームを入力してください。");
      return;
    }
    if (trimmed.length > 16) {
      setError("16文字以内で入力してください。");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onSave(trimmed, selectedEmoji);
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "保存に失敗しました。");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <motion.div
            initial={{ scale: 0.92, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.92, opacity: 0 }}
            className="w-full max-w-md bg-slate-800 border border-slate-700 rounded-3xl p-6 shadow-2xl space-y-5 relative"
          >
            {!isFirstTime && (
              <button
                type="button"
                onClick={onClose}
                className="absolute top-4 right-4 p-2 rounded-full text-slate-400 hover:text-white hover:bg-slate-700 transition"
                aria-label="閉じる"
              >
                <X size={18} />
              </button>
            )}

            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-400/40">
                <Sparkles size={13} />
                {isFirstTime
                  ? "ようこそ Step Study へ！"
                  : "全教科共通プロフィール設定"}
              </div>
              <h2 className="text-xl font-black text-white">
                ハンドルネームを決めよう
              </h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                ここで登録したハンドルネームとアイコンは、英語・社会などすべての教科アプリに自動で反映されます（Googleの本名は画面に表示されません）。
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <label
                    htmlFor="portal-handle-name"
                    className="font-bold text-slate-200"
                  >
                    ハンドルネーム
                  </label>
                  <span className="font-mono text-slate-400">
                    {name.trim().length} / 16
                  </span>
                </div>
                <input
                  id="portal-handle-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={16}
                  placeholder="例：ケント、ねこマスター、Sora"
                  autoFocus
                  className="w-full bg-slate-900 border-2 border-slate-600 focus:border-indigo-400 focus:outline-none rounded-2xl px-4 py-3 text-base font-bold text-white placeholder-slate-500"
                />
              </div>

              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-200">
                  アイコン（全教科共通）
                </div>
                <div className="grid grid-cols-6 gap-2">
                  {AVATAR_EMOJIS.map((emoji) => {
                    const isSelected = selectedEmoji === emoji;
                    return (
                      <button
                        key={emoji || "google"}
                        type="button"
                        onClick={() => setSelectedEmoji(emoji)}
                        className={`h-11 rounded-xl border-2 flex items-center justify-center transition ${
                          isSelected
                            ? "bg-indigo-500/25 border-indigo-400 scale-105"
                            : "bg-slate-900/70 border-slate-700 hover:border-slate-500"
                        }`}
                        title={
                          emoji
                            ? `アバター: ${emoji}`
                            : "Googleアカウントのアイコン"
                        }
                      >
                        {emoji ? (
                          <span className="text-xl">{emoji}</span>
                        ) : googlePhotoURL ? (
                          <img
                            src={googlePhotoURL}
                            alt="Google"
                            className="w-7 h-7 rounded-full object-cover"
                          />
                        ) : (
                          <span className="text-[10px] font-bold text-slate-300">
                            標準
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {error && (
                <p className="text-xs font-bold text-rose-400 bg-rose-950/50 border border-rose-500/40 rounded-xl px-3 py-2">
                  {error}
                </p>
              )}

              <div className="flex gap-2.5 pt-1">
                {isFirstTime && (
                  <button
                    type="button"
                    onClick={onClose}
                    disabled={saving}
                    className="px-4 py-3 rounded-full bg-slate-700 hover:bg-slate-600 text-slate-200 text-xs font-bold transition"
                  >
                    あとで
                  </button>
                )}
                <button
                  type="submit"
                  disabled={saving || !name.trim()}
                  className="btn-primary flex-1 py-3 text-sm flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  <Check size={16} />
                  {saving ? "保存中..." : "この名前に決定！"}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
