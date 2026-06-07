import type { DirectionId } from '@shared/types'

export type DeviceKind = 'audioinput' | 'audiooutput'

export type VirtualTag =
  | 'cable-in'
  | 'cable-out'
  | 'cable-a-in'
  | 'cable-a-out'
  | 'cable-b-in'
  | 'cable-b-out'
  | null

export type CableRole = 'in' | 'out' | null

export interface AudioDevice {
  deviceId: string
  label: string
  kind: DeviceKind
  isVirtual: boolean
  virtualTag: VirtualTag
  cablePairId: number | null
  cableRole: CableRole
  isCommunications: boolean
}

export interface DefaultRouting {
  A: { input: AudioDevice | null; output: AudioDevice | null }
  B: { input: AudioDevice | null; output: AudioDevice | null }
}

export interface VbCableStatus {
  cableInputPresent: boolean
  cableOutputPresent: boolean
  fullyInstalled: boolean
  cablePairsCount: number
  secondCablePresent: boolean
}

const CABLE_GENERIC_RE = /\bcable\b/i
const HEADSET_HINT_RE = /(headset|headphone|fone|gaming|wireless)/i
const COMMUNICATIONS_PREFIX_RE = /^communications\s*[-–]\s*/i

function cableRoleOf(label: string): CableRole {
  if (/\bin(put)?\b/i.test(label)) return 'in'
  if (/\bout(put)?\b/i.test(label)) return 'out'
  return null
}

