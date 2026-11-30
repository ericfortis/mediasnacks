import { equal } from 'node:assert/strict'
import { describe, test } from 'node:test'
import { parseTimecode, toTimecode } from './parseTimecode.js'


describe('parseTimecode', () => {
	[
		[3.5, 3.5],
		['90', 90],
		['01:30', 90],
		['1:30.5', 90.5],
		['1:01:30', 3690],
		['1:01:30.250', 3690.25],
	].forEach(([input, expected]) =>
		test(input, () => equal(parseTimecode(input), expected)))
})


describe('toTimecode', () => {
	[
		[30, '30:00'],
		[90, '01:30:00'],
		[90.5, '01:30:00'],
		[3600 + 60 * 2 + 30, '01:02:30:00'],
		['01:30:10', '01:30:10'],
	].forEach(([input, expected]) =>
		test(input, () => equal(toTimecode(input), expected)))
})
