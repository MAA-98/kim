import { useState } from 'react'
import { ActionSchema, type Action } from '@kim/shared'

import { actionOptions, type ActionOption } from './action-palette-model'

type CommandPaletteProps = {
  onAction: (action: Action) => void
}

type ActionFormProps = {
  option: ActionOption
  onAction: (action: Action) => void
}

const ActionForm = ({ option, onAction }: ActionFormProps) => {
  const [values, setValues] = useState<Record<string, string>>({})
  const [errors, setErrors] = useState<string[]>([])

  const unsupportedFields = option.fields.filter(
    (field) => field.kind !== 'string' && field.kind !== 'directory-path',
  )

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()

        if (unsupportedFields.length > 0) return

        const result = ActionSchema.safeParse({
          ...values,
          type: option.type,
        })

        if (!result.success) {
          setErrors(
            result.error.issues.map((issue) => {
              const location = issue.path.map(String).join('.')
              return location ? `${location}: ${issue.message}` : issue.message
            }),
          )
          return
        }

        setErrors([])
        onAction(result.data)
      }}
    >
      <h3>{option.label}</h3>

      {option.fields.map((field) => {
        if (field.kind !== 'string' && field.kind !== 'directory-path') {
          return (
            <p key={field.name}>
              Unsupported field kind: {field.kind} ({field.label})
            </p>
          )
        }

        return (
          <label className="palette-field" key={field.name}>
            <span>{field.label}</span>
            <input
              type="text"
              value={values[field.name] ?? ''}
              onChange={(event) => {
                const value = event.target.value

                setValues((current) => ({
                  ...current,
                  [field.name]: value,
                }))
              }}
              placeholder={
                field.kind === 'directory-path'
                  ? '/absolute/path/to/directory'
                  : undefined
              }
            />
          </label>
        )
      })}

      {errors.length > 0 && (
        <div role="alert">
          <ul>
            {errors.map((error, index) => (
              <li key={`${index}-${error}`}>{error}</li>
            ))}
          </ul>
        </div>
      )}

      <button type="submit" disabled={unsupportedFields.length > 0}>
        Run action
      </button>
    </form>
  )
}

export const CommandPalette = ({ onAction }: CommandPaletteProps) => {
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<ActionOption | null>(null)

  const matchingActions = actionOptions.filter((option) =>
    option.label.toLowerCase().includes(query.trim().toLowerCase()),
  )

  return (
    <section className="palette" aria-labelledby="palette-title">
      <h2 id="palette-title">Actions</h2>

      <label className="palette-field">
        <span>Search actions</span>
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search actions"
        />
      </label>

      <ul className="palette-actions">
        {matchingActions.map((option) => (
          <li key={option.type}>
            <button type="button" onClick={() => setSelected(option)}>
              {option.label}
            </button>
          </li>
        ))}
      </ul>

      {matchingActions.length === 0 && <p>No matching actions.</p>}

      {selected && (
        <ActionForm key={selected.type} option={selected} onAction={onAction} />
      )}
    </section>
  )
}
