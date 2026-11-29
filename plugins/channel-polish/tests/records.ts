import { metro } from '@unbound-app/api/testing';

type Fields = Record<string, unknown>;

// Copies the way Discord's records do: each method reads every field of the record, `name` included.
export class ChannelRecordBase {
	constructor(fields: Fields) {
		Object.assign(this, fields);
	}

	merge(changes: Fields): ChannelRecordBase {
		return new ChannelRecordBase({ ...this, ...changes });
	}

	set(key: string, value: unknown): ChannelRecordBase {
		return this.merge({ [key]: value });
	}

	toJS(): Fields {
		return Object.fromEntries(Object.entries(this));
	}
}

export function registerChannelRecords(): void {
	metro.register({ ChannelRecordBase }, 'records/ChannelRecord.tsx');
}
