/** Permission hooks: read on mount, request, and changes made elsewhere. */
import * as React from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import {
  createPermissionHook,
  type PermissionHookOptions,
  type PermissionHookResult,
} from '../src/hooks'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const get = jest.fn(() => Promise.resolve('denied'))
const request = jest.fn(() => Promise.resolve('granted'))
const unsubscribe = jest.fn()
let publish: (value: string) => void = () => {}
const usePermission = createPermissionHook(get, request, (onChange) => {
  publish = onChange
  return unsubscribe
})

let result: PermissionHookResult<string>
function Probe({ options }: { options?: PermissionHookOptions }) {
  result = usePermission(options)
  return null
}

async function render(options?: PermissionHookOptions) {
  let tree!: ReactTestRenderer
  await act(async () => {
    tree = create(React.createElement(Probe, { options }))
  })
  return tree
}

beforeEach(() => jest.clearAllMocks())

it('reads the permission on mount and follows a request', async () => {
  const tree = await render()
  expect(get).toHaveBeenCalledTimes(1)
  expect(result[0]).toBe('denied')
  await act(async () => {
    await expect(result[1]()).resolves.toBe('granted')
  })
  expect(result[0]).toBe('granted')
  await act(async () => tree.unmount())
})

it('asks on mount only when told to, and can do nothing', async () => {
  const asking = await render({ request: true })
  expect(request).toHaveBeenCalledTimes(1)
  expect(get).not.toHaveBeenCalled()
  const idle = await render({ get: false })
  expect(get).not.toHaveBeenCalled()
  expect(result[0]).toBeNull()
  await act(async () => {
    asking.unmount()
    idle.unmount()
  })
})

it('follows changes made elsewhere until it unmounts', async () => {
  const tree = await render()
  await act(async () => publish('restricted'))
  expect(result[0]).toBe('restricted')
  await act(async () => tree.unmount())
  expect(unsubscribe).toHaveBeenCalledTimes(1)
})
