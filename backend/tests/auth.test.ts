import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createAuthService,credentials} from '../src/services/auth.service'
test('register, login, session and logout',()=>{const s=createAuthService();const input=credentials.parse({email:'demo@example.com',password:'sample-password-123'});const first=s.register(input);assert.equal(first.user.email,input.email);assert(!('hash' in first.user));assert.throws(()=>s.register(input));assert.equal(s.login({...input,password:'wrong-password'}),undefined);const next=s.login(input);assert(next);assert.equal(s.me(next.token)?.id,first.user.id);s.logout(next.token);assert.equal(s.me(next.token),undefined)})
