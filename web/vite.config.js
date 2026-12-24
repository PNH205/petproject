import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  // Dừng ngay khi thiếu cấu hình, thay vì để website chạy mà không gọi được API.
  if (!loadEnv(mode, import.meta.dirname).VITE_API_URL) {
    throw new Error('Thiếu biến môi trường VITE_API_URL. Sao chép .env.example thành .env.');
  }
  return {
    plugins: [react()],
    // Backend chỉ cho phép đúng địa chỉ trong CORS_ORIGINS nên không tự đổi sang cổng khác.
    server: { port: 5173, strictPort: true },
  };
});
