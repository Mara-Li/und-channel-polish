import { patcher } from '@unbound-app/api';

import { patchChannelNames, restoreChannelNames } from '~/patches';

export { SettingsPanel } from '~/components/settings-panel';

let stopFollowing: (() => void) | undefined;

export function start() {
	stopFollowing = patchChannelNames();
}

export function stop() {
	stopFollowing?.();
	stopFollowing = undefined;
	patcher.unpatchAll();
	restoreChannelNames();
}
