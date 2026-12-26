import { useEffect } from 'react'
import { SHOP_NAME } from '../config/shopInfo'

export function setPageTitle(title: string) {
  if (title === '') {
    document.title = SHOP_NAME + ' - Linh kiện PC chính hãng'
  } else {
    document.title = title + ' | ' + SHOP_NAME
  }
}

export function usePageTitle(title: string) {
  useEffect(() => {
    if (title !== '') {
      setPageTitle(title)
    }
  }, [title])
}
