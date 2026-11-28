import { useState } from 'react'
import type { Card } from '../domain/puzzle'
import styles from './Game.module.css'

export function ObjectImage({ card, onMissing }: { card: Card; onMissing: () => void }) {
  const [failed, setFailed] = useState(false)
  return failed ? <span className={styles.imagePlaceholder}>Image unavailable</span> :
    <img src={`${import.meta.env.BASE_URL}${card.imagePath}`} alt="" width="120" height="128" decoding="async" onError={() => { setFailed(true); onMissing() }} />
}
