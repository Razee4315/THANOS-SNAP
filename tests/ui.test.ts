import { afterEach, describe, expect, test } from 'bun:test'
import { canConfirm, fileCount, filterItems, formatSize, leaf, loadReceipts, phraseFor, readSetting, updateReceipts, writeSetting } from '../src/utils'
import type { FileItem } from '../src/types'

const samples: FileItem[] = [
  { name: 'Atlas.png', size: 10, status: 'move', reason: null },
  { name: 'Moon.txt', size: 5, status: 'keep', reason: null },
  { name: '.env', size: 0, status: 'skipped', reason: 'Protected file' },
  { name: 'Orbit', size: 0, status: 'skipped', reason: 'Folder' },
]

test('the typed words, number and explicit choice must all agree', () => {
  expect(phraseFor('move', 2)).toBe('MOVE 2')
  expect(phraseFor('restore', 1)).toBe('RESTORE 1')
  for (const word of ['MOVE', 'move 2', ' MOVE 2', 'MOVE 2 ', 'MOVE  2', 'MOVE 3', 'RESTORE 2', 'SNAP']) {
    expect(canConfirm('move', 2, word, true)).toBe(false)
  }
  expect(canConfirm('move', 0, 'MOVE 0', true)).toBe(false)
  expect(canConfirm('move', 2, 'MOVE 2', false)).toBe(false)
  expect(canConfirm('move', 2, 'MOVE 2', true)).toBe(true)
  expect(canConfirm('restore', 2, 'MOVE 2', true)).toBe(false)
  expect(canConfirm('restore', 2, 'RESTORE 2', true)).toBe(true)
})

test('searching and combining a status filter never mutates the selection', () => {
  const before = structuredClone(samples)
  expect(filterItems(samples, 'all', ' aTLaS ')).toEqual([samples[0]])
  expect(filterItems(samples, 'skipped', 'Atlas')).toEqual([])
  expect(filterItems(samples, 'skipped', '')).toEqual(samples.slice(2))
  expect(filterItems(samples, 'move', 'moon')).toEqual([])
  expect(filterItems(samples, 'all', '')).toEqual(before)
  expect(samples).toEqual(before)
})

test('counts, hidden extensions, location and binary file sizes stay accurate', () => {
  expect(leaf('Q:\\Lab\\Deep space')).toBe('Deep space')
  expect(fileCount(1)).toBe('1 file')
  expect(fileCount(0)).toBe('0 files')
  expect(fileCount(5)).toBe('5 files')
  for (const [size, result] of [[0, '0 B'], [1023, '1023 B'], [1024, '1 KiB'],
    [1536, '1.5 KiB'], [1048576, '1 MiB'], [2 ** 40, '1 TiB']] as const) {
    expect(formatSize(size)).toBe(result)
  }
})

describe('receipt persistence', () => {
  const global = globalThis as unknown as { window?: unknown }
  afterEach(() => { delete global.window })
  function memory() {
    const values = new Map<string, string>()
    global.window = { localStorage: {
      getItem: (name: string) => values.get(name) ?? null,
      setItem: (name: string, value: string) => { values.set(name, value) },
    } }
    return values
  }
  test('history survives appearance reset, partial restore, full restore and a repeated response', () => {
    memory()
    expect(loadReceipts()).toEqual([])
    expect(updateReceipts(undefined, 'first')).toBe(true)
    updateReceipts(undefined, 'second')
    updateReceipts(undefined, 'second')
    writeSetting('thanos-theme', 'eclipse')
    expect(loadReceipts()).toEqual(['second', 'first'])
    updateReceipts('second', 'remainder')
    expect(loadReceipts()).toEqual(['remainder', 'first'])
    updateReceipts('remainder', null)
    expect(loadReceipts()).toEqual(['first'])
    expect(readSetting('thanos-theme')).toBe('eclipse')
  })
  test('unreadable history never gets replaced with an empty array', () => {
    const stored = memory()
    for (const invalid of ['{', 'null', '[{}]', '42']) {
      stored.set('thanos.receipts.v1', invalid)
      expect(() => loadReceipts()).toThrow()
      expect(updateReceipts(undefined, 'new')).toBe(false)
      expect(stored.get('thanos.receipts.v1')).toBe(invalid)
    }
  })
  test('storage failures leave an explicit path to manual recovery', () => {
    global.window = { get localStorage() { throw new Error('blocked') } }
    expect(updateReceipts(undefined, 'new')).toBe(false)
    expect(writeSetting('thanos-theme', 'daylight')).toBe(false)
    expect(readSetting('thanos-theme')).toBeNull()
  })
})
