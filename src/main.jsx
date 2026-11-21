import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import { AuthProvider } from './context/AuthContext'
import { FeatureFlagProvider } from './context/FeatureFlagContext'
import { ThemeProvider } from "@/context/ThemeContext.jsx";
import '@fontsource-variable/geist';
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
        <BrowserRouter>
            <ThemeProvider>
                <FeatureFlagProvider>
                    <AuthProvider>
                        <App />
                    </AuthProvider>
                </FeatureFlagProvider>
            </ThemeProvider>
        </BrowserRouter>
    </React.StrictMode>,
)