function cablePairKey(label: string): string {
  return label
    .replace(/\bin(put)?\b/gi, ' ')
    .replace(/\bout(put)?\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

interface CableMeta {
  pairId: number
  role: CableRole
}

function computeCableMeta(
  raw: { deviceId: string; label: string }[]
): Map<string, CableMeta> {
  const perDevice = new Map<string, { pairKey: string; role: CableRole }>()
  const distinct = new Set<string>()
  for (const d of raw) {
    if (!CABLE_GENERIC_RE.test(d.label)) continue
    const role = cableRoleOf(d.label)
    const pairKey = cablePairKey(d.label)
    perDevice.set(d.deviceId, { pairKey, role })
    distinct.add(pairKey)
  }
  const sortedKeys = Array.from(distinct).sort((a, b) => {
    if (a.length !== b.length) return a.length - b.length
    return a.localeCompare(b)
  })
  const pairIdByKey = new Map<string, number>()
  sortedKeys.forEach((k, i) => pairIdByKey.set(k, i))

  const out = new Map<string, CableMeta>()
  for (const [deviceId, { pairKey, role }] of perDevice) {
    const pairId = pairIdByKey.get(pairKey) ?? null
    if (pairId !== null) out.set(deviceId, { pairId, role })
  }
  return out
}

function deriveVirtualTag(
  pairId: number | null,
  role: CableRole,
  kind: DeviceKind
): VirtualTag {
  if (pairId === null || role === null) return null
  if (kind === 'audiooutput') {
    if (pairId === 0) return 'cable-a-in'
    if (pairId === 1) return 'cable-b-in'
    return 'cable-in'
  }
  if (pairId === 0) return 'cable-a-out'
  if (pairId === 1) return 'cable-b-out'
  return 'cable-out'
}

export async function ensurePermission(): Promise<void> {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    stream.getTracks().forEach(t => t.stop())
  } catch {
    // ignore - user can still pick devices later
  }
}

export async function listDevices(): Promise<AudioDevice[]> {
  const raw = await navigator.mediaDevices.enumerateDevices()
  const candidates = raw
    .filter(d => d.kind === 'audioinput' || d.kind === 'audiooutput')
    .filter(d => d.deviceId && d.deviceId !== '')
    .map(d => ({
      deviceId: d.deviceId,
      label: d.label || `Dispositivo (${d.deviceId.slice(0, 6)})`,
      kind: d.kind as DeviceKind
    }))

  const cableMeta = computeCableMeta(candidates)

  return candidates.map<AudioDevice>(c => {
    const meta = cableMeta.get(c.deviceId)
    const pairId = meta?.pairId ?? null
    const role = meta?.role ?? null
    const virtualTag = deriveVirtualTag(pairId, role, c.kind)
    return {
      deviceId: c.deviceId,
      label: c.label,
      kind: c.kind,
      isVirtual: virtualTag !== null,
      virtualTag,
      cablePairId: pairId,
      cableRole: role,
      isCommunications: COMMUNICATIONS_PREFIX_RE.test(c.label)
    }
  })
}

export function checkVbCable(devices: AudioDevice[]): VbCableStatus {
  const pairIds = new Set<number>()
  let cableInputPresent = false
  let cableOutputPresent = false
  for (const d of devices) {
    if (d.cablePairId !== null) {
      pairIds.add(d.cablePairId)
      if (d.cableRole === 'in') cableInputPresent = true
      if (d.cableRole === 'out') cableOutputPresent = true
    }
  }
  return {
    cableInputPresent,
    cableOutputPresent,
    fullyInstalled: cableInputPresent && cableOutputPresent,
    cablePairsCount: pairIds.size,
    secondCablePresent: pairIds.size >= 2
  }
}

function pickFirstPhysical(
  devices: AudioDevice[],
  kind: DeviceKind,
  exclude: Set<string> = new Set()
): AudioDevice | null {
  const candidates = devices.filter(
    d => d.kind === kind && !d.isVirtual && !exclude.has(d.deviceId)
  )
  if (candidates.length === 0) return null

  const nonComm = candidates.filter(d => !d.isCommunications)
  const pool = nonComm.length > 0 ? nonComm : candidates

  const headset = pool.find(d => HEADSET_HINT_RE.test(d.label))
  return headset ?? pool[0]
}

function pickCableEndpoint(
  devices: AudioDevice[],
  pairId: number,
  role: CableRole,
  kind: DeviceKind
): AudioDevice | null {
  return (
    devices.find(
      d => d.cablePairId === pairId && d.cableRole === role && d.kind === kind
    ) ?? null
  )
}

export function suggestRouting(devices: AudioDevice[]): DefaultRouting {
  const aOutput = pickCableEndpoint(devices, 0, 'in', 'audiooutput')
  const bInput = pickCableEndpoint(devices, 1, 'out', 'audioinput')

  const physicalMic = pickFirstPhysical(devices, 'audioinput')
  const physicalSpeaker = pickFirstPhysical(devices, 'audiooutput')

  return {
    A: {
      input: physicalMic,
      output: aOutput
    },
    B: {
      input: bInput,
      output: physicalSpeaker
    }
  }
}

export function resolveDevice(
  devices: AudioDevice[],
  deviceId: string | null,
  kind: DeviceKind
): AudioDevice | null {
  if (!deviceId) return null
  return devices.find(d => d.deviceId === deviceId && d.kind === kind) ?? null
}

export function describeDevice(d: AudioDevice | null): string {
  if (!d) return '— Nenhum —'
  return d.label
}

export function isCableMissingForDirection(
  status: VbCableStatus,
  _direction: DirectionId
): boolean {
  return !status.cableInputPresent || !status.cableOutputPresent
}

export function hasCommunicationsDevice(devices: AudioDevice[]): boolean {
  return devices.some(d => d.isCommunications)
}

export function findNonCommunicationsTwin(
  devices: AudioDevice[],
  target: AudioDevice | null
): AudioDevice | null {
  if (!target || !target.isCommunications) return null
  const cleaned = target.label.replace(COMMUNICATIONS_PREFIX_RE, '').trim()
  const cleanedLower = cleaned.toLowerCase()
  const sameKind = devices.filter(
    d => d.kind === target.kind && !d.isCommunications
  )
  return (
    sameKind.find(d => d.label.trim() === cleaned) ??
    sameKind.find(d => d.label.toLowerCase().includes(cleanedLower)) ??
    sameKind.find(d => cleanedLower.includes(d.label.toLowerCase())) ??
    null
  )
}
