import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import './styles.css';
import { installAnalyticsFetchInstrumentation } from './lib/analytics';

installAnalyticsFetchInstrumentation();

ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><App /></React.StrictMode>);
