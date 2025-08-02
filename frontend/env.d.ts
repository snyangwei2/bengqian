/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL: string
  readonly VITE_API_MODE: 'mock' | 'production'
  readonly VITE_APP_TITLE: string
  readonly VITE_APP_VERSION: string
  readonly VITE_APP_DESCRIPTION: string
  readonly VITE_ENABLE_MOCK: string
  readonly VITE_ENABLE_DEBUG: string
  readonly VITE_ENABLE_VCONSOLE: string
  readonly VITE_DEFAULT_LANGUAGE: string
  readonly VITE_MOCK_SERVER_URL: string
  readonly VITE_REAL_API_SERVER_URL: string
  readonly VITE_REQUEST_TIMEOUT: string
  readonly VITE_ENABLE_REQUEST_LOG: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent<{}, {}, any>
  export default component
} 