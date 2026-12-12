import {vi} from 'vitest'

// These suites assert legacy HTTP behavior. Registry behavior has separate model doubles.
export function mockMediaLifecycle() {
  return {
    initiateUpload:vi.fn(async(type,purpose)=>({folder:purpose==='profile'?'portfolio/profile':'portfolio',name:'fixture'})),
    confirmUpload:vi.fn(),uncertainUpload:vi.fn(),afterMediaWrite:vi.fn(),validateAttachments:vi.fn(),
    reconcileMedia:vi.fn(),deletionReview:vi.fn(),
  }
}
