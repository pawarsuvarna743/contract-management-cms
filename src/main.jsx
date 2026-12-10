import React from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import App from './App.jsx';
import { AppProvider } from './store.jsx';
import { ThemeProvider } from './theme.jsx';
import { FeedbackProvider } from './ui.jsx';
import './index.css';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ThemeProvider><FeedbackProvider><AppProvider><HashRouter><App /></HashRouter></AppProvider></FeedbackProvider></ThemeProvider>
  </React.StrictMode>
);
