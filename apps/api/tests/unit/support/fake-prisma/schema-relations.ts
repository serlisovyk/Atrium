import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { OnDelete } from '@tests/support/fake-prisma/engine/types'

const MODELS_DIRECTORY = join(__dirname, '../../../../prisma/models')

const MODEL_BLOCK = /^model (\w+) \{\n([\s\S]*?)^\}/gm

const RELATION_FIELD = /^\s*\w+\s+(\w+)\??\s+@relation\(([^)]*)\)/gm

function lowerFirst(name: string) {
  return `${name.charAt(0).toLowerCase()}${name.slice(1)}`
}

function schemaFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name)

    if (entry.isDirectory()) return schemaFiles(path)

    return entry.name.endsWith('.prisma') ? [path] : []
  })
}

function schemaSource() {
  return schemaFiles(MODELS_DIRECTORY)
    .map((path) => readFileSync(path, 'utf8'))
    .join('\n')
}

export function schemaModelNames() {
  return [...schemaSource().matchAll(MODEL_BLOCK)].map(([, name = '']) =>
    lowerFirst(name),
  )
}

export interface SchemaRelation {
  parent: string
  child: string
  foreignKey: string
  onDelete: OnDelete | undefined
}

export function schemaRelations(): SchemaRelation[] {
  return [...schemaSource().matchAll(MODEL_BLOCK)].flatMap(
    ([, child = '', body = '']) =>
      [...body.matchAll(RELATION_FIELD)].flatMap(([, parent = '', options = '']) => {
        const foreignKey = /fields: \[(\w+)\]/.exec(options)?.[1]

        if (!foreignKey) return []

        return [
          {
            parent: lowerFirst(parent),
            child: lowerFirst(child),
            foreignKey,
            onDelete: toOnDelete(/onDelete: (\w+)/.exec(options)?.[1]),
          },
        ]
      }),
  )
}

function toOnDelete(value: string | undefined): OnDelete | undefined {
  const actions: OnDelete[] = ['Cascade', 'SetNull', 'Restrict', 'NoAction']

  return actions.find((action) => action === value)
}

export function relationKey({
  parent,
  child,
  foreignKey,
  onDelete,
}: SchemaRelation) {
  return `${parent}.${child}.${foreignKey}: ${onDelete}`
}
