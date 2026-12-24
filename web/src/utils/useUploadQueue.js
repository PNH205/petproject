import { useEffect, useRef, useState } from 'react';
import { checkImage } from './imageFile';
import { newObjectId } from './objectId';

const MAX_RUNNING = 2;

/**
 * Hàng đợi tải ảnh, tối đa hai lô chạy cùng lúc.
 * Mỗi mục: { id, file, name, photoId?, status: queued | uploading | done | error, progress, error, retryable }.
 * `send(batch, { onProgress, signal })` trả mảng lỗi theo thứ tự của lô, phần tử null là thành công;
 * ném lỗi nghĩa là cả lô thất bại. `onBatchEnd(error)` chạy sau mỗi lô.
 */
export function useUploadQueue({ batchSize, send, onBatchEnd }) {
  const [items, setItems] = useState([]);
  // Hàng đợi đổi nhiều lần giữa hai lần vẽ nên bản chính nằm trong ref, state chỉ để hiển thị.
  const queue = useRef({ items: [], running: 0, controller: null });
  const handlers = useRef(null);

  useEffect(() => {
    handlers.current = { send, onBatchEnd };
  });

  // Rời trang thì hủy các lô đang chạy.
  useEffect(() => {
    const current = queue.current;
    current.controller = new AbortController();
    return () => current.controller.abort();
  }, []);

  function update(next) {
    queue.current.items = next;
    setItems(next);
  }

  const patch = (ids, changeOf) =>
    update(queue.current.items.map((item) => (ids.has(item.id) ? { ...item, ...changeOf(item) } : item)));

  // Backend báo lỗi theo tên file nên một lô không chứa hai file trùng tên.
  function nextBatch() {
    const batch = new Map();
    for (const item of queue.current.items) {
      if (batch.size === batchSize) break;
      if (item.status === 'queued' && !batch.has(item.name)) batch.set(item.name, item);
    }
    return [...batch.values()];
  }

  async function run(batch) {
    const { signal } = queue.current.controller;
    const ids = new Set(batch.map((item) => item.id));
    const total = batch.reduce((sum, item) => sum + item.file.size, 0);
    // Cả lô đi trong một yêu cầu, các file nối tiếp nhau, nên suy ra tiến độ từng file từ tổng số byte đã gửi.
    function onProgress(fraction) {
      let sent = fraction * total;
      const progress = new Map();
      for (const { id, file } of batch) {
        progress.set(id, Math.min(1, Math.max(0, sent / file.size)));
        sent -= file.size;
      }
      if (!signal.aborted) patch(ids, ({ id }) => ({ progress: progress.get(id) }));
    }

    let failure = null;
    try {
      const errors = await handlers.current.send(batch, { onProgress, signal });
      if (signal.aborted) return;
      const byId = new Map(batch.map((item, i) => [item.id, errors[i]]));
      patch(ids, ({ id }) => (byId.get(id) ? { status: 'error', error: byId.get(id), retryable: true } : { status: 'done' }));
    } catch (error) {
      if (signal.aborted) return;
      failure = error;
      patch(ids, () => ({ status: 'error', error: error.message, retryable: true }));
    }
    queue.current.running -= 1;
    handlers.current.onBatchEnd(failure);
    pump();
  }

  function pump() {
    while (queue.current.running < MAX_RUNNING) {
      const batch = nextBatch();
      if (!batch.length) return;
      queue.current.running += 1;
      const ids = new Set(batch.map((item) => item.id));
      patch(ids, () => ({ status: 'uploading', progress: 0, error: null }));
      run(batch);
    }
  }

  // entries: [{ file, photoId? }]
  async function add(entries) {
    const added = await Promise.all(
      entries.map(async ({ file, photoId }) => {
        const id = newObjectId(); // Đặt mã trước khi chờ kiểm tra để giữ thứ tự người dùng chọn.
        const error = await checkImage(file);
        return { id, file, photoId, name: file.name, progress: 0, error, retryable: false, status: error ? 'error' : 'queued' };
      })
    );
    const replaced = new Set(entries.map((entry) => entry.photoId).filter(Boolean));
    const isActive = (item) => item.status === 'queued' || item.status === 'uploading';
    const active = queue.current.items.some(isActive);
    // Đợt trước xong hết thì bắt đầu đếm lại; lần thử cũ của cùng một ảnh được thay bằng lần mới.
    const kept = queue.current.items.filter((item) => isActive(item) || (!replaced.has(item.photoId) && (active || item.status !== 'done')));
    update([...kept, ...added]);
    pump();
  }

  function retry(ids) {
    patch(new Set(ids), (item) => (item.status === 'error' && item.retryable ? { status: 'queued', error: null, progress: 0 } : {}));
    pump();
  }

  const dismiss = (ids) => update(queue.current.items.filter((item) => !(ids.includes(item.id) && item.status === 'error')));

  return { items, add, retry, dismiss, busy: items.some((item) => item.status === 'queued' || item.status === 'uploading') };
}
