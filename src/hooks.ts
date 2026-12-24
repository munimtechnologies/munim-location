import { useCallback, useEffect, useRef, useState } from 'react'

export interface PermissionHookOptions {
  /** Read the permission when the component mounts. Default true. */
  get?: boolean
  /** Ask for the permission when the component mounts. Default false. */
  request?: boolean
}

/** `[permission, request, get]`; `permission` is `null` until it was read. */
export type PermissionHookResult<T> = [
  permission: T | null,
  request: () => Promise<T>,
  get: () => Promise<T>,
]

/**
 * Builds a permission hook in the shape of expo-location's
 * `useForegroundPermissions()`. `subscribe` reports changes made elsewhere,
 * such as in the Settings app.
 */
export function createPermissionHook<T>(
  get: () => Promise<T>,
  request: () => Promise<T>,
  subscribe?: (onChange: (permission: T) => void) => () => void
): (options?: PermissionHookOptions) => PermissionHookResult<T> {
  return function usePermission(options = {}) {
    const { get: getOnMount = true, request: requestOnMount = false } = options
    const mounted = useRef(true)
    const [permission, setPermission] = useState<T | null>(null)

    const run = useCallback(async (read: () => Promise<T>) => {
      const next = await read()
      if (mounted.current) setPermission(next)
      return next
    }, [])
    const getPermission = useCallback(() => run(get), [run])
    const requestPermission = useCallback(() => run(request), [run])

    useEffect(() => {
      mounted.current = true
      const unsubscribe = subscribe?.(setPermission)
      return () => {
        mounted.current = false
        unsubscribe?.()
      }
    }, [])

    useEffect(() => {
      if (requestOnMount) requestPermission().catch(() => {})
      else if (getOnMount) getPermission().catch(() => {})
    }, [getOnMount, requestOnMount, getPermission, requestPermission])

    return [permission, requestPermission, getPermission]
  }
}
