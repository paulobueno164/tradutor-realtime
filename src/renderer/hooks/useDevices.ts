import { useCallback, useEffect, useState } from 'react'
import {
  AudioDevice,
  checkVbCable,
  ensurePermission,
  listDevices,
  suggestRouting,
  type DefaultRouting,
  type VbCableStatus
} from '@renderer/translation/DeviceManager'

export interface UseDevicesResult {
  devices: AudioDevice[]
  loading: boolean
  permissionRequested: boolean
  vbCable: VbCableStatus
  routing: DefaultRouting
  refresh: () => Promise<void>
  requestPermission: () => Promise<void>
}

const EMPTY_STATUS: VbCableStatus = {
  cableInputPresent: false,
  cableOutputPresent: false,
  fullyInstalled: false,
  cablePairsCount: 0,
  secondCablePresent: false
}

const EMPTY_ROUTING: DefaultRouting = {
  A: { input: null, output: null },
  B: { input: null, output: null }
}

export function useDevices(): UseDevicesResult {
  const [devices, setDevices] = useState<AudioDevice[]>([])
  const [loading, setLoading] = useState(true)
  const [permissionRequested, setPermissionRequested] = useState(false)
  const [vbCable, setVbCable] = useState<VbCableStatus>(EMPTY_STATUS)
  const [routing, setRouting] = useState<DefaultRouting>(EMPTY_ROUTING)

  const refresh = useCallback(async () => {
    setLoading(true)
    const list = await listDevices()
    setDevices(list)
    setVbCable(checkVbCable(list))
    setRouting(suggestRouting(list))
    setLoading(false)
  }, [])

  const requestPermission = useCallback(async () => {
    await ensurePermission()
    setPermissionRequested(true)
    await refresh()
  }, [refresh])

  useEffect(() => {
    void refresh()
  }, [refresh])

  useEffect(() => {
    const onChange = (): void => {
      void refresh()
    }
    navigator.mediaDevices.addEventListener?.('devicechange', onChange)
    return () => {
      navigator.mediaDevices.removeEventListener?.('devicechange', onChange)
    }
  }, [refresh])

  return { devices, loading, permissionRequested, vbCable, routing, refresh, requestPermission }
}
