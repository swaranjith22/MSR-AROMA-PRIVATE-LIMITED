import test from 'node:test'
import assert from 'node:assert/strict'
import {credentials, digest, hashPassword, loginIdentifierWhere, matches, partyScope} from '../src/core.ts'
import { mayExposeDevelopmentResetTokens } from '../src/common/utils/config.ts'

test('password verification and independent salts',async()=>{
  const hash = await hashPassword('sample')
  assert.notEqual(hash,await hashPassword('sample'))
  assert.equal(await matches('sample',hash),true)
  assert.equal(await matches('different',hash),false)
})
test('invalid credentials rejected',()=>{
  for (const body of [null,{}, {email:'test',password:[]},{email:' ',password:'x'}])
    assert.equal(credentials(body),null)
})
test('credentials normalize only the email and ignore client authority fields',()=>{
  assert.deepEqual(
    credentials({email:' A@B ',password:'x',companyId:'other',role:'ADMIN'}),
    {email:'a@b',password:'x',rememberMe:false,mfaCode:undefined},
  )
})
test('login identifiers support email, mobile and employee IDs',()=>{
  assert.deepEqual(loginIdentifierWhere(' User@Example.com '),{email:'user@example.com'})
  assert.deepEqual(loginIdentifierWhere(' +91 90000 00000 '),{OR:[{mobile:'+91 90000 00000'},{employeeId:'+91 90000 00000'}]})
  assert.deepEqual(loginIdentifierWhere(' DEV-123 '),{OR:[{mobile:'DEV-123'},{employeeId:'DEV-123'}]})
})
test('dealer query restricts both company and assigned user',()=>{
  assert.deepEqual(partyScope({id:'a',companyId:'b',role:'SALES_EMPLOYEE'}),{companyId:'b',assignedTo:'a'})
})
test('unsupported roles fail closed',()=>{
  for(const role of ['ADMIN','CA','RETAILER',undefined]) assert.equal(partyScope({role}),null)
})
test('session lookup is deterministic and distinct',()=>{
  assert.equal(digest('a'),digest('a'))
  assert.notEqual(digest('a'),digest('b'))
})
test('development reset tokens require an explicit local-development opt-in', () => {
  const saved = {
    NODE_ENV: process.env.NODE_ENV,
    DATABASE_URL: process.env.DATABASE_URL,
    EXPOSE_LOCAL_DEVELOPMENT_RESET_TOKENS: process.env.EXPOSE_LOCAL_DEVELOPMENT_RESET_TOKENS,
  }
  try {
    process.env.DATABASE_URL = 'postgresql://user:password@127.0.0.1:55432/msr_dev'
    process.env.EXPOSE_LOCAL_DEVELOPMENT_RESET_TOKENS = 'true'
    process.env.NODE_ENV = 'staging'
    assert.equal(mayExposeDevelopmentResetTokens(), false)
    process.env.NODE_ENV = 'development'
    assert.equal(mayExposeDevelopmentResetTokens(), true)
    process.env.EXPOSE_LOCAL_DEVELOPMENT_RESET_TOKENS = 'false'
    assert.equal(mayExposeDevelopmentResetTokens(), false)
  } finally {
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
    }
  }
})
