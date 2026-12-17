import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReviewCard, Session, TutorProfile } from '../types';
import { isIdeShell } from '../lib/ideBridge';
import {
  fetchDesktopSnapshot,
  hashSyncData,
  loadSyncMeta,
  mergeSyncData,
  pingDesktop,
  pushDesktopSnapshot,
  queryLoopbackPermission,
  saveSyncMeta,
  SyncError,
  type SyncData,
  type SyncMeta,
} from '../lib/sync';

export type SyncStatus =
  | 'idle'
  | 'connecting'
  | 'connected'
  | 'needs-permission'
  | 'unavailable';

interface UseDesktopSyncOptions {
  sessions: Session[];
  reviewCards: ReviewCard[];
  profile: TutorProfile;
  onApplyRemote: (data: SyncData) => void;
  onToast: (message: string, tone?: 'success' | 'error' | 'info') => void;
}

const POLL_INTERVAL_MS = 1600;
const PUSH_DEBOUNCE_MS = 700;

/**
 * 网页版与桌面悬浮窗的本地数据互通。
 *
 * - 浏览器只有在用户点击「连接」时才会请求本地网络权限（Chrome 的 LNA 要求）；
 * - 连接后轮询桌面端快照，按内容哈希判断谁更新：本地干净就拉取，本地有改动就推送，
 *   两边都改过则并集合并后推回桌面端；
 * - 桌面悬浮窗和 VS Code 扩展内不启用（桌面端数据本来就在本机，由宿主直接推送更新）。
 */
