import styles from './Tabletop.module.css'
import { useContext, useLayoutEffect, useRef } from 'react'
import { BoxContext } from './boxContext'

export function Sleeve({ number, drawer = false, sealed = false }: { number: number; drawer?: boolean; sealed?:boolean }) {
  const model = useContext(BoxContext)
  const host = useRef<HTMLDivElement>(null)
  useLayoutEffect(()=>{
    if (host.current && model) return model.attach(host.current,number,drawer ? sealed ? 'seal' : 'deal' : 'strike')
  },[model,number,drawer,sealed])
  const grove = number === 3 || number > 3 && number % 2 === 0
  const fish = number === 2
  return <div ref={host} className={styles.sleeve} aria-hidden="true" data-drawer={drawer}>
    <svg viewBox="0 0 180 278">
      <rect width="180" height="278" fill={grove ? '#414920' : fish ? '#edaf21' : '#d94918'} />
      <text x="90" y="43" textAnchor="middle" fontSize="34" textLength="163" lengthAdjust="spacingAndGlyphs"
        fontFamily="Arial Black, Arial, sans-serif" fontWeight="1000" letterSpacing="-2" fill={grove ? '#fff0ca' : '#231e14'}>Matchbox</text>
      {fish ? <>
        <circle cx="138" cy="134" r="23" fill="#d94918"/>
        <path fill="#fff1cd" d="M0 202Q41 149 89 188T180 178V232H0Z"/>
        <path fill="#4b501d" d="M65 202C-21 155 31 51 144 72L129 84L144 85Q54 131 65 202Q79 176 110 181Q89 216 65 202Q45 222 14 216Q32 193 65 202"/>
        <circle cx="114" cy="84" r="4" fill="#242119"/>
      </> : grove ? <>
        <circle cx="144" cy="125" r="23" fill="#ea5421" />
        {[25, 154, 89].map((x,i) => <path key={x} transform={`translate(${x} 227) scale(${i === 2 ? 1 : .58})`}
          fill={i === 2 ? '#fff0ca' : '#efb52a'} d="M0 -173Q-10 -118 -45 -103Q-26 -97 -13 -106Q-30 -69 -61 -57Q-35 -50 -17 -63Q-40 -26 -76 -21Q-50 -5 -6 -26L-6 0H6V-26Q50 -5 76 -21Q40 -26 17 -63Q35 -50 61 -57Q30 -69 13 -106Q26 -97 45 -103Q10 -118 0 -173" />)}
      </> : <>
        <circle cx="137" cy="87" r="23" fill="#ffbd21"/>
        <path fill="#4b501d" d="M108 184Q104 94 7 58Q74 116 65 200Z"/>
        <path fill="#fff1cd" d="M0 114Q60 130 72 181C102 166 118 125 149 139L177 150Q152 149 132 172Q100 210 56 205L13 241L31 211L0 215L44 193Q35 143 0 114"/>
        <circle cx="150" cy="145" r="2.4" fill="#242119"/>
      </>}
      <text x="90" y="258" textAnchor="middle" fill={grove ? '#fff0ca' : '#231e14'} fontSize="15" fontWeight="900">{String(number).padStart(2,'0')}</text>
    </svg>
  </div>
}

export function Matches() {
  return <div className={styles.tray} aria-hidden="true"><i/><i/><i/></div>
}

const paths = {
  undo: 'M9 4 3 10l6 6M4 10h10a6 6 0 0 1 0 12h-3',
  clear: 'M4 10a8 8 0 1 1 2 8M4 4v6h6',
  next: 'M3 12h17m-7-7 7 7-7 7',
  on: 'M3 9h4l5-4v14l-5-4H3z M16 9q3 3 0 6 M19 6q6 6 0 12',
  off: 'M3 9h4l5-4v14l-5-4H3z M16 10l5 5m0-5-5 5',
}

export function Icon({ name }: { name: keyof typeof paths }) {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]}/></svg>
}
