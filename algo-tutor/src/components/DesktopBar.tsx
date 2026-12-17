import { useEffect, useState } from 'react';
import { Clipboard, Loader2, Maximize2, Minimize2, Minus, Pin, Plus, X } from 'lucide-react';
import { BrandMark } from './Brand';
import {
  desktopWindowAction,
  getDesktopWindowState,
  importDesktopClipboard,
  onDesktopWindowState,
} from '../lib/ideBridge';
import { cn } from '../lib/utils';

interface DesktopBarProps {
  onNew: () => void;
  onToast: (message: string, tone?: 'success' | 'error' | 'info') => void;
}

/**
 * 桌面悬浮窗的标题栏：拖拽区域 + 窗口控制 + 剪贴板取代码。
 * 仅在 Electron 桌面版渲染，Web / VS Code 扩展不会显示。
 */
export function DesktopBar({ onNew, onToast }: DesktopBarProps) {
  const [pinned, setPinned] = useState(true);
  const [maximized, setMaximized] = useState(false);
  const [reading, setReading] = useState(false);

  useEffect(() => {
    let active = true;
    void getDesktopWindowState().then((state) => {
      if (!active || !state) return;
      setPinned(state.pinned);
      setMaximized(state.maximized);
    });
    onDesktopWindowState((state) => {
      setPinned(state.pinned);
      setMaximized(state.maximized);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleClipboard = async () => {
    if (reading) return;
    setReading(true);
    try {
      const result = await importDesktopClipboard();
      if (!result.ok) {
        onToast(
          result.reason === 'empty'
            ? '剪贴板是空的，先复制一段代码或题目。'
            : '读取剪贴板失败，请再试一次。',
          'info',
        );
        return;
      }
      onToast('已带入剪贴板内容，可直接发送或修改问题。', 'success');
    } finally {
      setReading(false);
    }
  };

  return (
    <header className="desktop-bar">
      <div
        className="desktop-bar-drag"
        title="拖动移动窗口 · 双击放大/还原"
        onDoubleClick={() => desktopWindowAction('toggle-maximize')}
      >
        <BrandMark size={18} />
        <span className="desktop-bar-title">拾阶</span>
        <span className="desktop-bar-sub">悬浮陪练</span>
      </div>
      <div className="desktop-bar-actions">
        <button
          type="button"
          className="desktop-bar-button"
          onClick={() => void handleClipboard()}
          disabled={reading}
          title="读取剪贴板内容"
          aria-label="读取剪贴板内容"
        >
          {reading ? <Loader2 size={14} className="spin" /> : <Clipboard size={14} />}
        </button>
        <button
          type="button"
          className="desktop-bar-button"
          onClick={onNew}
          title="新问题"
          aria-label="新问题"
        >
          <Plus size={15} />
        </button>
        <span className="desktop-bar-divider" aria-hidden="true" />
        <button
          type="button"
          className={cn('desktop-bar-button', pinned && 'is-active')}
          onClick={() => desktopWindowAction('toggle-pin')}
          title={pinned ? '取消置顶' : '保持置顶'}
          aria-label={pinned ? '取消置顶' : '保持置顶'}
          aria-pressed={pinned}
        >
          <Pin size={14} />
        </button>
        <button
          type="button"
          className="desktop-bar-button"
          onClick={() => desktopWindowAction('toggle-maximize')}
          title={maximized ? '还原窗口' : '放大窗口'}
          aria-label={maximized ? '还原窗口' : '放大窗口'}
        >
          {maximized ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
        </button>
        <button
          type="button"
          className="desktop-bar-button"
          onClick={() => desktopWindowAction('minimize')}
          title="最小化"
          aria-label="最小化"
        >
          <Minus size={14} />
        </button>
        <button
          type="button"
          className="desktop-bar-button is-close"
          onClick={() => desktopWindowAction('close')}
          title="关闭"
          aria-label="关闭"
        >
          <X size={15} />
        </button>
      </div>
    </header>
  );
}
