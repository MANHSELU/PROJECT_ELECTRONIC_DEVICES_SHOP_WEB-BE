import { useEffect, useState } from 'react'
import { prefersReducedMotion } from './usePrefersReducedMotion'

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'

export function useScramble(text: string): string {
  const [shown, setShown] = useState<string>(text)

  useEffect(() => {
    if (prefersReducedMotion()) {
      setShown(text)
      return
    }
    let step = 0
    const totalSteps = text.length * 2
    const timerId = setInterval(() => {
      step = step + 1
      const fixedCount = Math.floor(step / 2)
      let result = ''
      for (let i = 0; i < text.length; i++) {
        const char = text[i]
        if (i < fixedCount || char === ' ') {
          result = result + char
        } else {
          result = result + LETTERS[Math.floor(Math.random() * LETTERS.length)]
        }
      }
      setShown(result)
      if (step >= totalSteps) {
        setShown(text)
        clearInterval(timerId)
      }
    }, 40)
    return () => clearInterval(timerId)
  }, [text])

  return shown
}
