import {test} from 'node:test'
import assert from 'node:assert/strict'
import {tableRecommendation} from '../src/services/recommendations.service'
test('vegetarian recommendation returns dishes',()=>{const result=tableRecommendation({occasion:'casual',guests:'2',food:'vegetarian',atmosphere:'main',spend:'balanced'});assert(result.dishes.length>0)})