export function useDesktopSync({
  sessions,
  reviewCards,
  profile,
  onApplyRemote,
  onToast,
}: UseDesktopSyncOptions) {
  const shell = isIdeShell();
  const [initialMeta] = useState<SyncMeta>(loadSyncMeta);
  const [status, setStatus] = useState<SyncStatus>('idle');
  const [busy, setBusy] = useState(false);
  const [lastSyncAt, setLastSyncAt] = useState<number | null>(
    initialMeta.lastSyncAt ? initialMeta.lastSyncAt : null,
  );
  const [error, setError] = useState('');
  const [permission, setPermission] = useState<PermissionState | 'unsupported'>('unsupported');

  const latestRef = useRef<SyncData>({ sessions, reviewCards, profile });
  latestRef.current = { sessions, reviewCards, profile };
  const onApplyRef = useRef(onApplyRemote);
  onApplyRef.current = onApplyRemote;
  const toastRef = useRef(onToast);
  toastRef.current = onToast;

  const metaRef = useRef<SyncMeta>(initialMeta);
  const connectedRef = useRef(false);
  const busyRef = useRef(false);
  const lastSyncedHashRef = useRef(initialMeta.lastSyncedHash);
  const pollRef = useRef<number | null>(null);
  const pushTimerRef = useRef<number | null>(null);

  const stopPolling = useCallback(() => {
    if (pollRef.current !== null) {
      window.clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }, []);

  const saveMeta = useCallback((patch: Partial<SyncMeta>) => {
    metaRef.current = { ...metaRef.current, ...patch };
    saveSyncMeta(metaRef.current);
  }, []);

  const markSynced = useCallback(
    (hash: string) => {
      lastSyncedHashRef.current = hash;
      const now = Date.now();
      saveMeta({ connected: true, lastSyncedHash: hash, lastSyncAt: now });
      setLastSyncAt(now);
    },
    [saveMeta],
  );

  const applyRemote = useCallback(
    (data: SyncData, hash: string) => {
      onApplyRef.current(data);
      markSynced(hash);
    },
    [markSynced],
  );

  const handleFailure = useCallback(
    (failure: unknown) => {
      const message =
        failure instanceof SyncError
          ? failure.message
          : '与桌面悬浮窗同步失败，请稍后重试。';
      connectedRef.current = false;
      stopPolling();
      setStatus('unavailable');
      setError(message);
    },
    [stopPolling],
  );

  const pushData = useCallback(
    async (data: SyncData) => {
      const hash = hashSyncData(data);
      await pushDesktopSnapshot(data);
      markSynced(hash);
      return hash;
    },
    [markSynced],
  );

  const pollOnce = useCallback(async () => {
    if (!connectedRef.current || busyRef.current) return;
    busyRef.current = true;
    try {
      const remote = await fetchDesktopSnapshot(8000);
      const local = latestRef.current;
      const localHash = hashSyncData(local);
      const remoteData: SyncData = {
        sessions: remote.sessions,
        reviewCards: remote.reviewCards,
        profile: remote.profile ?? local.profile,
      };
      const remoteHash = hashSyncData(remoteData);
      const last = lastSyncedHashRef.current;
      if (localHash === remoteHash) {
        if (last !== localHash) markSynced(localHash);
        return;
      }
      if (localHash === last) {
        // 本地没有新改动：只有桌面端在最近一次同步之后确实变更过，才采用桌面端的数据。
        // 如果桌面端数据比上次同步还旧（例如重装/清空了桌面端数据目录），则并集合并后推回，
        // 避免用一个空的/陈旧的桌面端快照把网页端的会话清掉。
        if (remote.updatedAt > metaRef.current.lastSyncAt) {
          applyRemote(remoteData, remoteHash);
          return;
        }
        const merged = mergeSyncData(local, remoteData);
        const mergedHash = hashSyncData(merged);
        if (mergedHash !== localHash) onApplyRef.current(merged);
        await pushDesktopSnapshot(merged);
        markSynced(mergedHash);
        return;
      }
      if (remoteHash === last) {
        // 桌面端没有新改动，把本地改动推过去。
        await pushData(local);
        return;
      }
      // 两边都改过：并集合并后推回桌面端。
      const merged = mergeSyncData(local, remoteData);
      const mergedHash = hashSyncData(merged);
      onApplyRef.current(merged);
      await pushDesktopSnapshot(merged);
      markSynced(mergedHash);
    } catch (failure) {
      handleFailure(failure);
    } finally {
      busyRef.current = false;
    }
  }, [applyRemote, handleFailure, markSynced, pushData]);

  const startPolling = useCallback(() => {
    stopPolling();
    pollRef.current = window.setInterval(() => {
      void pollOnce();
    }, POLL_INTERVAL_MS);
  }, [pollOnce, stopPolling]);

  const connect = useCallback(async () => {
    if (shell || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError('');
    setStatus('connecting');
    try {
      const currentPermission = await queryLoopbackPermission();
      setPermission(currentPermission);
      if (currentPermission === 'denied') {
        setStatus('needs-permission');
        setError(
          '浏览器已禁止本页访问本地网络。请点击地址栏左侧的站点设置，允许「本地网络访问」后再点连接。',
        );
        return;
      }
      let remote;
      try {
        await pingDesktop(15_000);
        remote = await fetchDesktopSnapshot(20_000);
      } catch (failure) {
        const after = await queryLoopbackPermission();
        setPermission(after);
        if (after === 'denied') {
          setStatus('needs-permission');
          setError(
            '浏览器已拒绝本地网络访问。请点击地址栏左侧的站点设置，允许「本地网络访问」后再点连接。',
          );
        } else {
          const message =
            failure instanceof SyncError
              ? failure.message
              : '连不上桌面悬浮窗。请确认悬浮窗已打开后重试。';
          setStatus('unavailable');
          setError(message);
        }
        return;
      }

      const local = latestRef.current;
      const localHash = hashSyncData(local);
      const remoteData: SyncData = {
        sessions: remote.sessions,
        reviewCards: remote.reviewCards,
        profile: remote.profile ?? local.profile,
      };
      const remoteHash = hashSyncData(remoteData);
      const meta = metaRef.current;
      let nextHash: string;
      if (localHash === remoteHash) {
        nextHash = localHash;
      } else if (meta.lastSyncedHash === localHash && remote.updatedAt > meta.lastSyncAt) {
        // 本地干净、桌面端在最近一次同步后更新过：桌面端为准（删除也能同步过来）。
        applyRemote(remoteData, remoteHash);
        nextHash = remoteHash;
      } else if (meta.lastSyncedHash === remoteHash) {
        nextHash = await pushData(local);
      } else {
        // 首次连接、两端都改过、或桌面端数据比上次同步还旧（重装/清空数据目录）：
        // 并集合并两端历史，避免任何一边被空快照覆盖。
        const merged = mergeSyncData(local, remoteData);
        nextHash = hashSyncData(merged);
        onApplyRef.current(merged);
        await pushDesktopSnapshot(merged);
      }
      connectedRef.current = true;
      markSynced(nextHash);
      setStatus('connected');
      setError('');
      setPermission(await queryLoopbackPermission());
      startPolling();
      toastRef.current('已连接桌面悬浮窗，数据会自动同步。', 'success');
    } catch (failure) {
      handleFailure(failure);
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }, [applyRemote, handleFailure, markSynced, pushData, shell, startPolling]);

  const disconnect = useCallback(() => {
    stopPolling();
    connectedRef.current = false;
    saveMeta({ connected: false });
    setStatus('idle');
    setError('');
  }, [saveMeta, stopPolling]);

  const syncNow = useCallback(async () => {
    if (shell || busyRef.current) return;
    if (!connectedRef.current) {
      await connect();
      return;
    }
    setBusy(true);
    setError('');
    try {
      await pollOnce();
      if (connectedRef.current) toastRef.current('已与桌面悬浮窗同步。', 'success');
    } finally {
      setBusy(false);
    }
  }, [connect, pollOnce, shell]);

  // 自动重连：上次连接过，且浏览器已授予本地网络权限时才自动发起，避免在页面加载时弹权限框。
  useEffect(() => {
    if (shell) return;
    let cancelled = false;
    const meta = loadSyncMeta();
    metaRef.current = meta;
    if (!meta.connected) return;
    void (async () => {
      const state = await queryLoopbackPermission();
      if (cancelled) return;
      setPermission(state);
      if (state === 'granted' || state === 'unsupported') {
        void connect();
      } else if (state === 'denied') {
        setStatus('needs-permission');
        setError(
          '浏览器已禁止本页访问本地网络。请在站点设置里允许「本地网络访问」后点连接。',
        );
      } else {
        setStatus('needs-permission');
      }
    })();
    return () => {
      cancelled = true;
    };
    // 只在首次挂载时尝试恢复连接。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 本地数据变化后，若已连接桌面端，则防抖推送。
  const localHash = useMemo(
    () => hashSyncData({ sessions, reviewCards, profile }),
    [sessions, reviewCards, profile],
  );
  useEffect(() => {
    if (shell || !connectedRef.current) return;
    if (localHash === lastSyncedHashRef.current) return;
    if (pushTimerRef.current !== null) window.clearTimeout(pushTimerRef.current);
    pushTimerRef.current = window.setTimeout(() => {
      pushTimerRef.current = null;
      if (!connectedRef.current || busyRef.current) return;
      const current = latestRef.current;
      if (hashSyncData(current) === lastSyncedHashRef.current) return;
      busyRef.current = true;
      void (async () => {
        try {
          await pushData(current);
        } catch (failure) {
          handleFailure(failure);
        } finally {
          busyRef.current = false;
        }
      })();
    }, PUSH_DEBOUNCE_MS);
    return () => {
      if (pushTimerRef.current !== null) {
        window.clearTimeout(pushTimerRef.current);
        pushTimerRef.current = null;
      }
    };
  }, [handleFailure, localHash, pushData, shell]);

  useEffect(
    () => () => {
      stopPolling();
      if (pushTimerRef.current !== null) window.clearTimeout(pushTimerRef.current);
    },
    [stopPolling],
  );

  return {
    shell,
    status,
    busy,
    error,
    permission,
    lastSyncAt,
    connect,
    disconnect,
    syncNow,
  };
}

export type DesktopSyncController = ReturnType<typeof useDesktopSync>;
