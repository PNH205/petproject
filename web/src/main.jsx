import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import App from './App';
import AuthProvider from './auth/AuthProvider';
import ToastProvider from './components/Toast';
import './styles.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Lỗi 4xx có thử lại cũng không khác; chỉ thử lại khi mất mạng hoặc máy chủ lỗi.
      retry: (count, error) => count < 1 && !(error.status >= 400 && error.status < 500),
    },
  },
});

// Dùng data router để chặn được việc rời trang khi đang tải ảnh; các route vẫn khai báo trong App.
const router = createBrowserRouter([{ path: '*', element: <App /> }]);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <ToastProvider>
          <RouterProvider router={router} />
        </ToastProvider>
      </AuthProvider>
    </QueryClientProvider>
  </StrictMode>
);
