import type { IconType } from 'react-icons';
import { FaRegFileLines } from 'react-icons/fa6';
import type { MapEntity } from '@/types/entities';
import { t, type TranslationKey } from '@/i18n';
import { ELEMENT_DESCRIPTORS, type ElementDescriptor } from './elementDescriptors';

type EntityType = MapEntity['entityType'];

export interface EntityRegistryEntry {
  type: EntityType;
  labelKey: TranslationKey;
  pluralLabelKey: TranslationKey;
  icon: IconType;
  color: string;
  topLevelOrder: number;
}

function toRegistryEntry(descriptor: ElementDescriptor): EntityRegistryEntry {
  return {
    type: descriptor.type,
    labelKey: descriptor.labelKey,
    pluralLabelKey: descriptor.pluralLabelKey,
    icon: descriptor.icon,
    color: descriptor.color,
    topLevelOrder: descriptor.topLevelOrder,
  };
}

const ENTITY_REGISTRY: EntityRegistryEntry[] = ELEMENT_DESCRIPTORS.map(toRegistryEntry);

const ENTITY_MAP = new Map<EntityType, EntityRegistryEntry>(
  ENTITY_REGISTRY.map((entry) => [entry.type, entry]),
);

export const TOP_LEVEL_ENTITY_TYPES = ENTITY_REGISTRY.toSorted(
  (a, b) => a.topLevelOrder - b.topLevelOrder,
).map((entry) => entry.type);

export function getEntityEntry(entityType: string): EntityRegistryEntry | undefined {
  return ENTITY_MAP.get(entityType as EntityType);
}

export function getEntityIcon(entityType: string): IconType {
  return getEntityEntry(entityType)?.icon ?? FaRegFileLines;
}

export function getEntityLabel(entityType: string): string {
  const entry = getEntityEntry(entityType);
  return entry ? t(entry.labelKey) : entityType;
}

export function getEntityPluralLabel(entityType: string): string {
  const entry = getEntityEntry(entityType);
  return entry ? t(entry.pluralLabelKey) : entityType;
}

export function getEntityColor(entityType: string): string | undefined {
  return getEntityEntry(entityType)?.color;
}
