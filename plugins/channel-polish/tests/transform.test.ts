import { describe, expect, test } from 'bun:test';

import { DEFAULT_TRANSFORMS, transformChannelName } from '../src/lib/transform';

// The transforms as the default settings resolve them.
const defaults = { ...DEFAULT_TRANSFORMS, keptCharacters: '│, ┃, ・, ︙' };
const keepFancy = { ...defaults, noFancy: false };

describe('transformChannelName', () => {
	test.each([
		['𝑳𝒊𝒌𝒆-𝑻𝒉𝒊𝒔', 'Like-This'],
		['𝕘𝕖𝕟𝕖𝕣𝕒𝕝', 'general'],
		['ⓖⓔⓝⓔⓡⓐⓛ', 'general'],
		['ɢᴇɴᴇʀᴀʟ', 'general'],
		['꒰general꒱', 'general'],
		['été-€', 'été-€'],
		['👩‍💻 dev', '👩‍💻 dev'],
	])('replaces the fancy Unicode of %s', (name, expected) => {
		expect(transformChannelName(name, defaults)).toBe(expected);
	});

	test.each(['💬|general', '💬│general', '💬┃general', '💬・general', '💬︙general'])(
		'keeps the separator of %s',
		(name) => {
			expect(transformChannelName(name, defaults)).toBe(name);
		},
	);

	test.each(['💬│general', '💬┃general', '💬・general', '💬︙general'])(
		'removes the separator of %s once it is no longer kept',
		(name) => {
			const transforms = { ...DEFAULT_TRANSFORMS, keptCharacters: '' };

			expect(transformChannelName(name, transforms)).toBe('💬general');
		},
	);

	test.each([
		['『, 』, 𝕏', '『𝕏』-𝗮', '『𝕏』-a'],
		['꒰꒱', '꒰𝗮꒱', '꒰a꒱'],
		[' ж ,,', 'ж-д', 'ж-'],
		['é', 'é-𝗮', 'é-a'],
		['・', '💬･general', '💬・general'],
	])('keeps the characters of "%s" in %s', (keptCharacters, name, expected) => {
		const transforms = { ...DEFAULT_TRANSFORMS, keptCharacters };

		expect(transformChannelName(name, transforms)).toBe(expected);
	});

	test('keeps the original when nothing would be left', () => {
		expect(transformChannelName('꒰꒱', defaults)).toBe('꒰꒱');
	});

	test('keeps fancy Unicode when asked', () => {
		expect(transformChannelName('┃𝗮', keepFancy)).toBe('┃𝗮');
	});

	test('collapses and trims whitespace', () => {
		expect(transformChannelName('  a 　  b ', keepFancy)).toBe('a b');
	});

	test('replaces hyphens with spaces', () => {
		expect(transformChannelName('-a--b-', { ...keepFancy, replaceHyphen: true })).toBe('a b');
	});

	test('uppercases only the first letter in title case', () => {
		expect(transformChannelName('💬 hELLO World', { ...keepFancy, casing: 'title' })).toBe(
			'💬 Hello world',
		);
	});

	test('uppercases each word, after spaces and hyphens', () => {
		expect(
			transformChannelName('💬hELLO wORLD-éTÉ 2b', { ...keepFancy, casing: 'capitalize' }),
		).toBe('💬Hello World-Été 2b');
	});
});
