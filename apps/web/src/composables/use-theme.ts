// Tema claro/escuro: claro por padrão, escolha persistida em localStorage.
// Aplica a classe `dark` no <html>, que os tokens de main.css já suportam.
import { ref } from 'vue'

const THEME_KEY = 'crm_theme'

const isDark = ref(false)
let initialized = false

function apply(dark: boolean): void {
  document.documentElement.classList.toggle('dark', dark)
  try {
    localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light')
  } catch {
    // armazenamento indisponível: o tema só vale para esta sessão
  }
}

export function useTheme() {
  function init(): void {
    if (initialized) return
    initialized = true
    try {
      isDark.value = localStorage.getItem(THEME_KEY) === 'dark'
    } catch {
      isDark.value = false
    }
    apply(isDark.value)
  }

  function toggle(): void {
    isDark.value = !isDark.value
    apply(isDark.value)
  }

  return { isDark, init, toggle }
}
