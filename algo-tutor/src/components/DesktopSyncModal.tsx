import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  CheckCircle2,
  Database,
  Download,
  Loader2,
  Monitor,
  RefreshCw,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import { cn } from '../lib/utils';
import { DESKTOP_DOWNLOAD_URL, DESKTOP_RELEASE_URL } from '../lib/sync';
import type { DesktopSyncController } from '../hooks/useDesktopSync';

interface DesktopSyncModalProps {
  open: boolean;
  onClose: () => void;
  sync: DesktopSyncController;
  onExport: () => void;
  onImport: (file: File) => void;
}

function formatSyncTime(timestamp: number | null): string {
  if (!timestamp) return '';
  const date = new Date(timestamp);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function statusLabel(sync: DesktopSyncController): string {
  switch (sync.status) {
    case 'connected':
      return '已连接';
    case 'connecting':
      return '连接中';
    case 'needs-permission':
      return '需要授权';
    case 'unavailable':
      return '未连接';
    default:
      return '未连接';
  }
}

export function DesktopSyncModal({
  open,
  onClose,
  sync,
  onExport,
  onImport,
}: DesktopSyncModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const connected = sync.status === 'connected';
  const connecting = sync.status === 'connecting' || sync.busy;
  const pillTone = connected
    ? 'is-connected'
    : sync.status === 'needs-permission'
      ? 'is-warning'
      : sync.status === 'unavailable'
        ? 'is-warning'
        : '';
  const lastSyncText = formatSyncTime(sync.lastSyncAt);

  return createPortal(
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="sync-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="sync-title"
      >
        <header className="modal-head">
          <div>
            <h2 id="sync-title">桌面悬浮窗</h2>
            <p>下载 Windows 悬浮窗，并让网页版与它的题目、对话和复习数据保持同步。</p>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="关闭数据互通">
            <X size={18} />
          </button>
        </header>

        <div className="sync-body">
          <section className="sync-section">
            <div className="sync-section-head">
              <h3>
                <Monitor size={15} />
                桌面悬浮窗
              </h3>
              <span className="sync-tag">Windows 便携版 · 约 152MB</span>
            </div>
            <p className="sync-copy">
              不用装 IDE 插件：把它置顶悬浮在 VS Code、Cursor、IDEA、PyCharm 或终端旁边，按
              <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>Space</kbd>
              就能唤起并带入剪贴板里像代码的内容。
            </p>
            <div className="sync-actions">
              <a
                className="sync-primary-button"
                href={DESKTOP_DOWNLOAD_URL}
                target="_blank"
                rel="noreferrer"
                onClick={() => onClose()}
              >
                <Download size={14} />
                下载 Windows 悬浮窗
              </a>
              <a
                className="sync-text-link"
                href={DESKTOP_RELEASE_URL}
                target="_blank"
                rel="noreferrer"
              >
                查看版本说明
              </a>
            </div>
            <p className="sync-muted">
              解压后双击 <code>Shijie.exe</code> 即可使用，不需要安装；删除文件夹即卸载。
            </p>
          </section>

          <section className="sync-section">
            <div className="sync-section-head">
              <h3>
                <RefreshCw size={15} />
                数据互通
              </h3>
              <span className={cn('sync-pill', pillTone)}>
                {connected && <CheckCircle2 size={12} />}
                {connecting && <Loader2 size={12} className="sync-spin" />}
                {statusLabel(sync)}
                {connected && lastSyncText ? ` · ${lastSyncText}` : ''}
              </span>
            </div>
            {sync.shell ? (
              <p className="sync-note">
                当前已经在桌面悬浮窗 / VS Code 扩展中使用，数据就保存在本机。下载入口和数据互通请到网页版操作。
              </p>
            ) : (
              <>
                <p className="sync-copy">
                  点连接后，网页版和悬浮窗里的题目、对话、知识笔记、复习卡与回答偏好会自动保持一致。API
                  Key 和模型配置只留在各自的本机，不会同步。
                </p>
                {sync.error && (
                  <div className="sync-error" role="alert">
                    <AlertCircle size={14} />
                    <span>{sync.error}</span>
                  </div>
                )}
                {sync.permission === 'denied' && !sync.error && (
                  <div className="sync-error" role="alert">
                    <AlertCircle size={14} />
                    <span>
                      浏览器已禁止本页访问本地网络。请点击地址栏左侧的站点设置，允许「本地网络访问」后重试。
                    </span>
                  </div>
                )}
                <div className="sync-actions">
                  {connected ? (
                    <>
                      <button
                        type="button"
                        className="sync-primary-button"
                        onClick={() => void sync.syncNow()}
                        disabled={connecting}
                      >
                        <RefreshCw size={14} className={connecting ? 'sync-spin' : undefined} />
                        立即同步
                      </button>
                      <button
                        type="button"
                        className="sync-secondary-button"
                        onClick={sync.disconnect}
                        disabled={connecting}
                      >
                        断开连接
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      className="sync-primary-button"
                      onClick={() => void sync.connect()}
                      disabled={connecting}
                    >
                      {connecting ? (
                        <Loader2 size={14} className="sync-spin" />
                      ) : (
                        <RefreshCw size={14} />
                      )}
                      {connecting
                        ? '正在连接…'
                        : sync.status === 'needs-permission'
                          ? '授权并连接'
                          : '连接桌面悬浮窗'}
                    </button>
                  )}
                </div>
                <p className="sync-muted">
                  请先打开桌面悬浮窗，再点连接。浏览器首次会询问是否允许访问本地网络，请选择「允许」；若使用
                  Firefox / Safari 或跨设备，请用下方导入 / 导出。
                </p>
              </>
            )}
          </section>

          <section className="sync-section">
            <div className="sync-section-head">
              <h3>
                <Database size={15} />
                备份与迁移
              </h3>
            </div>
            <p className="sync-copy">
              导出一份 JSON 备份（不含 API Key），可在另一台设备导入。适合跨设备使用，或浏览器不允许本地网络访问时的兜底方案。
            </p>
            <div className="sync-actions">
              <button type="button" className="sync-secondary-button" onClick={onExport}>
                <Download size={14} />
                导出备份
              </button>
              <label className="sync-secondary-button sync-file-button">
                <Upload size={14} />
                导入备份
                <input
                  type="file"
                  accept="application/json,.json"
                  className="sync-file-input"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    event.target.value = '';
                    if (file) onImport(file);
                  }}
                />
              </label>
            </div>
            <p className="sync-muted">
              导入会合并会话、复习卡与模型配置（不含 Key），不会删除本机已有内容；回答偏好保持本机设置。
            </p>
          </section>

          <div className="sync-foot-note">
            <ShieldCheck size={13} />
            <span>
              同步只在本机浏览器与 <code>127.0.0.1</code>{' '}
              上的桌面悬浮窗之间进行，不经过项目服务器；备份文件中的 Key 字段始终为空。
            </span>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
