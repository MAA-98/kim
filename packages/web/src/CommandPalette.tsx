import { useState } from 'react'
import type { Command } from './application/command-registry.ts'

type CommandPaletteProps = {
  commands: readonly Command[]
  onCommand: (command: Command) => void
}

export const CommandPalette = ({
  commands,
  onCommand,
}: CommandPaletteProps) => {
  const [query, setQuery] = useState('')

  const matchingCommands = commands.filter((command) => {
    const search = query.trim().toLowerCase()

    return (
      command.name.toLowerCase().includes(search) ||
      command.description.toLowerCase().includes(search)
    )
  })

  return (
    <section className="palette" aria-labelledby="palette-title">
      <h2 id="palette-title">Commands</h2>

      <label className="palette-field">
        <span>Search commands</span>
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="E.g. new session"
        />
      </label>

      <ul className="palette-actions">
        {matchingCommands.map((command) => (
          <li key={command.id}>
            <button type="button" onClick={() => onCommand(command)}>
              {command.name}
            </button>
          </li>
        ))}
      </ul>

      {matchingCommands.length === 0 && <p>No matching commands.</p>}
    </section>
  )
}
