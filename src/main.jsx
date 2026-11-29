import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import App from './App';
import { AuthProvider } from './context/AuthContext';
import './index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
        <Toaster
          position="top-right"
          toastOptions={{ style: { background: '#2b1f17', color: '#f7f1e8', borderRadius: 12, fontSize: 14 } }}
        />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
);
