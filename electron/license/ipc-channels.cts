/**
 * IPC channel names used by the main-process license manager.
 * Sandboxed preload cannot require this file, so preload.cts keeps an
 * identical inline copy of these channel strings.
 */

export const STATUS_BROADCAST_CHANNEL = 'license:state';

export const LICENSE_IPC = {
  GET_STATE: 'license:get-state',
  GET_MACHINE_CODE: 'license:get-machine-code',
  ACTIVATE: 'license:activate',
  DEACTIVATE: 'license:deactivate',
} as const;
