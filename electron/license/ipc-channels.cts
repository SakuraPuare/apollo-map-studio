/**
 * IPC channel names shared by the main-process license manager and the
 * renderer preload bridge. Keep this module plaintext (not in the sealed
 * module list) so the preload script can import it without the hardened
 * loader bootstrap.
 */

export const STATUS_BROADCAST_CHANNEL = 'license:state';

export const LICENSE_IPC = {
  GET_STATE: 'license:get-state',
  GET_MACHINE_CODE: 'license:get-machine-code',
  ACTIVATE: 'license:activate',
  DEACTIVATE: 'license:deactivate',
} as const;
