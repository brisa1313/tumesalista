import React from 'react'
import ReactDOM from 'react-dom/client'
import { Provider } from 'react-redux'
import '@fontsource/dancing-script/latin-700.css'
import '@fontsource/inter/latin-400.css'
import '@fontsource/inter/latin-500.css'
import '@fontsource/inter/latin-600.css'
import '@fontsource/inter/latin-700.css'
import './index.css'
import App from './App'
import { store } from './store'
import { UiProvider } from './context/UiContext'

// Redux (datos de la API) envuelve a Context (estado de la interfaz)
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Provider store={store}>
      <UiProvider>
        <App />
      </UiProvider>
    </Provider>
  </React.StrictMode>
)
