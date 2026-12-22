# Architecture: the API module

## The files of a module

- A module takes only the files it needs, from this set: `module`, `controller`, `service`,
  `repository`, `sql`, `dto`, `swagger`, `utils`, `constants`, `types`, `schema`. A role may add its
  own (`*.decorator`, `*.guard`, `*.processor`, `*.listener`) when the role needs it.
- A sub-feature with its own route or provider is a folder of its own (`invites/invite-link/`), not
  more files in the parent (decision `api-subfeatures-in-the-parent-folder`).

## The repository

- One repository per module: `<module>.repository.ts`, class `<Module>Repository`
  (`AuditRepository`, `SessionsRepository`, `MembersRepository`, `PasswordResetRepository`), named
  after the module, not after a model.
- A join table is read and written in the repository of the module that owns it (`task_labels` in
  `LabelsRepository`). A read of a foreign model that a module cycle forces on a module stays in the
  same repository. The leaf repositories (`access`, `cascade`, `purge`, `trash`) stay as they are.
- The file holds the class only: the `*_SELECT` constants are in `<module>.constants.ts`, the row
  types in `<module>.types.ts`, a helper in `<module>.utils.ts` (ESLint checks it:
  `ai/rules/style/files-and-names.md`).

## Names of methods

- A repository speaks the language of data: a method starts with `select`, `count`, `exists`,
  `insert`, `update`, `upsert`, `delete`, `increment` or `lock` (`selectLanguage`,
  `updatePasswordHash`, `updateRotatedAt`); only the prefix differs from the old name (`findByEmail`
  is `selectByEmail`), a domain verb becomes the field it sets (`markRead` is `updateReadAt`,
  `promoteToOwner` and `demoteOwner` are one `updateRole`).
- A service speaks the language of the domain: `find`, `get`, `list`, `create`, `change`, `remove`
  and the verbs of the feature (`rotate`, `archive`), never a repository prefix. A service method
  and the repository method under it do not share a name. ESLint checks both (`no-restricted-syntax`
  on the methods of every `*.repository.ts` and `*.service.ts` in `apps/api/src`, private ones
  included; the constructor is exempt).

## The `select` and the `orderBy`

- A `select` is written inline only when the repository at once unfolds the result into a scalar or
  an array of scalars (`select: { id: true }`, then `.map(({ id }) => id)`).
- Any other is a `*_SELECT` constant of `<module>.constants.ts`, and the row type is
  `Prisma.<Model>GetPayload<SelectQuery<typeof X_SELECT>>` (`ai/rules/style/typescript.md`), never
  typed by hand.
- An `orderBy` that is not built from the arguments (`[{ number: 'desc' }]`) is a `*_ORDER`
  constant, used as `orderBy: [...X_ORDER]`; a `where` that depends on the arguments stays in the
  method.
