import type { Pair, Puzzle } from '../domain/puzzle'
import type { Score } from '../domain/score'

export interface Completion {
  puzzle: Puzzle
  pairs: readonly Pair[]
  result: Score
}

export function motionAllowed() {
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function between(from: DOMRect, to: DOMRect) {
  return {
    x: from.x + from.width / 2 - to.x - to.width / 2,
    y: from.y + from.height / 2 - to.y - to.height / 2,
  }
}

const dealStart = 420
const stagger = 32
const gatherDuration = 310
const pairDelay = 40
const lastPair = gatherDuration + 3*pairDelay

export function drawerFrame(mode:'deal'|'seal'|'strike', elapsed:number) {
  if (mode==='strike') return {open:0,count:8,done:true}
  const closing = mode==='seal'
  const t = Math.max(0,Math.min(1,(elapsed-(closing ? lastPair : 170))/260))
  const slide = t*t*(3-2*t)
  const count = closing
    ? Math.min(8,Math.max(0,2*(1+Math.floor((elapsed-gatherDuration)/pairDelay))))
    : Math.min(8,Math.max(0,Math.ceil((dealStart+7*stagger-elapsed)/stagger)))
  return {open:closing ? 1-slide : slide,count,done:closing ? t===1 : count===0}
}

export function movePrints(sleeve: HTMLElement, prints: Element[], closing: boolean) {
  const animations: Animation[] = []
  if (motionAllowed()) {
    const box = sleeve.getBoundingClientRect()
    const targets = prints.map(print => print.getBoundingClientRect())
    if (!closing) animations.push(sleeve.animate([
      { translate: '-55vw 0', rotate: '-9deg' }, { translate: '0 0', rotate: '0deg' },
    ], { duration: 255, easing: 'cubic-bezier(.15,.7,.3,1)' }))
    targets.forEach((target, i) => {
      const print = prints[i]
      if (!print) return
      const { x, y } = between(box, target)
      const fan = (i - 3.5) * 7
      const startScale = sleeve.offsetWidth*.8/target.width
      const side = i % 2 === 0 ? -1 : 1
      const frames = [
        { transform: `translate(${x + sleeve.offsetWidth*.13}px,${y + sleeve.offsetHeight*.56}px) rotate(-7deg) scale(${startScale})`, opacity: 0 },
        { transform: `translate(${x * .83 + side * target.width * .18}px,${y * .83 + sleeve.offsetHeight*.36}px) rotate(${fan}deg) scale(.72)`, opacity: 1, offset: .32 },
        { transform: 'none', opacity: 1 },
      ]
      animations.push(print.animate(frames, {
        direction: closing ? 'reverse' : 'normal', fill: closing ? 'forwards' : 'backwards',
        delay: closing ? Math.floor(i / 2) * pairDelay : dealStart + i * stagger,
        duration: closing ? gatherDuration : 385,
        easing: 'cubic-bezier(.18,.62,.25,1)',
      }))
    })
    if (closing) animations.push(sleeve.animate([{ rotate: '0deg' }, { rotate: '1deg' }, { rotate: '0deg' }],
      { duration: 180, delay: lastPair+100 }))
  }
  return {
    done: Promise.allSettled(animations.map(animation => animation.finished)),
    cancel: () => animations.forEach(animation => animation.cancel()),
  }
}
