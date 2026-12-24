/// <reference types="vite/client" />
import type { HumanCodeApi } from '@shared/api'

declare global {
  interface Window {
    humanCode: HumanCodeApi
  }
}
