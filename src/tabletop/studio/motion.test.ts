import { expect, test } from 'vitest'
import { advanceReveal, spring, revealAt } from './motion'

test('a stalled frame still advances the reveal and reversing remains bounded',()=>{
  const halfway=advanceReveal(0,.9,true)
  expect(halfway).toBe(.5)
  expect(advanceReveal(halfway,1,true)).toBe(1)
  expect(advanceReveal(halfway,2,false)).toBe(0)
})

test('the table clears before the matches arrive and the camera settles before the last match',()=>{
  expect(revealAt(0)).toEqual({exit:0,camera:0,approach:0,seating:0})
  expect(revealAt(.5).exit).toBe(1)
  expect(revealAt(.5).seating).toBe(0)
  expect(revealAt(.75).camera).toBe(1)
  expect(revealAt(.75).approach).toBe(1)
  expect(revealAt(.75).seating).toBeLessThan(1)
  expect(revealAt(1)).toEqual({exit:1,camera:1,approach:1,seating:1})
})

test('drawer settles at both stops, including a mid-flight reversal on a slow device',()=>{
  for(const dt of [1/144,1/30,.45]) {
    let drawer={value:0,speed:0}
    for(const goal of [1,0,1]) {
      for(let frame=0; frame<2/dt+10; frame++) {
        drawer=spring(drawer.value,drawer.speed,goal,dt)
        expect(drawer.value).toBeGreaterThan(-.03)
        expect(drawer.value).toBeLessThan(1.03)
      }
      expect(drawer).toEqual({value:goal,speed:0})
    }
    drawer=spring(1,0,0,.08)
    expect(drawer.value).toBeLessThan(1)
    for(let i=0;i<200;i++) drawer=spring(drawer.value,drawer.speed,1,dt)
    expect(drawer).toEqual({value:1,speed:0})
  }
})
