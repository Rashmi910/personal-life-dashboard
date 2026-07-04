import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import { AuthProvider } from './contexts/AuthContext'

// NOTE: StrictMode is intentionally omitted. The to-do auto-rollover effect is
// designed to run exactly once on mount; StrictMode's dev-only double-invoke
// would obscure that (the rollover is idempotent regardless — see App.jsx).
ReactDOM.createRoot(document.getElementById('root')).render(
  <AuthProvider>
    <App />
  </AuthProvider>,
)
