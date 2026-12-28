import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { UsersService } = require('../dist/modules/users/users.service.js')

function transaction(records) {
  return {
    $executeRaw: async () => 1,
    user: { findFirst: async ({ where }) => records[`${where.companyId}:${where.id}`] ?? null },
  }
}
const active = (reportingManagerId = null) => ({ reportingManagerId, active: true, deactivatedAt: null })
const service = new UsersService({})

test('reporting hierarchy accepts an acyclic same-company chain', async () => {
  const tx = transaction({ 'a:manager': active('director'), 'a:director': active() })
  await service.assertReportingHierarchy(tx, 'a', 'employee', 'manager')
})

test('reporting hierarchy rejects direct, indirect and pre-existing cycles', async () => {
  const tx = transaction({ 'a:manager': active('director'), 'a:director': active('employee'), 'a:loop': active('loop') })
  await assert.rejects(service.assertReportingHierarchy(tx, 'a', 'employee', 'employee'), /cycle/)
  await assert.rejects(service.assertReportingHierarchy(tx, 'a', 'employee', 'manager'), /cycle/)
  await assert.rejects(service.assertReportingHierarchy(tx, 'a', 'employee', 'loop'), /cycle/)
})

test('reporting hierarchy rejects cross-company and inactive managers', async () => {
  const tx = transaction({ 'b:other': active(), 'a:inactive': { ...active(), active: false } })
  await assert.rejects(service.assertReportingHierarchy(tx, 'a', 'employee', 'other'), /same company/)
  await assert.rejects(service.assertReportingHierarchy(tx, 'a', 'employee', 'inactive'), /active user/)
})
