// The patching method of Unbound's Clean Channel Names.
import { flux, patcher, storage } from '@unbound-app/api';

import { resolveTransforms } from '~/lib/overrides';
import { transformChannelName } from '~/lib/transform';

type Channel = { id: string; type?: number; name?: string; guild_id?: string | null };

const ORIGINAL = Symbol.for('mara-li.channel-polish.original');

const SHOWN = Symbol.for('mara-li.channel-polish.shown');

type Shown = { generation: number; source: string; value: string };

type PolishedChannel = Channel & { [ORIGINAL]?: string; [SHOWN]?: Shown };

type ChannelsById = Record<string, PolishedChannel | undefined>;

type ChannelStore = {
	getChannel(id: string): PolishedChannel | undefined;
	getMutableGuildChannelsForGuild(guildId: string): ChannelsById;
	getMutableBasicGuildChannelsForGuild(guildId: string): ChannelsById;
	getMutablePrivateChannels(): ChannelsById;
};

// `getChannels` groups a guild's channels by kind, such as `SELECTABLE` and `VOCAL`.
type GuildChannelStore = {
	getChannels(guildId: string): Record<string, unknown>;
};

const polished = new Set<PolishedChannel>();

// The channel whose settings are open, which shows its original name so saving does not rename it.
let editing: string | null = null;
// Changes with the settings, so each record transforms its name again.
let generation = 0;

function patchChannel(channel: PolishedChannel | undefined): void {
	if (!channel || typeof channel.name !== 'string' || ORIGINAL in channel) return;

	channel[ORIGINAL] = channel.name;
	Object.defineProperty(channel, 'name', {
		configurable: true,
		enumerable: true,
		get(this: PolishedChannel) {
			const original = this[ORIGINAL] ?? '';
			const shown = this[SHOWN];

			if (shown?.generation === generation && shown.source === original) return shown.value;

			const transforms =
				this.id === editing ? undefined : resolveTransforms(this.type, this.guild_id);
			const value = transforms ? transformChannelName(original, transforms) : original;

			this[SHOWN] = { generation, source: original, value };

			return value;
		},
		set(this: PolishedChannel, value: string) {
			this[ORIGINAL] = value;
		},
	});
	polished.add(channel);
}

function patchChannelsById(channels: ChannelsById | undefined): void {
	for (const channel of Object.values(channels ?? {})) patchChannel(channel);
}

function patchChannelGroups(groups: Record<string, unknown> | undefined): void {
	for (const group of Object.values(groups ?? {})) {
		if (!Array.isArray(group)) continue;

		for (const entry of group) patchChannel((entry as { channel?: PolishedChannel })?.channel);
	}
}

/**
 * @description Shows channel names transformed. Patches the `ChannelStore` and `GuildChannelStore` getters to give each
 * channel record they return a `name` getter that transforms the name it keeps, patches the records a channel update
 * replaces, and shows the original name while a channel's settings are open.
 * @returns A function that stops following setting changes.
 */
export function patchChannelNames(): () => void {
	const ChannelStore = flux.getStore('Channel') as unknown as ChannelStore;
	const GuildChannelStore = flux.getStore('GuildChannel') as unknown as
		| GuildChannelStore
		| undefined;

	patcher.after(ChannelStore, 'getChannel', ({ result }) => {
		patchChannel(result as PolishedChannel | undefined);

		return result;
	});

	for (const getter of [
		'getMutableGuildChannelsForGuild',
		'getMutableBasicGuildChannelsForGuild',
		'getMutablePrivateChannels',
	] as const) {
		if (typeof ChannelStore[getter] !== 'function') continue;

		patcher.after(ChannelStore, getter, ({ result }) => {
			patchChannelsById(result as ChannelsById | undefined);

			return result;
		});
	}

	if (typeof GuildChannelStore?.getChannels === 'function') {
		patcher.after(GuildChannelStore, 'getChannels', ({ result }) => {
			patchChannelGroups(result as Record<string, unknown> | undefined);

			return result;
		});
	}

	// An update replaces the channel's record with a new object, which no getter may have returned yet.
	for (const type of ['CHANNEL_CREATE', 'CHANNEL_UPDATES']) {
		flux.onAction(type, (action) => {
			const { channel, channels } = action as {
				channel?: { id?: string };
				channels?: { id?: string }[];
			};

			for (const each of channels ?? (channel ? [channel] : [])) {
				if (each?.id) ChannelStore.getChannel(each.id);
			}
		});
	}

	flux.onAction('CHANNEL_SETTINGS_INIT', (action) => {
		editing = (action as { channelId?: string }).channelId ?? null;
		generation++;
	});
	flux.onAction('CHANNEL_SETTINGS_CLOSE', () => {
		editing = null;
		generation++;
	});

	// A restart reads the settings again.
	generation++;

	return storage.onChange(
		({ store }) => store === addon.id,
		() => {
			generation++;
		},
	);
}

/**
 * @description Gives every patched channel record back its plain `name`.
 */
export function restoreChannelNames(): void {
	for (const channel of polished) {
		const original = channel[ORIGINAL];

		delete channel[ORIGINAL];
		delete channel[SHOWN];
		Object.defineProperty(channel, 'name', {
			configurable: true,
			enumerable: true,
			writable: true,
			value: original,
		});
	}

	polished.clear();
	editing = null;
}
