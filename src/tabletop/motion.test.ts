import { expect,test } from 'vitest'
import { drawerFrame } from './motion'

test('the drawer opens before dealing and waits for the last pair before closing',()=>{
  expect(drawerFrame('deal',0)).toEqual({open:0,count:8,done:false})
  expect(drawerFrame('deal',300)).toEqual({open:.5,count:8,done:false})
  expect(drawerFrame('deal',Infinity)).toEqual({open:1,count:0,done:true})
  for (let pair=1;pair<=4;pair++) {
    expect(drawerFrame('seal',310+(pair-1)*40)).toEqual({open:1,count:2*pair,done:false})
  }
  expect(drawerFrame('seal',560)).toEqual({open:.5,count:8,done:false})
  expect(drawerFrame('seal',690)).toEqual(drawerFrame('strike',0))
  expect(drawerFrame('seal',Infinity)).toEqual({open:0,count:8,done:true})
})
